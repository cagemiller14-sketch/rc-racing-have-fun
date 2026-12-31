"use strict";
// Input, car physics, collisions, laps.
// ---------- driving help ----------
// "easy": strong steering help and automatic braking. "normal": you steer; only when you leave the dirt does the car guide you back. It also only eases off before bends that are too tight. "pro": the realistic tyre simulation, no help.
let assist = (() => { let v = null; try { v = localStorage.getItem("rc_assist"); } catch {} return v === "easy" || v === "normal" || v === "pro" ? v : isTouch ? "easy" : "normal"; })();
function setAssist(v) {
  if (v !== "easy" && v !== "normal" && v !== "pro") return;
  assist = v; try { localStorage.setItem("rc_assist", v); } catch {}
  endDrift(me, false); Object.assign(me, { bT: 0, boost: 0, crash: 0, tumble: 0, yr: 0, si: 0, lost: false, guide: 0, lane: null, lw: 0, dsm: 1, outT: 0, noDr: 0 });
}
// ---------- input ----------
const key = { up:false, down:false, left:false, right:false, drift:false };
const KMAP = { ArrowUp:"up", KeyW:"up", ArrowDown:"down", KeyS:"down", ArrowLeft:"left", KeyA:"left", ArrowRight:"right", KeyD:"right", Space:"drift", ShiftLeft:"drift", ShiftRight:"drift" };
const held = new Set();                 // physical keys that are down, so W + Up together or letting go of one of them works
const syncKeys = () => { for (const k in key) key[k] = false; for (const c of held) key[KMAP[c]] = true; for (const p of thumbs.values()) if (p.k) key[p.k] = true; };
addEventListener("keydown", e => { if (document.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const panelOpen = !!document.querySelector(".panel.show, #votePop:not([hidden]), #pitPop:not([hidden]), #spGate:not([hidden])");
  if (e.code === "KeyR" && state !== "menu" && state !== "countdown" && !me.finished && !panelOpen && !e.repeat) { resetToTrack(me); return; }
  if (e.code === "KeyC" && !panelOpen && !e.repeat) { cycleCam(); return; }
  if (KMAP[e.code]) { held.add(e.code); syncKeys(); if (state !== "menu") e.preventDefault(); } initAudio(); });
addEventListener("keyup", e => { if (held.delete(e.code)) syncKeys(); });
const dropKeys = () => { held.clear(); thumbs.clear(); pad.s = pad.up = pad.down = 0; pad.drift = false; syncKeys(); showThumbs(); };
addEventListener("blur", dropKeys); document.addEventListener("visibilitychange", () => { if (document.hidden) dropKeys(); });
// phone buttons: every finger is followed on its own, and a thumb may slide between left and right (or gas and brake) without lifting
const PAD_GROUPS = [[["tL","left"],["tR","right"]], [["tG","up"],["tB","down"]], [["tD","drift"]]];
const thumbs = new Map();               // pointerId -> { group, k }
function showThumbs() { for (const g of PAD_GROUPS) for (const [id, k] of g) $(id)?.classList.toggle("on", [...thumbs.values()].some(p => p.k === k)); }
function thumbAt(p, x, y) {             // the button of this group that is closest to the finger
  let bd = Infinity; const was = p.k;
  for (const [id, k] of p.group) { const el = $(id); if (!el) continue; const r = el.getBoundingClientRect(); if (!r.width) continue; const d = Math.hypot(x - r.left - r.width/2, y - r.top - r.height/2) - (k === was ? 6 : 0); if (d < bd) { bd = d; p.k = k; } }
  if (p.k !== was) { syncKeys(); showThumbs(); }
}
for (const g of PAD_GROUPS) for (const [id] of g) {
  const el = $(id); if (!el) continue;
  el.style.touchAction = "none";
  el.addEventListener("pointerdown", e => { e.preventDefault(); try { el.releasePointerCapture(e.pointerId); } catch {} const p = { group: g, k: null }; thumbs.set(e.pointerId, p); thumbAt(p, e.clientX, e.clientY); initAudio(); });
  el.addEventListener("contextmenu", e => e.preventDefault());
}
addEventListener("pointermove", e => { const p = thumbs.get(e.pointerId); if (p && p.k) thumbAt(p, e.clientX, e.clientY); });
for (const ev of ["pointerup", "pointercancel"]) addEventListener(ev, e => { if (thumbs.delete(e.pointerId)) { syncKeys(); showThumbs(); } });
// game controller: left stick / d-pad steers, RT/R2 (or D-Pad Up) gas, LT/L2 (or D-Pad Down) brake, A/RB/LB drifts, X resets, Y camera, Start settings, full menu navigation
const pad = { on: false, s: 0, up: 0, down: 0, drift: false, x: false, y: false, a: false, b: false, lb: false, rb: false, st: false, navAt: 0, scanAt: 0, t: 0 };
// Off until the player turns it on in Settings: just listening makes Windows count wheels and pedals as somebody at the PC, so its screens never go to sleep.
// While it is off, never call getGamepads and never add a gamepad listener.
let padUse = lsGet("rc_pad") === "1";
function padRumble(ms = 90, weak = 0.35, strong = 0.25) {
  if (!padUse) return;
  try { const g = [...(navigator.getGamepads?.() || [])].find(q => q && q.connected); g?.vibrationActuator?.playEffect?.("dual-rumble", { duration: ms, weakMagnitude: weak, strongMagnitude: strong }); } catch {}
}
const padIn = () => { pad.on = true; document.body.classList.add("has-pad"); if (typeof flash === "function") flash("CONTROLLER CONNECTED", 1800); };
const padOut = () => { const any = [...(navigator.getGamepads?.() || [])].some(q => q && q.connected); if (!any) { pad.on = false; document.body.classList.remove("has-pad"); } };
function setPadUse(v) {
  padUse = !!v; lsSet("rc_pad", padUse ? 1 : 0);
  const f = padUse ? addEventListener : removeEventListener;
  f("gamepadconnected", padIn); f("gamepaddisconnected", padOut);
  if (!padUse) { pad.on = false; pad.s = pad.up = pad.down = 0; pad.drift = false; document.body.classList.remove("has-pad"); }
}
if (padUse) setPadUse(true);
function padNavMove(dx, dy) {
  const root = [...document.querySelectorAll(".panel.show, #votePop:not([hidden]), #pitPop:not([hidden]), #spGate:not([hidden])")].pop() || ($("menu")?.classList.contains("show") ? $("menu") : null);
  if (!root) return;
  const btns = [...root.querySelectorAll("button:not(:disabled),input:not(:disabled)")].filter(e => e.offsetParent);
  if (!btns.length) return;
  const cur = root.contains(document.activeElement) ? document.activeElement : null;
  if (!cur) { btns[0].focus({ preventScroll: true }); return; }
  const a = cur.getBoundingClientRect(), ax = a.left + a.width/2, ay = a.top + a.height/2;
  let best = null, bd = Infinity;
  for (const e of btns) {
    if (e === cur) continue;
    const r = e.getBoundingClientRect(), x = r.left + r.width/2 - ax, y = r.top + r.height/2 - ay;
    const al = x*dx + y*dy;
    if (al < 8) continue;
    const perp = Math.abs(dx ? y : x);
    const score = al + perp*2.6;
    if (score < bd) { bd = score; best = e; }
  }
  if (best) { best.focus({ preventScroll: true }); best.scrollIntoView({ block: "nearest", inline: "nearest" }); }
}
function pollPad() {
  if (!padUse) return;
  const now = performance.now();
  if (!pad.on) {
    if (now - pad.scanAt < 250) return;
    pad.scanAt = now;
    const g0 = [...(navigator.getGamepads?.() || [])].find(g => g && g.connected && g.buttons.length >= 8);
    if (!g0) return;
    pad.on = true;
    document.body.classList.add("has-pad");
  }
  if (now - pad.t < 8) return; pad.t = now;
  const g = [...(navigator.getGamepads?.() || [])].find(g => g && g.connected && g.buttons.length >= 8);
  if (!g) { pad.on = false; pad.s = pad.up = pad.down = 0; pad.drift = false; document.body.classList.remove("has-pad"); return; }
  const b = i => g.buttons[i] ? (g.buttons[i].value || (g.buttons[i].pressed ? 1 : 0)) : 0;
  const ax = g.axes[0] || 0, ay = g.axes[1] || 0, m = Math.max(0, (Math.abs(ax) - 0.12)/0.88);
  const inMenu = state === "menu" || !!document.querySelector(".panel.show, #votePop:not([hidden]), #pitPop:not([hidden]), #spGate:not([hidden])");
  const aBtn = b(0) > 0.5, bBtn = b(1) > 0.5, xBtn = b(2) > 0.5, yBtn = b(3) > 0.5, lbBtn = b(4) > 0.5, rbBtn = b(5) > 0.5, stBtn = b(9) > 0.5;
  if (aBtn || bBtn || xBtn || yBtn || stBtn || b(7) > 0.2) initAudio();

  if (inMenu) {
    pad.s = pad.up = pad.down = 0; pad.drift = false;
    const dx = b(14) > 0.5 || ax < -0.55 ? -1 : b(15) > 0.5 || ax > 0.55 ? 1 : 0;
    const dy = b(12) > 0.5 || ay < -0.55 ? -1 : b(13) > 0.5 || ay > 0.55 ? 1 : 0;
    if ((dx || dy) && now - pad.navAt > 190) { pad.navAt = now; padNavMove(dx, dy); }
    if (aBtn && !pad.a) { const f = document.activeElement; if (f && f.tagName === "BUTTON" && !f.disabled) f.click(); else padNavMove(0, 1); }
    if (bBtn && !pad.b) dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true }));
    if (lbBtn && !pad.lb) dispatchEvent(new KeyboardEvent("keydown", { key: "q", code: "KeyQ", bubbles: true }));
    if (rbBtn && !pad.rb) dispatchEvent(new KeyboardEvent("keydown", { key: "e", code: "KeyE", bubbles: true }));
  } else {
    pad.s = b(14) > 0.5 ? -1 : b(15) > 0.5 ? 1 : Math.sign(ax)*Math.pow(Math.min(1, m), 1.3);
    pad.up = Math.max(b(7) > 0.05 ? b(7) : 0, b(12) > 0.5 ? 1 : 0);
    pad.down = Math.max(b(6) > 0.05 ? b(6) : 0, b(13) > 0.5 ? 1 : 0);
    pad.drift = aBtn || rbBtn || lbBtn;
    if ((xBtn && !pad.x) && state !== "countdown" && !me.finished) resetToTrack(me);
    if (yBtn && !pad.y) cycleCam();
    if (stBtn && !pad.st && typeof openSettings === "function") openSettings();
    if (pad.s || pad.up || pad.down || pad.drift) lastInput = now;       // counts as "still playing" in online rooms
  }
  pad.a = aBtn; pad.b = bBtn; pad.x = xBtn; pad.y = yBtn; pad.lb = lbBtn; pad.rb = rbBtn; pad.st = stBtn;
}
// pollPad() is called from js/main.js frame() loop (no separate 60Hz setInterval)
on("crash", () => { if (pad.on) padRumble(140, 0.5, 0.45); });
on("boost", () => { if (pad.on) padRumble(70, 0.3, 0.15); });

// ---------- player / physics ----------
const myId = Math.random().toString(36).slice(2, 10);
const me = { id: myId, name: "", color: COLORS[0], x:0, y:0, z:0, vz:0, a:0, vx:0, vy:0, steer:0, idx:-1, nextCp:1, laps:0, off:false, finished:false, time:0, speed:0, lat:0, air:false, airT:0, gh:0, lastGh:0, pitch:0, rollG:0, boost:0, charge:0 };
const others = new Map();
let myMesh = null;
const carMeshes = new Map();

function gridSpot(slot) {
  const row = Math.floor(slot/2), col = slot%2;
  const i = (N - 7 - row*5 + N) % N, t = T[i], o = (col ? 1 : -1) * 42;
  return { x: t.x - Math.sin(t.a)*o, y: t.y + Math.cos(t.a)*o, a: t.a, i };
}
// everything about how the car is moving, back to "standing still"
const STILL = { vx:0, vy:0, vz:0, steer:0, si:0, thr:0, ax:0, ay:0, yr:0, speed:0, lat:0, slipR:0, slipF:0, air:false, airT:0, pitch:0, pitchV:0, rollG:0, crash:0, tumble:0, drifting:false, dr:0, drT:0, charge:0, bT:0, bT0:1, bL:0, boost:0, rel:0, outT:0, noDr:0, dsm:1, landT:0, landP:0, landIn:0, stuckT:0, farT:0, flipT:0, wrongT:0, lane:null, lw:0, lost:false, guide:0, terr:false };
function placeCar(slot) {
  const g = gridSpot(slot), h = Crawl.on ? 0 : trackH(sOf(g.x, g.y, g.i));
  Object.assign(me, STILL, { x:g.x, y:g.y, z:h, a:g.a, idx:g.i, goodI:g.i, nextCp:1, laps:0, finished:false, time:0, gh:h, lastGh:h });
  me.cw = null; me.mx = null; me.me = null; if (Crawl.on) Crawl.settle(me);
  ghostRec = []; ghostRecT = 0;
}

// loose dirt: grip shifts with weight transfer, real-scale gravity, mid-air pitch control, landings that matter
const PH = { maxF: 700 };
// 1/10 scale 4WD short-course truck. Units: world px (≈1 cm), seconds.
const TIRE_BASE = { a: 16, b: 14, h: 5, I: 210, g: 1500, mu: 1.0, muOff: 0.72, B: 7.5, C: 1.45, maxDelta: 0.5, drive: 1450, brake: 1900, vMax: 760, vRev: 220 };
let TIRE = { ...TIRE_BASE };
const SETUP_DEF = { grip: 0.5, steer: 0.5, susp: 0.5, gear: 0.5, bal: 0.5 };
let setup = (() => {
  const out = { ...SETUP_DEF };
  try { const raw = JSON.parse(lsGet("rc_setup") || "{}"); if (raw && typeof raw === "object") for (const k in SETUP_DEF) { const v = +raw[k]; if (Number.isFinite(v)) out[k] = Math.max(0, Math.min(1, v)); } } catch {}
  return out;
})();
// the sliders in Settings change how fast a car is, so the rivals count them too. A slow setup never makes the rivals slower.
const slid = t => ({ ...t, mu: t.mu*(0.9 + 0.2*setup.grip), vMax: t.vMax*(0.88 + 0.24*setup.gear), drive: t.drive*(1.12 - 0.24*setup.gear) });
const slidGain = () => Math.max(0, 0.04*(setup.grip - 0.5) + 0.11*(setup.gear - 0.5));      // about how much faster a lap gets, on any track (measured): for goals against the clock
function applyCarPhysics() {
  const t = { ...TIRE_BASE, ...carById(me.car).phys };
  const isStockDaily = typeof Career !== "undefined" && Career.ev && Career.ev.cap === 0;
  if (!isStockDaily) {
    t.mu *= 0.9 + 0.2*setup.grip; t.muOff *= 0.9 + 0.2*setup.grip;           // softer tire compound = more grip
    t.maxDelta = 0.38 + 0.24*setup.steer;                                       // steering throw
    t.h *= 0.75 + 0.5*setup.susp;                                               // soft springs = more weight transfer
    t.vMax *= 0.88 + 0.24*setup.gear; t.drive *= 1.12 - 0.24*setup.gear;       // gearing: punch vs top speed
    const sh = (setup.bal - 0.5)*4; t.a += sh; t.b -= sh;                       // battery position: front or rear weight
  }
  if (typeof Career !== "undefined") Career.phys(t);                                  // upgraded parts, only during a career event
  // Drag Slicks do their job on the drag strip: a harder launch and grip without double-stacking top speed past the 60–70 MPH cap
  if (TRACK && TRACK.kind === "drag" && typeof Career !== "undefined" && (Career.ev || Career.quickOn()) && Career.has(me.car) && Career.s.cars[me.car].tire === "drag") {
    const low = (Career.s.cars[me.car].springs === "low" ? 1 : 0.4)/(t.zip || 1)**1.5; t.slick = 1.1; t.drive *= t.slick*(1 + 0.2*low); t.vMax *= 1 + (t.zip ? 0.04 : 0.22)*low; t.mu *= 1 + 0.28*low;
  }
  TIRE = t;
}
// ---------- racing line ----------
// The smoothest path round the track inside the edges, worked out once per track. The driving help and the bots use it.
const LINE = { T: null, n: 0, st: 1, off: null, k: null, kc: null, hop: null };
function raceLine() {
  if (LINE.T === T) return LINE;
  const M = Math.round(LEN/50), st = LEN/M, lim = TW/2 - 45, P = [], o = new Float64Array(M), X = new Float64Array(M), Y = new Float64Array(M);
  for (let i = 0; i < M; i++) { const p = trackAt(i*st); P.push({ x: p.x, y: p.y, nx: -Math.sin(p.a), ny: Math.cos(p.a) }); X[i] = p.x; Y[i] = p.y; }
  for (let r = 0; r < 1500; r++) for (let i = 0; i < M; i++) {
    const a = (i + M - 2)%M, b = (i + M - 1)%M, c = (i + 1)%M, d = (i + 2)%M, p = P[i];
    const tx = (4*(X[b] + X[c]) - X[a] - X[d])/6, ty = (4*(Y[b] + Y[c]) - Y[a] - Y[d])/6;      // where a bent ruler would go
    o[i] = Math.max(-lim, Math.min(lim, (tx - p.x)*p.nx + (ty - p.y)*p.ny)); X[i] = p.x + p.nx*o[i]; Y[i] = p.y + p.ny*o[i];
  }
  const F = M*4, fs = LEN/F, off = new Float64Array(F), k = new Float64Array(F), kc = new Float64Array(F), hop = new Float64Array(F), lx = new Float64Array(F), ly = new Float64Array(F), cx = new Float64Array(F), cy = new Float64Array(F);
  for (let i = 0; i < F; i++) {
    const j = i >> 2, f = (i & 3)/4, p0 = o[(j + M - 1)%M], p1 = o[j], p2 = o[(j + 1)%M], p3 = o[(j + 2)%M];
    off[i] = p1 + 0.5*f*(p2 - p0 + f*(2*p0 - 5*p1 + 4*p2 - p3 + f*(3*(p1 - p2) + p3 - p0)));
    const p = trackAt(i*fs); cx[i] = p.x; cy[i] = p.y; lx[i] = p.x - Math.sin(p.a)*off[i]; ly[i] = p.y + Math.cos(p.a)*off[i];
  }
  const bend = (x, y, i) => { const a = (i + F - 3)%F, b = (i + 3)%F, ux = x[i] - x[a], uy = y[i] - y[a], vx = x[b] - x[i], vy = y[b] - y[i]; return 2*Math.atan2(ux*vy - uy*vx, ux*vx + uy*vy)/(Math.hypot(ux, uy) + Math.hypot(vx, vy)); };
  for (let i = 0; i < F; i++) { k[i] = bend(lx, ly, i); kc[i] = bend(cx, cy, i); hop[i] = 1; for (const f of FEAT) { const d = (i*fs - f.s0 + LEN) % LEN; if (d > 60 && d < (f.type === "whoops" ? WHOOP_LEN : 620)) hop[i] = f.type === "whoops" ? 0.35 : 0.15; } }   // hop: how much you can brake here (wheels off the ground over jumps)
  return Object.assign(LINE, { T, n: F, st: fs, off, k, kc, hop });
}
function lineAt(arr, s) { const L = LINE, u = (((s/L.st) % L.n) + L.n) % L.n, i = u | 0, f = u - i; return arr[i % L.n]*(1 - f) + arr[(i + 1) % L.n]*f; }
// the fastest you can go right now and still make every bend ahead: aLat = side grip, dec = braking
function safeSpeed(s, aLat, dec, w, lane, v) {
  const L = raceLine(), n = L.n, far = Math.min(900, v*v/(2*dec) + 60); let best = Infinity;
  const i0 = Math.floor(s/L.st) + n;
  for (let d = 0, e = 0, i = i0; d < far*1.5 && e < far; d += L.st, e += L.st*L.hop[i % n], i++) {
    const kc = L.kc[i % n], k = Math.abs(L.k[i % n])*w + Math.abs(kc)/Math.max(0.45, 1 - kc*lane)*(1 - w);
    const v2 = aLat/Math.max(k, 1e-4) + 2*dec*Math.max(0, e - 12); if (v2 < best) best = v2;
  }
  return Math.sqrt(best);
}

// ---------- arcade driving (easy and normal) ----------
const HELP = {
  easy:   { grip: 1.32, hold: 1.0,  soft: 0.55, against: 0.30, guard: 0.95, line: 1.2, safe: 0.56, ease: 1900, top: 0.90, bend: 0.92, bend0: 0.03, bend1: 0.36, room: 1.1, turnIn: 7.5, calm: 1 },
  normal: { grip: 1.32, line: 0, safe: 0.70, ease: 1300, top: 1, turnIn: 4.5, calm: 0.8 },
};
const clamp1 = v => Math.max(-1, Math.min(1, v));
function endDrift(c) {
  if (c.dr) c.rel = 0.4;
  c.dr = 0; c.drT = 0; c.charge = 0; c.bT = 0; c.boost = 0;
}
function arcadeStep(c, inp, dt, locked, n) {
  const H = HELP[assist] || HELP.normal, ease = H.ease*(TIRE.zip || 1), racing = !locked, air = c.air, gas = racing ? inp.gas : 0, brk = racing ? inp.brk : 0, s = racing ? inp.s : 0;
  // steering eases in quickly, lets go faster, and flips fastest
  const cur = c.si || 0, rate = s === 0 ? 11 : s*cur < 0 ? 16 : H.turnIn;
  c.si = cur + Math.max(-rate*dt, Math.min(rate*dt, s - cur));
  const tw = gas - brk; c.thr += Math.max(-dt*(c.thr > -0.45 ? 12 : 3), Math.min(dt*12, tw - c.thr));             // brakes bite gently first: a quick tap only slows you a little
  let fx = Math.cos(c.a), fy = Math.sin(c.a), fwd = c.vx*fx + c.vy*fy, lat = -c.vx*fy + c.vy*fx;
  const V = Math.hypot(c.vx, c.vy), surf = 1 + (trackMu() - 1)*0.7;
  const grip = TIRE.mu*surf*(c.off ? 0.4 + 0.6*TIRE.muOff/TIRE.mu : 1), aLat = grip*TIRE.g*H.grip;
  const rMin = 27/Math.tan(TIRE.maxDelta)/(1 + 0.5*(TIRE.rearSteer || 0));
  const yawMax = Math.min(Math.max(V/rMin, Math.min(2.4, V/22)), aLat/Math.max(V, 60))*(1 - (1 - H.calm)*sstep(150, 520, V)*(c.dr || inp.drift ? 0 : 1));          // calm: gentler steering at high speed

  // ---- where the road goes, and how the help would steer ----
  const L = raceLine(), t = T[n.i], off = -(c.x - t.x)*Math.sin(t.a) + (c.y - t.y)*Math.cos(t.a), sNow = sOf(c.x, c.y, n.i), roadA = trackAt(sNow).a;
  const course = V > 60 && fwd > 0 ? c.a + angDiff(Math.atan2(c.vy, c.vx), c.a) : c.a, along = Math.cos(angDiff(c.a, roadA));
  const maxLane = TW/2 - 34;
  if (c.lane == null || Math.abs(s) > 0.1) { c.lane = Math.max(-maxLane, Math.min(maxLane, off)); c.lw = 0; }    // you choose the lane...
  else c.lw = Math.min(1, (c.lw || 0) + H.line*dt*0.6);                                                               // ...easy drifts back to the racing line
  if (assist !== "easy") { const m = c.guide > 0 ? 34 : maxLane; c.lane = Math.max(-m, Math.min(m, off)); }
  const lead = sNow + V*0.09, w = c.lw*c.lw*(3 - 2*c.lw), kc = lineAt(L.kc, lead), lane = c.lane*(1 - w) + lineAt(L.off, sNow)*w;
  const kL = lineAt(L.k, lead)*w + kc/Math.max(0.45, 1 - kc*c.lane)*(1 - w);
  const slope = w*(lineAt(L.off, sNow + 15) - lineAt(L.off, sNow - 15))/30/Math.max(0.5, 1 - lineAt(L.kc, sNow)*lane);
  const want = roadA + Math.atan(slope) + Math.atan((lane - off)/(90 + V*0.22));
  const err = angDiff(want, course), hYaw = V*kL + err*5;
  let help = (along > 0.1 || assist === "easy" || c.lost) && fwd > 40 && racing ? 1 : 0;
  // Easy always helps you steer. Normal NEVER steers for you on the track; only when you leave the road well off-track does it gently guide you back, releasing the instant you are back on track.
  const aid = assist === "easy", A = HELP.easy;
  if (!aid) {
    if (c.off && !air && n.d > TW/2 + 12) c.lost = true;
    else if (!c.off) c.lost = false;
    c.guide = c.lost ? Math.min(1, (c.guide || 0) + 3.5*dt) : 0;
  }
  if (gas <= 0 && V < 200) help *= V/200;
  if (state === "free") help *= 1 - sstep(TW*0.9, TW*1.5, n.dist);                  // exploring: no help out in the fields
  const hs = clamp1(hYaw/Math.max(yawMax, 0.2));
  // the further the car already points away from the road, the less a held key turns it: no more accidental U-turns
  const sg = Math.sign(c.si), ahead = trackAt(sNow + V*0.36).a, past = Math.min(sg*angDiff(course, roadA), sg*angDiff(course, ahead));
  // and it only turns as hard as the bends around here need, plus enough to change lanes
  let need = 0; for (let d = 0; d < 0.55*V + 30; d += L.st*2) need = Math.max(need, Math.abs(lineAt(L.kc, sNow + d)));
  const lim = V > 150 ? Math.min(1, (A.room + V*need*1.35)/yawMax) : 1;
  const sh = aid ? help : help*c.guide, si = c.si*(1 - sh*(1 - lim))*(1 - A.bend*sh*sstep(A.bend0, A.bend1, past));
  // about to run off the edge? then help more
  const latV = V*Math.sin(angDiff(course, roadA)), soon = off + latV*0.38 + 0.5*V*V*(0 - kc)*0.09, over = Math.max(0, Math.min(1, (Math.abs(soon) - (TW/2 - 42))/55));
  const guard = sh*A.guard*over*(Math.sign(soon) === -Math.sign(hs) ? 1 : 0);
  let a;                                                                               // share of the steering the help gets
  if (Math.abs(si) < 0.02) a = A.hold;
  else { const mix = Math.min(1, Math.abs(si)*1.6), on = si*hs >= 0 ? A.soft : A.against; a = A.hold*(1 - mix) + on*mix; }
  if (air && Math.abs(si) < 0.02) a = Math.max(a, 0.9);
  a = Math.max(a*sh, guard);
  const u = clamp1(si*(1 - a) + hs*a);

  // ---- drift: hold drift + steer. Let go for a boost ----
  if (racing && inp.drift && !c.dr && !(c.noDr > 0) && !air && !c.off && V > 160 && fwd > 0 && Math.abs(si) > 0.18) { c.dr = Math.sign(si); c.drT = 0; c.charge = 0; }
  if (c.dr) {
    if (!inp.drift || locked) endDrift(c, true);
    else if (V < 120 || fwd < 0) endDrift(c, false);
    else if ((c.outT = si*c.dr < -0.55 || aid && hs*c.dr < -0.45 && si*c.dr < 0.2 ? (c.outT || 0) + dt : 0) > 0.42) { endDrift(c); c.noDr = 0.2; }   // sustained counter-steer finishes the drift cleanly without snapping on light feathers
  }
  c.bT = 0; c.boost = 0; c.charge = 0;
  c.rel = Math.max(0, (c.rel || 0) - dt); if (c.noDr > 0) c.noDr -= dt;

  // ---- motor, brakes, automatic slowing before tight bends ----
  let ax = 0, sideA = 0;
  if (!air) {
    const deep = c.off ? sstep(TW/2, TW/2 + 170, n.dist) : 0, top = TIRE.vMax*H.top*(c.off ? 0.72 - 0.22*deep : 1)*(1 + (c.off ? 0 : 0.2*c.boost));
    let thr = c.thr, slow = 0;
    if (help && !c.off && fwd > 120 && along > 0.5) {
      const vs = safeSpeed(sNow, aLat*H.safe, ease, w, c.lane, V)*(c.dr ? 1.08 : 1);
      if (V > vs) { const k = Math.min(1, (V - vs)/30); if (thr > 0) thr *= 1 - k; slow = ease*k; }
    }
    if (thr > 0) ax = thr*Math.min(TIRE.drive*1.12, grip*2000)*(1 - Math.max(0, fwd)/top);
    else if (thr < 0) ax = fwd > 15 ? thr*Math.min(TIRE.brake, grip*2000) : fwd > -TIRE.vRev ? thr*TIRE.drive*0.6 : 0;
    if (c.boost > 0 && !c.off) ax += 1000*c.boost*(TIRE.boostMul || 1)*(slow > 0 ? 0 : 1);
    if (thr < 0) slow = 0;                                                             // your own brake is enough
    ax -= slow + fwd*(c.off ? 0.55 : 0.3) + Math.sign(fwd)*Math.min(Math.abs(fwd)*4, c.off ? 70 : 30);
    if (gas <= 0 && brk <= 0) ax -= Math.sign(fwd)*Math.min(Math.abs(fwd)*5, locked ? 1500 : 260);        // letting go of the gas slows you gently
  }
  if (c.dr && !air) {
    // smooth, controllable drift arc: steering in tightens the apex, feathering/counter-steering widens cleanly
    let turn = c.dr*(0.42 + 0.68*si*c.dr)*1.08; const m = 0.68;
    turn = turn*(1 - Math.max(m*sh, guard)) + hs*Math.max(m*sh, guard);
    turn = Math.max(-0.35, Math.min(1.18, turn*c.dr))*c.dr;
    let beta = Math.atan2(lat, Math.max(1, fwd)); const bT = -c.dr*(0.34 + 0.20*si*c.dr);
    const v2 = Math.max(60, V + (ax*Math.cos(beta) - V*0.09*Math.abs(Math.sin(beta)))*dt), psi = c.a + beta + turn*yawMax*dt;
    beta += (bT - beta)*(1 - Math.exp(-5.5*dt));
    const na = psi - beta; c.yr = angDiff(na, c.a)/dt; c.a += c.yr*dt; sideA = turn*yawMax*V;
    fwd = v2*Math.cos(beta); lat = v2*Math.sin(beta);
  } else if (!air) {
    const quick = 17*Math.pow(210/TIRE.I, 0.5)*Math.pow(5/TIRE.h, 0.3);
    c.yr += (u*yawMax*(fwd < -8 ? -1 : 1) - c.yr)*(1 - Math.exp(-quick*dt));
    let da = c.yr*dt;
    const beta = Math.atan2(lat, Math.max(Math.abs(fwd), 40)), ex = Math.abs(beta) - 0.22;
    if (ex > 0 && fwd > 0) da += Math.sign(beta)*ex*(c.rel > 0 ? 7.5 : 5.5)*dt;                                    // the nose glides back in line cleanly after a slide
    c.a += da; fx = Math.cos(c.a); fy = Math.sin(c.a);
    fwd = c.vx*fx + c.vy*fy; lat = -c.vx*fy + c.vy*fx;
    // sideways sliding is rubbed off and mostly turned into forward speed
    const bite = (c.rel > 0 ? 7.5 : 19 - (TIRE.a - TIRE.b)*0.9)*Math.sqrt(surf)*(c.off ? 0.7 : 1);
    let d = lat*(1 - Math.exp(-bite*dt)); const cap = aLat*1.7*dt; d = Math.max(-cap, Math.min(cap, d));
    const nl = lat - d; sideA = -d/dt;
    if (Math.abs(fwd) > 30) fwd = Math.sign(fwd)*Math.sqrt(fwd*fwd + 0.94*(lat*lat - nl*nl));
    lat = nl;
    const f0 = fwd; fwd += ax*dt;
    if (f0*fwd < 0 && Math.abs(c.thr) < 0.05) fwd = 0;
  } else {
    // in the air you can still nudge the car
    const r = u*0.55*aLat/Math.max(V, 200)*dt, cr = Math.cos(r), sr = Math.sin(r), vx = c.vx*cr - c.vy*sr; c.vy = c.vx*sr + c.vy*cr; c.vx = vx;
    const beta = fwd > 60 ? Math.atan2(lat, fwd) : 0; c.yr = r/dt; c.a += r + beta*(c.dr ? 0 : 2.5)*dt;
    fx = Math.cos(c.a); fy = Math.sin(c.a); fwd = c.vx*fx + c.vy*fy; lat = -c.vx*fy + c.vy*fx;
  }
  if (fwd < -TIRE.vRev) fwd = -TIRE.vRev;
  c.ax += (ax - c.ax)*Math.min(1, dt*12); c.ay = (c.ay || 0) + (sideA - (c.ay || 0))*Math.min(1, dt*14);
  const slip = Math.atan2(lat, Math.max(Math.abs(fwd), 60)); c.slipR = c.slipF = slip;
  c.steer = clamp1(c.dr && !air ? slip/0.5 + si*0.25 : u*(1 - 0.45*Math.min(1, V/TIRE.vMax)));                       // front wheels: into the slide when drifting
  c.drifting = !air && V > 120 && (c.dr !== 0 || Math.abs(slip) > 0.24);
  c.wrongT = racing && fwd > 120 && Math.cos(angDiff(course, roadA)) < -0.4 && n.dist < TW ? c.wrongT + dt : 0;
  return [fwd, lat];
}

// ---------- pro driving ----------
function simStep(c, inp, dt, locked) {
  // ---- sim-style 4WD tire model (bicycle model, slip angles, weight transfer, friction circle) ----
  let fx = Math.cos(c.a), fy = Math.sin(c.a);
  let fwd = c.vx*fx + c.vy*fy, lat = -c.vx*fy + c.vy*fx;
  const air = c.air;
  const gas = !locked && inp.gas > 0, brk = !locked && inp.brk > 0;
  // trigger and servo are not instant, like a real radio
  const thrWant = locked ? 0 : (gas ? inp.gas : 0) - (brk ? inp.brk : 0);
  c.thr = (c.thr || 0) + Math.max(-dt*9, Math.min(dt*9, thrWant - (c.thr || 0)));
  const s = locked ? 0 : inp.s;
  const v = Math.abs(fwd);
  const maxSteer = 1 - Math.min(0.6, v/TIRE.vMax*0.7);                       // steering dual-rate at speed
  let steerWant = s*maxSteer;
  if (!air && v > 60) { const arNow = Math.atan2(lat - TIRE.b*c.yr, Math.max(v, 110)); steerWant += Math.max(-0.5, Math.min(0.5, -arNow*0.6)); }   // light countersteer help
  c.steer += Math.max(-dt*7, Math.min(dt*7, steerWant - c.steer));          // servo speed
  c.yr = c.yr || 0;
  const mu = (c.off ? TIRE.muOff : TIRE.mu) * trackMu();
  let ax = 0;
  if (!air) {
    // motor: torque falls off toward top speed; brake; reverse after stopping
    let Fx = 0;
    if (c.thr > 0) Fx = c.thr*TIRE.drive*Math.max(0, 1 - Math.max(0, fwd)/(c.off ? TIRE.vMax*0.55 : TIRE.vMax));
    else if (c.thr < 0) Fx = fwd > 20 ? c.thr*TIRE.brake : (fwd > -TIRE.vRev ? c.thr*TIRE.drive*0.5 : 0);
    Fx -= fwd*(c.off ? 1.6 : 0.35) + Math.sign(fwd)*Math.min(Math.abs(fwd)*4, c.off ? 90 : 30);   // rolling + drag
    // weight transfer from the last step's acceleration
    const L = TIRE.a + TIRE.b, tr = (c.ax || 0)*TIRE.h/L;
    const Wf = Math.max(0.15, TIRE.b/L - tr/TIRE.g), Wr = Math.max(0.15, TIRE.a/L + tr/TIRE.g);
    c.dsm = (c.dsm ?? 1) + ((inp.drift && !locked ? 0.7 : 1) - (c.dsm ?? 1))*Math.min(1, dt*6);
    const Df = mu*TIRE.g*Wf, Dr = mu*TIRE.g*Wr*c.dsm;
    const vs = Math.max(v, 110), delta = c.steer*TIRE.maxDelta;
    const af = Math.atan2(lat + TIRE.a*c.yr, vs) - delta*Math.sign(fwd || 1);
    const ar = Math.atan2(lat - TIRE.b*c.yr, vs) + (TIRE.rearSteer || 0)*delta*Math.sign(fwd || 1);   // 4-wheel steer: rear wheels turn the other way
    const pacF = (al) => 0.88*Math.sin(1.45*Math.atan(7*al)), pacR = (al) => Math.sin(1.25*Math.atan(10*al));
    let Ff = -Df*pacF(af), Fr = -Dr*pacR(ar);
    // friction circle: drive/brake force eats into side grip (power oversteer, brake-turn)
    const Fxr = Fx*0.55, Fxf = Fx*0.45;
    const lim = (Fl, Fl2, D) => { const cap = D, tot = Math.hypot(Fl, Fl2); return tot > cap ? cap/tot : 1; };
    const kr = lim(Fr, Fxr, Dr), kf = lim(Ff, Fxf, Df);
    Fr *= kr; Ff *= kf;
    const FxEff = Fxr*kr + Fxf*kf;
    const cd = Math.cos(delta);
    ax = FxEff - Ff*Math.sin(delta) + lat*c.yr;
    const ay = Ff*cd + Fr - fwd*c.yr;
    let yAcc = (TIRE.a*Ff*cd - TIRE.b*Fr)/TIRE.I;
    const yrMax = mu*TIRE.g*1.3/vs;
    if (Math.abs(c.yr) > yrMax) yAcc -= (Math.abs(c.yr) - yrMax)*Math.sign(c.yr)*250;
    const beta = Math.atan2(lat, Math.max(v, 60));
    if (Math.abs(beta) > 0.45) yAcc += (Math.abs(beta) - 0.45)*Math.sign(beta)*300;   // keeps slides catchable
    fwd += ax*dt; lat += ay*dt; c.yr += yAcc*dt;
    if (v < 25 && !gas && !brk) { fwd *= Math.exp(-6*dt); }
    c.yr *= Math.exp(-0.8*dt);
    c.slipR = ar; c.slipF = af; c.ay = ay;
  } else {
    fwd *= Math.exp(-0.04*dt); c.yr *= Math.exp(-1.5*dt);
    c.yr += c.steer*0.4*dt;                                                      // a little gyro yaw from steering in the air
  }
  c.ax = c.ax == null ? ax : c.ax + (ax - c.ax)*Math.min(1, dt*12);
  if (fwd < -TIRE.vRev) fwd = -TIRE.vRev;
  c.drifting = !air && Math.abs(c.slipR || 0) > 0.16 && v > 120;
  c.a += c.yr*dt; c.charge = 0; c.boost = 0; c.dr = 0;
  return [fwd, lat];
}

const AIR_PITCH = { throttle: 2.0, brake: -3.6, maxRate: 4.0 };   // rad/s² from spinning the wheels in the air
let shake = 0;
const IN = { gas: 0, brk: 0, s: 0, drift: false };
function readInput(k) {
  IN.gas = k.up ? 1 : 0; IN.brk = k.down ? 1 : 0; IN.s = (k.left ? -1 : 0) + (k.right ? 1 : 0); IN.drift = !!k.drift;
  if (k === key) { pollPad(); if (pad.on) { IN.gas = Math.max(IN.gas, pad.up); IN.brk = Math.max(IN.brk, pad.down); if (!IN.s) IN.s = pad.s; IN.drift = IN.drift || pad.drift; } if (typeof phoneInput === "function") phoneInput(IN); }
  if (assist !== "pro" && IN.gas > 0 && IN.brk > 0) IN.gas = 0;       // both pedals: brake wins
  return IN;
}
// slope of the ground under the car: along the car (pitch, nose up is +) and across it (roll, right side higher is +)
function groundTilt(c, n, out) {
  if (n.d <= TW/2) {
    const s = sOf(c.x, c.y, n.i), dir = Math.cos(angDiff(c.a, T[n.i].a));
    out.p = Math.atan((trackH(s + 6*dir) - trackH(s - 6*dir))/(12*S)); out.r = -Math.atan((trackH(s + 5) - trackH(s - 5))/(10*S))*Math.sin(angDiff(c.a, T[n.i].a)); return out;
  }
  const fx = Math.cos(c.a), fy = Math.sin(c.a);
  out.p = Math.atan((terrainH(c.x + fx*16, c.y + fy*16) - terrainH(c.x - fx*16, c.y - fy*16))/(32*S));
  out.r = Math.atan((terrainH(c.x - fy*11, c.y + fx*11) - terrainH(c.x + fy*11, c.y - fx*11))/(22*S)); return out;
}
const TILT = { p: 0, r: 0 };
// where will this jump end, and how steep is it there?
function landingPitch(c) {
  const st = 0.04; let x = c.x, y = c.y, z = c.z, vz = c.vz, i = c.idx;
  for (let t = st; t < 1.6; t += st) {
    x += c.vx*st; y += c.vy*st; vz -= G*st; z += vz*st;
    const n = nearest(x, y, i); i = n.i;
    if (z <= groundAt(x, y, n.i, n.d)) {
      if (n.d > TW/2) return { p: 0, t };
      const s = sOf(x, y, n.i), dir = Math.cos(angDiff(c.a, T[n.i].a)); return { p: Math.atan((trackH(s + 10*dir) - trackH(s - 10*dir))/(20*S)), t };
    }
  }
  return { p: 0, t: 1.6 };
}
function physics(c, keys, dt, locked) {
  if (dt <= 0) return;
  if (c.crash > 0) {                       // tumbling after a bad landing
    c.crash -= dt; c.vx *= Math.exp(-2.5*dt); c.vy *= Math.exp(-2.5*dt);
    c.x += c.vx*dt; c.y += c.vy*dt; worldEdge(c); c.tumble += dt*9;
    if (c.crash <= 0) { c.tumble = 0; resetToTrack(c); }
    return;
  }
  const inp = readInput(keys), pro = assist === "pro", dk = typeof Drift !== "undefined" && Drift.on(c), hb = dk && Drift.input(inp), gas = !locked && inp.gas > 0, brk = !locked && inp.brk > 0;
  const n = nearest(c.x, c.y, c.idx); c.idx = n.i;
  c.off = n.d > TW/2 - 6 || n.dist > TW; if (!c.off && !c.air) c.goodI = n.i;
  if (Crawl.on && carById(c.car || me.car).crawl) { Crawl.step(c, inp, dt, locked, n); return; }      // rock crawlers on the rocks: springs, axles and grip of every wheel (js/crawl.js)
  const [fwd, lat] = dk && Drift.step(c, inp, dt, locked, n, hb) || (pro ? simStep(c, inp, dt, locked) : arcadeStep(c, inp, dt, locked, n));          // drift cars have their own slide (js/drift.js), everything else is unchanged
  const fx = Math.cos(c.a), fy = Math.sin(c.a);
  c.vx = fwd*fx - lat*fy; c.vy = fwd*fy + lat*fx;
  c.x += c.vx*dt; c.y += c.vy*dt;
  worldEdge(c); if (treeCols.length) hitSolids(c, pro);
  // vertical: the ground pushes you up ramps; past the lip you fly
  const n2 = nearest(c.x, c.y, c.idx), onTrack = n2.d <= TW/2;
  const gh = groundAt(c.x, c.y, n2.i, n2.d);
  const step = gh - c.lastGh; c.lastGh = gh; c.gh = gh;
  // the ground can only push as fast as a ramp face allows; a sudden step (hitting a jump from the side) is climbed, not a launch
  const gvel = Math.abs(step) > 0.5 ? 0 : Math.max(-30, Math.min(30, step/dt));
  c.vz -= G*dt; c.vz = Math.max(-60, Math.min(30, c.vz)); c.z += c.vz*dt;
  // beside the track the car hugs the land instead of hopping off every little bump
  if (!onTrack && c.terr && !c.air && c.z - gh < 0.8) c.z = gh;
  c.terr = !onTrack && c.z <= gh + 0.06;
  if (c.z <= gh) {
    groundTilt(c, n2, TILT);
    if (c.air) landed(c, gvel - c.vz, Math.abs(c.pitch - TILT.p));
    c.z = !pro && gh - c.z > 0.5 ? Math.min(gh, c.z + 26*dt) : gh;                 // drive up the side of a jump, don't pop on top of it
    c.vz = pro ? Math.max(gvel, -2) : onTrack ? gvel : 0; c.air = false; c.airT = 0; c.pitchV = 0;
    c.pitch += (TILT.p - c.pitch)*Math.min(1, dt*14); c.rollG += (TILT.r - c.rollG)*Math.min(1, dt*12);
  } else if (c.z > gh + 0.06) {
    if (!c.air) { c.airT = 0; c.pitchV = gas ? 0 : -0.9; c.landT = 0; }               // lifting off the gas at the lip noses you down
    c.air = true; c.airT += dt; c.rollG *= Math.exp(-5*dt);
    if (pro) {
      // real RC trick: throttle in the air lifts the nose, brake drops it
      if (gas) c.pitchV += AIR_PITCH.throttle*dt;
      if (brk) c.pitchV += AIR_PITCH.brake*dt;
      c.pitchV = Math.max(-AIR_PITCH.maxRate, Math.min(AIR_PITCH.maxRate, c.pitchV));
      c.pitch += c.pitchV*dt; c.pitch = Math.max(-1.4, Math.min(1.4, c.pitch));
    } else {
      // the car lines itself up with the landing; gas and brake still tilt it a little
      if ((c.landT -= dt) <= 0) { const l = landingPitch(c); c.landP = l.p; c.landIn = l.t; c.landT = 0.03; }
      c.landIn -= dt;
      const free = sstep(0.05, 0.45, c.landIn), fly = Math.atan2(c.vz, Math.max(12, Math.hypot(c.vx, c.vy)*S))*0.7 + (gas ? 0.1 : 0) - (brk ? 0.4 : 0);
      c.pitch += (c.landP*(1 - free) + fly*free - c.pitch)*(1 - Math.exp(-(6 + 10*(1 - free))*dt));
    }
  }
  if (c.z > (onTrack ? 40 : gh + 40) || !isFinite(c.z + c.vz + c.x + c.y + c.vx + c.vy + c.a + c.pitch + c.rollG + (c.yr || 0))) resetToTrack(c);                          // safety net
  c.speed = fwd; c.lat = lat;
  if (!locked) rescue(c, n2, dt, gas || brk);
}
// nobody stays stuck: put the car back on the track by itself
function rescue(c, n, dt, trying) {
  const slow = Math.hypot(c.vx, c.vy) < 28 && trying && !c.air && !(c.burn > 0);
  c.stuckT = slow ? c.stuckT + dt : Math.max(0, c.stuckT - dt*2);
  c.farT = state === "race" && n.dist > (assist === "easy" ? TW*1.45 : TW*1.65) || n.dist > 1500 ? c.farT + dt : 0;
  c.flipT = !c.air && (Math.abs(c.pitch) > 1.2 || Math.abs(c.rollG) > 1.2) ? c.flipT + dt : 0;
  if (c.stuckT > 1.8 || c.farT > 1.2 || c.flipT > 2) { resetToTrack(c); if (state !== "menu") flash("BACK ON TRACK", 700); }
  else if (c.wrongT > 1.2 && state === "race") { c.wrongT = -1.5; flash("WRONG WAY!", 900); }
}
let bumpAt = 0;
function bumped(c, power, x, y) {          // power 0..1
  if (c !== me || power < 0.06 || performance.now() - bumpAt < 180) return;
  bumpAt = performance.now(); emit("bump", { power: Math.min(1, power), x, y });
  if (state !== "menu") { shake = Math.max(shake, Math.min(0.4, power*0.5)); }
}
function worldEdge(c) {
  const m = 25; let p = 0;
  if (c.x < m) { p = -c.vx; c.x = m; c.vx = Math.abs(c.vx)*.3; } else if (c.x > WORLD.w - m) { p = c.vx; c.x = WORLD.w - m; c.vx = -Math.abs(c.vx)*.3; }
  if (c.y < m) { p = Math.max(p, -c.vy); c.y = m; c.vy = Math.abs(c.vy)*.3; } else if (c.y > WORLD.h - m) { p = Math.max(p, c.vy); c.y = WORLD.h - m; c.vy = -Math.abs(c.vy)*.3; }
  if (p > 40) bumped(c, p/500, c.x, c.y);
}
// solid things beside the track, sorted into squares so only the closest ones are checked
const SOLID = { src: null, n: -1, cell: 160, map: new Map() }, CAR_R = 15;
function hitSolids(c, pro) {
  const cs = SOLID.cell;
  if (SOLID.src !== treeCols || SOLID.n !== treeCols.length) {
    SOLID.src = treeCols; SOLID.n = treeCols.length; SOLID.map.clear();
    for (const o of treeCols) {
      if (!(o.r > 0)) continue; const R = o.r + CAR_R;
      for (let i = Math.floor((o.x - R)/cs); i <= Math.floor((o.x + R)/cs); i++) for (let j = Math.floor((o.y - R)/cs); j <= Math.floor((o.y + R)/cs); j++) { const k = i*4096 + j; if (!SOLID.map.has(k)) SOLID.map.set(k, []); SOLID.map.get(k).push(o); }
    }
  }
  const near = SOLID.map.get(Math.floor(c.x/cs)*4096 + Math.floor(c.y/cs)); if (!near || c.z - c.gh > 6) return;
  for (const o of near) {
    const dx = c.x - o.x, dy = c.y - o.y, d = Math.hypot(dx, dy) || 1e-3, R = o.r + CAR_R; if (d >= R) continue;
    const nx = dx/d, ny = dy/d; c.x = o.x + nx*R; c.y = o.y + ny*R;
    const vn = c.vx*nx + c.vy*ny; if (vn >= 0) continue;
    c.scrape = 0.1; c.scrX = o.x + nx*o.r; c.scrY = o.y + ny*o.r;          // for the sparks
    c.vx -= vn*nx*1.3; c.vy -= vn*ny*1.3;                                      // glance off, never stick
    const side = Math.sign(-Math.sin(c.a)*nx + Math.cos(c.a)*ny) || 1;
    if (!pro && Math.hypot(c.vx, c.vy) > 20) c.a += side*Math.min(0.12, -vn/2200);   // nose turns away from the tree so you slide past it
    if (-vn > 170) endDrift(c, false);
    bumped(c, -vn/450, o.x, o.y);
  }
}
function landed(c, impact, angErr) {
  if (c !== me) return;
  const racing = state === "race" || state === "free", clean = angErr < 0.22;
  if (assist !== "easy" && angErr > 1.1 && c.airT > 0.25) {                                       // landed on the nose or the back: crash
    c.crash = 1.3; c.tumble = 0; endDrift(c, false); shake = 0.7; landingDust(c.x, c.y, c.gh, c.vx, c.vy, 12); emit("crash", { impact });
    if (racing) flash("CRASH!", 900); return;
  }
  if (c.airT > 0.12 || impact > 6) emit("land", { impact, clean, airT: c.airT });
  if (impact > 6) { landingDust(c.x, c.y, c.gh, c.vx, c.vy, Math.min(10, Math.round(impact/2))); shake = Math.min(0.6, impact*(assist === "pro" ? 0.03 : 0.018)); }
  if (TIRE.scrape && impact > 8 && racing) { c.vx *= 0.86; c.vy *= 0.86; shake = Math.max(shake, 0.35); if (c.airT > 0.25) flash("TOO LOW! IT HIT THE GROUND", 900); }      // no room under the car: it slams down
  if (angErr > 0.55) { const k = assist === "pro" ? 0.6 : 0.85; c.vx *= k; c.vy *= k; if (racing && c.airT > 0.25) flash("ROUGH LANDING", 700); }
  else if (clean && c.airT > 0.35) { if (racing) flash(c.airT > 0.8 ? "BIG AIR – CLEAN!" : "CLEAN LANDING", 700); }
  else if (impact > 16 && assist === "pro") { c.vx *= 0.9; c.vy *= 0.9; }
}
function resetToTrack(c) { if (Watch.on) return;
  const g = c.goodI >= 0 && c.goodI < N ? c.goodI : nearest(c.x, c.y, -1).i, i = (g - 3 + N) % N, t = T[i], h = trackH(Ls[i]);
  Object.assign(c, STILL, { x: t.x, y: t.y, a: t.a, z: h, gh: h, lastGh: h, idx: i });
  c.mx = null; if (Crawl.on && carById(c.car || me.car).crawl) Crawl.reset(c); if (c === me) emit("reset");
}
function collideOthers(dt = 1/60) {
  const pro = assist === "pro", step = Math.min(1, dt * 60);
  for (const o of others.values()) {
    if (o.dx == null) continue;
    if (!o.bot && (o.ph === 1) !== (myPhase() === 1)) continue;   // racers and people just driving around don't bump
    if (Math.abs((o.dz || 0) - me.z) > 1.6) continue;      // one of you is in the air
    const dx = me.x - o.dx, dy = me.y - o.dy, d = Math.hypot(dx, dy);
    if (d > 0.01 && d < 38) {
      const nx = dx/d, ny = dy/d, push = (38 - d);
      me.x += nx*push*0.6*step; me.y += ny*push*0.6*step;
      const rel = (me.vx - (o.vx||0))*nx + (me.vy - (o.vy||0))*ny;
      if (rel < 0) { const k = (pro ? 1.2 : 0.75)*Math.min(1, step + 0.25); me.vx -= rel*nx*k; me.vy -= rel*ny*k; bumped(me, -rel/350, (me.x + o.dx)/2, (me.y + o.dy)/2); }
      if (o.bot) bumpBot(o, -nx, -ny, push*step, Math.max(0, -rel));
    }
  }
}
function lapLogic() {
  if (state !== "race" || me.finished) return;
  const n = nearest(me.x, me.y, me.idx);
  if (n.dist >= TW * 1.15) return;                               // prevent infield shortcutting across parallel track sections
  const target = me.nextCp <= 3 ? Math.floor(me.nextCp*N/4) : Math.floor(N*0.88);
  if (me.nextCp <= 4) {
    const past = (me.idx - target + N + 25) % N;                 // a small short cut over the grass still counts, a big one doesn't
    if (past < 25 + Math.max(25, N*0.12)) me.nextCp++;
  } else if (me.idx < 25) {
    me.laps++; me.nextCp = 1;
    const now = performance.now(), lapT = (now - lapStart)/1000; lapStart = now;
    const delta = best ? lapT - best : 0, isBest = !best || lapT < best; Laps.add(lapT);      // every race counts: career, online, any car and any weather
    if (isBest) { best = lapT; lsSet(bestKey(), String(best)); if (!TRACK.rev) { saveGhost(); if (Career.ev) ghost = null; } flash("BEST LAP " + fmt(lapT), 1200); }      // no ghost car in the career, and none from a track driven backwards
    else flash("LAP " + fmt(lapT) + (delta > 0 ? "  +" + delta.toFixed(2) : ""), 1100);
    emit("lap", { time: lapT, best: isBest, delta, left: LAPS - me.laps });
    ghostRec = []; ghostRecT = 0;
    if (me.laps >= LAPS) finishRace(); else { if (me.laps === LAPS-1) flash("FINAL LAP", 1000); }
  }
}

function progressScore(laps, idx, nextCp) {
  let p = idx; if (nextCp === 1 && idx > N*0.4) p = idx - N;
  return laps*N + p;
}
