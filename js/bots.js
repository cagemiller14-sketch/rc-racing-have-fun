"use strict";
// Computer drivers.
// ---------- bots ----------
// A bot follows the racing line, brakes for corners based on how sharp they are, and flies the same jumps you do.
const BOT_LEVELS = {
  easy:   { label: "Easy",   speed: 0.70, grip: 0.72, accel: 0.70, wobble: 26, mistakes: 0.06 },
  medium: { label: "Medium", speed: 0.85, grip: 0.86, accel: 0.85, wobble: 14, mistakes: 0.025 },
  hard:   { label: "Hard",   speed: 0.98, grip: 1.00, accel: 1.00, wobble: 5,  mistakes: 0.0 },
};
const BOT_NAMES = { easy: ["Rookie Rex", "Pebbles", "Slowpoke"], medium: ["Dusty", "Rally Ray", "Mudflap"], hard: ["Blaze", "Apex", "Nitro Nia"] };
const BOT_COLORS = ["#2b7bff", "#ffd21f", "#2fbf4a", "#a24bff", "#ff5fa2", "#ff8a1f"];
let botLevel = null;
function makeBots(level) {
  for (const id of [...others.keys()]) if (others.get(id).bot) others.delete(id);
  botLevel = level;
  const cars = CARS.map(c => c.id).filter(id => id !== "monster");
  BOT_NAMES[level].forEach((name, k) => {
    const color = BOT_COLORS.filter(c => c !== me.color)[k];
    others.set("bot" + k, { bot: true, lvl: BOT_LEVELS[level], pace: [1.0, 0.965, 0.93][k], name, color, car: cars[(k*2 + level.length) % cars.length], x: null });
  });
}
function initBot(o, slot) {
  const g = gridSpot(slot), t = T[g.i];
  o.s = sOf(g.x, g.y, g.i); if (o.s > LEN/2) o.s -= LEN;   // behind the line: lap 1 starts when it crosses
  o.lane = -Math.sin(t.a)*(g.x - t.x) + Math.cos(t.a)*(g.y - t.y);
  o.laneWant = o.lane; o.v = 0; o.dz = 0; o.vz = 0; o.lastGh = 0; o.dp = 0; o.idx = g.i; o.laps = 0; o.fin = false; o.time = 0; o.prog = -1e9;
  o.dx = g.x; o.dy = g.y; o.da = g.a; o.vx = 0; o.vy = 0; o.steer = 0; o.slow = 0; o.mx = null;
}
function trackAt(s) {   // position and heading on the centre line at distance s
  s = ((s % LEN) + LEN) % LEN;
  let lo = 0, hi = N; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (Ls[mid] <= s) lo = mid; else hi = mid; }
  const a = T[lo], b = T[(lo + 1) % N], f = (s - Ls[lo])/Math.max(1e-6, Ls[lo + 1] - Ls[lo]);
  return { x: a.x + (b.x - a.x)*f, y: a.y + (b.y - a.y)*f, a: a.a + angDiff(b.a, a.a)*f, i: lo };
}
function updateBots(dt) {
  if (!botLevel) return;
  const racing = state === "race";
  for (const o of others.values()) {
    if (!o.bot || o.s == null) continue;
    const L = o.lvl;
    if (racing || state === "free") {
      // look ahead: how sharp is the road coming up?
      let sharp = 0;
      for (const ahead of [60, 140, 240, 360]) {
        const p0 = trackAt(o.s + ahead), p1 = trackAt(o.s + ahead + 80);
        const k = Math.abs(angDiff(p1.a, p0.a))/80;
        const vk = Math.sqrt(1250*L.grip*o.pace/Math.max(k, 1e-4));
        sharp = Math.max(sharp, (o.v - vk)/(ahead + 40));
      }
      const top = 740*L.speed*o.pace*(o.fin ? 0.6 : 1);
      let want = top;
      if (sharp > 0) want = Math.max(150, o.v - sharp*400);
      if (o.slow > 0) { o.slow -= dt; want *= 0.45; }
      else if (L.mistakes && Math.random() < L.mistakes*dt) o.slow = 0.6 + Math.random()*0.8;   // easy bots make mistakes
      const air = o.dz > o.gh + 0.08;
      if (!air) o.v += Math.max(-1500*dt, Math.min(900*L.accel*dt*(1 - o.v/900), want - o.v));
      o.v = Math.max(0, o.v);
      // drift between racing lines, keep away from other cars
      if (Math.random() < dt*0.4) o.laneWant = (Math.random() - 0.5)*TW*0.5;
      for (const q of [me, ...others.values()]) {
        if (q === o || q.dx == null && q !== me) continue;
        const qx = q === me ? me.x : q.dx, qy = q === me ? me.y : q.dy, d = Math.hypot(qx - o.dx, qy - o.dy);
        if (d < 70) { const t = T[o.idx], latQ = -Math.sin(t.a)*(qx - t.x) + Math.cos(t.a)*(qy - t.y); o.laneWant = latQ > o.lane ? Math.max(-TW*0.4, latQ - 60) : Math.min(TW*0.4, latQ + 60); }
      }
      const wob = Math.sin(performance.now()*0.0013 + o.idx*0.1)*L.wobble;
      o.lane += (o.laneWant + wob - o.lane)*Math.min(1, dt*1.5);
      const prevS = o.s; o.s += o.v*dt;
      if (racing && !o.fin && Math.floor(o.s/LEN) > Math.floor(prevS/LEN)) {
        o.laps = Math.max(0, Math.floor(o.s/LEN));
        if (Math.floor(o.s/LEN) >= LAPS) { o.fin = true; o.time = (performance.now() - raceStart)/1000; if (me.finished) showResults(); }
      }
    }
    const p = trackAt(o.s), nx = -Math.sin(p.a), ny = Math.cos(p.a);
    const x = p.x + nx*o.lane, y = p.y + ny*o.lane;
    const headA = p.a + Math.atan2((o.laneWant - o.lane)*1.5, 200);
    o.steer = Math.max(-1, Math.min(1, angDiff(headA, o.da)*4));
    o.vx = (x - o.dx)/Math.max(dt, 1e-3); o.vy = (y - o.dy)/Math.max(dt, 1e-3);
    o.dx = x; o.dy = y; o.da = headA; o.idx = p.i;
    // same jumps as you: the ground throws the bot into the air
    const gh = trackH(((o.s % LEN) + LEN) % LEN); o.gh = gh;
    const gv = Math.max(-30, Math.min(30, (gh - o.lastGh)/Math.max(dt, 1e-3))); o.lastGh = gh;
    o.vz -= G*dt; o.dz += o.vz*dt;
    if (o.dz <= gh) { o.dz = gh; o.vz = Math.max(gv, -2); o.dp += (0 - o.dp)*Math.min(1, dt*10); }
    else o.dp += (Math.atan2(o.vz, Math.max(8, o.v*S))*0.6 - o.dp)*Math.min(1, dt*3);
    o.prog = Math.floor(o.s/LEN)*N + o.idx;
  }
}
function smoothOthers(dt, now) {
  for (const o of others.values()) {
    if (o.x == null) continue;
    const age = Math.min(0.3, (now - o.t)/1000), tx = o.x + o.vx*age, ty = o.y + o.vy*age, k = Math.min(1, dt*12);
    if (Math.hypot(tx - o.dx, ty - o.dy) > 300) { o.dx = tx; o.dy = ty; }
    o.dx += (tx - o.dx)*k; o.dy += (ty - o.dy)*k;
    o.da += angDiff(o.a, o.da)*k;
    const tz = Math.max(0, o.z + o.vz*age - 0.5*G*age*age*(o.z > 0.2 ? 1 : 0));
    o.dz += (tz - o.dz)*k; o.dp += (o.p - o.dp)*k;
  }
}
