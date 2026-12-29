"use strict";
// Drift: how drift cars slide, drift points, painted clip zones and barrels, the drift screen, and the career event type "drift".
// Drift cars are CARS with kind "drift". In a drift event every car gets slippery drift tires, but real drift cars hold bigger angles.

// ---------- how a drift car slides ----------
// me.sl: sliding now. me.ang: how far the nose points away from where the car is going (radians, + = nose to the right).
Object.assign(STILL, { sl: false, ang: 0, angV: 0, tq: 0, donut: false, donutD: 0, burn: 0, burnEnd: false, spinT: 0, spinD: 0, offS: 0, scrape: 0, turnT: 0, auto: 0, autoT: 0 });
const DRIFT = {      // `car` = a real drift car, `any` = another car on drift tires
  car: { angle: 0.98, hold: 0.68, quick: 6.8, side: 1.06, rub: 2.35 },
  any: { angle: 0.76, hold: 0.68, quick: 6.0, side: 1.04, rub: 2.35 },
  easy: { help: 0.74, top: 0.88, safe: 0.66 }, normal: { help: 0, top: 1, safe: 0.78 }, pro: { help: 0, top: 1, safe: 0 },
  turnR: 138, donutR: 54, donutV: 168,
};
const SMOKES = [      // earned with medals
  { id: "white", name: "White", c: null, need: 0 }, { id: "orange", name: "Orange", c: [1.0, 0.36, 0.07], need: 1 }, { id: "blue", name: "Blue", c: [0.10, 0.36, 1.0], need: 2 },
  { id: "pink", name: "Pink", c: [1.0, 0.16, 0.48], need: 3 }, { id: "green", name: "Green", c: [0.14, 0.82, 0.24], need: 4 }, { id: "gold", name: "Gold", c: [1.0, 0.66, 0.08], need: 6 },
];
const Drift = (() => {
  const isEvent = () => typeof Career !== "undefined" && !!Career.ev && Career.ev.type === "drift";
  const driftTrack = () => TRACK.kind === "drift";      // on a drift track every car drifts
  const slides = c => c === me && (carById(me.car).kind === "drift" || isEvent() || driftTrack());
  // reads and removes the drift button, so the race-car drift and its boost never mix in. On a phone one thumb can't hold gas and drift together, so drift also gives gas
  function input(inp) { const d = inp.drift; inp.drift = false; if (d && isTouch && inp.brk <= 0) inp.gas = 1; return d; }

  // Automatic drift, only on drift tracks (the drift button still works everywhere): hold a turn and the car lets go by itself, keep steering and it keeps sliding, let go and it grips again with a small boost.
  // The player always does the steering. In a bend it starts almost at once, on a straight a moment later, so a quick tap to change lanes stays calm. Pro drivers do it all themselves.
  const autoOn = () => assist !== "pro" && TRACK.kind === "drift", pace = () => !autoOn() ? 1 : assist === "easy" ? 0.87 : 0.84;      // pace: sliding costs time, so bots and time goals slow down by as much
  function autoSlide(c, inp, dt, n) {
    if (!autoOn() || inp.gas <= 0 || inp.brk > 0) { c.turnT = c.auto = 0; return false; }
    const s = inp.s, V = Math.hypot(c.vx, c.vy), L = raceLine(), at = sOf(c.x, c.y, n.i), bend = d => Math.abs(s) > 0.4 && lineAt(L.kc, at + V*d)*Math.sign(s) > 0.0011, turn = bend(0.05) || bend(0.35);
    if (!c.sl) { c.turnT = Math.abs(s) > 0.4 && V > 150 && !c.air && !c.off ? c.turnT + dt : 0; c.auto = c.turnT > (turn ? 0.07 : 0.2) ? 0.3 : 0; }
    else if (c.auto > 0) c.auto = turn || Math.abs(s) > 0.4 && s*c.ang > 0 && Math.abs(c.ang) < 0.5 ? 0.3 : c.auto - dt;      // a short let-go does not end it
    return c.auto > 0;
  }
  function step(c, inp, dt, locked, n, want) {
    const real = carById(c.car).kind === "drift", K = real ? DRIFT.car : DRIFT.any, A = DRIFT[assist] || DRIFT.normal, pro = assist === "pro", easy = assist === "easy";
    const gas = inp.gas, brk = inp.brk, s = inp.s, fx = Math.cos(c.a), fy = Math.sin(c.a); let fwd = c.vx*fx + c.vy*fy, lat = -c.vx*fy + c.vy*fx, V = Math.hypot(fwd, lat);
    const self = !want && !locked && !(c.spinT > 0) && autoSlide(c, inp, dt, n); if (self) want = true; if (c.sl) c.autoT = self ? (c.autoT || 0) + dt : c.autoT;
    if (c.air || c.off) c.burn = 0;
    if (c.spinT > 0 && !locked) {                                    // spun out (pro only)
      c.spinT -= dt; const k = Math.exp(-3*dt); c.vx *= k; c.vy *= k; c.yr = c.spinD*8*Math.max(0, c.spinT); c.a += c.yr*dt; c.drifting = V > 60; c.thr = 0;
      const x = Math.cos(c.a), y = Math.sin(c.a); if (c.spinT <= 0) { c.vx *= 0.3; c.vy *= 0.3; } return [c.vx*x + c.vy*y, -c.vx*y + c.vy*x];
    }
    if (!c.sl) {
      if (locked) { c.burn = state === "countdown" && want && gas > 0 ? Math.min(1.4, (c.burn || 0) + dt) : 0; return null; }      // warm the tires at the start lights
      if (c.air || c.off) return null;
      if (!want || gas <= 0) c.burnEnd = false; else if (c.burn >= 2.5 && !(isEvent() && Career.ev.mode === "free")) c.burnEnd = true;      // holding both for long: it drives off by itself
      if (want && !c.burnEnd && gas > 0 && brk <= 0 && V < 90 && fwd > -40 && Math.abs(s) < 0.3) {       // burnout
        c.burn = Math.min(3, (c.burn || 0) + dt); c.thr = Math.min(1, c.thr + dt*8); c.si = 0; const wig = Math.sin(performance.now()*0.011)*0.32*Math.min(1, c.burn*2);
        fwd += (24 - fwd)*Math.min(1, dt*5); lat *= Math.exp(-8*dt); c.yr = wig; c.a += wig*dt; c.steer = -wig; c.ax += (-120 - c.ax)*Math.min(1, dt*6); c.ay = wig*300; c.drifting = false; c.slipR = 0; return [fwd, lat];
      }
      if (c.burn > 0.7 && (!want || c.burnEnd) && gas > 0) { c.bL = c.burn > 1.6 ? 0.5 : 0.35; c.bT = c.bT0 = c.burn > 1.6 ? 1.0 : 0.7; emit("boost", { level: c.burn > 1.6 ? 2 : 1 }); }      // let go: launch
      c.burn = 0;
      let dir = Math.abs(s) > 0.3 ? Math.sign(s) : 0;
      if (!dir && easy && want && V > 150) { const L = raceLine(), k = lineAt(L.kc, sOf(c.x, c.y, n.i) + V*0.35); if (Math.abs(k) > 0.0016) dir = Math.sign(k); }      // easy: hold drift alone and the car picks the side
      if (!want || !dir || fwd < -30 || V < 60 && gas <= 0) return null;
      c.sl = true; c.autoT = 0; c.ang = V > 60 ? -Math.atan2(lat, fwd) : 0; c.angV = (c.yr || 0)*0.3; c.tq = dir*0.55; c.donut = V < 110 && gas > 0; c.donutD = dir; c.offS = 0; endDrift(c, false); c.bT = 0;
    }
    if (locked) { c.sl = false; return null; }
    // the smoothed steering wheel
    const cur = c.si || 0, rate = s === 0 ? 8 : s*cur < 0 ? 11 : easy ? 7 : 6.5; c.si = cur + Math.max(-rate*dt, Math.min(rate*dt, s - cur));
    c.thr += Math.max(-dt*8, Math.min(dt*10, gas - brk - c.thr)); c.bT = Math.max(0, (c.bT || 0) - dt); c.boost = 0; c.charge = 0; c.lane = null; c.wrongT = 0;
    if (V > 45) { const real_ = -Math.atan2(lat, fwd); if (Math.abs(real_ - c.ang) > 0.02) c.ang = real_; }               // a bump changed the direction
    if (Math.abs(c.ang) > 1.9) { c.sl = false; c.donut = false; return null; }
    if (c.air) { c.yr = 0; c.a += 0; c.drifting = false; c.offS = 0; return [fwd, lat]; }                                     // over a jump sideways: keep the angle
    c.offS = c.off ? c.offS + dt : 0; if (c.offS > 0.4) { c.sl = false; c.donut = false; c.rel = 0.4; return null; }          // grass ends the slide
    const psi = V > 45 ? c.a - c.ang : c.a - c.ang, surf = 1 + ((typeof trackMu === "function" ? trackMu() : THEMES[TRACK.theme].mu || 1) - 1)*0.7, grip = TIRE.mu*surf, si = c.si, side = Math.abs(c.ang) > 0.06 ? Math.sign(c.ang) : Math.sign(si) || Math.sign(c.tq) || 1;

    // ---- the angle: steer into it for more, let go to hold it, steer the other way to swing across ----
    c.donut = gas > 0 && (Math.abs(si) > 0.55 || c.donut && s*c.donutD > 0.5) && (want || c.donut) && (c.donut || V < 120);
    if (c.donut) c.donutD = Math.abs(si) > 0.55 ? Math.sign(si) : c.donutD;
    let tq;
    if (c.donut) tq = Math.sign(si)*1.04;
    else if (pro && want) {                                          // no help: the angle keeps growing until you steer against it. Too much and you spin
      tq = c.tq + (s*2.7 + c.tq*(gas > 0 ? 0.62 : 0.2))*dt; if (s*c.tq < 0 && Math.abs(c.ang) < 0.25) tq += s*2*dt; tq = Math.max(-1.6, Math.min(1.6, tq));
    } else if (want) {                                             // a short tap the other way only straightens the path; keep holding and the car swings across
      c.flip = s*side < -0.25 ? (c.flip || 0) + dt : 0; tq = Math.abs(s) <= 0.25 ? side*K.hold : c.flip > 0 && c.flip < 0.22 ? side*K.hold*0.52 : Math.sign(s)*(K.hold + (0.96 - K.hold)*Math.min(1, Math.abs(s)));
    }
    else tq = gas > 0 && s*side > 0.3 && Math.abs(c.ang) > 0.3 ? side*K.hold : 0;                                             // gas + steering keeps a slide alive without the drift button
    if (want && gas <= 0 && !pro) tq *= 1.06;
    if (!c.donut) tq *= sstep(35, 130, V);
    // ---- where the road goes: only easy uses it ----
    let help = 0, hs = 0;
    const L = raceLine(), sNow = sOf(c.x, c.y, n.i), full = Math.min(V/(DRIFT.donutR + (DRIFT.turnR - DRIFT.donutR)*sstep(150, 300, V)), grip*TIRE.g*K.side/Math.max(V, 60));
    if (easy && !c.donut && V > 80) {
      const t = T[n.i], off = -(c.x - t.x)*Math.sin(t.a) + (c.y - t.y)*Math.cos(t.a), roadA = trackAt(sNow).a, err = angDiff(roadA + Math.atan(-off/(80 + V*0.3)), psi), kc = lineAt(L.kc, sNow + V*0.1);
      if (Math.cos(err) > 0) { help = A.help; hs = clamp1((V*kc + err*4.2)/Math.max(full, 0.3)); }
      const ka = lineAt(L.kc, sNow + V*0.32); if (want && Math.abs(ka) > 0.0014 && Math.abs(s) < 0.25) tq = Math.sign(ka)*K.hold*1.05;
    }
    if (!pro || !want) c.tq = tq; else c.tq = tq;
    const w = K.quick*Math.pow(210/TIRE.I, 0.35)*(c.donut ? 0.85 : 1), aim = tq*K.angle*(TIRE.slide || 1); c.angV += (w*w*(aim - c.ang) - 1.92*w*c.angV)*dt; c.angV = Math.max(-4.2, Math.min(4.2, c.angV)); c.ang += c.angV*dt;
    if (pro && Math.abs(c.ang) > 1.5) { c.spinT = 1; c.spinD = Math.sign(c.ang); c.sl = false; c.ang = 0; emit("spin"); flash("SPIN!", 800); return [fwd, lat]; }

    // ---- the path: your steering bends it cleanly, the angle bends it gently too ----
    const share = Math.max(-1.1, Math.min(1.1, c.ang/K.angle)); let turn = share*0.28 + si*0.80; turn = Math.max(-1.08, Math.min(1.08, turn)); turn = turn*(1 - help) + hs*help;
    let bend = turn*full;
    // ---- speed: sliding rubs speed off, the motor pushes against it ----
    let ax;
    if (c.donut) { ax = (DRIFT.donutV - V)*2.6; bend = si*V/DRIFT.donutR*(V < 60 ? V/60 : 1); if (V < 60) { c.angV += 0; bend = si*1.6; } }
    else {
      let thr = c.thr; const lim = A.safe ? safeSpeed(sNow, grip*TIRE.g*A.safe, 900*(TIRE.zip || 1), 0, 0, V) : 1e9; if (V > lim && thr > 0) thr *= 1 - Math.min(0.85, (V - lim)/60);       // eases off the gas when a bend is too tight, like in the other cars
      ax = thr > 0 ? thr*Math.min(TIRE.drive*1.12, grip*2000)*(1 - V/(TIRE.vMax*A.top)) : thr*TIRE.brake*0.75;
      ax -= V*(K.rub*Math.pow(Math.abs(Math.sin(c.ang)), 0.8) + 0.22) + (gas > 0 ? 0 : 130);
    }
    V = Math.max(0, V + ax*dt); const np = psi + bend*dt, was = c.a; c.a = np + c.ang; c.yr = (c.a - was)/dt; fwd = V*Math.cos(c.ang); lat = -V*Math.sin(c.ang);
    c.ax += (ax*0.6 - c.ax)*Math.min(1, dt*12); c.ay = (c.ay || 0) + (bend*V - (c.ay || 0))*Math.min(1, dt*10); c.slipR = c.slipF = -c.ang; c.steer = clamp1(-c.ang/0.72 + si*0.3); c.drifting = Math.abs(c.ang) > 0.16 && V > 45;
    if (!want && Math.abs(c.ang) < 0.09 && Math.abs(c.angV) < 1.4 || V < 45 && (gas <= 0 || brk > 0)) { c.sl = false; c.donut = false; c.rel = 0.4; c.ang = 0; if (c.autoT > 0.8 && V > 120 && gas > 0 && !isEvent()) { const big = c.autoT > 2; c.bL = big ? 0.65 : 0.45; c.bT = c.bT0 = big ? 0.9 : 0.6; emit("boost", { level: big ? 2 : 1 }); } c.autoT = 0; }
    return [fwd, lat];
  }

  // ---------- corners, clip zones and barrels: worked out from the shape of the track ----------
  const ZL = 150, bG = new THREE.Group(); let zones = [], barrels = [], corners = [], zoneMesh = null, barMesh = null; scene.add(bG);
  const wrapS = d => { d %= LEN; return d < -LEN/2 ? d + LEN : d > LEN/2 ? d - LEN : d; };
  const flat = (a, b) => { for (let s = a; s <= b; s += 15) if (trackH(((s % LEN) + LEN) % LEN) > 0.02) return false; return true; };
  function layout() {
    zones = []; barrels = []; corners = [];
    const free = (s, len) => flat(s - 60, s + len + 60) && Math.abs(wrapS(s + len/2)) > 170 && !zones.some(z => Math.abs(wrapS(z.s + z.len/2 - s - len/2)) < (z.len + len)/2 + 50);
    for (const c of CORNERS) {
      const s0 = Ls[c.i0], len = ((Ls[c.i1 % N] - s0) + LEN) % LEN; let pk = c.i, pv = 0; for (let k = 0; k < c.len; k++) { const i = (c.i0 + k) % N; if (Math.abs(CURV[i]) > pv) { pv = Math.abs(CURV[i]); pk = i; } }
      corners.push({ s: Ls[pk], dir: c.dir, turn: c.turn, s0, len });
      const a = Ls[pk] - ZL*0.45; if (free(a, ZL)) { zones.push({ kind: "in", s: a, len: ZL, l0: c.dir*(TW/2 - 66), l1: c.dir*(TW/2 - 9), dir: c.dir }); addBarrel(Ls[pk] + 6, c.dir*(TW/2 + 7)); }
      if (c.turn > 1.25) { const b = s0 + len + 40; if (free(b, ZL*1.25)) { zones.push({ kind: "out", s: b, len: ZL*1.25, l0: -c.dir*(TW/2 - 58), l1: -c.dir*(TW/2 - 9), dir: c.dir }); addBarrel(b + ZL*1.25 + 14, -c.dir*(TW/2 + 7)); } }
    }
    // donut barrels: in the middle of the straightest flat places
    const want = LEN > 7500 ? 2 : 1, spots = []; for (let s = 260; s < LEN - 260; s += 40) { if (!flat(s - 190, s + 190)) continue; let k = 0; for (let d = -160; d <= 160; d += 40) k = Math.max(k, Math.abs(CURV[nearestIdx(((s + d) % LEN + LEN) % LEN)])); if (zones.some(z => Math.abs(wrapS(z.s + z.len/2 - s)) < z.len/2 + 130)) continue; spots.push([k, s]); }
    spots.sort((a, b) => a[0] - b[0]); const got = []; for (const [k, s] of spots) { if (k > 0.004) break; if (got.every(g => Math.abs(wrapS(g - s)) > LEN*0.3)) { got.push(s); addBarrel(s, 0, true); zones.push({ kind: "donut", s: s - 84, len: 168, l0: -84, l1: 84, c: s, turns: 0, done: false }); } if (got.length >= want) break; }
    zones.forEach(z => { z.lit = 0; z.wait = 0; });
  }
  function addBarrel(s, l, donut) { const p = trackAt(s), x = p.x - Math.sin(p.a)*l, y = p.y + Math.cos(p.a)*l; if (treeCols.some(o => Math.hypot(o.x - x, o.y - y) < o.r + 14)) return; const g = Math.abs(l) <= TW/2 ? trackH(((s % LEN) + LEN) % LEN) : terrainH(x, y); barrels.push({ x0: x, y0: y, g, s, donut: !!donut, x, y, z: g, vx: 0, vy: 0, vz: 0, rx: 0, rv: 0, ry: p.a, up: true, t: 0, near: 0 }); }

  const HOT_C = new THREE.Color("#ff6a1f"), LIT_C = new THREE.Color("#45dc86"), DONE_C = new THREE.Color("#5a5f66");
  const paintTex = canvasTex(128, 128, (g, w, h) => {      // diagonal stripes of road paint, a bit worn
    g.clearRect(0, 0, w, h); g.fillStyle = "rgba(255,255,255,.30)"; g.fillRect(0, 0, w, h); g.fillStyle = "#fff"; for (let i = -2; i < 4; i++) { g.beginPath(); g.moveTo(i*64, h); g.lineTo(i*64 + 32, h); g.lineTo(i*64 + 32 + 64, 0); g.lineTo(i*64 + 64, 0); g.fill(); }
    g.globalCompositeOperation = "destination-out"; for (let i = 0; i < 420; i++) { g.fillStyle = "rgba(0,0,0," + (0.1 + Math.random()*0.4) + ")"; g.fillRect(Math.random()*w, Math.random()*h, 1 + Math.random()*2.5, 1 + Math.random()*2); }
  }, true);
  const paintMat = new THREE.MeshLambertMaterial({ color: new THREE.Color(1.5, 1.5, 1.5), map: paintTex, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, emissive: 0xffffff, emissiveMap: paintTex, emissiveIntensity: 0.0 });
  function build() {
    clear(); layout();
    const pos = [], uv = [], cl = [], nr = [], ix = []; const quad = (a, b, c, d, u, col3) => { const k = pos.length/3; for (const p of [a, b, c, d]) { pos.push(p[0], p[1], p[2]); nr.push(0, 1, 0); cl.push(col3.r, col3.g, col3.b); } uv.push(...u); ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); };
    const P = (s, l) => { const p = trackAt(s), w = ((s % LEN) + LEN) % LEN; return [(p.x - Math.sin(p.a)*l)*S, trackH(w) + 0.075, (p.y + Math.cos(p.a)*l)*S]; }, WH = new THREE.Color("#f3f1ec"), solid = [0.77, 0.02, 0.79, 0.02, 0.77, 0.03, 0.79, 0.03];
    for (const z of zones) {
      z.v0 = pos.length/3;
      if (z.kind === "donut") { const c = P(z.c, 0), n = 48, ring = (r0, r1, u) => { for (let i = 0; i < n; i++) { const a = i/n*Math.PI*2, b = (i + 1)/n*Math.PI*2, q = (r, t) => [c[0] + Math.cos(t)*r, c[1], c[2] + Math.sin(t)*r]; quad(q(r0, a), q(r1, a), q(r0, b), q(r1, b), u ? [i/4, 0, i/4, 0.5, (i + 1)/4, 0, (i + 1)/4, 0.5] : solid, HOT_C); } }; ring(3.6, 7.0, 1); ring(7.15, 7.45, 0); ring(3.15, 3.4, 0); }
      else { const m = Math.round(z.len/14), lo = Math.min(z.l0, z.l1), hi = Math.max(z.l0, z.l1); for (let i = 0; i < m; i++) { const a = z.s + z.len*i/m, b = z.s + z.len*(i + 1)/m; quad(P(a, hi), P(a, lo), P(b, hi), P(b, lo), [i*0.34, 0, i*0.34, 0.9, (i + 1)*0.34, 0, (i + 1)*0.34, 0.9], HOT_C); } }
      z.v1 = pos.length/3;
      if (z.kind !== "donut") { const m = Math.round(z.len/14), lo = Math.min(z.l0, z.l1), hi = Math.max(z.l0, z.l1); for (let i = 0; i < m; i++) { const a = z.s + z.len*i/m, b = z.s + z.len*(i + 1)/m; quad(P(a, lo), P(a, lo - 3), P(b, lo), P(b, lo - 3), solid, WH); quad(P(a, hi + 3), P(a, hi), P(b, hi + 3), P(b, hi), solid, WH); } quad(P(z.s - 3, hi + 3), P(z.s - 3, lo - 3), P(z.s, hi + 3), P(z.s, lo - 3), solid, WH); quad(P(z.s + z.len, hi + 3), P(z.s + z.len, lo - 3), P(z.s + z.len + 3, hi + 3), P(z.s + z.len + 3, lo - 3), solid, WH); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nr, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(ix);
    zoneMesh = new THREE.Mesh(g, paintMat); zoneMesh.receiveShadow = true; zoneMesh.renderOrder = -1; bG.add(zoneMesh);
    barMesh = new THREE.InstancedMesh(barrelGeo(), barrelMat, Math.max(1, barrels.length)); barMesh.castShadow = true; barMesh.receiveShadow = !LOW; barMesh.count = barrels.length; barMesh.frustumCulled = false; bG.add(barMesh); barrels.forEach(poseBarrel); barMesh.instanceMatrix.needsUpdate = true;
  }
  function clear() { if (zoneMesh) { zoneMesh.geometry.dispose(); bG.remove(zoneMesh); zoneMesh = null; } if (barMesh) { barMesh.geometry.dispose(); barMesh.dispose(); bG.remove(barMesh); barMesh = null; } zones = []; barrels = []; }
  const barrelMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0 });
  function barrelGeo() {      // a plastic traffic drum with ribs, white bands and a rubber foot. Middle of the drum at y = 0
    const pr = [[0, -1.05], [0.92, -1.05, 2], [0.95, -0.86, 2], [0.76, -0.84, 0], [0.74, -0.42, 0], [0.68, -0.38, 1], [0.68, -0.08, 1], [0.72, -0.04, 0], [0.70, 0.30, 0], [0.64, 0.34, 1], [0.64, 0.62, 1], [0.67, 0.66, 0], [0.63, 0.98, 0], [0.50, 1.05, 0], [0, 1.05, 0]], C = [[0.95, 0.20, 0.02], [0.88, 0.88, 0.86], [0.035, 0.035, 0.04]].map(c => new THREE.Color(...c)), seg = LOW ? 12 : 20, pos = [], cl = [], ix = [];
    for (let i = 1; i < pr.length; i++) { const a = pr[i - 1], b = pr[i], c = C[(b[2] === a[2] || i === 1 ? b[2] : Math.max(0, i % 2 ? b[2] : a[2])) | 0], k = pos.length/3; for (let j = 0; j <= seg; j++) { const t = j/seg*Math.PI*2, x = Math.cos(t), z = Math.sin(t); pos.push(a[0]*x, a[1], a[0]*z, b[0]*x, b[1], b[0]*z); cl.push(c.r, c.g, c.b, c.r, c.g, c.b); if (j < seg) { const q = k + j*2; ix.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  const bq = new THREE.Quaternion(), bq2 = new THREE.Quaternion(), bAx = new THREE.Vector3(), bM = new THREE.Matrix4(), bP = new THREE.Vector3(), bS = new THREE.Vector3(), Y1 = new THREE.Vector3(0, 1, 0);
  function poseBarrel(b, i) { bAx.set(Math.sin(b.ry), 0, -Math.cos(b.ry)); bq.setFromAxisAngle(bAx, -b.rx); bq2.setFromAxisAngle(Y1, b.s); const k = b.up ? 1 : b.t > 4.6 ? Math.max(0.001, 1 - (b.t - 4.6)*3) : 1, lie = Math.abs(Math.sin(b.rx)); bP.set(b.x*S, b.z + 1.05*(1 - lie) + 0.72*lie, b.y*S); barMesh.setMatrixAt(i, bM.compose(bP, bq.multiply(bq2), bS.setScalar(k))); }
  function moveBarrels(dt) {
    let ch = false;
    barrels.forEach((b, i) => {
      if (b.up) {
        const dx = b.x - me.x, dy = b.y - me.y, d = Math.hypot(dx, dy) || 1;
        if (d < 23 && me.z - b.g < 2) { const v = Math.hypot(me.vx, me.vy), nx = dx/d, ny = dy/d; b.up = false; b.t = 0; b.vx = me.vx*0.75 + nx*(60 + v*0.25); b.vy = me.vy*0.75 + ny*(60 + v*0.25); b.vz = 5 + v*0.018; b.ry = Math.atan2(b.vy, b.vx); b.rv = 4 + v*0.012; me.vx *= 0.95; me.vy *= 0.95; emit("bump", { power: 0.12 + v/2600, x: b.x, y: b.y }); if (state !== "menu") shake = Math.max(shake, 0.12); barrelHit(b); }
        return;
      }
      ch = true; b.t += dt; b.vz -= G*0.7*dt; b.z += b.vz*dt; b.x += b.vx*dt; b.y += b.vy*dt; const gnd = trackDist(b.x, b.y) < TW/2 ? groundAt(b.x, b.y, nearest(b.x, b.y, -1).i, 0) : terrainH(b.x, b.y);
      if (b.z < gnd) { b.z = gnd; b.vz = Math.abs(b.vz)*0.32 < 1.4 ? 0 : Math.abs(b.vz)*0.32; const k = Math.exp(-2.6*dt); b.vx *= k; b.vy *= k; b.rv *= Math.exp(-3*dt); if (Math.hypot(b.vx, b.vy) < 25) { const t = Math.PI/2 + Math.PI*Math.round((b.rx - Math.PI/2)/Math.PI); b.rx += (t - b.rx)*Math.min(1, dt*8); b.rv = 0; } }
      b.rx += b.rv*dt;
      if (b.t > 5) { Object.assign(b, { x: b.x0, y: b.y0, z: b.g, vx: 0, vy: 0, vz: 0, rx: 0, rv: 0, up: true, near: 0 }); if (Math.hypot(me.x - b.x, me.y - b.y) < 60) { b.up = false; b.t = 4.95; } }
      poseBarrel(b, i);
    });
    if (ch) barMesh.instanceMatrix.needsUpdate = true;
  }
  function tintZone(z, c) { const a = zoneMesh.geometry.attributes.color; for (let i = z.v0; i < z.v1; i++) a.setXYZ(i, c.r, c.g, c.b); a.needsUpdate = true; }

  // ---------- points ----------
  let G_ = null;      // the running score of one event
  const newScore = ev => ({ ev, total: 0, run: 0, mult: 1, live: false, idle: 0, off: 0, t: 0, side: 0, newSide: 0, sideT: 0, ang: 0, best: 0, longest: 0, maxA: 0, clips: 0, links: 0, donuts: 0, near: 0, lost: 0, spins: 0, prog: -1e9, still: 0, corner: null, lapPts: [], lapAt: 0, turnA: null, turnSum: 0 });
  const MULT_MAX = 6, GRACE = 1.0, OFF_MAX = 0.55, KEEP = { easy: 0.5, normal: 0.2, pro: 0 };      // KEEP: how much of the drift you still get when you crash or leave the road
  function bonus(txt, pts, kind) { const g = G_; if (!g.live) return; pts *= g.mult; g.run += pts; if (pts) callout(txt, "+" + pts.toLocaleString("en-US"), kind); else callout(txt, "x" + g.mult, kind); }
  function link(txt) { const g = G_; g.links++; if (g.mult < (assist === "easy" ? 3 : MULT_MAX)) { g.mult++; emit("dlink", { mult: g.mult }); bonus(txt, 0, "link"); } }
  function bank(quiet) {
    const g = G_; if (!g || !g.live) return; const p = Math.round(g.run/10)*10; g.live = false; g.total += p; g.best = Math.max(g.best, p); g.longest = Math.max(g.longest, g.t);
    if (p >= 300 && !quiet) { callout(p > 40000 ? "Unreal!" : p > 20000 ? "Wild!" : p > 9000 ? "Great!" : p > 3500 ? "Nice!" : "Saved", "+" + p.toLocaleString("en-US"), "bank"); tone(620, 620, 0.12, 0.09, "triangle"); tone(930, 930, 0.22, 0.09, "triangle", 0.08); if (p > 9000) tone(1240, 1240, 0.3, 0.08, "triangle", 0.16); }
    g.run = 0; g.mult = 1; g.t = 0;
  }
  function lose(why) {
    const g = G_; if (!g || !g.live) return; const p = g.run; g.longest = Math.max(g.longest, g.t);
    const keep = KEEP[assist] || 0; if (p > 200) g.lost += p*(1 - keep);
    if (keep && p > 200) { g.run *= keep; bank(true); callout(why, assist === "easy" ? "Half saved" : "Most points lost", "bad"); tone(260, 150, 0.3, 0.12, "triangle"); } else { g.live = false; g.run = 0; g.mult = 1; g.t = 0; if (p > 200) { callout(why, "Points lost", "bad"); tone(260, 150, 0.3, 0.12, "triangle"); } }
  }
  function barrelHit(b) { const g = G_; if (!g || !g.live) return; g.mult = 1; b.near = -1; callout("Barrel!", "Back to x1", "bad"); }
  on("crash", () => lose("Crash!")); on("spin", () => { if (G_) G_.spins++; lose("Spin!"); }); on("reset", () => lose("Reset")); on("bump", d => { if (d.power > 0.36) lose("Crash!"); });
  on("lap", () => { const g = G_; if (g) { if (g.live && g.run > 0) { const m = g.mult, t = g.t; bank(); Object.assign(g, { live: true, mult: m, t, idle: 0 }); }      // crossing the line saves the points, the slide goes on
    g.lapPts.push(g.total - g.lapAt); g.lapAt = g.total; } });
  on("finish", () => { const g = G_; if (!g) return; bank(); g.over = true; setTimeout(() => { if (G_ === g && isEvent() && !Career.res && typeof eventDone !== "function") finish(); }, 900); });

  const nearHit = new Map();
  function tick(dt) {
    const g = G_; if (!g || dt <= 0) return;
    if (barMesh && state !== "menu") moveBarrels(dt);
    for (const z of zones) { if (z.wait > 0) z.wait -= dt; if (z.lit > 0 && (z.lit -= dt) <= 0) tintZone(z, z.done ? DONE_C : HOT_C); }
    if (state !== "race" || me.finished) { g.ang = 0; return; }
    const V = Math.hypot(me.vx, me.vy), nose = V > 50 ? angDiff(me.a, Math.atan2(me.vy, me.vx)) : 0, A = Math.abs(nose)*180/Math.PI, side = Math.sign(nose) || 1;
    const good = A > 13 && A < 105 && V > 80 && !me.air && !me.off && !(me.crash > 0) && !(me.spinT > 0); g.ang = A < 105 ? nose : 0;
    // points only count while you move on around the track, or circle a marked barrel
    const sNow = sOf(me.x, me.y, me.idx), pr = me.laps*LEN + (me.nextCp === 1 && sNow > LEN*0.6 ? sNow - LEN : sNow); if (pr > g.prog + 5) { g.prog = Math.max(g.prog, pr); g.still = 0; } else g.still += dt;
    const lat = (() => { const t = T[me.idx]; return -(me.x - t.x)*Math.sin(t.a) + (me.y - t.y)*Math.cos(t.a); })();
    let ring = null; for (const z of zones) if (z.kind === "donut" && !z.done) { const p = trackAt(z.c); if (Math.hypot(me.x - p.x, me.y - p.y) < 105) ring = [z, p]; }
    const pays = g.still < 3.5 || ring;
    if (good) {
      if (!g.live) { Object.assign(g, { live: true, run: 0, mult: 1, t: 0, side, newSide: side, sideT: 0, corner: null }); }
      g.idle = 0; g.off = 0; g.t += dt; g.maxA = Math.max(g.maxA, A); if (pays) g.run += Math.min(A, 65)*Math.min(V, 560)*dt*0.032*g.mult*(me.donut ? 0.6 : 1);
      // swinging from one side to the other without going straight
      if (A > 18) { if (side === g.newSide) g.sideT += dt; else { g.newSide = side; g.sideT = 0; } if (side !== g.side && g.sideT > 0.16) { g.side = side; g.lastTwist = g.t; if (pays && !me.donut) link("Switch!"); } }
      // one slide through more than one bend
      for (const c of corners) { const d = wrapS(sNow - c.s); if (d >= 0 && d < 60 && g.corner !== c && !me.donut) { if (g.corner && g.lastTwist !== g.t) link("Linked!"); g.corner = c; } }
      // painted zones: any part of the car counts
      for (const z of zones) if (z.kind !== "donut" && z.wait <= 0) { const d = wrapS(sNow - z.s); if (d < -10 || d > z.len + 10) continue; const lo = Math.min(z.l0, z.l1) - 14, hi = Math.max(z.l0, z.l1) + 14; if (lat > lo && lat < hi && A > 16) { z.wait = 12; z.lit = 1.6; tintZone(z, LIT_C); g.clips++; bonus(z.kind === "in" ? "Clip!" : "Wide clip!", Math.round((250 + Math.min(A, 60)*9)/10)*10, "clip"); bell(1318, 0, 0.3, 0.07); } }
      // close to something solid without touching it
      const see = (o, x, y, r) => { const gap = Math.hypot(me.x - x, me.y - y) - r - 15, q = nearHit.get(o); if (gap < 17 && gap > 0 && V > 140) { if (!q) nearHit.set(o, { gap, t: 0 }); else if (q.t === 0) q.gap = Math.min(q.gap, gap); } else if (q && gap >= 17 && q.t === 0) { q.t = 5; g.near++; bonus("So close!", q.gap < 7 ? 500 : 300, "near"); } if (gap <= 0) nearHit.set(o, { gap: 0, t: 3 }); };
      for (const b of barrels) if (b.up && !b.donut) see(b, b.x, b.y, 8); const ns = treeCols.length && SOLID.src === treeCols ? SOLID.map.get(Math.floor(me.x/SOLID.cell)*4096 + Math.floor(me.y/SOLID.cell)) : null; if (ns) for (const o of ns) see(o, o.x, o.y, o.r);
    } else if (g.live) {
      if (me.off && !me.air || me.crash > 0) { g.off += dt; if (g.off > OFF_MAX) lose("Off the road!"); }
      else if (!me.air) { g.off = 0; g.idle += dt; if (g.idle > GRACE) bank(); }
    }
    for (const [o, q] of nearHit) if (q.t > 0 && (q.t -= dt) <= 0) nearHit.delete(o);
    if (ring && good) {      // donuts: count the angle you travel around the barrel
      const [z, p] = ring, a = Math.atan2(me.y - p.y, me.x - p.x); if (z.a != null) { z.sum = (z.sum || 0) + angDiff(a, z.a); if (Math.abs(z.sum) >= Math.PI*2) { z.sum = 0; z.turns++; g.donuts++; z.lit = 1.2; tintZone(z, LIT_C); bonus(z.turns > 1 ? "Double donut!" : "Donut!", 1200, "donut"); link("Donut!"); bell(1568, 0, 0.4, 0.08); if (z.turns >= 2) z.done = true; } } z.a = a;
    }
    for (const z of zones) if (z.kind === "donut") { const far = Math.abs(wrapS(sNow - z.c)) > 400; if (!ring || ring[0] !== z) { z.a = null; if (far) z.sum = 0; } if (far && z.turns) { z.turns = 0; if (z.done) { z.done = false; tintZone(z, HOT_C); } } }
  }

  // ---------- goals ----------
  function lapInfo(def) {      // length and number of bends of any track, without loading it
    if (def._drift) return def._drift; const C = def.ctrl, n = C.length, P = []; for (let i = 0; i < n; i++) { const a = C[(i - 1 + n) % n], b = C[i], c = C[(i + 1) % n], d = C[(i + 2) % n]; for (let k = 0; k < 10; k++) { const t = k/10, t2 = t*t, t3 = t2*t, f = q => 0.5*(2*b[q] + (c[q] - a[q])*t + (2*a[q] - 5*b[q] + 4*c[q] - d[q])*t2 + (3*b[q] - a[q] - 3*c[q] + d[q])*t3); P.push([f(0), f(1)]); } }
    let len = 0, turn = 0, was = null; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], h = Math.atan2(b[1] - a[1], b[0] - a[0]); len += Math.hypot(b[0] - a[0], b[1] - a[1]); if (was != null) turn += Math.abs(angDiff(h, was)); was = h; }
    return def._drift = { len, turn };
  }
  // Measured over 2 laps on the four tracks, points / (track length x laps), with a drift car:
  //   normal help: slow-reacting kid bot 0.4 to 1.5, very slow bot 0.35 to 0.45, good bot 2.5 to 4.2. Easy help: 1.4 to 3.2. No help: 0.2 to 0.9. A race car on drift tires scores about half to two thirds.
  const GOAL_K = [0.35, 1.3, 2.6];
  // points for a bronze, silver or gold drive. level can also be a fraction: goal("docks", 2, 1.5)
  function goal(trackId, laps = 2, level = 0) { const d = TRACKS.find(t => t.id === trackId) || TRACK, q = lapInfo(d), i = Math.max(0, Math.min(1, Math.floor(level))), f = Math.max(-0.6, Math.min(1.5, level - i)); return Math.max(500, Math.round(q.len/BIGGER*laps*(GOAL_K[i] + (GOAL_K[i + 1] - GOAL_K[i])*f)/500)*500); }

  // ---------- one drift event ----------
  // ev.mode: "free" (no goals, drive as long as you like), "run" (three medals), otherwise ev.goal points, or ev.rivals = beat their scores
  function begin(ev) {
    if (!ev.goal && ev.mode !== "run" && ev.mode !== "free" && !(ev.rivals || []).length) ev.goal = goal(ev.track, LAPS, ev.cup ? { rookie: 0.1, pro: 0.6, champ: 1.1 }[ev.cup.id] ?? 0.5 : 0.5);      // league cups read ev.goal to score the rivals
    G_ = newScore(ev); nearHit.clear(); build(); $("drHud").classList.add("show"); document.body.classList.add("drifting"); document.body.classList.toggle("drfree", ev.mode === "free"); hudWas = {}; calls.innerHTML = "";
    const riv = (ev.rivals || []).map((r, i) => ({ name: r.name, color: r.color || BOT_COLORS[i % BOT_COLORS.length], score: r.score || goal(ev.track, LAPS, -0.3 + (r.skill ?? 1)*0.85), now: 0, wob: 0.8 + (i*37 % 10)/25 })).sort((a, b) => b.score - a.score);
    G_.rivals = riv; G_.goals = ev.mode === "run" ? [0, 1, 2].map(l => goal(ev.track, LAPS, l)) : riv.length ? [riv[0].score] : ev.mode === "free" ? [] : [ev.goal || goal(ev.track, LAPS, 0.5)];
    // rivals show their score instead of driving: the track is yours while you drift
    let gone = false; for (const id of [...others.keys()]) if (others.get(id).bot) { others.delete(id); gone = true; } if (gone) { raceIds = [myId]; botLevel = null; placeCar(0); $("hTower").innerHTML = ""; towerRows.clear(); }
    paintGoals();
  }
  function end() { G_ = null; clear(); $("drHud").classList.remove("show"); document.body.classList.remove("drifting", "drfree"); }
  const medalOf = (score, goals) => goals.filter(x => score >= x).length;      // 0 none .. 3 gold
  function outcome() {      // what Career.finish() needs
    bank(); const g = G_, ev = g.ev; const done = Career.s.done[ev.id], old = done && done.score || 0; let r;
    if (ev.mode === "run") { const m = medalOf(g.total, g.goals), was = medalOf(old, g.goals), lines = []; for (let i = was; i < m; i++) lines.push(["First " + MEDALS[i].toLowerCase() + " medal", MEDAL_PAY[i]]); r = { won: m > 0, place: 4 - m, of: 1, share: [0.25, 0.5, 0.75, 1][m], lines }; g.medal = m; }
    else if (g.rivals.length) { const pl = g.rivals.filter(q => q.score > g.total).length + 1; r = { won: pl === 1, place: pl, of: g.rivals.length + 1 }; }
    else r = { won: g.total >= g.goals[0], place: g.total >= g.goals[0] ? 1 : 2, of: 1, share: g.total >= g.goals[0] ? 1 : Math.max(0.2, Math.min(0.6, g.total/g.goals[0]*0.6)) };
    ev.drift = { total: g.total, best: g.best, longest: g.longest, maxAngle: Math.round(g.maxA), clips: g.clips, links: g.links, donuts: g.donuts, near: g.near, laps: g.lapPts, goals: g.goals, medal: g.medal, rivals: g.rivals };       // for any results screen
    return { ...r, score: g.total };
  }
  function finish() { const res = Career.finish(outcome()); if (typeof careerResults !== "function") showEnd(res); }      // only without js/events.js, which asks for the result itself
  if (typeof Career !== "undefined") on("career", d => { if (d.why === "start") { if (d.ev.type === "drift") begin(d.ev); else if (G_) end(); } else if (d.why === "stop") { if (G_) { const g = G_; if (g.ev.mode === "free" && !Career.res) { bank(); const p = Math.min(60, Math.floor(g.total/1200/5)*5); g.ev.earned = p > 0 ? Career.earn(p) : 0; g.ev.total = g.total; } end(); } } });
  const reg = () => { if (typeof registerEventType === "function") registerEventType("drift", { name: "Drift", how: "Slide for points. Hold drift and steer.", icon: "drift", result: () => G_ ? outcome() : {} }); }; if (typeof registerEventType === "function") reg(); else addEventListener("DOMContentLoaded", reg);      // works before or after js/events.js
  // the Leave button goes back to the drift screen when the event came from there
  $("bLeave").addEventListener("click", e => { if (isEvent() && Career.ev.home) { e.stopImmediatePropagation(); Career.quit(); } }, true);

  // ---------- HUD ----------
  const MEDALS = ["Bronze", "Silver", "Gold"], MEDAL_PAY = [100, 200, 400];
  const h = document.createElement("div"); h.id = "drHud"; h.setAttribute("aria-hidden", "true");
  h.innerHTML = `<div class="dr-top"><div class="dr-ang"><b id="drAng">0</b><i>&deg;</i></div><div class="dr-run"><b id="drRun">0</b></div><div class="dr-x" id="drXb"><b id="drX">x1</b></div></div>
<div class="dr-arc"><s></s><i id="drArc"></i></div><div class="dr-keep"><i id="drKeep"></i></div>
<div class="dr-tot"><span>Total</span><b id="drTot">0</b><div class="dr-bar" id="drBar"><i id="drFill"></i><u id="drRiv"></u></div><em id="drGoal"></em></div><div id="drCalls"></div>`;
  document.body.appendChild(h); const calls = $("drCalls"); let hudWas = {}, shown = 0;
  function callout(txt, val, kind) { if (!G_) return; while (calls.children.length > 1) calls.firstChild.remove(); const d = document.createElement("div"); d.className = "dc " + (kind || ""); d.innerHTML = esc(txt) + "<b>" + esc(val) + "</b>"; calls.appendChild(d); setTimeout(() => d.remove(), kind === "bank" || kind === "bad" ? 1700 : 1150); }
  function put(id, k, v, f) { if (hudWas[k] !== v) { hudWas[k] = v; f($(id), v); } }
  function paintGoals() { const g = G_, b = $("drBar"); b.querySelectorAll("s").forEach(x => x.remove()); b.style.display = $("drGoal").style.display = g.goals.length ? "" : "none"; g.top = g.goals.length ? g.goals[g.goals.length - 1]*(g.ev.mode === "run" ? 1 : 1.15) : 1; g.goals.forEach((v, i) => { const s = document.createElement("s"); s.style.left = v/g.top*100 + "%"; if (g.ev.mode === "run") s.className = "m" + i; b.appendChild(s); }); }
  const short = n => n >= 10000 ? (n/1000).toFixed(n >= 100000 ? 0 : 1).replace(/\.0$/, "") + "k" : Math.round(n).toLocaleString("en-US");
  function draw(dt) {
    const g = G_; if (!g) return; const num = n => Math.round(n).toLocaleString("en-US"), T0 = (el, v) => el.textContent = v;
    const a = g.live ? Math.round(Math.abs(g.ang)*180/Math.PI) : 0; put("drHud", "live", g.live, (el, v) => el.classList.toggle("live", v)); put("drAng", "a", a, T0); put("drRun", "r", num(g.run/10)*1 === 0 ? "0" : num(Math.round(g.run/10)*10), T0); put("drX", "x", "x" + g.mult, (el, v) => { el.textContent = v; const p = $("drXb"); p.dataset.n = g.mult; p.classList.remove("pop"); if (g.mult > 1) { void p.offsetWidth; p.classList.add("pop"); } });
    const w = Math.max(-1, Math.min(1, g.live ? -g.ang/1.1 : 0)); put("drArc", "w", w.toFixed(2), el => { el.style.transform = `scaleX(${w.toFixed(3)})`; }); put("drKeep", "k", (g.live ? Math.max(0, 1 - g.idle/GRACE - g.off/OFF_MAX) : 0).toFixed(2), (el, v) => el.style.transform = "scaleX(" + v + ")"); put("drHud", "risk", g.live && g.off > 0, (el, v) => el.classList.toggle("risk", v));
    shown = g.total < shown || g.total - shown < 5 ? g.total : shown + (g.total - shown)*Math.min(1, dt*7); put("drTot", "t", num(Math.round(shown/10)*10), T0);
    if (!g.goals.length) return; put("drFill", "f", Math.min(1, shown/g.top).toFixed(3), (el, v) => el.style.transform = "scaleX(" + v + ")");
    let txt; if (g.ev.mode === "run") { const m = medalOf(g.total, g.goals); txt = m > 2 ? "Gold!" : MEDALS[m] + " " + short(g.goals[m]); put("drBar", "m", m, (el, v) => el.dataset.m = v); }
    else if (g.rivals.length) { const f = Math.max(0, Math.min(1, g.prog/(LEN*LAPS))), r = g.rivals[0]; for (const q of g.rivals) { const n = LAPS*Math.max(3, corners.length), u = f*n, i = Math.floor(u); q.now = me.finished ? q.score : q.score*Math.min(1, (i + sstep(0.35, 0.9, u - i))/n*(q.wob + (1 - q.wob)*f)); } txt = r.name + " " + short(r.now); put("drRiv", "rv", Math.min(1, r.now/g.top).toFixed(3), (el, v) => { el.style.left = v*100 + "%"; el.style.background = r.color; el.style.display = "block"; }); put("drBar", "ah", g.total > r.now ? 3 : 0, (el, v) => el.dataset.m = v); }
    else { txt = g.total >= g.goals[0] ? "Goal done!" : "Goal " + short(g.goals[0]); put("drBar", "m", g.total >= g.goals[0] ? 3 : 0, (el, v) => el.dataset.m = v); }
    if (g.ev.mode === "run" || !g.rivals.length) put("drRiv", "rv", "no", el => el.style.display = "none"); put("drGoal", "gt", txt, T0);
  }
  const D = { auto: true }; let was = performance.now(); (function loop(now) { requestAnimationFrame(loop); const dt = Math.min(0.05, Math.max(0, (now - was)/1000)); was = now; if (D.auto && G_) { tick(dt); draw(dt); } })(was);

  // ---------- smoke colours ----------
  let smokeId = "white"; try { smokeId = localStorage.getItem("rc_smoke") || "white"; } catch {}
  const runId = id => "drift_" + id, list = () => { const d = TRACKS.filter(t => t.kind === "drift"); return d.length ? d : TRACKS; };
  const medals = id => medalOf((Career.s.done[runId(id)] || {}).score || 0, [0, 1, 2].map(l => goal(id, 2, l)));
  const allMedals = () => TRACKS.reduce((a, t) => a + medals(t.id), 0);
  const smokeNow = () => { const q = SMOKES.find(x => x.id === smokeId); return q && allMedals() >= q.need ? q : SMOKES[0]; };
  let smokeC = null; const setSmoke = id => { smokeId = id; try { localStorage.setItem("rc_smoke", id); } catch {} smokeC = smokeNow().c; };
  if (typeof Career !== "undefined") { smokeC = smokeNow().c; on("career", d => { if (d.why === "start") smokeC = smokeNow().c; }); }

  return Object.defineProperties(D, Object.getOwnPropertyDescriptors({ on: slides, pace, input, step, tick, draw, build, clear, bank, goal, medals, allMedals, setSmoke, list, runId, MEDALS, MEDAL_PAY, medalOf, get smoke() { return smokeC; }, get smokeId() { return smokeNow().id; }, get score() { return G_; }, get zones() { return zones; }, get barrels() { return barrels; }, get corners() { return corners; } }));
})();
const driftGoal = Drift.goal;      // for the story and the leagues: driftGoal(trackId, laps, level) with level 0 = bronze, 1 = silver, 2 = gold

// ---------- the drift screen ----------
const DRIFT_RIVALS = [["Sideways Sam", "#1f6fe8", 0.35], ["Tire Tina", "#f05aa8", 1.15], ["Smoky Jo", "#8a3df0", 1.95]];
const drMedal = (i, on) => `<svg class="md md${i}${on ? " on" : ""}" viewBox="0 0 24 30" aria-hidden="true"><path class="rb" d="M6 1h5l3 11H9zM18 1h-5l-3 11h5z"/><circle cx="12" cy="19" r="9.5"/><path class="st" d="M12 13l1.8 3.9 4.2.5-3.1 2.9.8 4.2L12 22.400l-3.700 2.100.8-4.200L6 17.400l4.200-.5z"/></svg>`;
(() => {
  const d = document.createElement("div"); d.className = "overlay panel full"; d.id = "drift"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "Drift");
  d.innerHTML = `<div class="sheet"><header class="dh"><button class="btn" id="drBack">${icon("back")}Back</button><h2>Drift</h2><p class="hint">Hold a turn and the car drifts by itself. Hold ${isTouch ? "Drift" : "<kbd>Space</kbd>"} to slide even more. Big angles and long slides score more.</p><span class="cash"></span></header>
<div class="db"><div class="dl" id="drList" role="group" aria-label="Track"></div><section class="dt"><div class="dmap" id="drMap"></div><div class="dinfo"><h2 id="drName"></h2><ul id="drGoals"></ul><p class="dbest" id="drBest"></p></div>
<div class="dacts"><button class="btn hot" id="drRunB">Medal run</button><button class="mode" id="drBattle"><i class="rv"></i><span><b id="drBt"></b><small id="drBs"></small></span></button><button class="mode" id="drFree">${icon("drift")}<span><b>Free drift</b><small>No clock. Earn money while you slide.</small></span></button></div>
<div class="dsmk"><span class="lbl">Smoke color <small id="drSmkN"></small></span><div id="drSmk"></div></div><p class="note" id="drNote"></p></section></div></div>`;
  document.body.appendChild(d); PANELS.push("drift");
  const e = document.createElement("div"); e.className = "overlay panel"; e.id = "driftEnd"; e.setAttribute("role", "dialog"); e.setAttribute("aria-label", "Drift results"); e.innerHTML = `<div class="sheet"><h2 id="deT"></h2><div class="dscore" id="deS"></div><div class="dmd" id="deM"></div><table class="res" id="deR"></table><dl class="dstat" id="deF"></dl><p class="dpay" id="deP"></p><div class="acts"><button class="btn hot" id="deN">Continue</button><button class="btn" id="deA">Drift again</button></div></div>`;
  document.body.appendChild(e); PANELS.push("driftEnd");
  for (const id of ["drift", "driftEnd"]) $(id).addEventListener("keydown", q => { if (q.key !== "Escape" && q.target.closest("button")) q.stopPropagation(); });
})();
let drPick = null, drFrom = null;
const drCar = () => { const own = Object.keys(Career.s.cars).filter(Career.exists), cur = Career.s.car; if (carById(cur).kind === "drift") return cur; return own.find(id => carById(id).kind === "drift") || cur; };
function drRival(id) { let k = 0; while (k < 2 && (Career.s.done["driftb_" + id + "_" + k] || {}).won) k++; return k; }
function renderDrift() {
  const L = Drift.list(), t = L.find(x => x.id === drPick) || L[0], pay = 160, m = Drift.medals(t.id), sc = (Career.s.done[Drift.runId(t.id)] || {}).score || 0, k = drRival(t.id), [rn, rc] = DRIFT_RIVALS[k], num = n => n.toLocaleString("en-US"); drPick = t.id;
  document.querySelectorAll("#drift .cash").forEach(x => x.textContent = money(Career.s.money));
  $("drList").innerHTML = L.map(x => { const q = Drift.medals(x.id); return `<button type="button" class="trk${x.id === t.id ? " on" : ""}" aria-pressed="${x.id === t.id}" data-id="${esc(x.id)}">${trackSvg(x)}<span>${esc(x.name)}<em>${[0, 1, 2].map(i => drMedal(i, i < q)).join("")}</em></span></button>`; }).join("");
  $("drMap").innerHTML = trackSvg(t); $("drName").textContent = t.name;
  $("drGoals").innerHTML = [0, 1, 2].map(i => `<li class="${i < m ? "got" : ""}">${drMedal(i, i < m)}<span>${Drift.MEDALS[i]}</span><b>${num(Drift.goal(t.id, 2, i))}</b><small>${i < m ? "Done" : "+" + money(Drift.MEDAL_PAY[i])}</small></li>`).join("");
  $("drBest").textContent = sc ? "Your best: " + num(sc) + " points" : "2 laps. Points for angle, speed and clip zones."; $("drBt").textContent = "Beat " + rn; $("drBs").textContent = num(Math.round(Drift.goal(t.id, 2, -0.3 + DRIFT_RIVALS[k][2]*0.85))) + " points, wins " + money(200 + k*100); $("drBattle").querySelector(".rv").style.background = rc;
  const n = Drift.allMedals(), cur = Drift.smokeId, nx = SMOKES.find(q => q.need > n); $("drSmkN").textContent = nx ? n + " of " + nx.need + (nx.need === 1 ? " medal for " : " medals for ") + nx.name.toLowerCase() : "All unlocked";
  $("drSmk").innerHTML = SMOKES.map(q => { const c = q.c ? "rgb(" + q.c.map(v => Math.round(Math.pow(v, 0.45)*255)).join() + ")" : "#eceae6"; return `<button type="button" class="sw${q.id === cur ? " on" : ""}" data-s="${q.id}" style="background:${c}" ${q.need > n ? "disabled" : ""} aria-pressed="${q.id === cur}" aria-label="${q.name} smoke${q.need > n ? ", needs " + q.need + (q.need === 1 ? " medal" : " medals") : ""}" title="${q.need > n ? q.need + (q.need === 1 ? " medal" : " medals") : q.name}">${q.need > n ? "<b>" + q.need + "</b>" : ""}</button>`; }).join("");
}
function openDrift(note) {
  show("menu", false); renderDrift(); const real = carById(drCar()).kind === "drift"; $("drNote").textContent = typeof note === "string" && note ? note : real ? "" : "Any car can drift here. A real drift car holds bigger angles and scores more."; show("drift", true); setTimeout(() => { if ($("drift").classList.contains("show")) $("drRunB").focus({ preventScroll: true }); }, 40);
}
function closeDrift() { show("drift", false); if (typeof openCareer === "function") openCareer(); else show("menu", true); }
function startDrift(mode) {
  const t = TRACKS.find(x => x.id === drPick), k = drRival(t.id), R = DRIFT_RIVALS[k], base = { track: t.id, type: "drift", car: drCar(), wx: "clear", home: true, back: () => openDrift(ev.earned ? "Nice sliding! You earned " + money(ev.earned) + " for " + ev.total.toLocaleString("en-US") + " points." : "") , done: () => openDrift() };
  const ev = mode === "run" ? { ...base, mode, id: Drift.runId(t.id), name: "Medal run", laps: 2, prize: 160, first: 0 } : mode === "battle" ? { ...base, mode, id: "driftb_" + t.id + "_" + k, name: "Beat " + R[0], laps: 2, prize: 200 + k*100, first: 70, rivals: [{ name: R[0], color: R[1], skill: R[2] }] } : { ...base, mode: "free", id: "driftfree", name: "Free drift", laps: 99, prize: 0 };
  Career.start(ev);
}
function showEnd(r) {      // only used until js/leagues.js brings the shared results screen
  const q = r.ev.drift, num = n => Math.round(n).toLocaleString("en-US"), run = r.ev.mode === "run";
  $("deT").textContent = run ? (q.medal ? Drift.MEDALS[q.medal - 1] + " medal!" : "No medal yet") : r.won ? "You win!" : "Not this time"; $("deT").className = r.won ? "win" : ""; $("deS").innerHTML = num(q.total) + "<small>points</small>";
  $("deM").innerHTML = run ? [0, 1, 2].map(i => `<span class="${i < q.medal ? "got" : ""}">${drMedal(i, i < q.medal)}${num(q.goals[i])}</span>`).join("") : "";
  $("deR").innerHTML = q.rivals.length ? [...q.rivals.map(x => ({ n: x.name, c: x.color, s: x.score })), { n: me.name, c: me.color, s: q.total, me: 1 }].sort((a, b) => b.s - a.s).map((x, i) => `<tr class="${i ? "" : "first "}${x.me ? "me" : ""}"><td class="p">${i + 1}</td><td class="n"><i style="background:${x.c}"></i>${esc(x.n)}</td><td class="t">${num(x.s)}</td></tr>`).join("") : "";
  $("deF").innerHTML = [["Best slide", num(q.best)], ["Longest", q.longest.toFixed(1) + " s"], ["Biggest angle", q.maxAngle + "°"], ["Clips", q.clips], ["Links", q.links], ["Donuts", q.donuts]].map(x => `<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join("");
  $("deP").innerHTML = r.lines.map(l => `<span>${esc(l[0])}<b>+${money(l[1])}</b></span>`).join("") + `<span class="sum">Money<b>${money(Career.s.money)}</b></span>`; show("driftEnd", true);
}
$("drBack").onclick = closeDrift; $("drRunB").onclick = () => startDrift("run"); $("drBattle").onclick = () => startDrift("battle"); $("drFree").onclick = () => startDrift("free");
$("deN").onclick = () => Career.next(); $("deA").onclick = () => { show("driftEnd", false); Career.retry(); };
$("drList").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { drPick = b.dataset.id; renderDrift(); $("drList").querySelector(".on").focus({ preventScroll: true }); } });
$("drSmk").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { Drift.setSmoke(b.dataset.s); renderDrift(); const f = $("drSmk").querySelector(".on"); if (f) f.focus({ preventScroll: true }); } });
addEventListener("keydown", e => { if (e.key === "Escape" && $("drift").classList.contains("show")) closeDrift(); });
on("career", d => { if (d.why === "save" && $("drift").classList.contains("show")) renderDrift(); });
