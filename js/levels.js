"use strict";
// Easy, Medium and Hard for Race bots and the Drag Strip. Every level has a highest car rating: a car above it can't enter.
// The rivals are measured against the car you bring and learn how fast you are, for every level on its own, so you win about `aim` of the races.
const Levels = (() => {
  const L = {
    easy:   { name: "Easy",   max: 600,      mid: 450, aim: 0.8,  lead: 1.07, drag: -0.035, hold: 0.3,  pay: 1 },
    medium: { name: "Medium", max: 900,      mid: 720, aim: 0.65, lead: 1.02, drag: -0.012, hold: 0.22, pay: 1.5 },
    hard:   { name: "Hard",   max: Infinity, mid: 950, aim: 0.5,  lead: 0.99, drag: 0.004,  hold: 0.16, pay: 2 },
  }, IDS = Object.keys(L), num = v => Number.isFinite(+v) ? +v : 0, lim = (v, a, z) => Math.max(a, Math.min(z, v)), obj = (o, k) => o[k] && typeof o[k] === "object" && !Array.isArray(o[k]) ? o[k] : o[k] = {};
  const zero = () => Object.fromEntries(PARTS.map(p => [p.id, 0])), mem = (mode, k) => obj(obj(obj(Career.s.story, "lv"), mode), k);      // { easy|normal|pro: pace, lost, run: wins in a row }
  // the rating that counts. Race bots with "parts off" drives the car as it comes; the drag strip always uses your parts
  const rating = (mode, id = me.car) => Career.stats(id, mode === "bots" && Career.quick(id) === "basic" ? { parts: zero(), extra: false } : {}).rating;
  const ok = (mode, k, id) => rating(mode, id) <= L[k].max, first = (mode, id) => IDS.find(k => ok(mode, k, id));
  const edge = (k, r) => { const d = r - L[k].mid; return d < 0 ? Math.max(-60, d) : 120*(1 - Math.exp(-d/240)); };
  const say = k => L[k].max === Infinity ? "Any car" : "Cars up to " + L[k].max, no = r => "Your car is " + r + ", too strong";
  const cfg = { bots: [-0.15, 0.22, 0.025], drag: [-0.09, 0.13, 0.016] }, pace = (mode, k) => lim(num(mem(mode, k)[getAssist()]), cfg[mode][0], cfg[mode][1]);
  function learn(mode, k, won, by = 0) {      // by: how far ahead of the best rival you were (0.03 = 3%). A big win or loss counts more
    const m = mem(mode, k), [a, z, step] = cfg[mode], p = L[k].aim, big = mode === "bots" ? 0.04 : 0.02;
    m[getAssist()] = +lim(pace(mode, k) + (won ? step*(1 - p) + lim((by - (mode === "bots" ? 0.045 : 0.01))*0.5, 0, big) : -step*p + lim((by + 0.02)*0.5, -big, 0)), a, z).toFixed(4);
    m.lost = won ? 0 : num(m.lost) + 1; m.run = won ? num(m.run) + 1 : 0; Career.save();
  }
  const ease = (mode, k) => Math.min(0.06, 0.02*Math.max(0, num(mem(mode, k).lost) - 1));      // lost twice in a row: the next rival is slower at once

  // ---------- race bots ----------
  let ref = 0;
  function tune() {      // at the start of every race against bots: how fast are they this time?
    ref = 0; if (Career.ev || !L[botLevel]) return; const k = botLevel, h = getAssist(), gnd = Career.ground(TRACK.id, WX), c = Career.quickOn() ? Career.refPhys(me.car, gnd) : Career.stock({ ...TIRE_BASE, ...carById(me.car).phys }, me.car, gnd);
    ref = evMyLap(c)*L[k].lead*Math.exp(0.00045*edge(k, rating("bots")))*{ easy: 1, normal: 1.1, pro: 1.12 }[h]*(TRACK.kind === "drift" && h !== "pro" ? h === "easy" ? 1.18 : 1.13 : 1)*(1 - pace("bots", k) + ease("bots", k));
    let i = 0; for (const o of others.values()) if (o.bot) { o.lvl = evTuneBot(BOT_LEVELS[k], ref*(1 + 0.022*i++)); o.pace = 1; }
  }
  on("finish", d => { if (Career.ev || !solo || !L[botLevel] || !ref) return; const r = ref; ref = 0; learn("bots", botLevel, d.pos === 1, 1 - me.time/(r*LAPS + 1.6)); });
  function drawBots() {
    const r = rating("bots"); $("botCar").textContent = carById(me.car).name + ": rating " + r + (ok("bots", "easy") ? "" : ". For a lower level, pick another car or put lower parts on in the Garage.");
    for (const k of IDS) { const b = $("bot_" + k), yes = ok("bots", k); b.disabled = !yes; b.classList.toggle("shut", !yes); b.querySelector("small").innerHTML = yes ? `<em>${say(k)}</em>${{ easy: "Good for learning.", medium: "You need clean laps.", hard: "They never mess up." }[k]}` : `<em>${icon("lock")}${say(k)}</em>${no(r)}.`; }
  }

  // ---------- drag strip ----------
  function dragRival(k, car) { const p = pace("drag", k); return { pace: (1 + L[k].drag + p - ease("drag", k)*0.7 - 0.00012*edge(k, rating("drag", car)) + (Math.random() - 0.5)*0.024)*(getAssist() === "easy" ? 0.93 : 1), hold: lim(L[k].hold - p*1.2 + (getAssist() === "easy" ? 0.08 : 0), 0.06, 0.45) }; }
  const run = (mode, k) => num(mem(mode, k).run), bonus = n => 10*Math.min(5, Math.max(0, n - 1));      // wins in a row pay a little extra: 10 for the second, up to 50, times the level
  return { L, IDS, rating, ok, first, say, no, learn, pace, tune, drawBots, dragRival, run, bonus, get ref() { return ref; } };
})();
