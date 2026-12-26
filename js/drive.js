"use strict";
// Input, car physics, collisions, laps.
// ---------- input ----------
const key = { up:false, down:false, left:false, right:false, drift:false };
const KMAP = { ArrowUp:"up", KeyW:"up", ArrowDown:"down", KeyS:"down", ArrowLeft:"left", KeyA:"left", ArrowRight:"right", KeyD:"right", Space:"drift", ShiftLeft:"drift" };
addEventListener("keydown", e => { if (document.activeElement && document.activeElement.tagName === "INPUT") return;
  if (e.code === "KeyR" && state !== "menu" && state !== "countdown" && !e.repeat) { resetToTrack(me); return; }
  if (e.code === "KeyC" && !e.repeat) { cycleCam(); return; }
  const k = KMAP[e.code]; if (k) { key[k] = true; e.preventDefault(); } initAudio(); });
addEventListener("keyup", e => { const k = KMAP[e.code]; if (k) key[k] = false; });
addEventListener("blur", () => { for (const k in key) key[k] = false; });
[["tL","left"],["tR","right"],["tG","up"],["tB","down"],["tD","drift"]].forEach(([id, k]) => {
  const el = $(id);
  const on = e => { e.preventDefault(); key[k] = true; el.classList.add("on"); initAudio(); };
  const offf = e => { e.preventDefault(); key[k] = false; el.classList.remove("on"); };
  el.addEventListener("pointerdown", on); el.addEventListener("pointerup", offf); el.addEventListener("pointercancel", offf); el.addEventListener("pointerleave", offf);
});

// ---------- player / physics ----------
const myId = Math.random().toString(36).slice(2, 10);
const me = { id: myId, name: "", color: COLORS[0], x:0, y:0, z:0, vz:0, a:0, vx:0, vy:0, steer:0, idx:-1, nextCp:1, laps:0, off:false, finished:false, time:0, speed:0, lat:0, air:false, airT:0, gh:0, lastGh:0, pitch:0 };
const others = new Map();
let myMesh = null;
const carMeshes = new Map();

function gridSpot(slot) {
  const row = Math.floor(slot/2), col = slot%2;
  const i = (N - 7 - row*5 + N) % N, t = T[i], o = (col ? 1 : -1) * 42;
  return { x: t.x - Math.sin(t.a)*o, y: t.y + Math.cos(t.a)*o, a: t.a, i };
}
function placeCar(slot) {
  const g = gridSpot(slot);
  Object.assign(me, { x:g.x, y:g.y, z:0, vz:0, a:g.a, vx:0, vy:0, steer:0, idx:g.i, nextCp:1, laps:0, finished:false, time:0, air:false, airT:0, gh:0, lastGh:0, pitch:0, pitchV:0, crash:0, tumble:0, yr:0, thr:0, ax:0 });
  ghostRec = []; ghostRecT = 0;
}

// loose dirt: grip shifts with weight transfer, real-scale gravity, mid-air pitch control, landings that matter
const PH = { maxF: 700 };
// 1/10 scale 4WD short-course truck. Units: world px (≈1 cm), seconds.
const TIRE_BASE = { a: 16, b: 14, h: 5, I: 210, g: 1500, mu: 1.0, muOff: 0.72, B: 7.5, C: 1.45, maxDelta: 0.5, drive: 1450, brake: 1900, vMax: 760, vRev: 220 };
let TIRE = { ...TIRE_BASE };
const SETUP_DEF = { grip: 0.5, steer: 0.5, susp: 0.5, gear: 0.5, bal: 0.5 };
let setup = (() => { try { return { ...SETUP_DEF, ...JSON.parse(localStorage.getItem("rc_setup") || "{}") }; } catch { return { ...SETUP_DEF }; } })();
function applyCarPhysics() {
  const t = { ...TIRE_BASE, ...carById(me.car).phys };
  t.mu *= 0.9 + 0.2*setup.grip; t.muOff *= 0.9 + 0.2*setup.grip;           // softer tire compound = more grip
  t.maxDelta = 0.38 + 0.24*setup.steer;                                       // steering throw
  t.h *= 0.75 + 0.5*setup.susp;                                               // soft springs = more weight transfer
  t.vMax *= 0.88 + 0.24*setup.gear; t.drive *= 1.12 - 0.24*setup.gear;       // gearing: punch vs top speed
  const sh = (setup.bal - 0.5)*4; t.a += sh; t.b -= sh;                       // battery position: front or rear weight
  TIRE = t;
}
const AIR_PITCH = { throttle: 2.0, brake: -3.6, maxRate: 4.0 };   // rad/s² from spinning the wheels in the air
let shake = 0;
function physics(c, inp, dt, locked) {
  if (c.crash > 0) {                       // tumbling after a bad landing
    c.crash -= dt; c.vx *= Math.exp(-2.5*dt); c.vy *= Math.exp(-2.5*dt);
    c.x += c.vx*dt; c.y += c.vy*dt; c.tumble += dt*9;
    if (c.crash <= 0) { c.tumble = 0; resetToTrack(c); }
    return;
  }
  // ---- sim-style 4WD tire model (bicycle model, slip angles, weight transfer, friction circle) ----
  let fx = Math.cos(c.a), fy = Math.sin(c.a);
  let fwd = c.vx*fx + c.vy*fy, lat = -c.vx*fy + c.vy*fx;
  const n = nearest(c.x, c.y, c.idx); c.idx = n.i;
  c.off = n.d > TW/2 - 6;
  const air = c.air;
  const gas = !locked && inp.up, brk = !locked && inp.down;
  // trigger and servo are not instant, like a real radio
  const thrWant = locked ? 0 : (gas ? 1 : 0) - (brk ? 1 : 0);
  c.thr = (c.thr || 0) + Math.max(-dt*9, Math.min(dt*9, thrWant - (c.thr || 0)));
  const s = locked ? 0 : (inp.left ? -1 : 0) + (inp.right ? 1 : 0);
  const v = Math.abs(fwd);
  const maxSteer = 1 - Math.min(0.6, v/TIRE.vMax*0.7);                       // steering dual-rate at speed
  let steerWant = s*maxSteer;
  if (!air && v > 60) { const arNow = Math.atan2(lat - TIRE.b*c.yr, Math.max(v, 110)); steerWant += Math.max(-0.5, Math.min(0.5, -arNow*0.6)); }   // light countersteer help
  c.steer += Math.max(-dt*7, Math.min(dt*7, steerWant - c.steer));          // servo speed
  c.yr = c.yr || 0;
  const mu = (c.off ? TIRE.muOff : TIRE.mu) * (THEMES[TRACK.theme].mu || 1);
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
  const drifting = !air && Math.abs(c.slipR || 0) > 0.16 && v > 120;
  c.a += c.yr*dt;
  fx = Math.cos(c.a); fy = Math.sin(c.a);
  c.vx = fwd*fx - lat*fy; c.vy = fwd*fy + lat*fx;
  c.x += c.vx*dt; c.y += c.vy*dt;
  if (c.x < 25) { c.x = 25; c.vx = Math.abs(c.vx)*.3; } if (c.x > WORLD.w-25) { c.x = WORLD.w-25; c.vx = -Math.abs(c.vx)*.3; }
  if (c.y < 25) { c.y = 25; c.vy = Math.abs(c.vy)*.3; } if (c.y > WORLD.h-25) { c.y = WORLD.h-25; c.vy = -Math.abs(c.vy)*.3; }
  // vertical: the ground pushes you up ramps; past the lip you fly
  const n2 = nearest(c.x, c.y, c.idx);
  const gh = groundAt(c.x, c.y, n2.i, n2.d);
  const step = gh - c.lastGh; c.lastGh = gh; c.gh = gh;
  // the ground can only push as fast as a ramp face allows; a sudden step (hitting a jump from the side) is climbed, not a launch
  const gvel = Math.abs(step) > 0.5 ? 0 : Math.max(-30, Math.min(30, dt > 0 ? step/dt : 0));
  c.vz -= G*dt; c.vz = Math.max(-60, Math.min(30, c.vz)); c.z += c.vz*dt;
  const sNow = sOf(c.x, c.y, n2.i), dir = Math.cos(angDiff(c.a, T[n2.i].a));
  const slopeAng = n2.d <= TW/2 ? Math.atan((trackH(sNow + 6*dir) - trackH(sNow - 6*dir))/(12*S)) : 0;
  if (c.z <= gh) {
    if (c.air) landed(c, gvel - c.vz, Math.abs(c.pitch - slopeAng));
    c.z = gh; c.vz = Math.max(gvel, -2); c.air = false; c.pitchV = 0;
    c.pitch += (slopeAng - c.pitch)*Math.min(1, dt*14);
  } else if (c.z > gh + 0.06) {
    if (!c.air) { c.airT = 0; c.pitchV = gas ? 0 : -0.9; }               // lifting off the gas at the lip noses you down
    c.air = true; c.airT += dt;
    // real RC trick: throttle in the air lifts the nose, brake drops it
    if (gas) c.pitchV += AIR_PITCH.throttle*dt;
    if (brk) c.pitchV += AIR_PITCH.brake*dt;
    c.pitchV = Math.max(-AIR_PITCH.maxRate, Math.min(AIR_PITCH.maxRate, c.pitchV));
    c.pitch += c.pitchV*dt; c.pitch = Math.max(-1.4, Math.min(1.4, c.pitch));
  }
  if (c.z > 40 || !isFinite(c.z)) resetToTrack(c);                          // safety net
  c.speed = fwd; c.lat = lat; c.drifting = drifting;
}
function landed(c, impact, angErr) {
  if (c !== me) return;
  const racing = state === "race" || state === "free";
  if (angErr > 1.1 && c.airT > 0.25) {                                       // landed on the nose or the back: crash
    c.crash = 1.3; c.tumble = 0; thud(20); shake = 0.7; landingDust(c.x, c.y, c.gh, c.vx, c.vy, 12);
    if (racing) flash("CRASH!", 900); return;
  }
  if (impact > 6) { thud(impact); landingDust(c.x, c.y, c.gh, c.vx, c.vy, Math.min(10, Math.round(impact/2))); shake = Math.min(0.6, impact*0.03); }
  if (angErr > 0.55) { c.vx *= 0.6; c.vy *= 0.6; if (racing) flash("ROUGH LANDING", 700); }
  else if (angErr < 0.22 && c.airT > 0.35) { if (racing) flash(c.airT > 0.8 ? "BIG AIR – CLEAN!" : "CLEAN LANDING", 700); }
  else if (impact > 16) { c.vx *= 0.9; c.vy *= 0.9; }
}
function resetToTrack(c) {
  const n = nearest(c.x, c.y, -1), i = (n.i - 3 + N) % N, t = T[i];
  Object.assign(c, { x: t.x, y: t.y, a: t.a, vx: 0, vy: 0, z: trackH(Ls[i]), vz: 0, lastGh: trackH(Ls[i]), idx: i, air: false, pitch: 0, pitchV: 0, crash: 0, tumble: 0, yr: 0, thr: 0, ax: 0 });
  c.mx = null;
}
function collideOthers() {
  for (const o of others.values()) {
    if (o.dx == null) continue;
    if (!o.bot && (o.ph === 1) !== (myPhase() === 1)) continue;   // racers and people just driving around don't bump
    if (Math.abs((o.dz || 0) - me.z) > 1.6) continue;      // one of you is in the air
    const dx = me.x - o.dx, dy = me.y - o.dy, d = Math.hypot(dx, dy);
    if (d > 0.01 && d < 38) {
      const nx = dx/d, ny = dy/d, push = (38 - d);
      me.x += nx*push*0.6; me.y += ny*push*0.6;
      const rel = (me.vx - (o.vx||0))*nx + (me.vy - (o.vy||0))*ny;
      if (rel < 0) { me.vx -= rel*nx*1.2; me.vy -= rel*ny*1.2; }
    }
  }
}
function lapLogic() {
  if (state !== "race" || me.finished) return;
  const target = Math.floor(me.nextCp*N/4);
  if (me.nextCp <= 3) {
    const diff = Math.abs(me.idx - target);
    if (Math.min(diff, N - diff) < 25) me.nextCp++;
  } else if (me.idx < 25) {
    me.laps++; me.nextCp = 1;
    const now = performance.now(), lapT = (now - lapStart)/1000; lapStart = now;
    const delta = best ? lapT - best : 0;
    if (!best || lapT < best) { best = lapT; localStorage.setItem("rc_best_" + TRACK.id, String(best)); saveGhost(); flash("BEST LAP " + fmt(lapT), 1200); submitLap(lapT); }
    else flash("LAP " + fmt(lapT) + "  +" + delta.toFixed(2), 1100);
    ghostRec = []; ghostRecT = 0;
    if (me.laps >= LAPS) finishRace(); else { beep(880, .12); if (me.laps === LAPS-1) flash("FINAL LAP", 1000); }
  }
}

function progressScore(laps, idx, nextCp) {
  let p = idx; if (nextCp === 1 && idx > N*0.75) p = idx - N;
  return laps*N + p;
}
