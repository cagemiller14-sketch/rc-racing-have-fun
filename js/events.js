"use strict";
// Race types for career events (race, duel, clock, knock, jump), the plate that shows them in the race, fair rival speeds, and the pay-out screen.
// A type: { name, how, icon (id of an #i-... symbol), start(ev), tick(dt, ev), hud(ev), result(ev) }. All parts are optional.
//   tick: every frame while the race is on. hud: about 12 times a second, returns { label, big, sub, tone: "good"|"warn"|"bad"|"gold", bar: 0..1 } for the plate, or nothing.
//   result: called once you are over the line, returns what Career.finish() needs. Without it the normal finish order counts.
// Extra things an event can have: goal (left out = worked out from the track), limit (seconds until it is stopped), every (knock: seconds between knock-outs),
//   cap (best parts level that counts), ref + rivals[].ratio (rivals tuned to any car: ratio 1.1 = laps 10% slower than your car with level `ref` parts on Easy, only holding gas),
//   cup (no second tries), extra(win) -> more pay lines.
const EVENT_TYPES = {};
function registerEventType(id, t) { EVENT_TYPES[id] = { name: id, how: "", icon: "flag", ...t }; }
document.body.insertAdjacentHTML("afterbegin", `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
<symbol id="i-jump" viewBox="0 0 24 24"><path d="M2.5 20.5H11V13z"/><path d="M8 9.5c3-5 8-6 11.5 1M20.5 5.5l-.7 5.5-5.300-1.300M14 20.5h7.5"/></symbol>
<symbol id="i-knock" viewBox="0 0 24 24"><path d="M4 20V13h4.5v7M9.8 20V5h4.5v15M15.5 20v-4.500H20V20"/><path d="M15.5 7l5 5M20.5 7l-5 5"/></symbol>
<symbol id="i-duel" viewBox="0 0 24 24"><path d="M4 4v5l9.5 9.500M20 4v5l-9.5 9.500M4 4h3l9 9M20 4h-3l-9 9M4.5 16l4 4M19.5 16l-4 4"/></symbol></svg>`);

// what is going on in this event right now
const EV = { ev: null, type: null, at: 0, last: 0, t: 0, gone: [], outPlace: 0, dnf: false, wait: 0, hudAt: 0, old: {}, limit: 0 };
function evAutoGoal(ev) { return evRefTime(ev.ref ?? Math.min(1, ev.cap ?? 1), LAPS, me.car)/(typeof Drift !== "undefined" ? Drift.pace() : 1); }

// ---------- how fast could this car go round? ----------
// One lap of the Easy help holding only gas (kind "you"), or of a computer driver (kind "bot"), without driving it.
function evLap(kind, p) {
  const L = raceLine(), dt = 1/30, surf0 = trackMu(), ease = HELP.easy.ease*(p.zip || 1); let s = 0, v = 350, t = 0, t0 = 0;
  while (s < LEN*1.5 && t < 400) {
    const hop = L.hop[Math.floor(((s % LEN)/L.st)) % L.n], fly = hop < 0.2 && v > 300, lane = lineAt(L.off, s), road = Math.max(0.45, 1 - lineAt(L.kc, s)*lane);
    if (!fly) {
      if (kind === "you") {
        const grip = p.mu*(1 + (surf0 - 1)*0.7), top = p.vMax*HELP.easy.top, vs = safeSpeed(s, grip*p.g*HELP.easy.grip*HELP.easy.safe, ease, 1, lane, v), k = Math.max(0, Math.min(1, (v - vs)/30));
        v += ((1 - k)*Math.min(p.drive*1.12, grip*2000)*(1 - v/top) - ease*k - v*0.3 - 30)*dt;
      } else {
        const want = Math.min(p.top, safeSpeed(s, p.grip*surf0, p.brake, 0.8, lane, Math.max(200, v)));
        v = Math.max(20, v + Math.max(-Math.max(p.brake, 900)*1.3*dt, Math.min(p.accel*dt*(1 - v/(p.ceil || 900)), want - v)));
      }
    }
    s += v*dt/road; t += dt; if (!t0 && s >= LEN*0.5) t0 = t;                      // the first half lap is only to get up to speed
  }
  return t - t0;
}
// this car with its main parts at one level (above level 3: every part), middle gears and the tires and springs it comes with
function evRefCar(lv, id = me.car) { return Career.tune({ ...TIRE_BASE, ...carById(id).phys }, { parts: Object.fromEntries(PARTS.map((p, i) => [p.id, i < 6 || lv > 3 ? lv : 0])), gear: 0.5, tire: homeTire(id), springs: homeSprings(id) }, Career.ground(TRACK.id, EV.ev && EV.ev.wx), id); }
const evMyLap = p => Math.min(evLap("you", p), evLap("you", slid(p)));      // your car with its parts, and with the sliders from Settings when they make it faster
const evRefTime = (lv, laps, id) => evLap("you", evRefCar(lv, id))*laps + 1.6;     // 1.6 s to get going
// make a computer driver of any level exactly this much slower (or faster) than the reference car
function evTuneBot(lvl, lap) {
  const z = TIRE.zip || 1; if (z > 1) lvl = { ...lvl, top: lvl.top*z, accel: lvl.accel*z, brake: lvl.brake*z, grip: lvl.grip*(1 + (z - 1)*0.5), ceil: 900*z };      // on roads the rivals are as quick as your car
  const at = k => ({ ...lvl, top: lvl.top*k, grip: lvl.grip*k*k, accel: lvl.accel*k*k, brake: lvl.brake*k*k }); let lo = 0.5, hi = 2.2;
  const slack = 1 + (lvl.mistakes || 0)*0.35;
  for (let i = 0; i < 9; i++) { const k = (lo + hi)/2; if (evLap("bot", at(k))*slack > lap) lo = k; else hi = k; }
  return at((lo + hi)/2);
}

// ---------- the plate at the top of the screen ----------
document.body.insertAdjacentHTML("beforeend", `<div id="evPlate" aria-hidden="true"><span class="ev-ic"></span><div class="ev-tx"><small></small><b></b></div><em></em><i></i></div><div id="evPop" aria-hidden="true"></div>`);
const evPlate = (() => {
  const el = $("evPlate"), q = s => el.querySelector(s), ic = q(".ev-ic"), a = q("small"), b = q("b"), c = q("em"), bar = q("i"), was = {};
  const put = (k, v, f) => { if (was[k] !== v) { was[k] = v; f(v); } };
  return o => {
    put("on", !!o, v => { el.classList.toggle("show", v); document.body.classList.toggle("ev-plate", v); }); if (!o) return;
    put("ic", o.icon || (EV.type && EV.type.icon) || "flag", v => ic.innerHTML = icon(v)); put("a", o.label || "", v => a.textContent = v); put("b", String(o.big ?? ""), v => b.textContent = v); put("c", o.sub || "", v => c.textContent = v);
    put("tone", o.tone || "", v => { el.classList.remove("good", "warn", "bad", "gold"); if (v) el.classList.add(v); }); put("bar", o.bar == null ? -1 : Math.round(o.bar*100), v => { bar.hidden = v < 0; bar.style.transform = "scaleX(" + Math.max(0, Math.min(1, v/100)) + ")"; });
  };
})();
function evPop(big, small, tone) { const p = $("evPop"); p.className = tone || ""; p.innerHTML = "<b>" + esc(big) + "</b>" + (small ? "<small>" + esc(small) + "</small>" : ""); void p.offsetWidth; p.classList.add("show"); }

// ---------- running an event ----------
function evClear() {
  for (const g of EV.gone) { if (g.mat) g.mat.dispose(); if (others.get(g.id) === g.o) others.delete(g.id); }
  EV.ev = EV.type = null; EV.gone = []; evPlate(null); $("evPop").className = ""; document.body.classList.remove("ev-alone", "ev-nolap", "ev-out");
}
on("career", d => {
  if (d.why === "stop") { evClear(); return; }
  if (d.why === "result") { evPlate(null); return; }
  if (d.why !== "start") return;
  evClear(); const ev = d.ev, type = EVENT_TYPES[ev.type] || EVENT_TYPES.race, old = Career.s.done[ev.id];
  Object.assign(EV, { ev, type, t: 0, last: performance.now(), outPlace: 0, dnf: false, wait: 0, hudAt: 0, limit: 0, old: old && typeof old === "object" ? { ...old } : {}, of: racers().length, lost: 0 });
  document.body.classList.toggle("ev-alone", racers().length < 2);
  const ref = ev.rivals && ev.rivals.some(r => r.ratio) ? ev.adv ? evMyLap(Career.refPhys(me.car, Career.ground(TRACK.id, ev.wx)))*ev.adv : evLap("you", evRefCar(ev.ref || 0)) : 0;      // ev.adv: measured against your own car
  EV.ref = ref; if (ref) ev.rivals.forEach((r, i) => { const o = others.get("bot" + i); if (o && r.ratio) o.lvl = evTuneBot(o.lvl, ref*r.ratio); });
  if (type.start) type.start(ev);
});
$("bLeave").onclick = () => Career.ev ? Career.quit() : leaveAll();
// called once at the start of every frame by js/main.js
function eventTick(dt, now) {
  const gap = now - EV.last; EV.last = now;
  if (!EV.ev || Career.ev !== EV.ev || state !== "race" && state !== "countdown") return;
  // the tab was hidden, or the computer is very slow: the race clock waits, just like the cars do
  if (gap > 250 && !me.finished) { const d = gap - 50; if (state === "countdown") goAt += d; else { raceStart += d; lapStart += d; hudLapStart += d; } }
  if (state !== "race") return;
  const ev = EV.ev, type = EV.type; EV.t = (now - raceStart)/1000;
  evFadeGone(dt);
  if (Career.res) return;
  if (EV.wait > 0) { EV.wait -= dt; if (EV.wait <= 0) eventDone(); return; }
  if (type.tick) type.tick(dt, ev);
  if (!me.finished) evTimeLimit(ev);
  if (now - EV.hudAt > 80) { EV.hudAt = now; const left = EV.limit - EV.t, p = me.finished ? null : left < 20 && left > 0 ? { icon: "watch", label: "Hurry! Time left", big: Math.ceil(left), tone: "bad", bar: left/20 } : type.hud ? type.hud(ev) : null; if (p !== undefined) evPlate(p); }
}
// a race always ends: 45 seconds after everybody else is home, or after a very slow total time
function evTimeLimit(ev) {
  if (ev.mode === "free") return;
  const bots = [...others.values()].filter(o => o.bot && raceIds.length), slow = ev.limit || (LAPS < 90 ? LAPS*LEN/115 + 25 : 600);
  if (!EV.lost && bots.length && bots.every(o => o.fin)) EV.lost = EV.t;
  EV.limit = Math.min(slow, EV.lost ? EV.lost + 45 : 1e9);
  if (EV.t >= EV.limit) { EV.dnf = true; evStopMe("TIME IS UP"); }
}
function evStopMe(txt) { me.finished = true; me.time = EV.t; firstFin = firstFin || performance.now(); endDrift(me, false); document.body.classList.add("ev-out"); flash(txt, 1400); EV.wait = 1.4; evPlate(null); }
// showResults() (js/hud.js) comes here when you are over the line
function eventDone() {
  if (!Career.ev || Career.res) return Career.res;
  let over = EV.ev === Career.ev && EV.type && EV.type.result ? EV.type.result(EV.ev) || {} : {};
  if (EV.dnf) { const n = EV.of || 1; over = { ...over, won: false, place: Math.max(n, over.place || 0), of: Math.max(n, over.of || 0), share: me.laps > 0 ? 0.2 : 0.05 }; }
  const win = over.won ?? racers()[0].id === myId; if (Career.ev.extra && !EV.dnf) over.lines = [...(over.lines || []), ...(Career.ev.extra(win) || [])];
  return Career.finish(over);
}

// ---------- the race types ----------
const evMedal = (v, steps) => steps.findIndex(s => v <= s) + 1;                                   // 1 gold, 2 silver, 3 bronze, 0 none
const MEDAL_NAME = ["No medal", "Gold", "Silver", "Bronze"], evBig = t => t >= 60 ? fmt(t) : t.toFixed(1);
function evGap() {                                                                                  // metres to the closest car, + means you lead
  const r = racers(), i = r.findIndex(p => p.id === myId), o = r[i ? 0 : 1]; if (!o || o.score < -1e8) return null; return { m: (r[i].score - o.score)*LEN/N/100, name: o.name, o };
}
registerEventType("race", { name: "Race", how: "Be first over the line.", icon: "flag" });
registerEventType("duel", { name: "Duel", how: "One rival. Beat them to the line.", icon: "duel",
  hud() { const g = evGap(); if (!g) return null; const m = Math.abs(g.m), up = g.m >= 0; return { label: m < 1 ? "Side by side" : up ? "You lead by" : "Behind by", big: m.toFixed(m < 10 ? 1 : 0) + " m", sub: g.name, tone: up ? "good" : m > 25 ? "bad" : "warn", bar: 0.5 + Math.max(-0.5, Math.min(0.5, g.m/60)) }; } });
registerEventType("clock", { name: "Beat the clock", how: "No rivals. Finish before the time runs out.", icon: "watch",
  start(ev) { if (!(ev.goal > 0)) ev.goal = Math.round(evAutoGoal(ev)*0.985*2)/2; EV.steps = [1, 1.05, 1.12].map(k => ev.goal*k); if (!ev.limit) EV.ev.limit = Math.round(ev.goal*2 + 20); EV.step = 0; },
  tick() { if (!me.finished && EV.step < 3 && EV.t > EV.steps[EV.step]) { EV.step++; emit("count", 1); if (typeof beep === "function") beep(330); } },
  hud() { const k = EV.step; if (k > 2) return { label: "Too late for a medal", big: "+" + evBig(EV.t - EV.steps[2]), tone: "bad", sub: "Finish anyway", bar: 0 };
    const left = EV.steps[k] - EV.t, from = k ? EV.steps[k - 1] : 0; return { label: MEDAL_NAME[k + 1] + " time left", big: evBig(left), sub: "", tone: left < 5 ? "bad" : k ? "warn" : "gold", bar: left/(EV.steps[k] - from) }; },
  result(ev) { const m = EV.dnf ? 0 : evMedal(me.time, EV.steps); return { won: m > 0, place: m || 4, of: 4, share: [0.25, 1, 0.8, 0.6][m] }; } });

// jump: every jump counts once per lap. Longer in the air and clean landings give more, clean ones in a row multiply it
function evJumpAt(s) { const back = f => (s - f.s0 + LEN) % LEN; let k = -1; FEAT.forEach((f, i) => { if (back(f) < 900 && (k < 0 || back(f) < back(FEAT[k]))) k = i; }); return k; }      // the jump you just came from
registerEventType("jump", { name: "Big air", how: "Fly far and land clean. Clean landings in a row are worth more.", icon: "jump",
  start(ev) { Object.assign(EV, { pts: 0, combo: 0, best: 0, used: new Set() }); if (!(ev.goal > 0)) ev.goal = Math.max(50, Math.round(evAirGuess(ev)*0.92/50)*50); },
  hud(ev) { return { label: "Score", big: EV.pts.toLocaleString("en-US"), sub: EV.pts >= ev.goal ? "Goal beaten!" : "Goal " + ev.goal.toLocaleString("en-US"), tone: EV.pts >= ev.goal ? "good" : "", bar: EV.pts/ev.goal }; },
  result(ev) { const m = EV.pts >= ev.goal*1.3 ? 1 : EV.pts >= ev.goal*1.15 ? 2 : EV.pts >= ev.goal ? 3 : 0; return { won: m > 0, place: m || 4, of: 4, share: [0.25, 1, 0.8, 0.6][m], score: EV.pts }; } });
// the points of somebody who only holds the gas (Easy) with the reference car: fly every jump in a quick calculation
function evAirGuess(ev) {
  const p = evRefCar(ev.ref ?? Math.min(1, ev.cap ?? 1)), L = raceLine(), dt = 1/120, grip = p.mu*(1 + (trackMu() - 1)*0.7), top = p.vMax*HELP.easy.top; let s = 60, v = 300, z = 0, vz = 0, last = trackH(60), air = 0, sum = 0, combo = 0; const used = new Set();
  for (let t = 0; s < LEN + 60 && t < 200; t += dt) {
    if (!air) { const vs = safeSpeed(s, grip*p.g*HELP.easy.grip*HELP.easy.safe, HELP.easy.ease, 1, lineAt(L.off, s), v), k = Math.max(0, Math.min(1, (v - vs)/30)); v += ((1 - k)*Math.min(p.drive*1.12, grip*2000)*(1 - v/top) - HELP.easy.ease*k - v*0.3 - 30)*dt; }
    s += v*dt/Math.max(0.45, 1 - lineAt(L.kc, s)*lineAt(L.off, s)); const h = trackH(s % LEN), g = Math.max(-30, Math.min(30, (h - last)/dt)); last = h; vz -= G*dt; z += vz*dt;
    if (z <= h) { if (air >= 0.3) { const f = evJumpAt(s % LEN); if (f >= 0 && !used.has(f)) { used.add(f); sum += air*100*(1 + 0.25*Math.min(4, combo++)); } } z = h; vz = g; air = 0; } else if (z > h + 0.06) air += dt;
  }
  return sum*LAPS + Math.max(0, used.size*LAPS - used.size)*20;                                      // later laps keep the streak going
}
on("land", d => {
  if (!EV.ev || EV.type !== EVENT_TYPES.jump || state !== "race" || me.finished || !(d.airT >= 0.3)) return;
  const k = evJumpAt(sOf(me.x, me.y, me.idx));
  const id = me.laps + ":" + k; if (k < 0 || EV.used.has(id)) return; EV.used.add(id);
  EV.combo = d.clean ? Math.min(5, EV.combo + 1) : 0; const p = Math.round(d.airT*100*(d.clean ? 1 + 0.25*(EV.combo - 1) : 0.4)/5)*5; EV.pts += p; EV.best = Math.max(EV.best, d.airT);
  evPop("+" + p, d.clean ? EV.combo > 1 ? EV.combo + " clean in a row" : d.airT.toFixed(1) + " s in the air" : "Rough landing", d.clean ? "good" : "bad");
});
function evBreakCombo() { if (EV.ev && EV.type === EVENT_TYPES.jump && EV.combo > 1 && state === "race" && !me.finished) evPop("Streak lost", "", "bad"); EV.combo = 0; }
on("crash", evBreakCombo); on("reset", evBreakCombo);

// knock: enough laps? then the last car goes out at the end of every lap. Otherwise the last car goes out every few seconds
registerEventType("knock", { name: "Knock-out", how: "The last car is knocked out. Never be last!", icon: "knock",
  start(ev) {
    const n = racers().length; if (n < 2) { EV.type = EVENT_TYPES.race; return; } EV.byLap = !ev.every && LAPS >= n - 1 && n > 1; EV.round = 1; EV.left = n;
    if (EV.byLap) LAPS = n - 1; else { EV.every = ev.every || Math.max(12, Math.min(40, evAutoGoal(ev)/Math.max(1, n - 1))); EV.next = EV.every + 4; LAPS = 99; document.body.classList.add("ev-nolap"); }
  },
  tick() {
    const r = racers(), n = EV.left = r.length; if (n < 2) { if (!me.finished) { finishRace(); } return; }
    if (EV.byLap) {
      const home = r.filter(p => (p.id === myId ? me.laps : (others.get(p.id)?.laps || 0)) >= EV.round).length; if (home < n - 1) return;
      const late = r.filter(p => (p.id === myId ? me.laps : (others.get(p.id)?.laps || 0)) < EV.round); EV.round++; evKnock(late.length ? late[late.length - 1].id : r[n - 1].id, n);
    } else if (EV.t >= EV.next) { EV.next += EV.every; evKnock(r[n - 1].id, n); }
  },
  hud() {
    const r = racers(), n = r.length, last = r[n - 1], mine = last && last.id === myId; if (n < 2) return null;
    const sub = mine ? "You are last!" : "Last: " + last.name;
    if (!EV.byLap) { const left = Math.max(0, EV.next - EV.t); return { label: "Knock-out in", big: Math.ceil(left), sub, tone: mine ? "bad" : left < 5 ? "warn" : "", bar: left/EV.every }; }
    const m = Math.max(0, (EV.round*N - r[n - 2].score)*LEN/N/100); return { label: "Knock-out in", big: Math.round(m) + " m", sub, tone: mine ? "bad" : m < 25 ? "warn" : "", bar: m/(LEN/100) };
  },
  result() { const r = racers(), of = EV.of; return EV.outPlace ? { won: false, place: EV.outPlace, of, ...(me.laps < 1 && (me.idx < N*0.3 || me.nextCp === 1) ? { share: 0.05 } : {}) } : { place: r.findIndex(p => p.id === myId) + 1, of }; } });
function evKnock(id, place) {
  if (me.finished && id === myId) return;
  if (id === myId) { EV.outPlace = place; evStopMe("KNOCKED OUT"); return; }
  const o = others.get(id); if (!o) return;
  raceIds = raceIds.filter(k => k !== id); o.bot = false; o.x = null;                                // out of the race: this file drives it to the side, nobody bumps into it
  EV.gone.push({ id, o, place, t: 0, name: o.name, color: o.color, side: Math.sign(o.lane) || 1 });
  if (!me.finished) { evPop(o.name + " is out", place - 1 > 1 ? place - 1 + " cars left" : "", "good"); if (place === 2) { finishRace(); } }
}
function evFadeGone(dt) {
  for (const g of EV.gone) {
    if (g.end) continue; const o = g.o; g.t += dt;
    o.v = Math.max(0, (o.v || 0)*Math.exp(-1.3*dt)); o.s += o.v*dt; o.lane += (g.side*(TW/2 + 45) - o.lane)*Math.min(1, dt*2.2);
    const p = trackAt(o.s), x = p.x - Math.sin(p.a)*o.lane, y = p.y + Math.cos(p.a)*o.lane; o.vx = (x - o.dx)/Math.max(dt, 1e-3); o.vy = (y - o.dy)/Math.max(dt, 1e-3); o.dx = x; o.dy = y; o.idx = p.i;
    o.da += angDiff(p.a + g.side*0.25*Math.min(1, o.v/200), o.da)*Math.min(1, dt*5); const gh = groundAt(x, y, p.i, Math.abs(o.lane)); o.vz = (o.vz || 0) - G*dt; o.dz = Math.max(gh, (o.dz || 0) + o.vz*dt); if (o.dz <= gh) o.vz = 0;
    const m = carMeshes.get(g.id);
    if (m && g.t > 0.7) {                                                                             // turns into a see-through ghost and is gone
      if (!g.mat || g.m !== m) { g.m = m; g.mat = g.mat || new THREE.MeshBasicMaterial({ color: o.color, transparent: true, depthWrite: false }); m.g.traverse(q => { if (q.isSprite) q.visible = false; else if (q.isMesh) { q.castShadow = false; q.material = g.mat; } }); }
      g.mat.opacity = Math.max(0, 0.6*(1 - (g.t - 0.7)/0.9));
    }
    if (g.t > 1.6) { g.end = true; if (others.get(g.id) === o) others.delete(g.id); if (g.mat) { g.mat.dispose(); g.mat = null; } }
  }
}
// everybody in finishing order, also the cars that are still driving (their time is a guess) or were knocked out
function evOrder(res) {
  const you = res.order.find(p => p.id === myId); if (!you) return res.order;
  const list = res.order.filter(p => p !== you), t = Math.max(0.1, res.time);
  if (!EV.dnf) list.splice(Math.max(0, Math.min(list.length, res.place - 1)), 0, you); else list.push(you);
  let prev = 0; for (const p of list) {
    if (p === you) { p.show = EV.dnf ? null : res.time; if (!EV.dnf) prev = Math.max(prev, res.time); continue; }
    p.show = p.fin ? p.time : Math.max(prev + 0.2, t*Math.min(1.5, (you.score + 1)/Math.max(1, p.score))); prev = Math.max(prev, p.show);
  }
  const have = new Set(list.map(p => p.id)); for (const g of [...EV.gone].reverse()) if (!have.has(g.id)) list.push({ id: g.id, name: g.name, color: g.color, out: true });
  if (EV.outPlace) you.out = true;
  return list;
}

// ---------- medals ----------
function medalSvg(n, label) {                                                                       // 1 gold, 2 silver, 3 bronze, anything else = a plain number plate
  const C = { 1: ["#ffc93c", "#ffe28a", "#c98a12", "#7a4d00"], 2: ["#c9d1da", "#f1f4f7", "#8e99a6", "#454e58"], 3: ["#d98a4e", "#f3b583", "#9c5626", "#55280b"] }[n];
  if (!C) return `<svg viewBox="0 0 100 120" aria-hidden="true"><path d="M16 24h76l-8 66H8z" fill="#292d34"/><path d="M16 24h76l-1.2 9H14.900z" fill="#3a4048"/><text x="49" y="78" text-anchor="middle" font-size="50" class="md-t" fill="#f5f3ef">${esc(label ?? n)}</text></svg>`;
  let teeth = ""; for (let i = 0; i < 24; i++) { const a = i/24*Math.PI*2, r = i % 2 ? 36.5 : 40; teeth += (i ? "L" : "M") + (50 + Math.cos(a)*r).toFixed(1) + " " + (74 + Math.sin(a)*r).toFixed(1); }
  return `<svg viewBox="0 0 100 120" aria-hidden="true"><path d="M24 2h22l12 38H38z" fill="#ff6a1f"/><path d="M76 2H54L42 40h20z" fill="#c74a0b"/><path d="M31 2h7l12 38h-7z" fill="#ffd9c2" opacity=".55"/>
<path d="${teeth}z" fill="${C[2]}"/><circle cx="50" cy="74" r="33.5" fill="${C[0]}"/><path d="M50 40.500a33.5 33.5 0 00-23.7 57.200L73.7 50.300A33.4 33.4 0 0050 40.500z" fill="${C[1]}"/><circle cx="50" cy="74" r="26" fill="${C[0]}"/><circle cx="50" cy="74" r="26" fill="none" stroke="${C[2]}" stroke-width="2.5"/>
<text x="48.5" y="91.5" text-anchor="middle" font-size="47" class="md-t" fill="${C[3]}">${n}</text></svg>`;
}

// ---------- the pay-out screen ----------
document.body.insertAdjacentHTML("beforeend", `<div class="overlay panel" id="cres" role="dialog" aria-modal="true" aria-label="Race result"><span class="cash"></span><div class="sheet">
<header><div class="cr-m"></div><div><h2></h2><p class="cr-s"></p></div></header>
<section class="cr-pay"><ul></ul><div class="cr-total"><span>You earned</span><b>$0</b></div></section>
<section class="cr-info"><dl class="cr-facts"></dl><table class="res"></table></section>
<div class="acts"><button type="button" class="btn hot" id="crNext">Continue</button><button type="button" class="btn" id="crAgain">Try again</button><button type="button" class="btn" id="crGarage">Garage</button></div></div></div>`);
PANELS.push("cres");
let crRun = 0, crBusy = false, crOpenAt = 0;
function careerResults(res) {
  const ev = res.ev, el = $("cres"), q = s => el.querySelector(s), run = ++crRun, isDrift = ev.type === "drift", driftRiv = isDrift && ev.drift && ev.drift.rivals && ev.drift.rivals.length ? ev.drift.rivals : null, medal = ev.type === "clock" || ev.type === "jump" || (isDrift && ev.mode === "run"), solo1 = res.of < 2, order = driftRiv ? [{ id: myId, name: me.name || "You", color: me.color, score: res.score || 0 }, ...driftRiv].sort((a, b) => b.score - a.score) : res.order.length > 1 || EV.gone.length ? res.order = evOrder(res) : res.order, i = order.findIndex(p => p.id === myId), rec = res.bestLap > 0 && EV.old.lap > 0 && res.bestLap < EV.old.lap - 0.0005, recS = res.score != null && EV.old.score > 0 && res.score > EV.old.score;
  const place = medal || (isDrift && !driftRiv) ? res.won ? res.place : 0 : res.place, title = EV.dnf ? "Out of time" : EV.outPlace ? "Knocked out" : medal ? res.won ? MEDAL_NAME[res.place] + "!" : "No medal yet" : isDrift && !driftRiv ? (res.won ? "Goal beaten!" : "Not quite") : res.won ? "You win!" : solo1 ? "Finished!" : res.place + ordinal(res.place).toLowerCase() + " place";
  // one short line that says what happened, or what was missing
  let sub = "";
  if (EV.dnf) sub = "Drive all the laps next time.";
  else if (ev.type === "clock" && EV.steps) { const nx = res.won ? res.place - 2 : 2; sub = nx < 0 ? "Fastest medal. Perfect!" : evBig(me.time - EV.steps[nx]) + " s from " + MEDAL_NAME[nx + 1].toLowerCase(); }
  else if (ev.type === "jump" && EV.type === EVENT_TYPES.jump) { const nx = !res.won ? ev.goal : res.place === 1 ? 0 : ev.goal*(res.place === 2 ? 1.3 : 1.15); sub = nx ? Math.ceil(nx - res.score).toLocaleString("en-US") + " points from " + (res.won ? MEDAL_NAME[res.place - 1].toLowerCase() : "a medal") : "Best medal. Perfect!"; }
  else if (isDrift && !res.won && ev.drift && ev.drift.goals && ev.drift.goals[0]) { sub = Math.max(1, Math.ceil(ev.drift.goals[0] - (res.score || 0))).toLocaleString("en-US") + " points short of the goal."; }
  else if (EV.outPlace) sub = res.place === 2 ? "So close! 2nd of " + res.of : res.place + ordinal(res.place).toLowerCase() + " of " + res.of + ". Stay off last place!";
  else if (order.length > 1 && res.won && !driftRiv) { const b = order[1]; sub = b.out ? "Last car driving!" : b.show ? evBig(Math.max(0.01, b.show - res.time)) + " s ahead of " + b.name : ""; }
  else if (order.length > 1 && i > 0 && !driftRiv) sub = evBig(Math.max(0.1, res.time - order[0].show)) + " s behind " + order[0].name;
  if (res.first) sub = "First win here! " + sub;
  q(".cr-m").innerHTML = medalSvg(place >= 1 && place <= 3 && !EV.dnf ? place : 0, EV.dnf ? "–" : medal || (isDrift && !driftRiv && !res.won) ? "–" : res.place); q("h2").textContent = title; el.classList.toggle("win", res.won); q(".cr-s").textContent = sub;
  const fact = (k, v, tag) => `<div><dt>${k}</dt><dd>${esc(v)}${tag ? "<em>" + tag + "</em>" : ""}</dd></div>`;
  const goalVal = ev.goal || (isDrift && ev.drift && ev.drift.goals && ev.drift.goals[0]);
  q(".cr-facts").innerHTML = (res.score != null ? fact("Score", res.score.toLocaleString("en-US"), recS ? "New record" : "") : "") + (EV.dnf || EV.outPlace ? "" : fact("Time", fmt(res.time))) + (res.bestLap ? fact("Best lap", fmt(res.bestLap), rec ? "New record" : "") : "") + (goalVal && (medal || isDrift) ? fact(ev.type === "clock" ? "Gold time" : "Goal", ev.type === "clock" ? fmt(goalVal) : goalVal.toLocaleString("en-US")) : "");
  q("table").innerHTML = order.length > 1 ? order.map((p, k) => `<tr class="${p.id === myId ? "me" : ""}"><td class="p">${k + 1}</td><td class="n"><i style="background:${esc(p.color || "#888")}"></i>${esc(p.name || "You")}</td><td class="t">${driftRiv ? Math.round(p.score || 0).toLocaleString("en-US") : p.out ? "Out" : p.show ? fmt(p.show) : "–"}</td></tr>`).join("") : ""; el.classList.toggle("many", order.length > 5);
  q("ul").innerHTML = res.lines.map(l => `<li class="${/First win|bonus|streak/i.test(l[0]) ? "star" : ""}"><span>${esc(l[0])}</span><b>+${money(l[1])}</b></li>`).join("");
  $("crAgain").hidden = !!ev.cup; $("crGarage").hidden = !!ev.cup || typeof openGarage !== "function"; $("crAgain").textContent = res.won ? "Race again" : "Try again";
  for (const b of el.querySelectorAll(".btn")) b.disabled = true;
  setWarn(""); evPlate(null); $("evPop").className = ""; $("big").classList.remove("show"); show("cres", true); el.classList.remove("done"); crOpenAt = performance.now();
  // the money: lines drop in one by one, the total and the bank count up. Any click or key skips to the end
  const rows = [...q("ul").children], tot = q(".cr-total b"), cash = q(".cash"), end = Career.s.money, t0 = performance.now(), each = 260, fast = matchMedia("(prefers-reduced-motion:reduce)").matches; let n = 0, shown = 0; crBusy = true;
  const paint = v => { tot.textContent = money(v); cash.textContent = money(Math.max(0, end - res.total + v)); };
  paint(0);
  setTimeout(() => { if (run === crRun) { for (const b of el.querySelectorAll(".btn")) b.disabled = false; const h = $("crNext"); if (el.classList.contains("show")) h.focus({ preventScroll: true }); } }, 650);
  (function step() {
    if (run !== crRun) return; if (!el.classList.contains("show")) { crBusy = false; return; }
    const k = crBusy && !fast ? (performance.now() - t0 - 350)/each : 1e9;
    while (n < rows.length && k >= n) { rows[n].classList.add("in"); if (crBusy && AC) bell(784*Math.pow(1.1225, n), 0, 0.22, 0.06); n++; }
    let want = 0; for (let j = 0; j < n; j++) want += res.lines[j][1]; shown = k > 1e8 ? want : shown + (want - shown)*0.22; if (want - shown < 1) shown = want; paint(shown);
    if (n >= rows.length && shown === want) { crBusy = false; el.classList.add("done"); paint(res.total); if (AC && !fast) bell(1568, 0, 0.6, 0.07); return; }
    requestAnimationFrame(step);
  })();
}
$("cres").addEventListener("pointerdown", () => { crBusy = false; });
// a key that is still held from driving must not press a button. Keys on a button belong to the button, not the car
$("cres").addEventListener("keydown", e => { if (e.repeat && /^(Space|Enter)$/.test(e.code)) e.preventDefault(); if (e.key === "Escape") return; if (e.target.closest("button")) e.stopPropagation(); });
$("cres").addEventListener("keyup", e => { if (e.code === "Space" && performance.now() - crOpenAt < 900) e.preventDefault(); });
$("crNext").onclick = () => Career.next();
$("crAgain").onclick = () => { show("cres", false); Career.retry(); };
$("crGarage").onclick = () => { Career.next(); openGarage(); };
addEventListener("keydown", e => { if (e.key === "Escape" && $("cres").classList.contains("show") && performance.now() - crOpenAt > 700) { e.stopImmediatePropagation(); Career.next(); } });
