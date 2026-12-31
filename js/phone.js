"use strict";
// Phones and tablets: steering by buttons, tilt or thumb wheel, button size, auto gas, vibration, the "turn your phone" screen,
// full screen while racing, and installing the game as an app. drive.js calls phoneInput() from readInput().
const phStore = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch {} return null; };
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const INSTALLED = navigator.standalone === true || ["standalone", "fullscreen", "minimal-ui"].some(m => matchMedia("(display-mode: " + m + ")").matches);
const phSet = {
  steer: ["tilt", "wheel"].includes(phStore("rc_steer")) ? phStore("rc_steer") : "buttons",
  sens: Math.max(0, Math.min(100, parseInt(phStore("rc_tilt_sens") ?? "50") || 0)),
  big: phStore("rc_btn_size") === "big", auto: phStore("rc_auto_gas") === "1", buzz: phStore("rc_buzz") !== "0",
};
function buzz(p) { if (isTouch && phSet.buzz && navigator.vibrate && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate(p); }

// ---------- tilt ----------
const tilt = { perm: typeof DeviceOrientationEvent === "undefined" ? "no" : typeof DeviceOrientationEvent.requestPermission === "function" ? "ask" : "ok", on: false, seen: false, raw: 0, zero: 0, up: 0, flip: 1, t: 0, s: 0, sent: 0 };
const DEG = Math.PI/180;
const screenAngle = () => typeof window.orientation === "number" ? window.orientation : screen.orientation ? screen.orientation.angle : 0;
function onTilt(e) {
  if (document.hidden || phSet.steer !== "tilt" || e.beta == null || e.gamma == null) return;
  // which way is up, seen from the phone; then turned to match how the picture is turned
  const b = e.beta*DEG, g = e.gamma*DEG, th = screenAngle()*DEG, ux = -Math.cos(b)*Math.sin(g), uy = Math.sin(b), uz = Math.cos(b)*Math.cos(g);
  const side = ux*Math.cos(th) - uy*Math.sin(th); tilt.up = ux*Math.sin(th) + uy*Math.cos(th); tilt.uz = uz;
  const a = Math.asin(Math.max(-1, Math.min(1, -side)))/DEG, now = performance.now(), first = !tilt.seen;       // degrees, right is +
  tilt.raw = first ? a : tilt.raw + (a - tilt.raw)*(1 - Math.exp(-Math.min(200, now - tilt.t)/35)); tilt.t = now;
  if (first) { tilt.seen = true; centerTilt(); applyPhone(); }
  // small tremble does nothing, then it grows smoothly up to full lock
  const lock = 38 - 24*phSet.sens/100, d = tilt.flip*tilt.raw - tilt.zero, m = Math.min(1, Math.max(0, Math.abs(d) - 2.5)/(lock - 2.5));
  tilt.s = Math.sign(d)*Math.pow(m, 1.15);
  if (Math.abs(tilt.s - tilt.sent) > 0.25) { tilt.sent = tilt.s; if (state === "race" || state === "free") { armed = true; lastInput = now; } }   // tilting counts as playing
}
function centerTilt() {                                                 // how you hold it now is "straight"
  tilt.flip = tilt.up < -0.35 && tilt.uz > 0 ? -1 : 1;                  // a browser that reports the wrong side: gravity knows better
  tilt.zero = Math.max(-25, Math.min(25, tilt.flip*tilt.raw)); tilt.s = 0;
}
function listenTilt() { if (!tilt.on) { tilt.on = true; addEventListener("deviceorientation", onTilt); } }
function stopTilt() { if (tilt.on) { tilt.on = false; removeEventListener("deviceorientation", onTilt); tilt.s = 0; } }
let tiltAskP = null;
async function askTilt() {                                              // true when this phone can steer by tilting. iPhone: must be called from a tap
  if (tilt.perm === "ask") {
    tilt.perm = "asking";
    tiltAskP = (async () => { try { tilt.perm = await DeviceOrientationEvent.requestPermission() === "granted" ? "ok" : "no"; } catch { tilt.perm = "ask"; } finally { tiltAskP = null; } })();
  }
  if (tiltAskP) await tiltAskP;
  if (tilt.perm !== "ok") return false;
  listenTilt(); for (let i = 0; i < 15 && !tilt.seen; i++) await new Promise(r => setTimeout(r, 100));
  return tilt.seen;
}
if (isTouch && phSet.steer === "tilt") { if (tilt.perm === "ok") listenTilt(); else if (tilt.perm === "ask") addEventListener("click", function again() { if (phSet.steer !== "tilt") { removeEventListener("click", again, true); return; } if (tilt.perm === "ask") askTilt().then(() => { applyPhone(); if (tilt.perm !== "ask") removeEventListener("click", again, true); }); }, true); }
on("go", () => { centerTilt(); buzz(30); });
let phOriT = 0, phResT = 0;
addEventListener("orientationchange", () => { dropPhone(); clearTimeout(phOriT); phOriT = setTimeout(() => { resize(); centerTilt(); }, 350); });      // iPhones report the new size late
screen.orientation?.addEventListener?.("change", () => { dropPhone(); clearTimeout(phOriT); phOriT = setTimeout(() => { resize(); centerTilt(); }, 180); });
if (window.visualViewport) window.visualViewport.addEventListener("resize", () => { if (isTouch) { clearTimeout(phResT); phResT = setTimeout(resize, 120); } });

// ---------- what is on the screen ----------
const steerNow = () => phSet.steer === "tilt" && !tilt.seen ? "buttons" : phSet.steer;      // no tilt sensor or not allowed: the buttons stay
$("touch").insertAdjacentHTML("beforeend", '<div id="tW" class="tb" role="button" aria-label="Steering wheel"><i></i><b></b></div><div id="tT" role="button" aria-label="Tilt meter. Tap to center"><i></i><b></b><span>Tap to center</span></div>');
function applyPhone() {
  const c = $("touch").classList, s = steerNow(); for (const k of ["buttons", "tilt", "wheel"]) c.toggle("st-" + k, k === s);
  c.toggle("auto", phSet.auto); document.body.classList.toggle("bigbtn", phSet.big);
  if (s !== "wheel") wheelTo(null);
}
const wheel = { id: null, s: 0 };
function wheelTo(x) {
  if (x == null) { wheel.id = null; wheel.s = 0; }
  else { const r = $("tW").getBoundingClientRect(); if (!r.width) return; const v = (x - r.left - r.width/2)/(r.width*0.4), m = Math.min(1, Math.max(0, Math.abs(v) - 0.06)/0.94), was = Math.abs(wheel.s); wheel.s = Math.sign(v)*Math.pow(m, 1.2); if (m === 1 && was < 1) buzz(6); }
  $("tW").classList.toggle("on", wheel.id != null); $("tW").style.setProperty("--s", wheel.s.toFixed(3));
}
$("tW").addEventListener("pointerdown", e => { e.preventDefault(); if (wheel.id != null) return; wheel.id = e.pointerId; wheelTo(e.clientX); initAudio(); });
addEventListener("pointermove", e => { if (e.pointerId === wheel.id) wheelTo(e.clientX); });
for (const ev of ["pointerup", "pointercancel"]) addEventListener(ev, e => { if (e.pointerId === wheel.id) wheelTo(null); });
const dropPhone = () => { wheelTo(null); slideDrift = false; if (typeof thumbs !== "undefined" && thumbs.size) { thumbs.clear(); syncKeys(); showThumbs(); } $("tD")?.classList.remove("on"); };
addEventListener("blur", dropPhone);
document.addEventListener("visibilitychange", () => { if (document.hidden) dropPhone(); });
$("tT").addEventListener("pointerdown", e => { e.preventDefault(); centerTilt(); buzz(12); });
// slide the gas thumb up onto Drift: gas and drift together with one thumb
let slideDrift = false;
function slideCheck(e) {
  if (!thumbs.size && !slideDrift) return;
  const p = thumbs.get(e.pointerId);
  if (p && e.type === "pointermove") { const r = $("tD").getBoundingClientRect(); p.slide = r.width > 0 && p.k === "up" && e.clientX > r.left - 14 && e.clientX < r.right + 14 && e.clientY > r.top - 40 && e.clientY < r.bottom + 4; }
  const now = [...thumbs.values()].some(p => p.slide && p.k === "up"); if (now && !slideDrift) buzz(10); slideDrift = now;
  if (now) $("tD").classList.add("on"); else if (![...thumbs.values()].some(p => p.k === "drift")) $("tD").classList.remove("on");
}
for (const ev of ["pointermove", "pointerup", "pointercancel"]) addEventListener(ev, slideCheck);
$("touch").addEventListener("pointerdown", e => { armed = true; if (e.target.closest(".tb")) buzz(8); });
$("touch").addEventListener("touchstart", e => e.preventDefault(), { passive: false });       // no zoom, no text picker
for (const ev of ["touchend", "touchcancel"]) addEventListener(ev, e => { if (!e.touches.length) { thumbs.clear(); slideDrift = false; wheelTo(null); syncKeys(); showThumbs(); } });   // no finger left: nothing may stay pressed
document.addEventListener("gesturestart", e => e.preventDefault());

// called by readInput() in drive.js for the player's car
let armed = false, quiet = false;
function phoneInput(inp) {
  if (!isTouch) return;
  if (!inp.s) { const k = steerNow(); inp.s = k === "wheel" ? wheel.s : k === "tilt" && !quiet ? tilt.s : 0; }
  if (slideDrift) inp.drift = true;
  if (phSet.auto && armed && !quiet && !inp.brk && !(state === "race" && me.finished)) inp.gas = 1;
}
on("boost", () => buzz(18)); on("crash", () => buzz([60, 40, 60]));
on("bump", d => buzz(Math.round(10 + 35*(d.power || 0)))); on("land", d => { if (d.impact > 9) buzz(Math.min(35, Math.round(d.impact*1.6))); });

// ---------- turn your phone, full screen ----------
// Portrait play works out of the box now (no forced blocking wall). Users can still rotate sideways anytime.
let turnSkip = phStore("rc_turn_skip") !== "0", phState = "menu", wasPlaying = false, noFull = false, myFull = false;
$("bTurnAnyway").onclick = () => { turnSkip = true; phStore("rc_turn_skip", "1"); phoneTick(); };
function goFull() {                                                     // Android and iPad only; an iPhone has no full screen for pages
  const d = document.documentElement; if (!isTouch || INSTALLED || noFull || document.fullscreenElement || !d.requestFullscreen) return;
  try { Promise.resolve(d.requestFullscreen({ navigationUI: "hide" })).then(() => { myFull = true; }).catch(() => {}); } catch {}
}
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && myFull) { myFull = false; if (state !== "menu") noFull = true; } });      // the player left full screen: don't force it again
addEventListener("pointerup", () => { if (state !== "menu") goFull(); });       // a race that a friend started: full screen comes with the first tap
let lastTiltCss = "";
function phoneTick() {
  if (document.hidden) return;
  const popOpen = ($("votePop") && !$("votePop").hidden) || ($("pitPop") && !$("pitPop").hidden) || $("lobbyBar")?.classList.contains("open");
  const open = PANELS.some(p => $(p)?.classList.contains("show")) || popOpen, racing = state === "countdown" || state === "race" && !me.finished;
  const turn = isTouch && racing && !open && !turnSkip && H > W && W <= 760;
  if (turn !== $("turn").classList.contains("on")) { $("turn").classList.toggle("on", turn); if (turn) $("turnNote").textContent = solo ? "Your race starts when you turn it." : "The race keeps going, so be quick!"; }
  if (turn && solo && state === "countdown") { goAt = performance.now() + 3200; lastCount = -1; $("lights").classList.remove("show"); }      // alone or against bots the start lights wait for you
  quiet = open || turn; document.body.classList.toggle("ph-panel", open && state !== "menu");      // the driving buttons hide behind an open page
  if ((state === "menu" || quiet) && (wheel.id != null || slideDrift || (typeof thumbs !== "undefined" && thumbs.size))) dropPhone();
  if (state !== phState) { phState = state; if (state === "countdown" || state === "free") { armed = state === "countdown"; centerTilt(); } }
  if ((state !== "menu") !== wasPlaying) { wasPlaying = !wasPlaying; if (wasPlaying) goFull(); else if (myFull && document.fullscreenElement) { myFull = false; screen.orientation?.unlock?.(); try { Promise.resolve(document.exitFullscreen()).catch(() => {}); } catch {} } }
  if (state !== "menu" && steerNow() === "tilt") { const v = tilt.s.toFixed(3); if (v !== lastTiltCss) { lastTiltCss = v; $("tT").style.setProperty("--s", v); } }
}
if (isTouch) setInterval(phoneTick, 60);

// ---------- settings ----------
function phSeg(id, opts, cur, pick) {
  const box = $(id); box.innerHTML = "";
  for (const [v, t, d] of opts) { const b = document.createElement("button"); b.type = "button"; b.className = v === cur ? "on" : ""; b.dataset.v = v; b.setAttribute("aria-pressed", v === cur); b.innerHTML = t + (d ? "<small>" + d + "</small>" : ""); b.onclick = () => pick(v); box.appendChild(b); }
}
const OFF_ON = [["0", "Off"], ["1", "On"]];
function renderPhone(msg) {
  phSeg("phSteer", [["buttons", "Buttons", "Left and right"], ["tilt", "Tilt", "Turn the phone"], ["wheel", "Wheel", "Slide your thumb"]], phSet.steer, setSteer);
  phSeg("phSize", [["0", "Normal"], ["1", "Big"]], phSet.big ? "1" : "0", v => { phSet.big = v === "1"; phStore("rc_btn_size", phSet.big ? "big" : "normal"); applyPhone(); renderPhone(); });
  phSeg("phAuto", OFF_ON, phSet.auto ? "1" : "0", v => { phSet.auto = v === "1"; phStore("rc_auto_gas", v); applyPhone(); renderPhone(); });
  if (navigator.vibrate) phSeg("phBuzz", OFF_ON, phSet.buzz ? "1" : "0", v => { phSet.buzz = v === "1"; phStore("rc_buzz", v); buzz(25); renderPhone(); });
  $("phBuzzRow").hidden = !navigator.vibrate; $("phSens").hidden = phSet.steer !== "tilt";
  $("phMsg").textContent = msg || (phSet.steer === "tilt" ? "Hold the phone how you like. That is straight when the race starts." : phSet.steer === "wheel" ? "Put your left thumb on the wheel and slide it." : "");
}
async function setSteer(v) {
  const was = phSet.steer; phSet.steer = v; if (v !== "tilt") stopTilt(); renderPhone(v === "tilt" && !tilt.seen ? "Checking the tilt sensor…" : "");
  if (v === "tilt" && !await askTilt()) {
    if (phSet.steer !== "tilt") return;                                // picked something else while we were waiting
    phSet.steer = was === "tilt" ? "buttons" : was; stopTilt(); phStore("rc_steer", phSet.steer); applyPhone();
    renderPhone(tilt.perm === "no" && isIOS ? "Tilt is not allowed. Close this page, open it again, and tap Allow." : "This device can't feel tilting, so tilt steering won't work here."); return;
  }
  if (phSet.steer !== v) return;
  phStore("rc_steer", v); centerTilt(); applyPhone(); renderPhone();
}
if (isTouch) {
  document.querySelector("#setup .sheet > section").insertAdjacentHTML("afterend", `<section id="phoneSec"><h3>Steering</h3><div class="seg" id="phSteer"></div>
    <div class="phr" id="phSens"><b>Tilt speed</b><span>Calm</span><input type="range" min="0" max="100" value="${phSet.sens}" aria-label="Tilt speed, from calm to fast"><span>Fast</span></div><p class="hint" id="phMsg" role="status"></p>
    <div class="phr2"><b>Button size</b><div class="seg" id="phSize"></div></div><div class="phr2"><b>Auto gas</b><div class="seg" id="phAuto"></div></div><div class="phr2" id="phBuzzRow"><b>Vibration</b><div class="seg" id="phBuzz"></div></div></section>`);
  const r = $("phSens").querySelector("input"); fillRange(r); r.oninput = () => { fillRange(r); phSet.sens = +r.value; phStore("rc_tilt_sens", r.value); };
  renderPhone();
}
applyPhone();
if (/[?&]touch=1/.test(location.search)) { document.body.classList.add("touch"); setInterval(() => { if (state !== "menu") $("touch")?.classList.add("show"); }, 250); }

// ---------- get the app ----------
function addPanel(id, label, html) {                                    // a panel like the others: closes with Esc and when a race starts
  document.body.insertAdjacentHTML("beforeend", `<div class="overlay panel" id="${id}" role="dialog" aria-modal="true" aria-label="${label}"><div class="sheet">${html}</div></div>`);
  PANELS.push(id);
  $(id).addEventListener("keydown", e => { if (e.key === "Escape") { if (!$(id)?.classList.contains("show")) return; if (id === "account" && document.body.classList.contains("must-login")) return; show(id, false); e.stopPropagation(); } else if (e.target.closest("button,input")) e.stopPropagation(); });
}
const SHARE = '<path d="M12 15V3.5M8 7l4-4 4 4M8.5 10.5H5.5v10h13v-10h-3"/>', PHONE = '<rect x="2" y="2" width="92" height="66" rx="9" class="f"/>';
addPanel("getApp", "Get the app", `<h2>Get the app</h2><p class="hint">Put RC Rush on your home screen. It opens full screen, like a real app.</p>
  <ol class="steps">
    <li><svg viewBox="0 0 96 70" aria-hidden="true">${PHONE}<path class="d" d="M12 14h40M12 24h58M12 34h48"/><path class="l" d="M2 47h92"/><g transform="translate(36 46)" class="h"><svg width="24" height="22" viewBox="0 0 24 24">${SHARE}</svg></g></svg><div><b>1. Tap Share</b><small>The square with an arrow. Can't see it? Tap the three dots first.</small></div></li>
    <li><svg viewBox="0 0 96 70" aria-hidden="true">${PHONE}<path class="d" d="M12 15h50M12 55h44"/><rect x="2" y="25" width="92" height="20" class="b"/><path class="k" d="M10 35h48M76 35h10M81 30v10"/></svg><div><b>2. Tap Add to Home Screen</b><small>Scroll down the list to find it. Then tap Add.</small></div></li>
    <li><svg viewBox="0 0 96 70" aria-hidden="true">${PHONE}<g class="q"><rect x="12" y="11" width="18" height="18" rx="4"/><rect x="39" y="11" width="18" height="18" rx="4"/><rect x="66" y="11" width="18" height="18" rx="4"/><rect x="12" y="38" width="18" height="18" rx="4"/></g><image href="assets/ui/apple-touch-icon.png" x="37" y="36" width="22" height="22"/></svg><div><b>3. Tap the RC Rush icon</b><small>It is on your home screen now.</small></div></li>
  </ol><p class="hint" id="appSaveNote">The app starts with a new save. Make a code first, then type it in the app. <button class="lnk" id="bAppSave" type="button">Move my save</button></p>
  <div class="acts"><button class="btn hot" id="bAppDone">Done</button></div>`);
$("bAppDone").onclick = () => show("getApp", false);
$("bAppSave").onclick = () => { show("getApp", false); if (typeof openMove === "function") openMove(); };
let installAsk = null;
document.querySelector("#menu .foot").insertAdjacentHTML("beforeend", '<button id="bGetApp" type="button" hidden><svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="M7 2.5h10v19H7zM12 6.5v7.500M9 11l3 3 3-3M10.500 18.500h3"/></svg><span>Get the app</span></button>');
const showGetApp = () => { $("bGetApp").hidden = INSTALLED || !(installAsk || isIOS); };
addEventListener("beforeinstallprompt", e => { e.preventDefault(); installAsk = e; showGetApp(); });
addEventListener("appinstalled", () => { installAsk = null; $("bGetApp").hidden = true; });
$("bGetApp").onclick = async () => {
  if (!installAsk) { show("getApp", true); return; }
  const ask = installAsk; installAsk = null; ask.prompt(); await ask.userChoice.catch(() => {}); showGetApp();       // a prompt works once; the browser sends a new one when it may be asked again
};
showGetApp();

// ---------- offline helper (sw.js) ----------
// Not with ?debug, so tests always talk to the real files and can block requests.
if ("serviceWorker" in navigator && !/[?&]debug/.test(location.search)) addEventListener("load", async () => {
  try {
    await navigator.serviceWorker.register("sw.js", { updateViaCache: "none" });
    const { active } = await navigator.serviceWorker.ready;
    // on the first visit the files came in before the helper was there: hand it the list, so the game opens offline next time
    setTimeout(() => { if (active) try { active.postMessage({ keep: [location.href.split(/[?#]/)[0], ...performance.getEntriesByType("resource").map(r => r.name)] }); } catch {} }, 4000);
  } catch {}
});
