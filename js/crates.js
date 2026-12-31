"use strict";
// Crates on the main menu. You win keys in career races and every crate needs its own key. A key opens the crate and spins its prize wheel.
// Prizes and chances: CRATES, Career.prizes and Career.openCrate in js/career.js. The prize is saved before the wheel starts, so closing the page never loses it.
// Pictures in assets/ui: crate-*.webp (12 of each crate opening, 4 in a row), wheel-*.webp (metal ring and hub), wheel-pin.webp, and the prize cars dbug.webp, wedge.webp, rboss.webp, fang.webp and phantom.webp.
const Crates = (() => {
  const IDS = Object.keys(CRATES), FR = 12, FW = 354, FH = 378, TAU = Math.PI*2, N = 720, img = {};
  const GOAL = `<div class="cb-goal"><span></span><b></b><i><u></u></i></div>`;
  const card = k => `<section class="cb ${k}" id="cb-${k}"><canvas width="${FW}" height="${FH}" aria-hidden="true"></canvas><div class="cb-t"><h3>${CRATES[k].name}</h3><p class="cb-in"></p><div class="cb-key"><img src="assets/ui/key-${k}.webp" alt="" width="48" height="40"><span><b></b><small></small><i><u></u></i></span></div>${GOAL}<button type="button" class="btn" data-c="${k}">Look inside</button></div></section>`;
  document.body.insertAdjacentHTML("beforeend", `<div class="overlay panel" id="crates" role="dialog" aria-modal="true" aria-label="Crates"><div class="sheet"><h2>Crates</h2><p class="hint" id="cbSay">Win career races to get keys, or buy them in the Shop. Every crate has its own key.</p>
    <div class="cb-row">${IDS.map(card).join("")}</div>
    <div class="cw" id="cw"><div class="cw-pic"><canvas id="cwWheel" width="${N}" height="${N}" aria-hidden="true"></canvas><canvas id="cwShow" aria-hidden="true"></canvas></div><div class="cw-t"><div class="cw-top"><canvas id="cwCover" aria-hidden="true"></canvas><canvas id="cwBox" width="${FW}" height="${FH}" aria-hidden="true"></canvas><div class="cw-say" id="cwSay" aria-live="polite"></div></div><p class="hint" id="cwScaleNote" style="margin:0;font-size:12px">Wheel slices are not to scale — exact chances shown below.</p><ul class="cw-list" id="cwList" aria-label="Chances"></ul><div class="cb-key"><img id="cwKey" alt="" width="48" height="40"><span><b></b><small></small></span></div>${GOAL}<div class="cw-btns"><button type="button" class="btn hot" id="cwGo"></button><button type="button" class="btn" id="cwAll"></button><button type="button" class="btn" id="cwUse"></button></div></div></div>
    <div class="acts"><button type="button" class="btn quiet" id="cbBack">${icon("back")}Back</button></div></div></div>`);
  PANELS.push("crates"); const el = $("crates"), btn = $("bCrates"), calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  let cur = null, won = null, haul = null, all = [], cut = [], rot = 0, spinning = false, raf = 0, boxRaf = 0, hold = 0, late = 0, face = null, kick = 0;
  function pic(name, then) { let q = img[name]; if (!q) { q = img[name] = new Image(); q.src = "assets/ui/" + name + ".webp"; } if (q.complete && q.naturalWidth) return q; q.addEventListener("load", then, { once: true }); return null; }
  function crate(cv, k, n) { const q = pic("crate-" + k, () => { if (cv.id !== "cwBox" || cur === k) crate(cv, k, +cv.dataset.n); }), cx = cv.getContext("2d"); cv.dataset.n = n; cx.clearRect(0, 0, FW, FH); if (q) cx.drawImage(q, n % 4*FW, (n >> 2)*FH, FW, FH, 0, 0, FW, FH); }
  function swing(k) { cancelAnimationFrame(boxRaf); const cv = $("cwBox"); if (calm()) return crate(cv, k, FR - 1); const t0 = performance.now(), go = now => { if (!el.classList.contains("show")) return; const n = Math.min(FR - 1, Math.max(0, (now - t0)/62 | 0)); if (n !== +cv.dataset.n) crate(cv, k, n); if (n < FR - 1) boxRaf = requestAnimationFrame(go); }; boxRaf = requestAnimationFrame(go); }

  // ---------- words ----------
  const LOOK = { stripe: ["", "Twin stripes", "Checkers", "Lightning stripes", "Center stripe", "USA stripes", "Cyber stripes"], body: ["", "Satin finish", "Metallic finish", "Carbon finish", "Chrome finish", "Pearlescent finish"], wing: ["", "Sport wing", "Big wing"] };
  const thing = g => g.t === "cash" ? money(g.pay) : g.t === "key" ? "Bonus " + CRATES[g.key].key : g.t === "car" ? carById(g.id).name : g.t === "wheel" ? LOOKS.wheels.lv[g.wheel] + " wheels" : g.t === "paint" ? CRATE_PAINT[g.paint].name + " paint" : g.t === "look" ? (LOOK[g.look] && LOOK[g.look][g.i]) || (LOOKS[g.look] && LOOKS[g.look].lv[g.i]) || "New style" : g.t === "tire" ? TIRE_TYPES[g.tire].name + (/King$/.test(TIRE_TYPES[g.tire].name) ? " tires" : "") : g.t === "springs" ? SPRINGS[g.springs].name : g.ups.length > 1 ? g.ups.length + " free upgrades" : "Free upgrade";
  const slice = g => g.t === "cash" ? money(g.pay) : ({ key: "Key", car: "Car", wheel: "Wheels", paint: "Paint", look: "Style", tire: "Tires", springs: "Springs" })[g.t] || (g.ups.length > 1 ? g.ups.length + " upgrades" : "Upgrade");
  const odds = p => +(p/10).toFixed(1) + "%";
  const about = g => g.t === "cash" ? "" : g.t === "key" ? "You can spin again." : g.t === "car" ? "It's yours! It's in your garage." : g.t === "wheel" ? "They fit all your cars." : g.t === "paint" ? "It works on all your cars." : g.ups ? g.ups.map(u => partById(u).name).join(", ") + " on your " + carById(g.car).name : "For your " + carById(g.car).name;

  // ---------- the wheel ----------
  const COL = { street: ["#20262f", "#39424f"], pro: ["#122a55", "#1c4a9c"], champ: ["#17181c", "#54400f"], elite: ["#1a1026", "#4a1d86"], legend: ["#1b0a0c", "#8a0f1a"] };
  function build() {      // slices: a likely prize gets a bigger slice, the real chances are in the list
    const w = all.map(g => Math.max(3.2, Math.sqrt(g.p))), sum = w.reduce((a, b) => a + b); let a = 0; cut = w.map(x => { const r = [a, a + x/sum*TAU]; a = r[1]; return r; });
    face = document.createElement("canvas"); face.width = face.height = N; const c = face.getContext("2d"), R = N*0.418; c.translate(N/2, N/2);
    cut.forEach(([p, q], i) => {
      const g = all[i], car = g.t === "car", rare = !car && g.t !== "cash"; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R, p, q); c.closePath(); c.fillStyle = car ? "#ff5a14" : rare ? "#d9dde3" : COL[cur][i/2 & 1]; c.fill(); c.strokeStyle = "rgba(0,0,0,.6)"; c.lineWidth = 3; c.stroke();
      const t = slice(g).toUpperCase(), room = (q - p)*R*0.62; let f = Math.min(g.t === "cash" ? 58 : 46, room*0.9); c.save(); c.rotate((p + q)/2); c.textAlign = "right"; c.textBaseline = "middle"; c.font = `italic 900 ${f}px "Sofia Sans Extra Condensed","Arial Narrow",Impact,sans-serif`; const wide = c.measureText(t).width; if (wide > R*0.6) { f *= R*0.6/wide; c.font = c.font.replace(/[\d.]+px/, f + "px"); }
      c.fillStyle = car ? "#fff" : rare ? "#14181f" : "#ffd038"; c.fillText(t, R - 26, 2); c.restore();
    });
    for (const [p] of cut) { const x = Math.cos(p)*(R - 9), y = Math.sin(p)*(R - 9); c.beginPath(); c.arc(x, y, 7, 0, TAU); c.fillStyle = "#c9ced6"; c.fill(); c.lineWidth = 2; c.strokeStyle = "rgba(0,0,0,.65)"; c.stroke(); }
  }
  function drawWheel() {
    const c = $("cwWheel").getContext("2d"), k = cur; if (!k || !face) return; const again = () => { if (cur === k && !spinning) drawWheel(); }, ring = pic("wheel-" + k, again), pin = pic("wheel-pin", again), R = N*0.418; c.clearRect(0, 0, N, N); c.save(); c.translate(N/2, N/2); c.rotate(rot); c.drawImage(face, -N/2, -N/2); c.restore();
    const s = c.createRadialGradient(N/2, N/2, R*0.3, N/2, N/2, R); s.addColorStop(0, "rgba(0,0,0,.45)"); s.addColorStop(0.18, "rgba(0,0,0,0)"); s.addColorStop(0.86, "rgba(0,0,0,0)"); s.addColorStop(1, "rgba(0,0,0,.6)"); c.fillStyle = s; c.beginPath(); c.arc(N/2, N/2, R, 0, TAU); c.fill();
    const l = c.createLinearGradient(N*0.2, N*0.1, N*0.8, N*0.9); l.addColorStop(0, "rgba(255,255,255,.13)"); l.addColorStop(0.5, "rgba(255,255,255,0)"); l.addColorStop(1, "rgba(0,0,0,.25)"); c.fillStyle = l; c.fill();
    if (ring) c.drawImage(ring, 0, 0, N, N); if (pin) { c.save(); c.translate(N/2, 27); c.rotate(-kick); c.drawImage(pin, -36, -27); c.restore(); }
  }
  const under = () => { const a = ((-Math.PI/2 - rot) % TAU + TAU) % TAU; return Math.max(0, cut.findIndex(([p, q]) => a >= p && a < q)); };      // the slice below the pointer
  function spin(g) {
    const [p, q] = cut[g.at], a = p + (q - p)*(0.15 + Math.random()*0.7), from = rot % TAU, to = from + TAU*6 + (((-Math.PI/2 - a - from) % TAU) + TAU) % TAU, T = 5200, wait = 650; let last = under(), t0 = 0;
    spinning = true; el.querySelector(".sheet").scrollTop = 0; if (calm()) { rot = to; return done(g); }
    const go = now => {
      if (!el.classList.contains("show")) { cards(); return; }
      if (!t0) t0 = now + wait; const t = Math.max(0, Math.min(1, (now - t0)/T)); rot = from + (to - from)*(1 - Math.pow(1 - t, 3.4)); const n = under(); kick *= 0.8;
      if (n !== last) { last = n; kick = 0.3; tone(1500, 900, 0.025, 0.07, "triangle"); } drawWheel(); if (t < 1) raf = requestAnimationFrame(go); else { kick = 0; done(g); }
    };
    raf = requestAnimationFrame(go);
  }
  function done(g) {
    spinning = false; won = g; hold = performance.now() + 700; drawWheel(); drawView(); late = setTimeout(() => { if (won === g && !spinning && Prize3.reveal()) { $("cw").classList.add("show3d"); if (g.t === "car" && cur === "legend") hiss(500, 1800, 0.9, 0.14, 0.7, 1, "bandpass", 0.4); } }, calm() ? 0 : 900); const big = g.t === "car", ns = big ? [523.3, 659.3, 784, 1046.5, 1318.5, 1568] : g.t === "cash" ? [659.3, 784, 1046.5] : [523.3, 659.3, 784, 1046.5];
    clack(0.8, 0); ns.forEach((f, i) => bell(f, 0.1 + i*0.1, big ? 0.9 : 0.5, 0.11)); el.querySelector(".sheet").scrollTop = 0; if ($("cwGo").disabled) $("cbBack").focus({ preventScroll: true });
  }

  // ---------- pages ----------
  function drawBtn() { const n = IDS.reduce((a, k) => a + Career.crateKeys(k), 0), t = n ? n + (n === 1 ? " key to use" : " keys to use") : "Win races to get keys"; btn.classList.toggle("ready", n > 0); if ($("cbBtnT").textContent !== t) $("cbBtnT").textContent = t; }
  function drawKey(box, k) { const Q = CRATES[k], n = Career.crateKeys(k), w = Career.s.crate.w % Q.wins, left = Q.wins - w; box.querySelector(".cb-key b").textContent = n ? n + " " + Q.key + (n > 1 ? "s" : "") : "No " + Q.key; box.querySelector(".cb-key small").textContent = left + (left === 1 ? " more win" : " more wins") + " for " + (n ? "another" : "a key"); box.classList.toggle("ready", n > 0); drawGoal(box, k); return w/Q.wins; }
  const gift = G => G.key ? "1 " + CRATES[G.key].key : money(G.pay);
  function drawGoal(box, k) {      // how many you opened, and what the next round number gives. While the wheel spins the bonus stays a surprise
    const G = CRATES[k].goal, n = Career.s.crate.n[k], b = box.querySelector(".cb-goal"); b.querySelector("span").textContent = "Opened: " + n.toLocaleString("en-US"); b.querySelector("b").textContent = "At " + G.n + ": " + gift(G).replace(/^1 /, ""); b.querySelector("u").style.transform = "scaleX(" + n % G.n/G.n + ")";
  }
  function drawCards() { for (const k of IDS) { const box = $("cb-" + k), P = Career.prizes(k), top = Math.max(...P.filter(g => g.t === "cash").map(g => g.pay)), car = P.find(g => g.t === "car"), b = box.querySelector("button"); box.querySelector(".cb-key u").style.transform = "scaleX(" + drawKey(box, k) + ")"; box.querySelector(".cb-in").innerHTML = `<em>Mystery prize</em><b>Up to ${money(top)}</b>` + (car ? `<span>or a ${esc(carById(car.id).name)}</span><small>Car chance: ${odds(car.p)}</small>` : carIn(k) ? "" : `<span>or ${rims(k)}</span>`); b.classList.toggle("hot", Career.crateKeys(k) > 0); crate(box.querySelector("canvas"), k, 0); } drawBtn(); }
  const carIn = k => CRATES[k].spin.some(q => q[0] === "car") ? CRATES[k].car || CRATE_CAR : "",
    rims = k => LOOKS.wheels.lv[CRATES[k].wheel] + " wheels", under3 = () => { const id = carIn(cur); if (!id) return "You could win " + rims(cur) + "."; const n = carById(id).name; return Career.has(id) ? "You already have the " + n + "." : cur === "legend" ? "What is under the cover?" : "You could win the " + n + "."; };
  function stage(k) { clearTimeout(late); $("cw").classList.remove("show3d"); Prize3.stage(k, carIn(k)); }
  function drawView() {
    const k = cur, n = Career.crateKeys(k), g = won, V = $("cw"); drawKey(V, k); V.classList.toggle("won", !!g && !spinning); V.classList.toggle("bigwin", !!g && g.t === "car" && !spinning); $("cwKey").src = "assets/ui/key-" + k + ".webp";
    $("cwSay").innerHTML = spinning ? `<em>Good luck!</em><b>Spinning...</b>` : g ? `<em>You got</em>${g.t === "car" && !Prize3.ok ? `<img src="assets/ui/${g.id}.webp" alt="" width="640" height="300">` : ""}<b>${esc(thing(g))}</b><span>${esc(about(g))}</span>${g.bonus ? `<strong>${Career.s.crate.n[k]} opened! Bonus: ${gift(g.bonus)}</strong>` : ""}` : `<em>${CRATES[k].name}</em><b>What will you get?</b><span>${esc(under3())}</span>`;
    $("cwList").innerHTML = all.map((x, i) => `<li class="p-${x.t}${g && !spinning && g.at === i ? " on" : ""}"><span>${esc(thing(x))}</span><b>${odds(x.p)}</b></li>`).join("");
    const A = $("cwAll"); A.hidden = spinning || n < 2; A.textContent = "Open all " + n.toLocaleString("en-US");
    if (haul && !spinning) { const best = g.t === "cash" ? money(haul.cash) : thing(g); $("cwSay").innerHTML = `<em>You opened ${haul.n.toLocaleString("en-US")} crates! ${g.t === "cash" ? "You got" : "Best prize"}</em><b>${esc(best)}</b><span>${esc(about(g))}</span>`; $("cwList").innerHTML = haul.rows.map(([a, b, t]) => `<li class="p-${t}"><span>${esc(a)}</span><b>${esc(b)}</b></li>`).join(""); }
    $("cwList").setAttribute("aria-label", haul && !spinning ? "What you got" : "Chances");
    const go = $("cwGo"), use = $("cwUse"); go.disabled = spinning || !n; go.classList.toggle("hot", !go.disabled); go.textContent = spinning ? "Spinning" : !n ? "Needs a key" : g ? "Spin again" : "Use key";
    const u = !spinning && g ? g.t === "wheel" ? "Put them on" : g.t === "paint" ? "Put it on" : g.t === "car" ? "Drive it" : "" : ""; use.hidden = !u; use.textContent = u; use.parentNode.classList.toggle("three", !!u && !A.hidden);
  }
  function view(k) { cur = k; won = haul = null; rot = -0.35; kick = 0; all = Career.prizes(k); build(); el.classList.add("spin"); $("cw").className = "cw " + k; stage(k); crate($("cwBox"), k, 0); drawWheel(); drawView(); $("cwGo").disabled ? $("cbBack").focus({ preventScroll: true }) : $("cwGo").focus({ preventScroll: true }); if (document.fonts && document.fonts.load) document.fonts.load('italic 900 40px "Sofia Sans Extra Condensed"').then(() => { if (cur === k && !spinning) { build(); drawWheel(); } }).catch(() => {}); }
  function cards() { const k = cur; cancelAnimationFrame(raf); cancelAnimationFrame(boxRaf); clearTimeout(late); Prize3.stop(); spinning = false; won = cur = haul = null; el.classList.remove("spin"); drawCards(); if (k && el.classList.contains("show")) $("cb-" + k).querySelector("button").focus({ preventScroll: true }); }
  function open() { initAudio(); cards(); pic("wheel-pin", () => {}); show("crates", true); const b = el.querySelector("button[data-c]") || $("cbBack"); if (b) b.focus({ preventScroll: true }); }
  function close() { show("crates", false); cards(); if (btn.offsetParent) btn.focus({ preventScroll: true }); }
  const back = () => cur ? cards() : close();
  // all prizes of one go in one list: the same things together, the money added up
  function sum(k, got) {
    let cash = 0, keys = {}; const m = new Map(); for (const g of got) { if (g.t === "cash") cash += g.pay; else if (g.t === "key") keys[g.key] = (keys[g.key] || 0) + 1; else { const t = g.ups ? "Free upgrades" : g.t === "look" ? "New styles" : thing(g), o = m.get(t) || [0, g.t]; o[0] += g.ups ? g.ups.length : 1; m.set(t, o); } if (g.bonus) { cash += g.bonus.pay || 0; if (g.bonus.key) keys[g.bonus.key] = (keys[g.bonus.key] || 0) + 1; } }
    const rows = [...m].sort((a, b) => (b[1][1] === "car") - (a[1][1] === "car")).map(([t, [n, w]]) => [t, w === "car" ? "New car!" : "x" + n, w]); for (const q in keys) rows.push([CRATES[q].key + (keys[q] > 1 ? "s" : ""), "x" + keys[q], "key"]); if (cash) rows.unshift(["Money", money(cash), "cash"]); return { n: got.length, cash, rows };
  }
  function useAll() {      // the wheel spins once, to the best thing you got
    if (spinning || performance.now() < hold || !cur || Career.crateKeys(cur) < 2) return; stage(cur); const got = Career.openCrates(cur); if (!got.length) return;
    const pick = got.filter(g => g.t !== "key"), rank = g => g.t === "car" ? 0 : g.t === "cash" ? 2000 - Math.min(999, g.pay/1000) : g.p; start((pick.length ? pick : got).reduce((a, g) => rank(g) < rank(a) ? g : a), sum(cur, got));
  }
  function use() {
    if (spinning || performance.now() < hold || !cur || !Career.crateKeys(cur)) return; stage(cur); const g = Career.openCrate(cur); if (!g) return;      // from here the prize is yours, whatever happens to the page
    start(g, null);
  }
  function start(g, h) {
    haul = h; all = g.all; won = g; cancelAnimationFrame(boxRaf); crate($("cwBox"), cur, 0); build(); Prize3.ready(g); swing(cur); tone(1900, 1500, 0.05, 0.08, "triangle"); clack(0.6, 0.07); clack(0.9, 0.2); hiss(300, 900, 0.5, 0.16, 0.7, 0.24, "bandpass", 0.15); spin(g); if (spinning) drawView(); drawBtn();
  }
  function wear() {
    const g = won; if (!g || spinning) return;
    if (g.t === "wheel") Career.buyLook(Career.s.car, "wheels", g.wheel);
    if (g.t === "paint") Career.wear(Career.s.car, "paint", g.paint);
    if (g.t === "car") { Career.s.car = me.car = g.id; me.color = Career.s.cars[g.id].color; me.look = { ...Career.s.cars[g.id].look }; lsSet("rc_car", g.id); lsSet("rc_color", me.color); Career.save(); recolorMine(); }
    uiSound("start"); renderCarPicker(); close();
  }
  Prize3.hand($("cwCover")); Prize3.hand($("cwShow")); btn.onclick = open; $("cbBack").onclick = back; $("cwGo").onclick = use; $("cwAll").onclick = useAll; $("cwUse").onclick = wear; el.addEventListener("click", e => { const b = e.target.closest("button[data-c]"); if (b) view(b.dataset.c); });
  el.addEventListener("keydown", e => { if (e.repeat && /^(Space|Enter)$/.test(e.code)) e.preventDefault(); if (e.key !== "Escape" && e.target.closest("button")) e.stopPropagation(); });
  addEventListener("keydown", e => { if (e.key === "Escape" && el.classList.contains("show")) { e.stopImmediatePropagation(); back(); } });
  on("career", () => drawBtn()); drawBtn();
  return { open, close, thing, view, use, useAll, get state() { return { cur, spinning, at: won && won.at, under: cut.length ? under() : -1 }; } };
})();
