"use strict";
// Career core: money, cars, parts, saving, and running one career event. No screens in here:
//   js/garage.js = shop and garage, js/story.js = story map, js/leagues.js = cups, js/events.js = race types and the pay-out screen.
// Practice and bot races use your parts when you pick them on the main menu (those laps are not records). Online never uses upgraded parts. Everything is game money, saved in localStorage "rc_career".

// ---------- the shop ----------
// a car that isn't in SHOP (or whose model isn't in CARS yet) simply isn't sold
const SHOP = {      // price, class (for leagues), how much its parts cost compared with the first truck
  sct: { price: 0, cls: "dirt", k: 1 }, buggy: { price: 1500, cls: "dirt", k: 1.1 }, stadium: { price: 2400, cls: "dirt", k: 1.2 }, rally: { price: 3400, cls: "dirt", k: 1.3 }, truggy: { price: 4500, cls: "dirt", k: 1.4 }, monster: { price: 5500, cls: "dirt", k: 1.4 }, layerup: { price: 0, cls: "super", k: 2.5 }, supra: { price: 0, cls: "drift", k: 2.5 }, jesko: { price: 0, cls: "super", k: 2.8 }, chiron: { price: 0, cls: "super", k: 3.0 },
  baja: { price: 8500, cls: "super", k: 1.8 }, rail: { price: 11500, cls: "super", k: 2 }, muscle: { price: 15000, cls: "super", k: 2.3 }, hyper: { price: 21000, cls: "super", k: 2.7 }, formula: { price: 28000, cls: "super", k: 3.1 }, volt: { price: 40000, cls: "super", k: 3.6 },
  slide: { price: 6000, cls: "drift", k: 1.5 }, roadster: { price: 7500, cls: "drift", k: 1.6 }, wagon: { price: 9000, cls: "drift", k: 1.7 }, burnout: { price: 12000, cls: "drift", k: 2 }, hauler: { price: 10500, cls: "drift", k: 1.9 }, ratrod: { price: 14000, cls: "drift", k: 2.1 }, bigrig: { price: 18000, cls: "drift", k: 2.4 }, slayer: { price: 26000, cls: "drift", k: 2.9 }, midnight: { price: 16000, cls: "drift", k: 2.3 }, viking: { price: 38000, cls: "drift", k: 3.4 }, turbo: { price: 22000, cls: "drift", k: 2.6 }, copper: { price: 20000, cls: "drift", k: 2.5 }, wedge: { price: 20000, cls: "drift", k: 2.5 },
};
const PARTS = [      // four levels each: 0 = the part the car comes with
  { id: "motor", name: "Motor", does: "Speeds up faster", lv: ["Stock 21.5", "Sport 17.5", "Race 13.5", "Pro 8.5"], price: [0, 300, 800, 1900] },
  { id: "battery", name: "Battery", does: "More top speed", lv: ["2S basic", "2S race", "3S sport", "3S race"], price: [0, 250, 700, 1700] },
  { id: "gears", name: "Gears", does: "Less power lost. Sets quick start or top speed", lv: ["Plastic", "Nylon", "Steel", "Titanium"], price: [0, 200, 550, 1300] },
  { id: "shocks", name: "Shocks", does: "Softer landings, flatter in turns", lv: ["Basic", "Oil", "Alloy", "Big bore"], price: [0, 200, 600, 1400] },
  { id: "tires", name: "Tires", does: "More grip", lv: ["Worn", "New", "Soft", "Pro soft"], price: [0, 250, 700, 1600] },
  { id: "servo", name: "Steering servo", does: "Turns in quicker and sharper", lv: ["Plastic", "Metal", "Digital", "Brushless"], price: [0, 200, 550, 1300] },
  { id: "charger", name: "Charger", does: "Faster drift boost & punch", lv: ["Wall Plug", "Fast 4A", "Dual Balance", "Pro Turbo"], price: [0, 250, 650, 1500] },
];
const partById = id => PARTS.find(p => p.id === id);
const TIRE_TYPES = {      // bought once per car, swapped for free. grip on each kind of ground
  dirt: { name: "Dirt pins", best: "Best for dirt racing", price: 0, on: { dirt: 1.02, sand: 0.97, snow: 0.95, wet: 0.95, road: 0.96 } },
  sand: { name: "Sand paddles", best: "Best on sand", price: 400, on: { dirt: 0.97, sand: 1.09, snow: 0.98, wet: 0.93, road: 0.93 } },
  snow: { name: "Snow King", best: "Best on snow", price: 500, on: { dirt: 0.96, sand: 0.96, snow: 1.14, wet: 1.0, road: 0.94 } },
  rain: { name: "Rain King", best: "Best in the rain", price: 500, on: { dirt: 0.97, sand: 0.95, snow: 1.0, wet: 1.11, road: 0.98 } },
  road: { name: "Road slicks", best: "Best for street racing", price: 500, on: { dirt: 0.93, sand: 0.9, snow: 0.88, wet: 0.9, road: 1.07 } },
  drift: { name: "Drift King", best: "Best for drifting", price: 500, slide: 1.16, on: { dirt: 0.93, sand: 0.9, snow: 0.88, wet: 0.92, road: 0.97 } },      // slide: bigger angle for the same speed. Drift cars come with them
};
const SETUPS = {      // one press in the garage: the tires and gearing that suit it, and the best parts you own
  drift: { name: "Drifting", tire: "drift", gear: 0.75 }, dirt: { name: "Dirt racing", tire: "dirt", gear: 0.75 }, street: { name: "Street racing", tire: "road", gear: 1 },
};
const bestFor = id => { const c = SHOP[id].cls; return "Best for " + (c === "drift" ? "drifting" : c === "dirt" || id === "baja" || id === "rail" ? "dirt racing" : "street racing"); };
const LOOKS = {      // never changes how the car drives. index = the number given to makeCar's `look`
  wheels: { name: "Wheels", price: [0, 250, 400, 700], lv: ["Stock", "Style 1", "Style 2", "Style 3"] },
  body: { name: "Stickers", price: [0, 300, 500, 800], lv: ["Stock", "Style 1", "Style 2", "Style 3"] },
  wing: { name: "Wing", price: [0, 350, 600], lv: ["Stock", "Sport", "Big"] },
  stripe: { name: "Stripes", price: [0, 150, 250, 350], lv: ["None", "One", "Two", "Flames"] },
};
const PAY = [1, 0.62, 0.45, 0.32, 0.26, 0.22, 0.2, 0.2];      // share of the prize for each place: even last place pays
const START_MONEY = 500;

const Career = (() => {
  const KEY = "rc_career", clampI = (v, lo, hi, d) => Number.isFinite(+v) ? Math.max(lo, Math.min(hi, Math.round(+v))) : d, own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  // parts = the best level you own. fit = a lower level you put back on; a part that is not in fit has its best level on the car
  const worn = c => Object.fromEntries(PARTS.map(p => [p.id, Math.min(c.parts[p.id], c.fit[p.id] ?? 3)]));
  const newCar = id => ({ parts: Object.fromEntries(PARTS.map(p => [p.id, 0])), fit: {}, gear: 0.5, tire: SHOP[id].cls === "drift" ? "drift" : "dirt", tires: SHOP[id].cls === "drift" ? ["dirt", "drift"] : ["dirt"], useParts: true, color: COLORS[0], look: { wheels: 0, body: 0, wing: 0, stripe: 0 }, looks: { wheels: [0], body: [0], wing: [0], stripe: [0] } });
  const fresh = () => ({ v: 1, size: SIZE_TAG, team: "Team Rush", money: START_MONEY, earned: 0, car: "sct", cars: { sct: newCar("sct") }, done: {}, cups: {}, story: {}, daily: {}, stats: { races: 0, wins: 0, jumps: 0 } });
  const plain = o => o && typeof o === "object" && !Array.isArray(o) ? o : {};
  function clean(raw) {                                  // never trust a save: wrong values turn into sensible ones
    const r = plain(raw), d = fresh(); if (r.v !== 1) return d;
    d.team = String(r.team || d.team).trim().slice(0, 18) || "Team Rush"; d.money = clampI(r.money, 0, 9999999, START_MONEY); d.earned = clampI(r.earned, 0, 99999999, 0);
    for (const id of Object.keys(plain(r.cars))) {
      if (!own(SHOP, id)) continue; const q = plain(r.cars[id]), c = newCar(id);
      for (const p of PARTS) { const lv = c.parts[p.id] = clampI(plain(q.parts)[p.id], 0, 3, 0), f = plain(q.fit)[p.id]; if (Number.isInteger(f) && f >= 0 && f < lv) c.fit[p.id] = f; }
      c.gear = Number.isFinite(q.gear) ? Math.max(0, Math.min(1, q.gear)) : 0.5;
      c.tires = ["dirt", ...Object.keys(TIRE_TYPES).filter(t => t !== "dirt" && (c.tires.includes(t) || Array.isArray(q.tires) && q.tires.includes(t)))]; c.tire = c.tires.includes(q.tire) ? q.tire : (SHOP[id].cls === "drift" ? "drift" : "dirt");
      c.useParts = typeof q.useParts === "boolean" ? q.useParts : lsGet("rc_parts") !== "0";
      c.color = COLORS.includes(q.color) ? q.color : COLORS[0];
      for (const k in LOOKS) { const n = LOOKS[k].price.length, L = plain(q.looks)[k]; c.looks[k] = [0]; if (Array.isArray(L)) for (let i = 1; i < n; i++) if (L.includes(i)) c.looks[k].push(i); const w = plain(q.look)[k]; c.look[k] = c.looks[k].includes(w) ? w : 0; }
      d.cars[id] = c;
    }
    d.car = own(d.cars, r.car) ? r.car : "sct";
    for (const k of ["cups", "story", "daily"]) d[k] = plain(r[k]);
    const rawDone = plain(r.done);
    for (const id of Object.keys(rawDone)) {
      const v = plain(rawDone[id]);
      const e = { won: !!v.won, best: clampI(v.best, 0, 99, 99), n: clampI(v.n, 0, 1e6, 0) };
      if (Number.isFinite(+v.score) && +v.score > 0) e.score = Math.round(+v.score);
      if (Number.isFinite(+v.lap) && +v.lap > 0) e.lap = +Number(v.lap).toFixed(3);
      d.done[id] = e;
    }
    d.size = SIZE_TAG; if (r.size !== SIZE_TAG) for (const k in d.done) if (d.done[k] && typeof d.done[k] === "object") delete d.done[k].lap;      // best laps from another track size
    for (const k in d.stats) d.stats[k] = clampI(plain(r.stats)[k], 0, 9999999, 0);
    return d;
  }
  let rev = 0;
  let s; try { s = clean(JSON.parse(localStorage.getItem(KEY) || "null")); } catch { s = fresh(); }
  function save() { rev++; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} emit("career", { why: "save" }); }
  const exists = id => CARS.some(c => c.id === id), has = id => own(s.cars, id), mine = id => s.cars[id || s.car];

  // ---------- money ----------
  function earn(n) { if (!Number.isFinite(n) || n <= 0) return 0; n = Math.max(0, Math.round(n)); s.money += n; s.earned += n; save(); return n; }
  function pay(n) { if (!(n >= 0) || s.money < n) return false; s.money -= n; save(); emit("ui", { kind: "buy" }); return true; }
  const partPrice = (id, part, lv) => Math.round(partById(part).price[lv]*SHOP[id].k/10)*10;
  function buyCar(id) { if (!own(SHOP, id) || !exists(id) || has(id) || s.money < SHOP[id].price) return false; s.cars[id] = newCar(id); s.cars[id].color = COLORS[Object.keys(s.cars).length % COLORS.length]; s.car = id; if (typeof me !== "undefined" && !ev) { me.car = id; lsSet("rc_car", id); if (typeof recolorMine === "function") recolorMine(); } return pay(SHOP[id].price); }
  function buyPart(id, part) { const c = s.cars[id]; if (!c || !partById(part)) return false; const lv = c.parts[part] + 1; if (lv > 3 || s.money < partPrice(id, part, lv)) return false; c.parts[part] = lv; delete c.fit[part]; c.useParts = true; setQuick(true, id); return pay(partPrice(id, part, lv)); }
  function fitPart(id, part, lv) { const c = s.cars[id]; if (!c || !partById(part) || !Number.isInteger(lv) || lv < 0 || lv > c.parts[part]) return false; if (lv === c.parts[part]) delete c.fit[part]; else c.fit[part] = lv; c.useParts = true; setQuick(true, id); save(); return true; }      // swap to any level you own, free
  const setupIs = (id, k) => { const c = s.cars[id], S = SETUPS[k]; return !!c && c.tire === S.tire && Math.abs(c.gear - S.gear) < 0.01 && !Object.keys(c.fit).length; };
  function setUp(id, k) { const c = s.cars[id], S = own(SETUPS, k) && SETUPS[k]; if (!c || !S) return false; c.fit = {}; c.gear = S.gear; c.useParts = true; setQuick(true, id); const got = c.tires.includes(S.tire); if (got) c.tire = S.tire; save(); return got; }      // false: those tires are not bought yet
  function buyTire(id, t) { const c = s.cars[id]; if (!c || !own(TIRE_TYPES, t)) return false; c.useParts = true; setQuick(true, id); if (!c.tires.includes(t)) { if (s.money < TIRE_TYPES[t].price) return false; c.tires.push(t); c.tire = t; return pay(TIRE_TYPES[t].price); } c.tire = t; save(); return true; }
  function buyLook(id, k, i) { const c = s.cars[id]; if (!c || !own(LOOKS, k) || !Number.isInteger(i) || i < 0 || i >= LOOKS[k].price.length) return false; if (!c.looks[k].includes(i)) { if (s.money < LOOKS[k].price[i]) return false; c.looks[k].push(i); c.look[k] = i; return pay(LOOKS[k].price[i]); } c.look[k] = i; save(); return true; }

  // ---------- parts change the driving ----------
  // what the car is driving on, for tyre choice
  function ground(trackId, wx) { const d = TRACKS.find(t => t.id === trackId) || TRACK, th = THEMES[d.theme]; return wx === "snow" || d.theme === "snow" ? "snow" : wx === "rain" ? "wet" : th.paved || d.kind === "drift" ? "road" : d.theme === "desert" || d.theme === "beach" ? "sand" : "dirt"; }
  function tune(t, c, gnd) {
    const p = c.parts, ch = p.charger || 0, g = gnd ? TIRE_TYPES[c.tire].on[gnd] : 1;
    t.drive *= 1 + p.motor*0.075 + p.gears*0.02 + ch*0.035; t.vMax *= 1 + p.battery*0.045 + p.gears*0.012 + ch*0.02;
    t.vMax *= 0.93 + 0.14*c.gear; t.drive *= 1.1 - 0.2*c.gear;
    const m = (1 + p.tires*0.04 + p.shocks*0.012)*g; t.mu *= m; t.muOff *= m; t.slide = TIRE_TYPES[c.tire].slide || 1;
    t.h *= 1 - p.shocks*0.07; t.I *= 1 - p.servo*0.05; t.maxDelta *= 1 + p.servo*0.035; t.brake *= 1 + p.tires*0.03;
    t.boostMul = 1 + ch*0.16;
    return t;
  }
  // parts outside the career: per-car toggle stored in s.cars[id].useParts (synced in rc_career)
  const kindOf = id => Object.keys(SETUPS).find(k => setupIs(id, k)) || "mine";
  function quick(id = me.car) { if (!has(id)) return "basic"; const c = s.cars[id], k = kindOf(id); if (c.useParts === false) return "basic"; const any = Object.values(worn(c)).some(v => v > 0) || c.tire !== (SHOP[id].cls === "drift" ? "drift" : "dirt") || Math.abs(c.gear - 0.5) > 0.01 || k !== "mine"; return c.useParts && any ? k : "basic"; }
  function setQuick(on2, id = me.car) { if (has(id)) { s.cars[id].useParts = !!on2; save(); } lsSet("rc_parts", on2 ? "1" : "0"); }
  const quickOn = () => !ev && !channel && quick() !== "basic";
  let qKey = "";
  function quickTick() { const k = ev ? "ev" : quickOn() ? me.car + "|" + TRACK.id + "|" + WX + "|" + rev : ""; if (k === qKey) return; qKey = k; applyCarPhysics(); if (!ev) { best = parseFloat(lsGet(bestKey())) || 0; ghost = ghostData(); } }      // every frame: the car always has the right parts for the mode, track and weather
  function phys(t) {
    if (quickOn()) { const c = s.cars[me.car]; tune(t, { ...c, parts: worn(c) }, ground(TRACK.id, WX)); return; }
    if (!ev || !has(me.car)) return;
    const c = s.cars[me.car], cap = ev.cap ?? 3;
    if (cap === 0) { const zero = Object.fromEntries(PARTS.map(p => [p.id, 0])); tune(t, { parts: zero, gear: 0.5, tire: "dirt" }, ground(ev.track, ev.wx)); return; }
    const eff = { ...c, parts: Object.fromEntries(Object.entries(worn(c)).map(([k, v]) => [k, Math.min(v, cap)])) };
    if (ev.type === "drift") eff.tire = "drift";
    tune(t, eff, ground(ev.track, ev.wx));
    if (ev.type === "drift") t.slide = Math.max(t.slide || 1, TIRE_TYPES.drift.slide);
  }      // ev.cap: a cup's parts limit (0 = stock truck)
  // the bars in the garage. `change` tries something out before buying, e.g. { parts: { motor: 2 } } or { gear: 1 }
  function stats(id, change = {}) {
    const base = has(id) ? s.cars[id] : newCar(id), c = { ...base, ...change, parts: { ...worn(base), ...change.parts } }, t = tune({ ...TIRE_BASE, ...carById(id).phys }, c, null), f = (v, lo, hi) => Math.max(0.05, Math.min(1, (v - lo)/(hi - lo)));
    const o = { speed: f(t.vMax, 560, 1010), power: f(t.drive, 1150, 2450), grip: f(t.mu, 0.86, 1.3), handling: f(1/(t.I*Math.sqrt(t.h)), 0.0014, 0.0042) };
    o.rating = Math.round(100 + 900*(o.speed*0.3 + o.power*0.25 + o.grip*0.3 + o.handling*0.15)); return o;
  }

  // ---------- one event ----------
  // ev: { id, name, track: TRACKS id, laps, type: "race"|"duel"|"clock"|"knock"|"jump"|"drift", wx: "clear"|"rain"|"snow"|"night", prize, first (bonus for the first win), car (force one owned car),
  //       rivals: [{ name, color, car, skill 0..3, look, boss }], goal (seconds or points, for clock/jump/drift), done(res) called when the player presses Continue, back() called when they leave }
  let ev = null, before = null, watch = null, res = null;
  function start(e) {
    const k = TRACKS.findIndex(t => t.id === e.track); if (k < 0) { console.error("no such track", e.track); return false; }
    const id = e.car && has(e.car) ? e.car : s.car; if (!exists(id)) return false;
    initAudio(); if (channel) { leaveRoom(); isPublic = false; }
    if (!before) before = { car: me.car, color: me.color, look: me.look, track: curTrack, name: me.name };
    ev = e; res = null; LAPS = e.laps || 3; solo = true;
    me.name = me.name || localStorage.getItem("rc_name") || "You"; me.car = id; me.color = s.cars[id].color; me.look = { ...s.cars[id].look }; recolorMine();
    setTrack(k); localStorage.setItem("rc_track", String(before.track)); if (typeof setWeather === "function") setWeather(e.wx || "clear");
    best = 0; ghost = null; applyCarPhysics();
    for (const q of [...others.keys()]) if (others.get(q).bot) others.delete(q);
    botLevel = (e.rivals || []).length ? "career" : null;
    (e.rivals || []).slice(0, 7).forEach((r, i) => others.set("bot" + i, { bot: true, lvl: botSkill(r.skill ?? 1), pace: 1, name: r.name, color: r.color || BOT_COLORS[i % BOT_COLORS.length], car: exists(r.car) ? r.car : "buggy", look: r.look, boss: !!r.boss, x: null }));
    watch = { clean: 0, dirty: false, jumps: 0, crashes: 0, bestLap: 0 };
    hostStart(); emit("career", { why: "start", ev }); return true;
  }
  on("lap", d => { if (!watch) return; if (!watch.dirty) watch.clean++; watch.dirty = false; watch.bestLap = watch.bestLap ? Math.min(watch.bestLap, d.time) : d.time; });
  on("land", d => { if (watch && d.clean && d.airT > 0.6) watch.jumps++; }); on("crash", () => { if (watch) { watch.crashes++; watch.dirty = true; } }); on("reset", () => { if (watch && state === "race") watch.dirty = true; });
  setInterval(() => { if (watch && state === "race" && me.off && !me.air) watch.dirty = true; }, 150);
  // called by showResults() when you are over the line, or by js/events.js for the other race types: finish({ won, place, of, score })
  function finish(over = {}) {
    if (!ev || res) return res;
    const r = racers(), place = over.place ?? r.findIndex(p => p.id === myId) + 1, of = over.of ?? r.length, won = over.won ?? place === 1, old = plain(s.done[ev.id]), again = !!old.won;
    const base = Math.round((ev.prize || 200)*(over.share ?? PAY[place - 1] ?? 0.2)*(again ? 0.5 : 1)/5)*5, w = watch || { clean: 0, jumps: 0 };
    const lines = [[again ? "Prize (you won this before)" : "Prize", base]]; if (w.clean) lines.push(["Clean laps x" + w.clean, w.clean*20]); if (w.jumps) lines.push(["Big clean jumps x" + Math.min(8, w.jumps), Math.min(8, w.jumps)*10]); if (won && !again && ev.first) lines.push(["First win bonus", ev.first]);
    for (const l of over.lines || []) lines.push(l);
    const total = lines.reduce((a, l) => a + l[1], 0);
    res = { ev, place, of, won, first: won && !again, time: me.time, laps: myLaps.slice(), bestLap: w.bestLap, clean: w.clean, jumps: w.jumps, score: over.score, order: r, lines, total };
    const d = s.done[ev.id] = { won: !!old.won || won, best: Math.min(old.best || 99, place), n: clampI(old.n, 0, 1e6, 0) + 1 }; if (over.score != null) d.score = Math.max(old.score || 0, over.score); else if (old.score) d.score = old.score;
    if (w.bestLap) d.lap = Math.min(old.lap || 1e9, +w.bestLap.toFixed(3)); else if (old.lap) d.lap = old.lap;
    s.stats.races++; if (won) s.stats.wins++; s.stats.jumps += w.jumps; earn(total);
    if (typeof careerResults === "function") careerResults(res); else { alertless(res); }
    emit("career", { why: "result", res }); return res;
  }
  function alertless(r) { flash((r.won ? "YOU WIN! " : "PLACE " + r.place + "  ") + "+$" + r.total, 3000); }
  const retry = () => { const e = ev; if (e) { show("results", false); start(e); } };
  function stop() {                                      // back to normal: quick race car, laps, weather, records
    if (!ev && !before) return; ev = null; res = null; watch = null; LAPS = 3; botLevel = null;
    for (const q of [...others.keys()]) if (others.get(q).bot) others.delete(q);
    if (before) { me.car = before.car; me.color = before.color; me.look = before.look; const k = before.track; before = null; if (typeof setWeather === "function") setWeather("clear"); setTrack(k); recolorMine(); applyCarPhysics(); best = parseFloat(lsGet(bestKey())) || 0; ghost = ghostData(); renderCarPicker(); }
    emit("career", { why: "stop" });
  }
  // leave the event without a result and go back to the screen it came from
  function quit() { const e = ev; leaveAll(); if (e && e.back) e.back(); }
  function next() { const r = res, e = ev; leaveAll(); if (e && e.done) e.done(r); }
  return { get s() { return s; }, get ev() { return ev; }, get res() { return res; }, get watch() { return watch; }, save, has, exists, mine, earn, pay, partPrice, buyCar, buyPart, fitPart, worn, setUp, setupIs, quick, setQuick, quickOn, quickTick, kindOf, buyTire, buyLook, ground, tune, phys, stats, start, finish, retry, stop, quit, next, reset() { s = fresh(); save(); }, clean };
})();
const money = n => "$" + Math.round(n).toLocaleString("en-US");
function careerSummary(c) { c = Career.clean(typeof c === "string" ? JSON.parse(c) : c); return { money: c.money, cars: Object.keys(c.cars).length }; }      // js/save.js shows this before a save is replaced
on("career", d => { if (d.why === "save" && state === "menu" && !Career.ev) renderCarPicker(); }); renderCarPicker();
