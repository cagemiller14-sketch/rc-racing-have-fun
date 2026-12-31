"use strict";
// Minimap, race HUD, banners, start lights and race states.
const icon = n => '<svg class="ic" aria-hidden="true"><use href="#i-' + n + '"/></svg>';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
const safeColor = c => /^#[0-9a-f]{3,8}$/i.test(String(c || "")) ? c : "#ff6a1f";
const fmt = t => { if (t == null || !isFinite(t)) return "–"; const d = Math.round(t*10), m = Math.floor(d/600), s = (d - m*600)/10; return m + ":" + (s < 10 ? "0" : "") + s.toFixed(1); };
const ordinal = n => (["TH","ST","ND","RD"][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || "TH");
// write to the page only when a value really changed
const seenText = new Map();
function setText(id, v) { if (seenText.get(id) !== v) { seenText.set(id, v); $(id).textContent = v; } }

// ---------- minimap ----------
const mini = $("mini"), mctx = mini.getContext("2d");
let W = 0, H = 0, MW = 0, MH = 0;
let miniPath = null, miniTrack = null, miniS = 1, miniAt = 0, miniDpr = 1;
function sizeMini() {
  const box = W < 700 || H < 500 ? [128, 100] : [176, 150], big = W >= 1700 && H >= 900 ? 1.25 : 1;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const t of T) { x0 = Math.min(x0, t.x); x1 = Math.max(x1, t.x); y0 = Math.min(y0, t.y); y1 = Math.max(y1, t.y); }
  if (!T.length) { x0 = y0 = 0; x1 = WORLD.w; y1 = WORLD.h; }
  const s = miniS = Math.min(box[0]*big/Math.max(1, x1 - x0), box[1]*big/Math.max(1, y1 - y0)), pad = 10;
  MW = box[0]*big + pad*2; MH = box[1]*big + pad*2;
  miniDpr = Math.min(2, window.devicePixelRatio || 1);
  mini.width = MW*miniDpr; mini.height = MH*miniDpr; mini.style.width = MW + "px"; mini.style.height = MH + "px";
  mini.ox = MW - pad - x1*s; mini.oy = pad - y0*s;                  // tucked into the top right corner
  miniPath = new Path2D(); T.forEach((t, i) => { if (i % 2 === 0) miniPath[i ? "lineTo" : "moveTo"](mini.ox + t.x*s, mini.oy + t.y*s); }); miniPath.closePath();
  miniTrack = TRACK;
}
function resize() {
  W = innerWidth; H = innerHeight;
  renderer.setSize(W, H, false);
  camera.aspect = W/H; camera.updateProjectionMatrix();
  miniTrack = null; menuOffAt = -1e9;
  emit("resize", { w: W, h: H });
}
let menuOffAt = -1e9;
addEventListener("resize", resize); resize();
function drawMinimap() {
  const now = performance.now();
  if (state === "menu" || !T.length || now - miniAt < 30) return;
  miniAt = now; if (miniTrack !== TRACK) sizeMini();
  const c = mctx, s = miniS, X = x => mini.ox + x*s, Y = y => mini.oy + y*s;
  c.setTransform(miniDpr, 0, 0, miniDpr, 0, 0); c.clearRect(0, 0, MW, MH); c.lineJoin = "round";
  c.strokeStyle = "rgba(16,18,21,.85)"; c.lineWidth = 10; c.stroke(miniPath);
  c.strokeStyle = "#f5f3ef"; c.lineWidth = 4.5; c.stroke(miniPath);
  c.strokeStyle = "#ff6a1f"; c.lineWidth = 4.5; for (const f of FEAT) { const a = T[(f.i + 2) % N], b = T[(f.i + 12) % N]; c.beginPath(); c.moveTo(X(a.x), Y(a.y)); c.lineTo(X(b.x), Y(b.y)); c.stroke(); }
  const t0 = T[0], nx = -Math.sin(t0.a)*8, ny = Math.cos(t0.a)*8;
  c.strokeStyle = "#101215"; c.lineWidth = 5; c.beginPath(); c.moveTo(X(t0.x) - nx, Y(t0.y) - ny); c.lineTo(X(t0.x) + nx, Y(t0.y) + ny); c.stroke(); c.strokeStyle = "#fff"; c.lineWidth = 2; c.stroke();
  for (const o of others.values()) if (o.dx != null) { c.fillStyle = seeColor(o.color); c.strokeStyle = "#101215"; c.lineWidth = 2; c.beginPath(); c.arc(X(o.dx), Y(o.dy), 5, 0, 7); c.fill(); c.stroke(); }
  c.save(); c.translate(X(me.x), Y(me.y)); c.rotate(me.a); c.beginPath(); c.moveTo(11, 0); c.lineTo(-7, 7.5); c.lineTo(-3.5, 0); c.lineTo(-7, -7.5); c.closePath();
  c.strokeStyle = "#101215"; c.lineWidth = 5; c.stroke(); c.strokeStyle = "#fff"; c.lineWidth = 2; c.fillStyle = me.color; c.fill(); c.stroke(); c.restore();
}

// ---------- banners and start lights ----------
let best = 0;
let flashTimer = 0, finalLapTimer = 0, tipsTimer = 0, turnTimer = 0, resultsTimer = 0, flashAt = 0, flashKind = "";
function flash(txt, ms) {
  txt = String(txt);
  if (/^[123]$/.test(txt)) { lightsOn(+txt); return; }
  if (/^GO!?$/.test(txt)) { lightsOn(0); return; }
  if (/^WRONG WAY/.test(txt)) return;                                  // the warning strip below already says it
  if (txt === "FINAL LAP" && flashKind === "lap" && performance.now() - flashAt < 200) { clearTimeout(finalLapTimer); finalLapTimer = setTimeout(() => state === "race" && !me.finished && flash(txt, ms), 1100); return; }
  const b = $("big"), lap = /^(BEST )?LAP (\S+)\s*(\S*)$/.exec(txt);
  flashKind = lap ? "lap" : /CRASH|ROUGH/.test(txt) ? "bad" : /CLEAN|BIG AIR/.test(txt) ? "good" : /FINISH|FINAL|BOOST/.test(txt) ? "hot" : "info";
  if (lap && lap[1]) { flashKind = "lap"; b.className = "lap"; b.innerHTML = "Best lap <small class='dn'>" + esc(lap[2]) + "</small>"; }
  else { b.className = flashKind; if (lap) b.innerHTML = "Lap " + esc(lap[2]) + (lap[3] ? "<small class='" + (/^\+?-/.test(lap[3]) ? "dn" : "upp") + "'>" + esc(lap[3].replace("+-", "-")) + "</small>" : ""); else b.textContent = txt.replace(" – ", ", "); }
  void b.offsetWidth; b.classList.add("show"); flashAt = performance.now();
  clearTimeout(flashTimer); flashTimer = setTimeout(() => b.classList.remove("show"), Math.max(ms || 800, 700));
}
let lightsTimer = 0;
function lightsOn(n) {                                                 // 3, 2, 1 lights a lamp each, 0 = green
  const L = $("lights"); [...L.querySelectorAll("i")].forEach((d, i) => d.classList.toggle("on", n > 0 && i <= 3 - n));
  L.classList.toggle("go", n === 0); L.classList.add("show");
  clearTimeout(lightsTimer); lightsTimer = setTimeout(() => { L.classList.remove("show"); }, n === 0 ? 800 : 2500);
}

// ---------- HUD ----------
let finSeq = 0;
function racers() {
  const list = [{ id: myId, name: me.name, color: me.color, fin: me.finished, fo: me.finOrder || 0, time: me.time, score: progressScore(me.laps, me.idx, me.nextCp) }];
  for (const [id, o] of others) if (raceIds.includes(id)) list.push({ id, name: o.name, color: o.color, fin: !!o.fin, fo: o.finOrder || 0, time: o.time, score: o.prog ?? -1e9 });
  list.sort((a, b) => (a.fin && b.fin) ? ((a.fo || 999) - (b.fo || 999) || a.time - b.time) : a.fin ? -1 : b.fin ? 1 : b.score - a.score);
  return list;
}
let hudAt = 0, towerAt = 0, hudPos = 0, hudLaps = 0, hudLapStart = 0, hudBest = 0, myLaps = [];
const towerRows = new Map();
function resetHud() {
  hudAt = towerAt = 0; hudPos = 0; hudLaps = 0; hudLapStart = 0; hudBest = best; myLaps = [];
  setText("hLast", "–"); setText("hDelta", ""); $("hLast").className = ""; $("hDelta").className = ""; $("hTower").innerHTML = ""; towerRows.clear();
}
function hud() {
  const now = performance.now();
  if (me.laps > hudLaps) {                                             // a lap was just finished
    hudLaps = me.laps; const t = (lapStart - hudLapStart)/1000, d = hudBest ? t - hudBest : 0; myLaps.push(t);
    setText("hLast", fmt(t)); setText("hDelta", hudBest ? (d < 0 ? "-" : "+") + Math.abs(d).toFixed(2) : ""); $("hDelta").className = d <= 0 ? "dn" : "upp"; $("hLast").className = d <= 0 ? "dn" : "";
    hudBest = best; hudAt = 0;
  }
  if (now - hudAt < 60) return; hudAt = now; hudLapStart = lapStart;
  setText("hLap", Math.min(LAPS, me.laps + 1) + "/" + LAPS); $("hLap").classList.toggle("final", me.laps === LAPS - 1);
  setText("hTime", fmt(state === "race" ? (me.finished ? me.time : (now - raceStart)/1000) : 0));
  setText("hBest", best ? fmt(best) : "–");
  if (now - towerAt < 200) return; towerAt = now;
  const r = racers(), pos = r.findIndex(p => p.id === myId) + 1;
  setText("hPos", String(pos)); setText("hOrd", ordinal(pos)); setText("hOf", "/" + r.length);
  if (hudPos && pos !== hudPos && state === "race") { const c = $("hPos").parentElement.classList; c.remove("up"); if (pos < hudPos) { void $("hPos").offsetWidth; c.add("up"); emit("ui", { kind: "overtake" }); } }
  hudPos = pos;
  if (r.length < 2) { if (towerRows.size) { $("hTower").innerHTML = ""; towerRows.clear(); } return; }
  const rowH = isTouch && H < 500 ? 25 : 31, max = H < 500 ? 5 : 8;
  r.forEach((p, i) => {
    let e = towerRows.get(p.id);
    if (!e) { const d = document.createElement("div"); d.className = "rw" + (p.id === myId ? " me" : ""); d.innerHTML = "<em></em><u></u><span></span><s></s>"; $("hTower").appendChild(d); const [n, u, s, g] = d.children; e = { d, n, u, s, g, v: {} }; towerRows.set(p.id, e); }
    const put = (k, v, f) => { if (e.v[k] !== v) { e.v[k] = v; f(v); } };
    put("y", i, v => { e.d.style.transform = "translateY(" + v*rowH + "px)"; e.n.textContent = v + 1; });
    put("nm", p.name || "You", v => e.s.textContent = v); put("c", p.color, v => e.u.style.background = seeColor(v));
    put("hide", i >= max && p.id !== myId, v => e.d.hidden = v);
    const gap = p.fin ? fmt(p.time) : i === 0 || p.score < -1e8 || r[0].fin ? "" : "+" + Math.max(0, (r[0].score - p.score)*LEN/N/100).toFixed(1) + " m";     // real metres: the cars are 1/10 scale
    put("g", gap, v => e.g.textContent = v);
  });
  for (const [id, e] of towerRows) if (!r.some(p => p.id === id)) { e.d.remove(); towerRows.delete(id); }
}

// ---------- every frame: speedometer, boost meter, warnings, sound ----------
let gSpd = -1, gChg = -1, gMode = "", warnT = 0, offT = 0, warnNow = "", uiLast = 0, audioCalledAt = -1e9;
function setWarn(k) {
  if (k === warnNow) return; warnNow = k; const w = $("warn");
  if (k) { w.className = k === "wrong" ? "" : "soft"; w.innerHTML = k === "wrong" ? icon("uturn") + "Wrong way" : icon("reset") + (isTouch ? "Off track? Tap reset" : "Off track? Press R"); void w.offsetWidth; }
  w.classList.toggle("show", !!k);
}
function uiLoop(now) {
  const dt = Math.max(0, Math.min(0.05, (now - uiLast)/1000)); uiLast = now;
  if (typeof updateAudio === "function" && now - audioCalledAt > 400) audioFrame(dt);      // main.js normally calls updateAudio
  if (state === "menu") { if (warnNow) setWarn(""); return; }
  const mph = Math.round(Math.abs(me.speed || 0)/PH.maxF*35);
  if (mph !== gSpd) { gSpd = mph; $("spd").textContent = mph; $("gFill").style.strokeDasharray = Math.min(100, mph/(TIRE.zip > 1 ? 54*TIRE.zip : 42)*100).toFixed(1) + " 200"; }
  if (gChg !== 0) { gChg = 0; $("gCharge").style.strokeDasharray = "0 200"; }
  if (gMode !== "") { gMode = ""; const s = $("speedo").classList; for (const c of ["bst", "c1", "c2"]) s.toggle(c, false); $("gLabel").textContent = ""; }
  // warnings
  const racing = state === "race" && !me.finished, vel = Math.hypot(me.vx, me.vy), t = T[me.idx];
  const back = racing && t && vel > 90 && (me.vx*Math.cos(t.a) + me.vy*Math.sin(t.a))/vel < -0.4 && Math.cos(me.a - t.a) < 0.2;
  warnT = back ? warnT + dt : 0; offT = racing && me.off && !me.air && vel < 160 ? offT + dt : 0;
  setWarn(warnT > 0.7 ? "wrong" : offT > 2 ? "off" : "");
}

// ---------- loading screen ----------
let isReady = false;
function gameReady() { if (isReady) return; isReady = true; $("loading").classList.add("done"); document.body.classList.add("ready"); }     // main.js may call this; otherwise it happens by itself
(function waitReady() {
  if (isReady) return;
  if (renderer.info.render.frame < 3) { setTimeout(waitReady, 80); return; }
  Promise.race([Promise.all([...photoCache.values(), document.fonts ? document.fonts.ready : 0]), new Promise(r => setTimeout(r, 4000))]).then(() => setTimeout(gameReady, 120));
})();
setTimeout(gameReady, 8000);

// ---------- states ----------
let state = "menu";
let solo = false, raceIds = [], raceStart = 0, lapStart = 0, goAt = 0, lastCount = -1;
let channel = null, sb = null, roomCode = "", joinedAt = 0, members = [];
const PANELS = ["lobby", "botMenu", "setup", "board", "help", "results"];
let panelFrom = null;
function show(id, on) {
  if (id === "account" && !on && document.body.classList.contains("must-login")) return;      // nobody plays without an account: the log in page stays (js/account.js)
  const el = $(id); if (!el) return;
  const was = el.classList.contains("show"); on = !!on; el.classList.toggle("show", on);
  if (was === on || !(PANELS.includes(id) || id === "menu")) return;
  const open = PANELS.filter(p => $(p)?.classList.contains("show")); menuOffAt = -1e9;
  const col = document.querySelector("#menu .col"); col.inert = open.length > 0; $("menu").classList.toggle("side", open.length > 0);
  if (PANELS.includes(id)) {                                            // move the keyboard into the panel, and back again when it closes
    if (on) { if (!open.some(p => p !== id)) panelFrom = document.activeElement; const sh = el.querySelector(".sheet"); if (sh) sh.scrollTop = 0; const f = el.querySelector(id === "botMenu" ? ".levels .mode:not(:disabled)" : ".btn.hot"); setTimeout(() => { if (f && f.offsetParent && el.classList.contains("show")) f.focus({ preventScroll: true }); }, 30); }
    else if (!open.length) { if (panelFrom && panelFrom.offsetParent && $("menu").classList.contains("show")) panelFrom.focus({ preventScroll: true }); else if (document.activeElement) document.activeElement.blur(); }
  } else if (!on && document.activeElement) document.activeElement.blur();
}
// Restart is only for Practice: alone, no bots, not a Career, drag or drift event, not online
const practicing = () => solo && !botLevel && !Career.ev && (state === "countdown" || state === "race");
function setPlayingUI(on) { show("bRestart", on && practicing()); show("hud", on); show("topbtns", on); show("touch", on && isTouch); show("speedo", on); document.body.classList.toggle("playing", on); if (!on) { clearTimeout(flashTimer); clearTimeout(lightsTimer); clearTimeout(finalLapTimer); clearTimeout(tipsTimer); clearTimeout(turnTimer); clearTimeout(resultsTimer); setWarn(""); warnT = offT = 0; $("tips").classList.remove("show"); $("lights").classList.remove("show"); $("big").classList.remove("show"); $("turn").classList.remove("show", "on"); } }

function startCountdown(ids, rid) {
  clearTimeout(flashTimer); clearTimeout(lightsTimer); clearTimeout(finalLapTimer); clearTimeout(tipsTimer); clearTimeout(turnTimer); clearTimeout(resultsTimer); setWarn(""); warnT = offT = 0;
  raceId = rid || ""; raceBegan = performance.now(); firstFin = 0; finSeq = 0; me.finOrder = 0; autoLeft = -1; autoPhase = ""; nextTrack = -1; nextWx = ""; voteDismissed = false; pitDismissed = false; lastOnlinePay = null;
  if (!solo) for (const id of [...others.keys()]) if (!members.some(m => m.id === id) && !others.get(id).bot) others.delete(id);
  if (typeof closeVoteUI === "function") closeVoteUI();
  if (typeof closePitStop === "function") closePitStop();
  if (typeof Prize3 !== "undefined" && $("lbCar3")) Prize3.hide($("lbCar3"));
  raceIds = ids.slice(); const slot = Math.max(0, raceIds.indexOf(myId));
  for (const id of raceIds) { const o = others.get(id); if (o) { o.fin = false; o.finOrder = 0; o.time = 0; o.prog = -1e9; } }
  raceIds.forEach((id, k) => { const o = others.get(id); if (o && o.bot) initBot(o, k); }); Levels.tune();
  placeCar(slot); camH = me.a; camPos.set(0, 0, 0);
  for (const p of PANELS) show(p, false); show("menu", false); show("lobbyBar", false); $("lobbyBar").classList.remove("open"); if ($("lbDrop")) $("lbDrop").hidden = true; if ($("lbToggle")) $("lbToggle").setAttribute("aria-expanded", "false");
  if (!Career.ev) LAPS = TRACK.kind === "drag" ? 1 : Crawl.on ? (roomLaps > 0 ? Math.min(roomLaps, 3) : 1) : roomLaps > 0 ? roomLaps : THEMES[TRACK.theme].paved && !TRACK.kind ? 5 : 3;      // voted/host lap pick, or track default
  state = "countdown"; goAt = performance.now() + 3200; lastCount = -1; setPlayingUI(true); resetHud(); resultsSig = "";
  if (!isTouch) { const n = +(lsGet("rc_tips") || 0); if (n < 6) { lsSet("rc_tips", n + 1); $("tips").classList.add("show"); tipsTimer = setTimeout(() => $("tips").classList.remove("show"), 7000); } }
  else if (H > W) { $("turn").classList.add("show"); turnTimer = setTimeout(() => $("turn").classList.remove("show"), 3600); }
}
const ONLINE_PAY = [1500, 1000, 700, 450, 300];
const paidRaceIds = new Set(); let lastOnlinePay = null;
function finishRace() {
  if (me.finished) return;
  me.finished = true; me.finOrder = ++finSeq; me.time = (performance.now() - raceStart)/1000; firstFin = firstFin || performance.now();
  const pos = racers().findIndex(p => p.id === myId) + 1;
  emit("finish", { pos, of: raceIds.length });
  const isDrag = TRACK && TRACK.kind === "drag", minPayT = isDrag ? 1.5 : 5;
  const canPay = !solo && !(typeof Career !== "undefined" && Career.ev) && raceIds.length >= 2 && raceId && !paidRaceIds.has(raceId) && me.time >= minPayT && (isPublic || me.time >= 20) && typeof Career !== "undefined";
  if (canPay) {
    paidRaceIds.add(raceId); if (paidRaceIds.size > 50) paidRaceIds.delete(paidRaceIds.values().next().value);
    const baseAmt = ONLINE_PAY[Math.min(Math.max(0, pos - 1), ONLINE_PAY.length - 1)] || 300;
    const amt = isDrag ? Math.round(baseAmt * 0.35 / 10) * 10 : baseAmt;
    Career.earn(amt);
    if (typeof Account !== "undefined" && Account.sync) Account.sync();
    lastOnlinePay = { raceId, place: pos, amt };
    flash("FINISH! +" + money(amt), 1800);
  } else {
    flash("FINISH!", 1300);
  }
  send("fin", { time: me.time, r: raceId });
  clearTimeout(resultsTimer); resultsTimer = setTimeout(showResults, 1200);
}
let resultsSig = "";
function showResults() {
  if (!me.finished || state !== "race") return;      // already driving around, or left
  if (typeof Career !== "undefined" && Career.ev) { if (typeof eventDone === "function") eventDone(); else Career.finish(); return; }
  const r = racers(), pos = r.findIndex(p => p.id === myId), alone = solo && !botLevel;
  const sig = r.map(p => p.id + p.name + p.time + p.fin).join() + isHost() + isPublic + autoPhase, open = $("results").classList.contains("show");
  if (sig !== resultsSig || !open) {
    resultsSig = sig;
    $("rTitle").textContent = alone ? "Finished!" : pos === 0 ? "You win!" : (pos + 1) + ordinal(pos + 1).toLowerCase() + " place"; $("rTitle").className = pos === 0 && !alone ? "win" : "";
    const rp = $("rPay");
    if (rp) {
      if (lastOnlinePay && lastOnlinePay.raceId === raceId) {
        const pl = lastOnlinePay.place;
        rp.innerHTML = `<span>${pl === 1 ? "🏆 1st Place" : pl + ordinal(pl).toLowerCase() + " Place"} Online Prize</span><b>+${money(lastOnlinePay.amt)}</b>`;
        rp.hidden = false;
      } else { rp.hidden = true; rp.innerHTML = ""; }
    }
    $("rTable").innerHTML = r.map((p, i) => `<tr class="${i === 0 && !alone ? "first " : ""}${p.id === myId ? "me" : ""}"><td class="p">${i + 1}</td><td class="n"><i style="background:${safeColor(p.color)}"></i>${esc(p.name)}</td><td class="t">${p.fin ? fmt(p.time) : "Racing"}</td><td class="g">${p.fin && i > 0 && r[0].fin && p.time > r[0].time ? "+" + (p.time - r[0].time).toFixed(1) : ""}</td></tr>`).join("");
    const bl = Math.min(...myLaps); $("rLaps").innerHTML = myLaps.map((t, i) => `<span class="${t === bl ? "best" : ""}">Lap ${i + 1}<b>${fmt(t)}</b></span>`).join("") + (best ? `<span>Your record<b>${fmt(best)}</b></span>` : "");
    const btns = $("rBtns"); btns.innerHTML = "";
    const add = (cls, txt, fn) => { const b = document.createElement("button"); b.className = "btn " + cls; b.textContent = txt; b.onclick = fn; btns.appendChild(b); };
    if (solo || (isHost() && !isPublic)) add("hot", "Race again", () => { if (state !== "race") return; hostStart(); });
    if (isPublic && (autoPhase === "vote" || autoPhase === "pit")) add("hot", autoPhase === "vote" ? "Vote next track & weather" : "Pick car for next race", () => { show("results", false); toFree(); if (autoPhase === "vote" && typeof openVoteUI === "function") openVoteUI(); else if (typeof openPitStop === "function") openPitStop(); });
    if (!solo && !isPublic) add("", "Track · Laps · Car", () => { show("results", false); toFree(); if (typeof toggleLobbyDrop === "function") toggleLobbyDrop(true, "room"); });
    add("", "Drive around", () => { show("results", false); toFree(); });
    add(solo || isPublic ? "" : "quiet", "Main menu", () => leaveAll());
    if (open) { const b = btns.querySelector(".hot"); if (b) b.focus({ preventScroll: true }); }
  }
  $("rHint").textContent = isPublic ? publicText() : solo ? "" : isHost() ? "You are the host. Press Race again when everyone is ready." : "Waiting for the host to start the next race.";
  setWarn(""); show("results", true);
}
function toFree() { state = "free"; raceIds = []; setPlayingUI(true); show("hud", false); show("lobbyBar", true); followHostTrack(); updateLobby(); }
