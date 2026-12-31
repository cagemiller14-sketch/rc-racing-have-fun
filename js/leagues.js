"use strict";
// Every car has its own league: Rookie, Pro and Champion cup. And the daily challenge.
// Saved in Career.s.cups[car] = { best: { rookie: place, ... }, run: the cup you are driving now } and Career.s.daily = { last: "2026-01-31", streak: 3 }.
const CUPS = [      // ref: the parts level the rivals are tuned for. ratio: how much slower than that car (on Easy, only holding gas) each rival drives
  { id: "rookie", name: "Rookie cup", cap: 1, ref: 0, laps: 3, races: 3, skill: 0.3, ratio: [1.07, 1.11, 1.15, 1.2, 1.26], pay: 110, prize: 450, wx: ["clear", "rain", "clear"], say: "Easy rivals" },
  { id: "pro", name: "Pro cup", cap: 2, ref: 1, laps: 3, races: 3, skill: 1.2, ratio: [0.985, 1.015, 1.05, 1.09, 1.14], pay: 190, prize: 1100, wx: ["clear", "night", "rain"], say: "Good rivals" },
  { id: "champ", name: "Champion cup", cap: PART_MAX, ref: 4, laps: 4, races: 4, skill: 2.2, ratio: [0.965, 0.985, 1.01, 1.04, 1.08], pay: 300, prize: 2700, wx: ["clear", "rain", "night", "snow"], say: "The best rivals" },
];
const CUP_POINTS = [10, 8, 6, 5, 4, 3], CUP_SHARE = [1, 0.5, 0.3];
const LEAGUE_DRIVERS = ["Banjo", "Tess", "Gus", "Zippy", "Marble", "Rooster", "Waffles", "Comet Kim", "Jet Jo", "Pickle", "Rusty", "Hopper", "Bolt Betty", "Domino", "Sandy", "Moose", "Twister", "Ziggy", "Peanut", "Clover"];
const WX_NAME = { clear: "Clear", rain: "Rain", snow: "Snow", night: "Night" };

// the same numbers every time for the same words
function seedOf(str) { let h = 2166136261; for (const c of String(str)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }
function seededRandom(str) { let a = seedOf(str); return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; }; }
const seededShuffle = (list, r) => { const a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = r()*(i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

const colorGap = (a, b) => Math.hypot(...[1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)));

// ---------- trophies ----------
// level 0..2 = Rookie, Pro, Champion. won: false = a dark outline of what you can win
function trophySvg(level, carId, won = true) {
  const M = won ? [["#e39a5f", "#ffd0a3", "#a5602b", "#6b3812"], ["#cdd5dd", "#ffffff", "#8d98a5", "#4a545f"], ["#ffc42e", "#fff0a8", "#cf8a08", "#7d4c00"]][level] : ["#343a43", "#434a54", "#292e35", "#1f2329"], [c, hi, lo, dk] = M;
  const base = won ? ["#1f1713", "#3a2c24", "#120d0a"] : ["#23272d", "#2f353d", "#1a1d22"], band = won ? "#ff6a1f" : "#434a54";
  const cup = [
    // Rookie: a small plain cup with ears
    `<path d="M37 48c-15-2-19 7-15 16 3 7 11 10 19 9M83 48c15-2 19 7 15 16-3 7-11 10-19 9" fill="none" stroke="${lo}" stroke-width="6"/><path d="M34 40h52c1 25-8 44-26 48-18-4-27-23-26-48z" fill="${c}"/><path d="M34 40h17c0 21 2 37 9 48-18-4-27-23-26-48z" fill="${hi}" opacity=".75"/><path d="M75 40h11c1 25-8 44-26 48 11-8 15-25 15-48z" fill="${lo}"/><ellipse cx="60" cy="40" rx="27" ry="6" fill="${dk}"/><path d="M33 40a27 6 0 0054 0v3a27 6 0 01-54 0z" fill="${hi}"/><path d="M55 87h10l2 13H53z" fill="${c}"/><path d="M61 87h4l2 13h-6z" fill="${lo}"/><path d="M44 107c0-5 6-8 16-8s16 3 16 8z" fill="${lo}"/><path d="M44 107c0-5 6-8 16-8-5 2-7 5-7 8z" fill="${hi}" opacity=".7"/>`,
    // Pro: tall, with two swept wings
    `<path d="M36 36C16 24 8 30 10 42c2 13 14 24 32 28l-2-9C28 57 20 49 19 42c0-5 6-5 18 1zM84 36c20-12 28-6 26 6-2 13-14 24-32 28l2-9c12-4 20-12 21-19 0-5-6-5-18 1z" fill="${lo}"/><path d="M36 36C16 24 8 30 10 42c1 4 2 7 5 11-2-8-1-13 4-14 5 0 11 1 18 4z" fill="${hi}" opacity=".8"/><path d="M33 26h54l-7 40c-2 12-10 20-20 22-10-2-18-10-20-22z" fill="${c}"/><path d="M33 26h15l4 42c1 9 4 16 8 20-10-2-18-10-20-22z" fill="${hi}" opacity=".85"/><path d="M76 26h11l-7 40c-2 12-10 20-20 22 8-6 11-14 12-24z" fill="${lo}"/><ellipse cx="60" cy="26" rx="28" ry="6" fill="${dk}"/><path d="M32 26a28 6 0 0056 0l-.700 4a27.3 6 0 01-54.6 0z" fill="${hi}"/><path d="M60 40l3.8 8 8.7 1-6.4 6 1.7 8.7-7.8-4.3-7.8 4.3 1.7-8.7-6.4-6 8.7-1z" fill="${dk}" opacity=".55"/><path d="M56 87h8l1 6h-10z" fill="${lo}"/><path d="M52 93h16v4H52z" fill="${hi}"/><path d="M56 97h8l5 10H51z" fill="${c}"/><path d="M61 97h3l5 10h-6z" fill="${lo}"/>`,
    // Champion: big two-tier cup, laurel arms and a star on top
    `<path d="M60 0l4.7 9.5 10.5 1.5-7.6 7.4 1.8 10.400L60 23.900l-9.4 4.9 1.8-10.4-7.6-7.4 10.5-1.500z" fill="${hi}"/><path d="M60 0l4.7 9.5 10.5 1.5-7.6 7.4 1.8 10.400L60 23.900z" fill="${c}"/>${[[-1, 60], [1, 60]].map(([s]) => [0, 1, 2, 3, 4].map(i => { const a = 0.55 + i*0.42, x = 60 + s*(30 + Math.sin(a)*19), y = 40 + i*11.5; return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="5" ry="10" transform="rotate(${s*(38 - i*22 + 10)} ${x.toFixed(1)} ${y.toFixed(1)})" fill="${i % 2 ? c : lo}"/>`; }).join("")).join("")}<path d="M30 34h60c2 30-9 50-30 55-21-5-32-25-30-55z" fill="${c}"/><path d="M30 34h16c0 26 4 45 14 55-21-5-32-25-30-55z" fill="${hi}" opacity=".85"/><path d="M78 34h12c2 30-9 50-30 55 13-10 18-28 18-55z" fill="${lo}"/><path d="M49.5 34h5c0 24 2 42 6 54-8-9-11-28-11-54z" fill="#fff" opacity="${won ? .35 : 0}"/><ellipse cx="60" cy="34" rx="31" ry="6.5" fill="${dk}"/><path d="M29 34a31 6.5 0 0062 0v4a31 6.5 0 01-62 0z" fill="${hi}"/><path d="M33 56c16 5 38 5 54 0l-1 6c-16 5-36 5-52 0z" fill="${dk}" opacity=".45"/><path d="M55 88h10l1 5H54z" fill="${lo}"/><path d="M50 93h20v4H50z" fill="${hi}"/><path d="M55 97h10l8 10H47z" fill="${c}"/><path d="M62 97h3l8 10h-8z" fill="${lo}"/>`][level];
  const w = [44, 52, 62][level], x = 60 - w/2, car = CAR_SVG(carId).replace("<svg ", `<svg x="${60 - w*0.36}" y="117" width="${w*0.72}" height="17" color="${won ? "#f5f3ef" : "#4d555f"}" `);
  return `<svg viewBox="0 0 120 142" class="trophy" aria-hidden="true"><ellipse cx="60" cy="138.5" rx="${w*0.66}" ry="3.5" fill="#000" opacity=".4"/><path d="M${x + 5} 106h${w - 10}l5 6H${x}z" fill="${base[1]}"/><path d="M${x} 112h${w}v26H${x}z" fill="${base[0]}"/><path d="M${x + w - 7} 112h7v26h-7z" fill="${base[2]}"/><path d="M${x} 112h${w}v3H${x}z" fill="${band}"/>${cup}${car}</svg>`.replace(/(\d\.\d)00/g, "$1");
}

// ---------- the leagues ----------
const Leagues = (() => {
  const obj = o => o && typeof o === "object" && !Array.isArray(o) ? o : {}, int = (v, lo, hi) => Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : lo;
  const driftOk = () => !!EVENT_TYPES.drift && TRACKS.some(t => t.kind === "drift");
  const cars = () => Object.keys(SHOP).filter(id => Career.exists(id) && (SHOP[id].cls !== "drift" || driftOk()));
  const trackOk = id => TRACKS.some(t => t.id === id);
  // never trust a save
  function data(car) {
    const q = obj(Career.s.cups[car]), best = {}; for (const c of CUPS) { const b = int(obj(q.best)[c.id], 0, 6); if (b) best[c.id] = b; }
    let run = obj(q.run); const cup = CUPS.find(c => c.id === run.cup);
    if (!cup || !Array.isArray(run.rounds) || run.rounds.length !== cup.races || !run.rounds.every(r => r && trackOk(r.track)) || !Array.isArray(run.rivals) || run.rivals.length !== 5 || !Array.isArray(run.pts) || run.pts.length !== 6) run = null;
    else { run.n = int(run.n, 0, cup.races); run.pts = run.pts.map(p => int(p, 0, 99)); run.gain = Array.isArray(run.gain) && run.gain.length === 6 ? run.gain.map(p => int(p, 0, 10)) : null; run.rivals = run.rivals.map((r, i) => ({ name: String(obj(r).name || "Rival " + (i + 1)).slice(0, 12), color: /^#[0-9a-f]{6}$/i.test(obj(r).color) ? r.color : BOT_COLORS[i % 6] })); if (run.over) run.over = { place: int(obj(run.over).place, 1, 6), prize: int(obj(run.over).prize, 0, 99999), isNew: !!run.over.isNew }; else if (run.n >= cup.races) run = null; }
    return Career.s.cups[car] = { best, run };
  }
  const openCup = (d, i) => i === 0 || (d.best[CUPS[i - 1].id] || 9) <= 3, k = car => SHOP[car].k;
  const prizeOf = (car, c) => Math.round(c.prize*k(car)/50)*50;

  function begin(car, i) {
    const c = CUPS[i], d = data(car), r = seededRandom(car + c.id), drift = SHOP[car].cls === "drift";
    const pool = seededShuffle(TRACKS.filter(t => t.kind !== "drag" && t.kind !== "crawl" && (t.kind === "drift") === drift), r), names = seededShuffle(LEAGUE_DRIVERS, r).filter(n => n !== me.name), mine = Career.mine(car).color, cols = [...BOT_COLORS, "#1f8fa8", "#f2f2f2", "#e8381f"].filter(x => colorGap(x, mine) > 90);
    const rounds = Array.from({ length: c.races }, (_, n) => { const t = pool[(n + i) % pool.length]; let wx = c.wx[n]; if (typeof setWeather !== "function") wx = "clear"; if (t.theme === "snow" && wx === "rain") wx = "snow"; if (wx === "snow" && /desert|beach|airfield|coast/.test(t.theme)) wx = "night"; return { track: t.id, wx }; });
    d.run = { cup: c.id, n: 0, rounds, rivals: names.slice(0, 5).map((name, j) => ({ name, color: cols[j] })), pts: [0, 0, 0, 0, 0, 0], gain: null, over: null }; Career.save();
  }
  function race(car) {
    if (Career.ev) return;
    const d = data(car), run = d.run; if (!run || run.over || !Career.has(car)) return;
    const c = CUPS.find(q => q.id === run.cup), rd = run.rounds[run.n], rnd2 = seededRandom(car + c.id + run.n), drift = SHOP[car].cls === "drift";
    const peers = Career.sameTierCars ? Career.sameTierCars(car, rd.track) : [], onDirt = !(THEMES[(TRACKS.find(t => t.id === rd.track) || {}).theme] || {}).paved;
    Career.start({ id: "cup_" + car + "_" + c.id + "_" + run.n, name: c.name, cup: { car, id: c.id, n: run.n }, car, cap: c.cap, ref: c.ref, track: rd.track, wx: rd.wx, laps: c.laps, type: drift ? "drift" : "race", prize: Math.round(c.pay*k(car)/10)*10,
      rivals: drift ? [] : run.rivals.map((r, j) => ({ name: r.name, color: r.color, car: peers.length && (j !== 1 || (onDirt && SHOP[car].cls !== "dirt")) ? peers[(j + run.n) % peers.length] : car, skill: c.skill, ratio: c.ratio[j] + (rnd2() - 0.5)*0.03 })),       // track-matched same-tier rival cars with custom paints, rims & underglow
      done() { screen(car, "table"); }, back() { screen(car, "table"); } });
  }
  // the points are written down as soon as the result is known, so closing the game can't lose them
  on("career", q => {
    const ev = q.why === "result" && q.res.ev; if (!ev || !ev.cup) return;
    const { car, id, n } = ev.cup, d = data(car), run = d.run, c = CUPS.find(x => x.id === id); if (!run || run.cup !== id || run.n !== n || run.over) return;
    let order;                                                                                         // 0 = you, 1..5 = rivals
    if (SHOP[car].cls === "drift") {                                                                   // drift: no cars to beat on the track, so the rivals get scores around the goal
      const r = seededRandom(car + id + n + "s"), goal = ev.goal > 0 ? ev.goal : Math.max(1, q.res.score || 1), t = { rookie: [0.95, 0.75, 0.6, 0.45, 0.3], pro: [1.1, 0.95, 0.8, 0.65, 0.5], champ: [1.4, 1.2, 1.05, 0.9, 0.7] }[id];
      order = [{ i: 0, s: q.res.score || 0 }, ...run.rivals.map((_, j) => ({ i: j + 1, s: goal*(t[j] + (r() - 0.5)*0.12) }))].sort((a, b) => b.s - a.s || a.i - b.i).map(x => x.i);
    } else { order = q.res.order.map(p => { if (p.id === myId) return 0; if (/^bot\d+$/.test(p.id)) { const bi = +p.id.slice(3) + 1; if (bi >= 1 && bi <= run.rivals.length) return bi; } const ri = run.rivals.findIndex(r => r.name === p.name); return ri >= 0 ? ri + 1 : -1; }).filter(x => x >= 0); for (let j = 0; j < 6; j++) if (!order.includes(j)) order.push(j); }
    run.gain = [0, 0, 0, 0, 0, 0]; order.forEach((who, p) => { run.gain[who] = CUP_POINTS[p] || 0; run.pts[who] += CUP_POINTS[p] || 0; }); run.n++;
    if (run.n >= c.races) {
      const place = table(run).findIndex(x => x.i === 0) + 1, was = d.best[id] || 0, share = CUP_SHARE[place - 1] || 0, full = Math.round(prizeOf(car, c)*share/10)*10, had = was ? Math.round(prizeOf(car, c)*(CUP_SHARE[was - 1] || 0)/10)*10 : 0;
      // a better place than before pays the difference on top, driving it again pays a tenth
      const prize = Math.max(full - had, Math.round(full*0.1/10)*10); run.over = { place, prize, isNew: place === 1 && was !== 1 }; d.best[id] = was ? Math.min(was, place) : place;
      if (prize) Career.earn(prize);
    }
    Career.save();
  });
  // equal points: the better last race goes first
  const table = run => run.pts.map((p, i) => ({ i, p, g: run.gain ? run.gain[i] : 0, name: i ? run.rivals[i - 1].name : me.name || lsGet("rc_name") || "You", color: i ? run.rivals[i - 1].color : null })).sort((a, b) => b.p - a.p || b.g - a.g || a.i - b.i);

  // ---------- the screen ----------
  document.body.insertAdjacentHTML("beforeend", `<div class="overlay panel" id="leagues" role="dialog" aria-modal="true" aria-label="Leagues"><div class="sheet">
    <header class="lg-top"><button type="button" class="btn quiet" id="lgBack">${icon("back")}Back</button><h2></h2><div class="seg" id="lgTabs" role="tablist"><button type="button" role="tab">Cups</button><button type="button" role="tab">Trophies</button></div><span class="cash"></span></header><div class="lg-body"></div></div></div>`);
  PANELS.push("leagues");
  const el = $("leagues"), body = el.querySelector(".lg-body"), head = el.querySelector("h2"), tabs = [...$("lgTabs").children];
  let cur = "", view = "cups";
  const btn = (cls, txt, fn, off) => { const b = document.createElement("button"); b.type = "button"; b.className = "btn " + cls; b.textContent = txt; b.disabled = !!off; b.onclick = fn; return b; };
  function screen(car, v) { cur = cars().includes(car) ? car : cars().includes(Career.s.car) ? Career.s.car : "sct"; view = v || "cups"; draw(); if (!el.classList.contains("show")) show("leagues", true); focusHot(); }
  const focusHot = () => setTimeout(() => { const b = body.querySelector(".btn.hot:not(:disabled)"); if (b && el.classList.contains("show")) b.focus({ preventScroll: true }); }, 40);
  function back() { if (view === "table") { screen(cur, "cups"); return; } if (view === "shelf") { screen(cur, "cups"); return; } show("leagues", false); if (typeof openCareer === "function") openCareer(); }
  $("lgBack").onclick = back; tabs[0].onclick = () => screen(cur, "cups"); tabs[1].onclick = () => { view = "shelf"; draw(); };
  const wxTag = wx => wx && wx !== "clear" ? " <em>" + WX_NAME[wx] + "</em>" : "", trk = id => TRACKS.find(t => t.id === id);
  function draw() {
    el.querySelector(".cash").textContent = money(Career.s.money); tabs[0].className = view !== "shelf" ? "on" : ""; tabs[0].setAttribute("aria-selected", view !== "shelf"); tabs[1].className = view === "shelf" ? "on" : ""; tabs[1].setAttribute("aria-selected", view === "shelf"); $("lgTabs").hidden = view === "table"; el.dataset.view = view; body.innerHTML = "";
    if (view === "shelf") shelf(); else if (view === "table" && data(cur).run) standings(); else { view = "cups"; el.dataset.view = view; $("lgTabs").hidden = false; cupsView(); }
  }
  function cupsView() {
    head.textContent = "Leagues"; const list = cars().sort((a, b) => Career.has(b) - Career.has(a));
    const row = document.createElement("div"); row.className = "lg-cars"; row.setAttribute("role", "group"); row.setAttribute("aria-label", "Car");
    for (const id of list) { const d = data(id), b = document.createElement("button"), own = Career.has(id); b.type = "button"; b.className = "lg-car" + (id === cur ? " on" : "") + (own ? "" : " no"); b.setAttribute("aria-pressed", id === cur); b.style.setProperty("--mine", own ? seeColor(Career.mine(id).color) : "#5a626c");
      b.innerHTML = CAR_SVG(id, own && Career.mine(id)) + "<b>" + esc(carById(id).name) + "</b><span>" + CUPS.map((c, i) => `<i class="t${i}${d.best[c.id] === 1 ? " got" : ""}"></i>`).join("") + "</span>"; b.onclick = () => { cur = id; draw(); const n = body.querySelector(".lg-car.on"); if (n) n.focus({ preventScroll: true }); }; row.appendChild(b); }
    body.appendChild(row); setTimeout(() => { const n = row.querySelector(".on"); if (n) row.scrollLeft = n.offsetLeft - row.clientWidth/2 + n.clientWidth/2; }, 0);
    const d = data(cur), own = Career.has(cur), grid = document.createElement("div"); grid.className = "lg-cups";
    const top = own ? Math.max(0, ...Object.values(Career.mine(cur).parts)) : 0, next = CUPS.findIndex((c, i) => openCup(d, i) && d.best[c.id] !== 1);
    CUPS.forEach((c, i) => {
      const open = openCup(d, i), running = d.run && d.run.cup === c.id, best = d.best[c.id], card = document.createElement("article"); card.className = "lg-cup" + (open && own ? "" : " shut") + (best === 1 ? " won" : "");
      card.innerHTML = `<div class="lg-tr">${trophySvg(i, cur, best === 1)}</div><div class="lg-tx"><h3>${c.name}</h3><p>${best === 1 ? "You won this cup!" : best ? "Best: " + best + ordinal(best).toLowerCase() + " place" : c.say + ", " + c.races + " races"}</p><dl><div><dt>1st prize</dt><dd>${money(prizeOf(cur, c))}</dd></div><div><dt>Parts limit</dt><dd>${c.cap >= PART_MAX ? "None" : "Level " + c.cap}</dd></div></dl>${own && top > c.cap ? `<small>Better parts count as level ${c.cap} here.</small>` : ""}</div>`;
      const go = !own ? null : !open ? null : running ? btn("hot", d.run.over ? "See the result" : "Go on: race " + (d.run.n + 1) + " of " + c.races, () => screen(cur, "table")) : btn(i === next && !d.run ? "hot" : "", best === 1 ? "Drive again" : best ? "Try again" : "Start", () => { if (d.run && !d.run.over) { ask(card, c); return; } begin(cur, i); screen(cur, "table"); });
      if (go) card.appendChild(go); else card.insertAdjacentHTML("beforeend", `<div class="lg-lock">${own ? "Finish top 3 in the " + CUPS[i - 1].name : "You need this car"}</div>`); grid.appendChild(card);
      function ask(card) { const old = CUPS.find(q => q.id === d.run.cup); card.querySelector(".btn").replaceWith(Object.assign(document.createElement("div"), { className: "lg-ask" })); const a = card.querySelector(".lg-ask"); a.innerHTML = "<p>This stops your " + old.name + ".</p>"; a.append(btn("sm", "OK, start", () => { begin(cur, i); screen(cur, "table"); }), btn("sm quiet", "No", () => draw())); a.querySelector(".btn").focus(); }
    });
    body.appendChild(grid);
    if (!own) { const p = document.createElement("div"); p.className = "lg-buy"; p.innerHTML = "<span>" + esc(carById(cur).name) + (SHOP[cur].crate ? " is only in the <b>" + CRATES[SHOP[cur].crate].name + "</b>. Win it to drive its league.</span>" : SHOP[cur].vip ? " is a <b>VIP Shop</b> car (" + esc(SHOP[cur].vip) + "). Unlock it in the Shop to drive its league.</span>" : " costs <b>" + money(SHOP[cur].price) + "</b>. Buy it in the garage to drive its league.</span>"); if (SHOP[cur].vip && typeof Shop !== "undefined") p.appendChild(btn("hot", "VIP Shop", () => { show("leagues", false); Shop.open(cur); })); else if (typeof openGarage === "function") p.appendChild(btn("hot", "Garage", () => { show("leagues", false); openGarage(cur, () => screen(cur, "cups")); })); body.appendChild(p); }
  }
  function standings() {
    const d = data(cur), run = d.run, ci = CUPS.findIndex(q => q.id === run.cup), c = CUPS[ci], rows = table(run), over = run.over; head.textContent = c.name;
    const left = document.createElement("section"); left.className = "lg-table"; left.innerHTML = `<h3>${over ? "Final points" : run.n ? "Points after race " + run.n + " of " + c.races : "Drivers"}</h3><table class="res">` + rows.map((r, p) => `<tr class="${r.i === 0 ? "me" : ""}" style="--i:${p}"><td class="p">${run.n ? p + 1 : ""}</td><td class="n"><i style="background:${r.color || (Career.has(cur) ? Career.mine(cur).color : "#888")}"></i>${esc(r.name)}</td><td class="g">${run.gain ? "+" + r.g : ""}</td><td class="t">${r.p}</td></tr>`).join("") + "</table>";
    const right = document.createElement("section"); right.className = "lg-next";
    if (over) {
      const p = over.place; right.classList.add("over"); right.innerHTML = `<div class="lg-big${p === 1 ? " got" : ""}">${p === 1 ? trophySvg(ci, cur) : medalSvg(p, p)}</div><h2>${p === 1 ? "You won the cup!" : p + ordinal(p).toLowerCase() + " place"}</h2><p>${over.prize ? "Cup prize <b class='lg-money'>+" + money(over.prize) + "</b>" : "Top 3 wins a prize. Try again!"}</p>${p <= 3 && ci < 2 && d.best[c.id] === p ? "<p class='hint'>" + CUPS[ci + 1].name + " is open.</p>" : ""}`;
      const a = document.createElement("div"); a.className = "lg-acts"; a.append(btn("hot", "Done", () => { d.run = null; Career.save(); screen(cur, "cups"); })); if (p > 1) a.append(btn("", "Try the cup again", () => { begin(cur, ci); screen(cur, "table"); })); right.append(a);
      if (p === 1 && AC) [523.3, 659.3, 784, 1046.5].forEach((f, j) => bell(f, 0.15 + j*0.14, 0.7, 0.1));
    } else {
      const rd = run.rounds[run.n]; right.innerHTML = `<ol>${run.rounds.map((r, j) => `<li class="${j < run.n ? "did" : j === run.n ? "now" : ""}">${trackSvg(trk(r.track))}<span>${esc(trk(r.track).name)}${wxTag(r.wx)}</span>${j < run.n ? icon("check") : ""}</li>`).join("")}</ol><p class="hint">${c.laps} laps. 1st gets 10 points. ${c.cap < PART_MAX ? "Parts count up to level " + c.cap + "." : "All parts count."}</p>`;
      const a = document.createElement("div"); a.className = "lg-acts"; a.append(btn("hot", "Start race " + (run.n + 1), () => race(cur))); if (typeof openGarage === "function") a.append(btn("", "Garage", () => { show("leagues", false); openGarage(cur, () => screen(cur, "table")); })); right.append(a);
    }
    body.append(right, left);
  }
  function shelf() {
    const list = cars(), n = list.reduce((a, id) => a + CUPS.filter(c => data(id).best[c.id] === 1).length, 0); head.textContent = n + " of " + list.length*3 + " trophies";
    const w = document.createElement("div"); w.className = "lg-shelf"; list.sort((a, b) => Career.has(b) - Career.has(a));
    for (const id of list) { const d = data(id), s = document.createElement("section"); s.innerHTML = `<div>${CUPS.map((c, i) => `<span class="${d.best[c.id] === 1 ? "got" : ""}" title="${c.name}">${trophySvg(i, id, d.best[c.id] === 1)}</span>`).join("")}</div><h3>${esc(carById(id).name)}</h3>`; w.appendChild(s); }
    body.appendChild(w);
  }
  on("career", d => { if (d.why === "save" && el.classList.contains("show")) el.querySelector(".cash").textContent = money(Career.s.money); });
  return { open: () => screen(Career.s.car, "cups"), back, cars, data, begin, race, table, el, screen, prizeOf };
})();
function openLeagues() { Leagues.open(); }

// ---------- daily challenge ----------
const Daily = (() => {
  const key = (d = new Date()) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const dayNo = s => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ""); return m ? Math.round(Date.UTC(+m[1], m[2] - 1, +m[3])/864e5) : NaN; };
  const reward = n => 130 + 70*Math.min(7, Math.max(1, n));
  function info(today = key()) {      // streak: days in a row up to now. next: what the streak becomes if you win today
    const q = Career.s.daily, n = Number.isFinite(q.streak) ? Math.max(0, Math.min(7, Math.round(q.streak))) : 0, ago = dayNo(today) - dayNo(q.last), back = Number.isFinite(ago) && ago < 0, done = ago === 0 || back;
    return { today, done, streak: done || ago === 1 ? n : 0, next: done ? n : ago === 1 ? Math.min(7, n + 1) : 1 };
  }
  // the same date gives the same event to everybody, with the first truck and its stock parts
  function eventFor(day) {
    const r = seededRandom("rc-daily-" + day), types = ["race", "clock", "knock", "jump", "duel"], no = dayNo(day), type = types[((no % 5) + 5) % 5], pool = TRACKS.filter(t => !t.kind), t = pool[r()*pool.length | 0], names = seededShuffle(LEAGUE_DRIVERS, r);
    let wx = typeof setWeather === "function" ? ["clear", "clear", "rain", "night"][r()*4 | 0] : "clear"; if (t.theme === "snow" && wx === "rain") wx = "snow";
    const ratio = { race: [1.03, 1.07, 1.11, 1.16], duel: [1.03], knock: [1.04, 1.08, 1.12, 1.17] }[type] || [], cars = seededShuffle(CARS.map(c => c.id).filter(id => (SHOP[id] || {}).cls === "dirt" && !SHOP[id].crate), r);
    return { id: "daily_" + day, name: "Daily challenge", type, track: t.id, wx, laps: type === "knock" ? 4 : type === "clock" ? 2 : 3, car: "sct", cap: 0, ref: 0, prize: 70, rivals: ratio.map((q, i) => ({ name: names[i], color: BOT_COLORS[i], car: cars[i % cars.length], skill: 0.8, ratio: q })),
      extra: win => win && !info(day).done ? [["Daily bonus, day " + info(day).next, reward(info(day).next)]] : [], done() { openDaily(); }, back() { openDaily(); } };
  }
  on("career", d => {
    if (d.why !== "result" || !d.res.won || !/^daily_/.test(d.res.ev.id)) return; const day = d.res.ev.id.slice(6), i = info(day); if (i.done) return;
    Career.s.daily = { last: day, streak: i.next }; for (const k in Career.s.done) if (/^daily_/.test(k) && k !== d.res.ev.id) delete Career.s.done[k]; Career.save();
  });
  document.body.insertAdjacentHTML("beforeend", `<div class="overlay panel" id="daily" role="dialog" aria-modal="true" aria-label="Daily challenge"><span class="cash"></span><div class="sheet"><h2>Daily challenge</h2><div class="dy-body"></div><div class="acts"><button type="button" class="btn hot" id="dyGo">Start</button><button type="button" class="btn quiet" id="dyBack">${icon("back")}Back</button></div></div></div>`);
  PANELS.push("daily"); const el = $("daily"); let shownDay = "";
  function draw() {
    const i = info(), ev = eventFor(i.today), type = EVENT_TYPES[ev.type], t = TRACKS.find(q => q.id === ev.track); shownDay = i.today; el.querySelector(".cash").textContent = money(Career.s.money);
    el.querySelector(".dy-body").innerHTML = `<div class="dy-ev">${icon(type.icon)}<div><h3>${type.name}</h3><p>${type.how}</p></div></div>
      <div class="dy-trk">${trackSvg(t)}<div><b>${esc(t.name)}</b><span>${ev.laps} laps${ev.wx !== "clear" ? ", " + WX_NAME[ev.wx].toLowerCase() : ""}</span><span>Everyone gets the same stock truck</span></div></div>
      <div class="dy-days">${[1, 2, 3, 4, 5, 6, 7].map(n => `<div class="${n <= i.streak ? "got" : n === i.next && !i.done ? "now" : ""}"><small>Day ${n}</small>${n <= i.streak ? icon("check") : `<b>${money(reward(n))}</b>`}</div>`).join("")}</div>
      <p class="hint">${i.done ? "Done for today. A new one comes tomorrow. You can still drive this one for fun." : "Win it for " + money(reward(i.next)) + ". Try as often as you like."}</p>`;
    $("dyGo").textContent = i.done ? "Drive again" : "Start";
  }
  $("dyGo").onclick = () => { if (Career.ev) return; const d = key(); if (shownDay && d !== shownDay) { draw(); return; } const ev = eventFor(shownDay || d); show("daily", false); Career.start(ev); };
  $("dyBack").onclick = back; function back() { show("daily", false); if (typeof openCareer === "function") openCareer(); }
  return { open() { draw(); show("daily", true); $("dyGo").focus({ preventScroll: true }); }, back, info, eventFor, reward, key, dayNo, el };
})();
function openDaily() { Daily.open(); }
for (const q of [Leagues, Daily]) q.el.addEventListener("keydown", e => { if (e.key !== "Escape" && e.target.closest("button")) e.stopPropagation(); });
addEventListener("keydown", e => { if (e.key !== "Escape") return; for (const q of [Leagues, Daily]) if (q.el.classList.contains("show")) { e.stopImmediatePropagation(); q.back(); return; } });
