"use strict";
// Computer drivers.
// ---------- bots ----------
// A bot follows the racing line, brakes early enough for every bend, and flies the same jumps you do.
// top: straight-line speed, grip: corner speed, accel, brake: how late it brakes, wobble: how untidy its line is (px), mistakes: per second, band: how much it waits for you / catches up
const BOT_LEVELS = {
  easy:   { label: "Easy",   top: 470, grip: 850,  accel: 800,  brake: 700,  wobble: 22, mistakes: 0.06,  band: 0.10 },
  medium: { label: "Medium", top: 555, grip: 1220, accel: 1080, brake: 900,  wobble: 12, mistakes: 0.025, band: 0.05 },
  hard:   { label: "Hard",   top: 640, grip: 1750, accel: 1400, brake: 1500, wobble: 4,  mistakes: 0.0,   band: 0 },
};
// skill for career rivals: 0 = easy, 1 = medium, 2 = hard, up to 3 = faster than hard. band: how much they wait for you
function botSkill(s) {
  const L = BOT_LEVELS, seq = [L.easy, L.medium, L.hard, { top: 740, grip: 2200, accel: 1650, brake: 1800, wobble: 3, mistakes: 0, band: 0 }], i = Math.max(0, Math.min(2, Math.floor(s))), f = Math.max(0, Math.min(1, s - i)), out = { label: "Career" };
  for (const k of ["top", "grip", "accel", "brake", "wobble", "mistakes", "band"]) out[k] = seq[i][k] + (seq[i + 1][k] - seq[i][k])*f;
  return out;
}
const BOT_NAMES = { easy: ["Rookie Rex", "Pebbles", "Slowpoke"], medium: ["Dusty", "Rally Ray", "Mudflap"], hard: ["Blaze", "Apex", "Nitro Nia"] };
const BOT_COLORS = ["#2b7bff", "#ffd21f", "#2fbf4a", "#a24bff", "#ff5fa2", "#ff8a1f"];
let botLevel = null;
function makeBots(level) {
  for (const id of [...others.keys()]) if (others.get(id).bot) others.delete(id);
  botLevel = level;
  const road = THEMES[TRACK.theme].paved, drift = TRACK.kind === "drift";
  const pool = CARS.filter(c => drift ? c.kind === "drift" : !c.tier && c.id !== "monster" && (homeSprings(c.id) === "low") === !!road).map(c => c.id), cars = Crawl.on ? ["rubicon", "rboss"] : pool.length ? pool : ["sct"];      // dirt cars on dirt, road cars on roads, drift cars on drift tracks
  BOT_NAMES[level].forEach((name, k) => {
    const color = BOT_COLORS.filter(c => c !== me.color)[k];
    others.set("bot" + k, { bot: true, lvl: BOT_LEVELS[level], pace: [1.0, 0.965, 0.93][k], name, color, car: cars[(k*2 + level.length) % cars.length], x: null });
  });
}
function initBot(o, slot) {
  const g = gridSpot(slot), t = T[g.i];
  o.s = sOf(g.x, g.y, g.i); if (o.s > LEN/2) o.s -= LEN;   // behind the line: lap 1 starts when it crosses
  const gh0 = Crawl.on ? Crawl.wheelH(g.x, g.y) : trackH(((o.s % LEN) + LEN) % LEN);
  o.lane = -Math.sin(t.a)*(g.x - t.x) + Math.cos(t.a)*(g.y - t.y);
  o.laneWant = o.lane; o.v = 0; o.dz = gh0; o.vz = 0; o.gh = gh0; o.lastGh = gh0; o.dp = 0; o.idx = g.i; o.laps = 0; o.fin = false; o.time = 0; o.prog = -1e9;
  o.dx = g.x; o.dy = g.y; o.da = g.a; o.vx = 0; o.vy = 0; o.steer = 0; o.slow = 0; o.mx = null; o.lv = 0; o.own = 0; o.wt = slot*2.1; o.hold = 0.08 + slot*0.07;
}
function trackAt(s) {   // position and heading on the centre line at distance s
  s = ((s % LEN) + LEN) % LEN;
  let lo = 0, hi = N; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (Ls[mid] <= s) lo = mid; else hi = mid; }
  const a = T[lo], b = T[(lo + 1) % N], f = (s - Ls[lo])/Math.max(1e-6, Ls[lo + 1] - Ls[lo]);
  return { x: a.x + (b.x - a.x)*f, y: a.y + (b.y - a.y)*f, a: a.a + angDiff(b.a, a.a)*f, i: lo };
}
function bumpBot(o, nx, ny, push, hit) {       // you ran into a bot: it gets pushed along and to the side
  const a = o.da || 0, side = -Math.sin(a)*nx + Math.cos(a)*ny, ahead = Math.cos(a)*nx + Math.sin(a)*ny;
  o.lane = Math.max(-TW*0.45, Math.min(TW*0.45, o.lane + side*push*0.4)); o.lv = Math.max(-220, Math.min(220, (o.lv || 0) + side*hit*0.5));
  o.v = Math.max(0, Math.min(o.v*1.15 + 60, o.v + ahead*hit*0.45));
}
const botAll = [];
function updateBots(dt) {
  if (!botLevel || dt <= 0) return;
  const racing = state === "race", line = raceLine(), myS = me.laps*LEN + (me.nextCp === 1 && me.idx > N*0.75 ? Ls[me.idx] - LEN : Ls[me.idx] || 0);
  botAll.length = 0; botAll.push(me); for (const q of others.values()) botAll.push(q);
  for (const o of others.values()) {
    if (!o.bot || o.s == null) continue;
    const L = Crawl.on ? { ...o.lvl, top: Crawl.BOT_TOP[botLevel] || 74, grip: 900, accel: 90, brake: 400, wobble: 8, ceil: 9999, band: 0.12 } : o.lvl;
    if (racing || state === "free") {
      o.wt += dt; if (o.hold > 0) o.hold -= dt;                                          // everyone reacts to GO a little differently
      // easy and medium bots stay in the fight: a little slower when far ahead of you, a little faster when far behind
      const gap = (o.s - myS)/900, band = racing && !me.finished ? 1 - L.band*Math.max(-0.5, Math.min(1, gap)) : 1, pace = o.pace*band*(typeof Drift !== "undefined" ? Drift.pace() : 1);
      const lane0 = o.lane, kc = lineAt(line.kc, o.s), road = Math.max(0.45, Math.min(1.7, 1 - kc*o.lane));       // the inside of a bend is shorter
      let want = Math.min(L.top*pace*(o.fin ? 0.6 : 1), safeSpeed(o.s, L.grip*pace*pace*trackMu(), L.brake, 0.8, o.lane, Math.max(200, o.v)));
      if (Crawl.on) want = Math.min(want, L.top*pace*(o.fin ? 0.6 : 1)*Crawl.botSpeed(o));
      if (o.slow > 0) { o.slow -= dt; want *= 0.6; }
      else if (L.mistakes && Math.random() < L.mistakes*dt) o.slow = 0.5 + Math.random()*0.7;   // easy bots make mistakes
      if (!Number.isFinite(o.s) || !Number.isFinite(o.v) || !Number.isFinite(o.lane)) { o.s = Number.isFinite(o.s) ? o.s : 0; o.v = 150; o.lane = 0; o.lv = 0; }
      const air = o.dz > o.gh + 0.08, ceil = Math.max(L.ceil || 900, L.top * 1.15);
      if (!air && o.hold <= 0) o.v += Math.max(-Math.max(L.brake, 900)*1.3*dt, Math.min(L.accel*dt*Math.max(0.08, 1 - o.v/ceil), want - o.v));
      o.v = Math.max(0, o.v);
      // its own favourite line, and room for other cars
      if (Math.random() < dt*0.3) o.own = (Math.random() - 0.5)*50;
      let dodge = 0;
      for (const q of botAll) {
        if (q === o || q.dx == null && q !== me) continue;
        const qx = q === me ? me.x : q.dx, qy = q === me ? me.y : q.dy, rx = qx - o.dx, ry = qy - o.dy, d = Math.hypot(rx, ry);
        const ahead = rx*Math.cos(o.da) + ry*Math.sin(o.da), side = -rx*Math.sin(o.da) + ry*Math.cos(o.da);
        if (d < 150 && ahead > -35 && Math.abs(side) < 48) { const dir = side > 4 ? -1 : side < -4 ? 1 : o.lane > 0 ? -1 : 1, room = 1 - Math.max(0, ahead)/150; dodge += dir*(50 - Math.abs(side))*(0.5 + room); }
      }
      const lim = TW/2 - 28;
      o.laneWant = o.keep != null ? o.keep : Math.max(-lim, Math.min(lim, lineAt(line.off, o.s + o.v*0.3) + o.own*(L.wobble/22) + Math.sin(o.wt*1.3)*L.wobble + dodge));
      const moving = Math.min(1, o.v/(Crawl.on ? 50 : 250)), acc = ((o.laneWant - o.lane)*14 - (o.lv || 0)*7)*moving;                       // a soft spring, so lane changes look steered
      o.lv = Math.max(-0.35*o.v - 40, Math.min(0.35*o.v + 40, (o.lv || 0) + acc*dt)); if (o.v < 20) o.lv *= Math.exp(-8*dt);
      o.lane = Math.max(-TW*0.45, Math.min(TW*0.45, o.lane + o.lv*dt));
      o.slide = Math.atan2((o.lane - lane0)/dt, Math.max(80, o.v));
      const prevS = o.s; o.s += o.v*dt/road;
      if (racing && !o.fin && Math.floor(o.s/LEN) > Math.floor(prevS/LEN)) {
        o.laps = Math.max(0, Math.floor(o.s/LEN));
        if (Math.floor(o.s/LEN) >= LAPS) { o.fin = true; o.finOrder = ++finSeq; o.time = (performance.now() - raceStart)/1000; if (me.finished) showResults(); }
      }
    }
    const p = trackAt(o.s), nx = -Math.sin(p.a), ny = Math.cos(p.a);
    const x = p.x + nx*o.lane, y = p.y + ny*o.lane;
    // nose follows the path, tucked a little into the bend
    const headA = p.a + (o.slide || 0) + Math.max(-0.16, Math.min(0.16, lineAt(line.kc, o.s + 30)*o.v*0.12)), was = o.da;
    o.da += angDiff(headA, o.da)*(1 - Math.exp(-14*dt));
    const turn = angDiff(o.da, was)/dt;
    o.steer += (Math.max(-1, Math.min(1, turn*45/Math.max(120, o.v)*2)) - o.steer)*Math.min(1, dt*10);
    o.vx = (x - o.dx)/Math.max(dt, 1e-3); o.vy = (y - o.dy)/Math.max(dt, 1e-3);
    o.dx = x; o.dy = y; o.idx = p.i;
    // same jumps as you: the ground throws the bot into the air
    const gh = Crawl.on ? Crawl.wheelH(x, y) : trackH(((o.s % LEN) + LEN) % LEN); o.gh = gh;
    const gv = Math.max(-30, Math.min(30, (gh - o.lastGh)/Math.max(dt, 1e-3))); o.lastGh = gh;
    o.vz -= G*dt; o.dz += o.vz*dt;
    if (Crawl.on) { o.dz = gh; o.vz = 0; o.dp = 0; } else if (o.dz <= gh) { o.dz = gh; o.vz = Math.max(gv, -2); o.dp += (0 - o.dp)*Math.min(1, dt*10); }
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
