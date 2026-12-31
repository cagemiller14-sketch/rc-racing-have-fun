"use strict";
// Online rooms (Supabase Realtime) and lap records.
function getSb() { return sb || (sb = window.supabase.createClient(SB_URL, SB_KEY, { realtime: { params: { eventsPerSecond: 30 } }, auth: { persistSession: false } })); }
// Lap records: every lap of every race counts, with any car. The database (rc_lap) keeps one time for each player and track, and only a faster one replaces it.
// A time that could not be sent (no internet) waits in rc_lapq and goes up later.
const Laps = (() => {
  const KEY = "rc_lapq", tok = () => typeof Account !== "undefined" && Account.token; let who = "", known = {}, got = false, busy = false, again = 0;
  let q = { who: "", t: {} }; try { const o = JSON.parse(lsGet(KEY)); if (o && typeof o.who === "string" && o.t && typeof o.t === "object" && !Array.isArray(o.t) && Object.keys(o.t).length <= 64) q = o; } catch {}
  const keep = () => lsSet(KEY, JSON.stringify(q)), me_ = () => String(Account.name || "").toLowerCase();
  function mine() {      // another player logged in on this device: their own times, and nothing of the one before
    const n = tok() ? me_() : ""; if (n !== who) { who = n; known = {}; got = false; again = 0; } if (n && q.who !== n) { q = { who: n, t: {} }; } return !!n;
  }
  const refresh = () => { if (state !== "race" || me.finished) best = recordOf(); };      // never changes under you in the middle of a race
  async function flush() {
    if (!mine() || busy || navigator.onLine === false || performance.now() < again) return; busy = true; const n = who;
    try {
      if (!got) { const d = await mvCall("rc_lap_mine", { p_token: tok() }); if (n === who && d && d.mine) { for (const k in d.mine) known[k] = Math.min(known[k] || 1e9, d.mine[k]); got = true; refresh(); } }
      for (const id of Object.keys(q.t)) {
        const w = q.t[id]; if (!Array.isArray(w)) { delete q.t[id]; keep(); continue; }
        const d = await mvCall("rc_lap", { p_token: tok(), p_track: id, p_car: String(w[0]), p_ms: w[1], p_wx: w[2] || null, p_up: w[3] ?? null }); if (n !== who || !d || d.err === "out") break;
        if (d.ok) known[id] = d.ms; if (q.t[id] && q.t[id][1] >= w[1]) delete q.t[id]; keep();
      }
    } catch { again = performance.now() + 30000; }
    finally { busy = false; }
  }
  function add(t, id = TRACK.id) {
    const ms = Math.round(t*1000), minMs = id === "drag66" ? 400 : 1000; if (!(ms >= minMs && ms <= 600000) || !mine()) return;
    if (known[id] <= ms || (q.t[id] && q.t[id][1] <= ms)) return; q.t[id] = [me.car, ms, WX, Career.tuned()]; keep(); flush();
  }
  setInterval(() => { if (!document.hidden && tok() && (!got || me_() !== who || Object.keys(q.t).length)) flush(); }, 4000); addEventListener("online", () => { again = 0; flush(); });
  return { add, flush, ms(id) { const a = known[id] || 0, w = tok() && q.who === me_() && q.t[id], b = w ? w[1] : 0; return a && b ? Math.min(a, b) : a || b; } };
})();
// your best time on a track in seconds, from this device or from your account. 0 = none yet
function recordOf(id = TRACK.id) { const a = parseFloat(lsGet(bestKey(id))) || 0, b = Laps.ms(id)/1000; return a && b ? Math.min(a, b) : a || b; }

// ---------- multiplayer (Supabase Realtime) ----------
const ALPH = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const newCode = () => {
  for (let t = 0; t < 30; t++) {
    const c = Array.from({ length: 4 }, () => ALPH[(Math.random()*ALPH.length)|0]).join("");
    const low = c.toLowerCase();
    if (!RUDE.test(low) && !PLATE_BAD.test(low) && !PLATE_WORD.test(low)) return c;
  }
  return "RACE";
};
function isHost() { if (solo) return true; if (Watch.on) return false; return members.length ? members[0].id === myId : true; }
function send(event, payload) { if (!solo && online()) channel.send({ type: "broadcast", event, payload: { id: myId, ...payload } }); }

const PUBLIC_MAX = 5, VOTE_WX = ["clear", "rain", "snow", "night"], VOTE_LAPS = [2, 3, 5, 7];
let isPublic = false, raceId = "", raceBegan = 0, firstFin = 0, autoLeft = -1, autoPhase = "", nextTrack = -1, nextWx = "", nextLaps = 0, voteTracks = [], voteMap = new Map(), voteCountsT = {}, voteCountsW = {}, voteCountsL = {}, myVoteT = -1, myVoteW = "", myVoteL = 0, voteDismissed = false, pitDismissed = false, typedCode = false;
function pickVoteTracks() {
  const byCat = { dirt: [], street: [], drift: [], drag: [], crawl: [] };
  TRACKS.forEach((t, i) => { if (i !== curTrack) { const c = t.kind === "crawl" ? "crawl" : t.kind === "drag" ? "drag" : t.kind === "drift" ? "drift" : THEMES[t.theme].paved ? "street" : "dirt"; byCat[c].push(i); } });
  const pick1 = a => a.length ? a[(Math.random()*a.length) | 0] : -1, out = [];
  for (const c of ["dirt", "street", "drift"]) { const x = pick1(byCat[c]); if (x >= 0 && !out.includes(x)) out.push(x); }
  const pool = TRACKS.map((_, i) => i).filter(i => i !== curTrack && !out.includes(i));
  while (out.length < 3 && pool.length) out.push(pool.splice((Math.random()*pool.length) | 0, 1)[0]);
  return out;
}
function tallyVotes() {
  const ct = {}, cw = {}, cl = {};
  for (const i of voteTracks) ct[i] = 0;
  for (const w of VOTE_WX) cw[w] = 0;
  for (const l of VOTE_LAPS) cl[l] = 0;
  for (const [id, v] of voteMap) {
    if (!members.some(m => m.id === id)) continue;
    if (voteTracks.includes(v.track)) ct[v.track] = (ct[v.track] || 0) + 1;
    if (VOTE_WX.includes(v.wx)) cw[v.wx] = (cw[v.wx] || 0) + 1;
    if (VOTE_LAPS.includes(v.laps)) cl[v.laps] = (cl[v.laps] || 0) + 1;
  }
  voteCountsT = ct; voteCountsW = cw; voteCountsL = cl;
}
function castVote(tk, wx, lp) {
  if (!isPublic || autoPhase !== "vote") return;
  if (Number.isInteger(tk) && voteTracks.includes(tk)) myVoteT = tk;
  if (wx && VOTE_WX.includes(wx)) myVoteW = wx;
  if (Number.isInteger(lp) && VOTE_LAPS.includes(lp)) myVoteL = lp;
  if (isHost()) {
    voteMap.set(myId, { track: myVoteT, wx: myVoteW, laps: myVoteL });
    tallyVotes();
    send("auto", { phase: "vote", s: autoLeft, tracks: voteTracks, vT: voteCountsT, vW: voteCountsW, vL: voteCountsL });
  } else {
    send("vcast", { track: myVoteT, wx: myVoteW, laps: myVoteL });
  }
  if (typeof updateVoteUI === "function") updateVoteUI();
}
const online = () => !!channel && channel.state === "joined";
const roomMax = () => isPublic ? PUBLIC_MAX : MAX_PLAYERS;
// 0 = just driving around, 1 = in a race, 2 = finished the race
function myPhase() { return state === "countdown" || (state === "race" && !me.finished) ? 1 : state === "race" ? 2 : 0; }
// Never trust what other computers send: only known colors and cars, short names, real numbers.
const RUDE = /f+u+c+k|sh[i1]t|b[i1]tch|cunt|d[i1]ck|cock|puss[yi]|n[i1]gg|f[a@]g|wh[o0]re|slut|r[a@]pe|porn|penis|vagina|nazi|hitler/i;
// License plates: up to 8 letters, numbers and spaces. Checked when you type one, when it is loaded and when it arrives from another player.
const PLATE_SAFE = /GRAPE|DRAPE|SCRAPE|PEACOCK|COCKPIT|ESSEX|SUSSEX/gi, PLATE_BAD = /fuk|fuc|fck|fuq|fux|phuk|phuck|shit|shyt|bitch|biatch|btch|kunt|cunt|pusy|niger|nigr|negro|retard|whor|jizz|boob|penis|pnis|porn|sexy|seks|rapist|milf|dildo|horny|nude|naked|asshol|ashol|badas|dumbas|jackas|fatas|bastard|bastrd|damn|dammit|piss|nazi|hitl|heil|kkk|suicid|murder|cocain|heroin|wtf|stfu|omfg|lmfao|hentai|chink|gook|kike|trany|prick|twat|bollok|mierda|pendej|verga|ching|pedo|kys|spick|dyke|wank|orgy|faggot|fgt/,
  PLATE_WORD = /^(ass|as+hat|asses|arse|azz|cum|cums|tit|tits|titty|anal|anus|sex|hell|crap|crappy|cnt|dik|dick|dck|cok|kok|fag|fags|gays?|hoe|hoes|vag|isis|meth|weed|coon|spic|thot|puta|puto|culo|joto|sht|shat|prn|nig|idiot|stupid|die|kill|killu|poo+p?y?)$/;
const LEET_MAP = { 0: "o", 1: "i", 3: "e", 4: "a", 5: "s", 6: "g", 7: "t", 8: "b", 9: "g", "@": "a", "$": "s", "!": "i", "+": "t" };
function plateOk(v) {
  const tokens = String(v).toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean);
  const raw = tokens.join("").replace(PLATE_SAFE, ""); if (/\d{5}|420|8008|1488|^69$|^88$|^666$|^911$/.test(raw)) return false;      // five numbers in a row could be a phone number
  if (!/[A-Z]/.test(raw)) return true;
  const check = str => {
    const low = str.toLowerCase(), S = new Set([low]);
    for (const one of ["i", "l"]) { const a = low.replace(/\d/g, d => d === "1" ? one : LEET_MAP[d] || d); S.add(a); S.add(a.replace(/v/g, "u")); }
    for (const a of [...S]) { S.add(a.replace(/(.)\1+/g, "$1")); S.add(a.replace(/(.)\1{2,}/g, "$1$1")); }
    return [...S].some(a => RUDE.test(a) || PLATE_BAD.test(a) || PLATE_WORD.test(a));
  };
  if (check(raw)) return false;
  return !tokens.some(t => /[A-Z]/.test(t) && check(t.replace(PLATE_SAFE, "")));
}
const plateText = v => String(v ?? "").toUpperCase().replace(/[^A-Z0-9 ]/g, "").replace(/\s+/g, " ").replace(/^ /, "").slice(0, 8), cleanPlate = v => { const t = plateText(v).trim(); return t && plateOk(t) ? t : ""; };
let plateRaw = null, plateNow = ""; function myPlate() { let r = ""; try { r = localStorage.getItem("rc_plate") || ""; } catch {} if (r !== plateRaw) { plateRaw = r; plateNow = cleanPlate(r); } return plateNow; }
const numText = v => String(v ?? "").replace(/\D/g, "").slice(0, 2), cleanNum = v => numText(v);
let numRaw = null, numNow = ""; function myNum() { let r = ""; try { r = localStorage.getItem("rc_num") || ""; } catch {} if (r !== numRaw) { numRaw = r; numNow = cleanNum(r); } return numNow; }
const nameBad = s => {
  const str = String(s || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(PLATE_SAFE, "");
  const normOf = (x, one) => x.replace(/[013456789@$!+]/g, d => d === "1" ? one : (LEET_MAP[d] || d)).replace(/[^a-z]/g, "").replace(/v/g, "u");
  const rawI = normOf(str, "i"), rawL = normOf(str, "l");
  if (!rawI && !rawL) return !String(s || "").trim();
  const test = x => { if (!x) return false; const c1 = x.replace(/(.)\1+/g, "$1"), c2 = x.replace(/(.)\1{2,}/g, "$1$1"); return [x, c1, c2].some(a => RUDE.test(a) || PLATE_BAD.test(a) || PLATE_WORD.test(a)); };
  if (test(str.replace(/[^a-z0-9]/g, "")) || test(rawI) || test(rawL)) return true;
  return str.split(/[^a-z0-9@$!+]+/).some(tok => test(normOf(tok, "i")) || test(normOf(tok, "l")));
};
const cleanName = n => { n = String(n ?? "").replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, "").trim().slice(0, 12); return !n || nameBad(n) ? "Racer" : n; };
const cleanColor = c => COLORS.includes(c) ? c : COLORS[0];
const cleanCar = c => CARS.some(k => k.id === c) ? c : "sct";
// Everything a player has on the car, short enough to send many times a second: wheels.body.wing.stripe.glow.paint.kit:tires:tire level:springs
const WEAR = ["wheels", "body", "wing", "stripe", "glow", "paint", "kit"];
function wearText() { const l = me.look || {}, g = myGear(); return WEAR.map(k => l[k] | 0).join(".") + ":" + (g ? (g.tire || "dirt") + ":" + (g.tireLv || 0) + ":" + (g.springs || "") : "::"); }
function readWear(v) {      // from another player's game, so only known things come through
  const m = typeof v === "string" && /^(\d{1,2}(?:\.\d{1,2}){6}):([a-z]{0,6}):(\d?):([a-z]{0,5})$/.exec(v); if (!m) return null; const n = m[1].split(".").map(Number), look = {}; WEAR.forEach((k, i) => look[k] = n[i]);
  return { look: CarKit.cleanLook(look), gear: Object.hasOwn(TIRE_TYPES, m[2]) ? { tire: m[2], tireLv: Math.min(PART_MAX, +m[3] || 0), springs: Object.hasOwn(SPRINGS, m[4]) ? m[4] : "" } : null };
}
const num = (v, d = 0) => Number.isFinite(v) ? v : d;

function markFinished(o, time) {
  const minT = TRACK && TRACK.kind === "drag" ? 1 : Math.max(3, LAPS * 4);
  if (o.fin || !Number.isFinite(time) || time < minT || time > 3600) return;
  o.fin = true; o.finOrder = ++finSeq; o.time = time; firstFin = firstFin || performance.now(); showResults();
}
async function joinRoom(code, pub, watch) {      // watch: only look, take no seat (js/watch.js)
  if (typeof Career !== "undefined") Career.stop();
  if (!window.supabase) throw new Error("Couldn't load the online part. Check your internet and refresh.");
  getSb();
  if (channel) { const old = channel; channel = null; try { sb.removeChannel(old); } catch {} }
  seen.clear(); memberSig = "";
  roomCode = code; isPublic = !!pub; joinedAt = 0; members = []; others.clear(); me.finished = false; botLevel = null; autoLeft = -1; autoPhase = ""; nextTrack = -1; nextWx = ""; nextLaps = 0; roomLaps = 0; voteTracks = []; voteMap.clear(); voteCountsT = {}; voteCountsW = {}; voteCountsL = {}; myVoteT = -1; myVoteW = ""; myVoteL = 0; voteDismissed = false; pitDismissed = false; raceId = ""; firstFin = 0;
  const ch = channel = sb.channel((pub ? "rcrush2-pub-" : "rcrush2-") + code, { config: { broadcast: { self: false } } });
  const on = (event, fn) => ch.on("broadcast", { event }, ({ payload }) => { if (ch === channel && payload && typeof payload.id === "string" && payload.id.length > 0 && payload.id.length <= 64 && payload.id !== myId) fn(payload); });
  on("hb", p => {
    if (Number.isFinite(p.joinedAt) && p.joinedAt > 0 && (seen.has(p.id) || seen.size < MAX_PLAYERS*2)) { seen.set(p.id, { id: p.id, name: cleanName(p.name), color: cleanColor(p.color), car: cleanCar(p.car), joinedAt: p.joinedAt, track: Number.isInteger(p.track) && TRACKS[p.track] ? p.track : 0, wx: wxClean(p.wx), laps: Number.isInteger(p.laps) && p.laps >= 0 && p.laps <= 10 ? p.laps : 0, at: performance.now() }); refreshMembers(); }
    if (p.ask && joinedAt) hello(false);
  });
  on("wt", p => Watch.hear(p)); on("wbye", p => Watch.bye(p.id));
  on("bye", p => { seen.delete(p.id); refreshMembers(); });
  on("st", p => {
    const o = others.get(p.id), s = seen.get(p.id); if (s) s.at = performance.now();
    if (Watch.on && p.ph && typeof p.r === "string" && p.r && p.r !== raceId) Watch.started({ r: p.r.slice(0, 12) });
    if (!o) { if ((joinedAt || Watch.on) && performance.now() - lastAsk > 1000) hello(true); return; }     // we missed them checking in: ask again
    if (![p.x, p.y, p.a].every(Number.isFinite)) return;
    Object.assign(o, { name: cleanName(p.n), color: cleanColor(p.c), car: cleanCar(p.cr), plate: p.pl ? cleanPlate(p.pl) : "", rnum: p.rn ? cleanNum(p.rn) : "", ph: p.ph === 1 || p.ph === 2 ? p.ph : 0, t: performance.now(), look: null, gear: null }); const wear = p.w === o.wearRaw ? o.wear : readWear(p.w); o.wearRaw = p.w; o.wear = wear; if (wear) o.gear = wear.gear;
    const c1 = Math.max(0, Math.min(COLORS.length, p.c1 | 0)), c2 = Math.max(0, Math.min(COLORS.length, p.c2 | 0));
    if (wear || c1 > 0 || c2 > 0) o.look = { ...(wear ? wear.look : {}), main: c1, trim: c2 };
    if (raceId && p.r === raceId) { o.prog = num(p.pr, -1e9); o.laps = Math.max(0, Math.min(99, num(p.l) | 0)); if (p.ft) markFinished(o, p.ft); }
    if (p.tk != null && p.tk !== curTrack) { o.x = o.dx = null; return; }   // they're on a different track right now
    const px = Math.max(-5000, Math.min(WORLD.w + 5000, p.x)), py = Math.max(-5000, Math.min(WORLD.h + 5000, p.y));
    const clampV = (v, m = 5000) => Math.max(-m, Math.min(m, num(v)));
    Object.assign(o, { x: px, y: py, z: clampV(p.z, 500), vz: clampV(p.vz, 500), p: clampV(p.p, 10), a: p.a, vx: clampV(p.vx), vy: clampV(p.vy), steer: clampV(p.s, 2), k: clampV(p.k, 10) });
    if (o.dx == null) { o.dx = px; o.dy = py; o.da = p.a; o.dz = o.z; o.dp = o.p; o.mx = null; }
  });
  on("start", p => {
    if (!Array.isArray(p.ids) || !members[0] || p.id !== members[0].id) return;
    const ids = p.ids.filter(x => typeof x === "string" && x.length > 0 && x.length <= 64).slice(0, MAX_PLAYERS);
    const r = typeof p.r === "string" ? p.r.slice(0, 12) : "";
    if (r && r === raceId) return;
    clearReady();
    if (Number.isInteger(p.track) && TRACKS[p.track]) wxTrack(p.track, wxClean(p.wx));
    if (Number.isInteger(p.laps) && p.laps >= 0 && p.laps <= 10) roomLaps = p.laps;
    if (Watch.on) Watch.started({ ...p, ids, r }); else if (ids.includes(myId)) startCountdown(ids, r);
  });
  on("propose", p => {
    if (isPublic || state === "countdown" || !Array.isArray(p.ids) || !members[0] || p.id !== members[0].id || typeof p.pid !== "string" || !p.pid || p.pid.length > 24) return;
    const ids = p.ids.filter(x => typeof x === "string" && x.length > 0 && x.length <= 64).slice(0, MAX_PLAYERS);
    if (!ids.includes(myId)) return;
    const tk = Number.isInteger(p.track) && TRACKS[p.track] ? p.track : curTrack, wx = wxClean(p.wx), lp = Number.isInteger(p.laps) && p.laps >= 0 && p.laps <= 10 ? p.laps : 0;
    if (Number.isInteger(p.track) && TRACKS[p.track] && !(state === "race" && !me.finished)) wxTrack(tk, wx);
    if (Number.isInteger(p.laps) && p.laps >= 0 && p.laps <= 10) roomLaps = lp;
    readyReq = { pid: p.pid, hostId: p.id, ids, yes: new Set([p.id]), track: tk, wx, laps: lp, hostName: cleanName(p.name || members[0].name), answered: false, endsAt: Date.now() + 60000 };
    startReadyClock();
    drawReady();
  });
  on("ready", p => {
    if (!readyReq || p.pid !== readyReq.pid || !isHost() || !readyReq.ids.includes(p.id)) return;
    if (!p.yes) {
      const who = cleanName(p.name) || (others.get(p.id) && others.get(p.id).name) || "Friend";
      const pid = readyReq.pid; clearReady();
      send("rcancel", { pid, by: who });
      flash(who.toUpperCase() + " ISN'T READY YET", 2000);
      return;
    }
    readyReq.yes.add(p.id);
    checkReadyDone();
  });
  on("rcancel", p => {
    if (!readyReq || p.pid !== readyReq.pid || !members[0] || p.id !== members[0].id) return;
    clearReady();
    if (p.by) flash(cleanName(p.by).toUpperCase() + " ISN'T READY YET", 1800);
  });
  on("rdrop", p => {
    if (!readyReq || p.pid !== readyReq.pid || !members[0] || p.id !== members[0].id) return;
    clearReady();
    if (Array.isArray(p.dropped) && p.dropped.includes(myId)) flash("SKIPPED RACE — DIDN'T SAY YES IN TIME", 2600);
  });
  on("fin", p => { const o = others.get(p.id); if (o && p.r === raceId) markFinished(o, p.time); });
  on("auto", p => { if (isPublic && members[0] && p.id === members[0].id) setAuto(num(p.s, -1), p); });
  on("vcast", p => {
    if (!isPublic || !isHost() || autoPhase !== "vote" || !members.some(m => m.id === p.id)) return;
    const prev = voteMap.get(p.id) || { track: -1, wx: "", laps: 0 };
    const tk = Number.isInteger(p.track) && voteTracks.includes(p.track) ? p.track : prev.track;
    const wx = typeof p.wx === "string" && VOTE_WX.includes(p.wx) ? p.wx : prev.wx;
    const lp = Number.isInteger(p.laps) && VOTE_LAPS.includes(p.laps) ? p.laps : prev.laps;
    voteMap.set(p.id, { track: tk, wx, laps: lp });
    tallyVotes();
    send("auto", { phase: "vote", s: autoLeft, tracks: voteTracks, vT: voteCountsT, vW: voteCountsW, vL: voteCountsL });
    if (typeof updateVoteUI === "function") updateVoteUI();
  });
  let reconnTries = 0;
  clearTimeout(roomReconnTimer); roomReconnTimer = 0;
  const scheduleReconn = () => {
    if (ch !== channel || !(joinedAt || Watch.on) || roomReconnTimer) return;
    if (navigator.onLine === false) return;
    if (reconnTries >= 4) { if (typeof flash === "function") flash("CONNECTION LOST — TRY REJOINING", 2600); return; }
    const delay = Math.min(16000, 1500 * Math.pow(2, reconnTries++));
    roomReconnTimer = setTimeout(() => {
      roomReconnTimer = 0;
      if (ch !== channel || !(joinedAt || Watch.on) || online()) return;
      try { if (sb && sb.realtime && typeof sb.realtime.connect === "function") sb.realtime.connect(); } catch {}
      if (!online()) scheduleReconn();
    }, delay);
  };
  await new Promise((resolve, reject) => {
    const to = setTimeout(() => reject(new Error("Couldn't connect. Try again.")), 10000);
    ch.subscribe(status => {
      if (status === "SUBSCRIBED") {
        clearTimeout(to); clearTimeout(roomReconnTimer); roomReconnTimer = 0; reconnTries = 0;
        if (joinedAt || Watch.on) { for (const s of seen.values()) s.at = performance.now(); hello(true); }
        resolve();
      } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        clearTimeout(to);
        if (!joinedAt && !Watch.on) reject(new Error("Couldn't connect. Try again."));
        else scheduleReconn();
      } else if (status === "CLOSED") {
        if (ch !== channel) { clearTimeout(to); reject(new Error("")); }
        else if (joinedAt || Watch.on) scheduleReconn();
        else { clearTimeout(to); reject(new Error("Couldn't connect. Try again.")); }
      }
      if (ch === channel && joinedAt) updateLobby();
    });
  });
  // See who is already here before joining, so the first person stays host even if clocks disagree.
  hello(true);
  await new Promise(r => setTimeout(r, 1000));
  if (ch !== channel) throw new Error("");
  if (watch) {
    if (!members.length) { await new Promise(r => setTimeout(r, 1600)); if (ch !== channel) throw new Error(""); }
    if (!members.length) throw new Error("Nobody is in that room. Check the code.");
    if (Watch.count() >= Watch.MAX) throw new Error("Too many people are watching that room."); Watch.begin(); return;
  }
  if (members.length >= roomMax()) throw new Error("That room is full.");
  joinedAt = Math.max(Date.now(), ...members.map(m => m.joinedAt + 1));
  hello(true); refreshMembers();
  await new Promise(r => setTimeout(r, 400));
  if (ch !== channel) throw new Error("");
  if (members.findIndex(m => m.id === myId) >= roomMax()) throw new Error("That room is full.");
}
// Who is in the room: every game says "I'm here" every 2 seconds. (Supabase's own player list
// forgets people after a few updates while they are still connected, so we don't use it.)
const seen = new Map(); let lastAsk = 0, memberSig = "", roomReconnTimer = 0;
function hello(ask) { if (ask) lastAsk = performance.now(); send("hb", { ...myMeta(), ask: !!ask }); }
function refreshMembers() {
  if (!channel || solo) return;
  const now = performance.now();
  if (online()) for (const [id, s] of seen) if (now - s.at > 9000) seen.delete(id);
  const list = [...seen.values()]; if (joinedAt) list.push(myMeta());
  list.sort((a, b) => a.joinedAt - b.joinedAt || (a.id < b.id ? -1 : 1));
  members = list;
  const sig = list.map(m => [m.id, m.name, m.color, m.car, m.track, m.wx, m.laps || 0].join()).join("|"); if (sig === memberSig) return; memberSig = sig;
  const ids = new Set(list.map(m => m.id));
  for (const id of [...others.keys()]) {
    if (!ids.has(id)) {
      const o = others.get(id);
      if (raceId && o && o.fin) { o.dx = o.x = null; o.ph = 2; }      // finished racer left: hide car on track, keep their win & time!
      else others.delete(id);
    }
  }
  for (const m of list) if (m.id !== myId && !others.has(m.id)) others.set(m.id, { name: m.name, color: m.color, car: cleanCar(m.car) });
  followHostTrack();
  updateLobby();
  showResults();
  if (readyReq) {
    if (readyReq.hostId && !members.some(m => m.id === readyReq.hostId)) { clearReady(); flash("HOST LEFT — RACE CANCELLED", 1800); }
    else if (isHost()) checkReadyDone();
  }
}
function followHostTrack() {
  const host = members[0];
  if (!channel || solo || !host || host.id === myId) return;
  if (!isPublic && Number.isInteger(host.laps) && host.laps >= 0 && host.laps <= 10) roomLaps = host.laps;
  if (!Number.isInteger(host.track) || !TRACKS[host.track] || (host.track === curTrack && host.wx === WX) || (state !== "free" && state !== "menu" && !(state === "race" && me.finished))) return;      // everybody waits on the same map, also while looking at the results
  wxTrack(host.track, host.wx); placeCar(Math.max(0, members.findIndex(m => m.id === myId)) % MAX_PLAYERS); camPos.set(0, 0, 0);
}
function leaveRoom() {
  Watch.left();
  clearTimeout(roomReconnTimer); roomReconnTimer = 0;
  if (readyReq && isHost() && channel && joinedAt) send("rcancel", { pid: readyReq.pid });
  if (channel) { if (joinedAt) send("bye", {}); const c = channel; channel = null; sb.removeChannel(c); }
  seen.clear(); memberSig = "";
  clearReady();
  others.clear(); members = []; raceIds = []; raceId = ""; joinedAt = 0; me.finished = false; autoLeft = -1; autoPhase = ""; autoAt = 0; raceSeen = 0; aloneDone = 0; lastSend = 0; lastSent = ""; nextTrack = -1; nextWx = ""; nextLaps = 0; voteTracks = []; voteMap.clear(); voteCountsT = {}; voteCountsW = {}; voteCountsL = {}; myVoteT = -1; myVoteW = ""; myVoteL = 0; voteDismissed = false; pitDismissed = false; firstFin = 0; roomLaps = 0;
  if (typeof closeVoteUI === "function") closeVoteUI();
  if (typeof closePitStop === "function") closePitStop();
}

// ---------- random online rooms (up to 5 people) ----------
// Everybody in a random room listens on one shared "lobby" channel. Quick match joins the fullest room with a free seat, or opens a new one.
const rooms = new Map();
let lobby = null, lastLook = 0, matching = false, autoAt = 0, raceSeen = 0, aloneDone = 0, lastInput = performance.now();
for (const ev of ["keydown", "pointerdown"]) addEventListener(ev, () => lastInput = performance.now(), { passive: true });
async function openLobby() {
  if (lobby && lobby.state === "joined") return;
  if (!window.supabase) throw new Error("Couldn't load the online part. Check your internet and refresh.");
  closeLobby();
  const ch = lobby = getSb().channel("rcrush2-public-lobby", { config: { broadcast: { self: false } } });
  ch.on("broadcast", { event: "who" }, () => { if (isPublic && joinedAt && online() && isHost() && ch.state === "joined") setTimeout(() => { if (isPublic && joinedAt && online() && isHost() && ch.state === "joined") ch.send({ type: "broadcast", event: "room", payload: { code: roomCode, n: members.length } }); }, (Math.random()*60)|0); });
  ch.on("broadcast", { event: "room" }, ({ payload: r }) => { if (r && /^[A-Z]{4}$/.test(r.code) && Number.isInteger(r.n) && r.n >= 1 && r.n <= PUBLIC_MAX && (rooms.has(r.code) || rooms.size < 100)) rooms.set(r.code, { code: r.code, n: r.n }); });
  await new Promise((resolve, reject) => {
    const to = setTimeout(() => reject(new Error("Couldn't connect. Try again.")), 10000);
    ch.subscribe(s => {
      if (s === "SUBSCRIBED") { clearTimeout(to); resolve(); }
      else if (s === "CHANNEL_ERROR" || s === "TIMED_OUT") { clearTimeout(to); reject(new Error("Couldn't connect. Try again.")); }
      else if (s === "CLOSED") { clearTimeout(to); reject(new Error(ch !== lobby ? "" : "Couldn't connect. Try again.")); }
    });
  });
}
function closeLobby() { rooms.clear(); if (lobby) { const l = lobby; lobby = null; sb.removeChannel(l); } }
async function findRooms() {       // ask everybody online "which room are you in?". Everyone answers, not only the host: the host may be slow or just gone
  rooms.clear(); if (!lobby || lobby.state !== "joined") return [];
  lobby.send({ type: "broadcast", event: "who", payload: {} });
  await new Promise(r => setTimeout(r, 900));
  for (let i = 0; i < 8 && ![...rooms.values()].some(r => r.n < PUBLIC_MAX && r.code !== roomCode); i++) {      // slow computers get up to 2.5 seconds
    if (i === 2 && lobby && lobby.state === "joined") lobby.send({ type: "broadcast", event: "who", payload: {} });
    await new Promise(r => setTimeout(r, 200));
  }
  return [...rooms.values()].filter(r => r.n < PUBLIC_MAX).sort((a, b) => b.n - a.n || (a.code < b.code ? -1 : 1));
}
async function quickMatch(first) {
  const tried = new Set();
  for (let i = 0; i < 5; i++) {
    const r = first && !tried.has(first) ? { code: first } : (await findRooms()).find(r => !tried.has(r.code));
    const code = r ? r.code : newCode(); tried.add(code);
    try { await joinRoom(code, true); return; }
    catch (e) { if (!e.message) throw e; leaveRoom(); if (e.message !== "That room is full.") throw e; }
  }
  throw new Error("All rooms were full. Try again.");
}
function enterPublic() {
  placeCar(Math.max(0, members.findIndex(m => m.id === myId)) % MAX_PLAYERS); camH = me.a; camPos.set(0, 0, 0);
  show("menu", false); show("lobby", false); show("results", false); autoAt = raceSeen = 0; lastInput = performance.now(); toFree();
  if (typeof Career !== "undefined" && Career.quick() !== "basic") flash("YOUR CAR RACES WITH ALL YOUR PARTS", 2400);
}
async function goPublic() {
  if (matching || !readName()) return;
  lockMenu(true); $("menuErr").textContent = "Finding players…"; matching = true;
  try { solo = false; await openLobby(); await quickMatch(); $("menuErr").textContent = ""; history.replaceState(null, "", location.pathname); enterPublic(); }
  catch (e) { leaveRoom(); closeLobby(); isPublic = false; $("menuErr").textContent = e.message || "Couldn't connect. Try again."; }
  finally { matching = false; lockMenu(false); }
}
function setAuto(s, p = null) {
  if (Watch.on) return;      // watchers don't vote and have no pit stop
  const prevPhase = autoPhase;
  s = Number.isFinite(s) ? Math.min(60, Math.floor(s)) : -1;
  autoLeft = s;
  if (s >= 0 && p) {
    autoPhase = p.phase === "vote" ? "vote" : "pit";
    if (autoPhase === "vote") {
      if (Array.isArray(p.tracks)) {
        const cleanT = p.tracks.filter(i => Number.isInteger(i) && TRACKS[i]).slice(0, 3);
        if (cleanT.length) {
          const same = voteTracks.length === cleanT.length && voteTracks.every((v, i) => v === cleanT[i]);
          if (!same || prevPhase !== "vote") { voteTracks = cleanT; myVoteT = -1; myVoteW = ""; myVoteL = 0; voteDismissed = false; }
        }
      }
      const cleanCnt = (src, keys) => { const out = {}; for (const k of keys) { const v = src && Object.hasOwn(src, k) ? src[k] : 0; out[k] = Number.isFinite(v) ? Math.max(0, Math.min(PUBLIC_MAX, v | 0)) : 0; } return out; };
      if (p.vT && typeof p.vT === "object") voteCountsT = cleanCnt(p.vT, voteTracks);
      if (p.vW && typeof p.vW === "object") voteCountsW = cleanCnt(p.vW, VOTE_WX);
      if (p.vL && typeof p.vL === "object") voteCountsL = cleanCnt(p.vL, VOTE_LAPS);
      if (prevPhase !== "vote" && typeof closePitStop === "function") closePitStop();
    } else {
      if (Number.isInteger(p.track) && TRACKS[p.track]) nextTrack = p.track;
      if (p.wx) nextWx = wxClean(p.wx);
      if (Number.isInteger(p.laps) && p.laps >= 0 && p.laps <= 10) nextLaps = p.laps;
      if (prevPhase !== "pit") { pitDismissed = false; if (typeof closeVoteUI === "function") closeVoteUI(); }
    }
  } else {
    autoAt = 0; autoPhase = ""; nextTrack = -1; nextWx = ""; nextLaps = 0; voteTracks = []; voteCountsT = {}; voteCountsW = {}; voteCountsL = {}; myVoteT = -1; myVoteW = ""; myVoteL = 0; voteDismissed = false; pitDismissed = false;
    if (typeof closeVoteUI === "function") closeVoteUI();
    if (typeof closePitStop === "function") closePitStop();
  }
  if (autoPhase === "pit" && s === 5 && state === "race" && !me.finished) flash("NEXT RACE IN 5", 1200);
  updateLobby(); if ($("results").classList.contains("show")) $("rHint").textContent = publicText();
  if (typeof updateVoteUI === "function") updateVoteUI();
  if (typeof updatePitStop === "function") updatePitStop();
}
async function publicTick() {
  if (!isPublic || !channel || matching || state === "menu" || Watch.on) return;
  const now = performance.now();
  if (members.length > 1 && now - lastInput > 240000) { leaveAll(); $("menuErr").textContent = "You left the room because you were away."; return; }
  if (!online()) { updateLobby(); return; }
  if (!lobby || lobby.state !== "joined") { if (!lobby || lobby.state === "closed" || lobby.state === "errored") { matching = true; try { await openLobby(); } catch {} matching = false; } return; }
  // Alone, and somebody else is waiting too? Go to them (only one of the two moves).
  if (members.length > 1 || !(state === "race" && me.finished)) aloneDone = 0; else if (!aloneDone) aloneDone = now;      // everyone left and the race is over: look for others too, after a moment with the results
  if (!document.hidden && members.length === 1 && (state === "free" || (aloneDone && now - aloneDone > 6000)) && now - lastLook > 4000) {
    matching = true; lastLook = now;
    try {
      const mine = roomCode, r = (await findRooms()).find(r => r.code !== mine && (r.n > 1 || r.code < mine));
      if (r && members.length === 1 && channel && roomCode === mine) { leaveRoom(); await quickMatch(r.code); enterPublic(); }
    } catch (e) { if (e.message && isPublic) { leaveAll(); $("menuErr").textContent = "Lost the connection. Press Play online again."; } }
    finally { matching = false; }
    return;
  }
  if (!isHost()) { autoAt = 0; return; }
  // The host's game runs the races by itself: nobody has to press start.
  const busy = myPhase() === 1 || [...others.values()].some(o => o.ph === 1 && now - o.t < 5000);
  if (!busy) raceSeen = 0; else if (!raceSeen) raceSeen = now;
  const waitForRace = busy && !(firstFin && now - firstFin > 45000) && now - raceSeen < 300000;
  if (members.length < 2 || waitForRace) { autoAt = 0; if (autoLeft !== -1 || autoPhase) { setAuto(-1, null); send("auto", { s: -1 }); } return; }
  if (!autoAt) {
    // Host migration: resume an in-progress pit stop or vote instead of resetting the countdown
    if (autoPhase === "pit" && autoLeft > 0 && TRACKS[nextTrack]) {
      autoAt = now + Math.max(3, autoLeft)*1000;
    } else if (autoPhase === "vote" && autoLeft > 0 && voteTracks.length) {
      autoAt = now + Math.max(5, autoLeft)*1000;
      voteMap.clear();
      if (voteTracks.includes(myVoteT) || VOTE_WX.includes(myVoteW) || VOTE_LAPS.includes(myVoteL)) voteMap.set(myId, { track: myVoteT, wx: myVoteW, laps: myVoteL });
      tallyVotes();
    } else {
      // Phase 1: 15-second Track, Weather & Laps Vote
      autoPhase = "vote"; autoAt = now + 15000;
      voteTracks = pickVoteTracks(); voteMap.clear(); myVoteT = -1; myVoteW = ""; myVoteL = 0; voteDismissed = false; tallyVotes();
    }
  }
  if (autoPhase === "vote") {
    const left = Math.ceil((autoAt - now)/1000);
    const allVoted = members.length >= 2 && members.every(m => { const v = voteMap.get(m.id); return v && voteTracks.includes(v.track) && VOTE_WX.includes(v.wx) && VOTE_LAPS.includes(v.laps); });
    if (left <= 0 || allVoted) {
      tallyVotes();
      // Pick winning track, weather & laps (most votes wins; random tie-break)
      let bestT = -1, topT = [];
      for (const i of voteTracks) { const c = voteCountsT[i] || 0; if (c > bestT) { bestT = c; topT = [i]; } else if (c === bestT) topT.push(i); }
      nextTrack = topT.length ? topT[(Math.random()*topT.length) | 0] : ((curTrack + 1) % TRACKS.length);
      let bestW = -1, topW = [];
      for (const w of VOTE_WX) { const c = voteCountsW[w] || 0; if (c > bestW) { bestW = c; topW = [w]; } else if (c === bestW) topW.push(w); }
      nextWx = bestW > 0 && topW.length ? topW[(Math.random()*topW.length) | 0] : "clear";
      let bestL = -1, topL = [];
      for (const l of VOTE_LAPS) { const c = voteCountsL[l] || 0; if (c > bestL) { bestL = c; topL = [l]; } else if (c === bestL) topL.push(l); }
      nextLaps = bestL > 0 && topL.length ? topL[(Math.random()*topL.length) | 0] : 0;
      // Phase 2: 30-second Change Car & Setup Pit Stop
      autoPhase = "pit"; autoAt = now + 30000; pitDismissed = false;
      const p = { phase: "pit", s: 30, track: nextTrack, wx: nextWx, laps: nextLaps };
      setAuto(30, p); send("auto", p);
    } else {
      const p = { phase: "vote", s: left, tracks: voteTracks, vT: voteCountsT, vW: voteCountsW, vL: voteCountsL };
      setAuto(left, p); send("auto", p);
    }
    return;
  }
  const left = Math.ceil((autoAt - now)/1000);
  if (left <= 0) {
    const tk = Number.isInteger(nextTrack) && TRACKS[nextTrack] ? nextTrack : ((curTrack + 1) % TRACKS.length);
    const wx = nextWx || "clear";
    roomLaps = nextLaps || 0;
    raceSeen = 0;
    setAuto(-1, null);
    if (tk !== curTrack || wx !== WX) wxTrack(tk, wx);          // switch to the voted track, weather & laps
    hello(false); hostStart();
  } else {
    const p = { phase: "pit", s: left, track: nextTrack, wx: nextWx, laps: nextLaps };
    setAuto(left, p); send("auto", p);
  }
}
setInterval(publicTick, 1000);
setInterval(() => { if (channel && !solo && Watch.on) refreshMembers(); if (channel && !solo && joinedAt) { hello(false); refreshMembers(); if (!online()) updateLobby(); } }, 2000);
addEventListener("pagehide", () => { if (joinedAt) send("bye", {}); });
addEventListener("pageshow", e => { if (e.persisted && joinedAt) hello(true); });
addEventListener("online", () => { if (channel && !solo && (joinedAt || Watch.on) && !online()) { try { if (sb && sb.realtime && typeof sb.realtime.connect === "function") sb.realtime.connect(); } catch {} } });
function myMeta() { return { id: myId, name: me.name, color: me.color, car: me.car, joinedAt, track: curTrack, wx: WX, laps: isPublic ? 0 : roomLaps }; }
let readyReq = null, readyTimer = 0;
function readyEl() {
  let el = $("readyPop");
  if (!el) {
    document.body.insertAdjacentHTML("beforeend", '<div id="readyPop" role="alertdialog" aria-label="Start race check" hidden><b id="rpTitle"></b><small id="rpSub"></small><div id="rpBtns"><button class="btn sm hot" id="rpYes" type="button">Yes, start</button><button class="btn sm" id="rpCar" type="button">Change car</button><button class="btn sm" id="rpNo" type="button">Not yet</button></div></div>');
    el = $("readyPop");
    $("rpCar").onclick = () => {
      if (typeof toggleLobbyDrop === "function") toggleLobbyDrop(true, "car");
    };
    $("rpYes").onclick = () => {
      if (!readyReq || isHost()) return;
      readyReq.answered = true;
      send("ready", { pid: readyReq.pid, yes: true, name: me.name });
      drawReady();
    };
    $("rpNo").onclick = () => {
      if (!readyReq) return;
      const pid = readyReq.pid;
      if (isHost()) { clearReady(); send("rcancel", { pid }); }
      else { clearReady(); send("ready", { pid, yes: false, name: me.name }); }
    };
  }
  return el;
}
function clearReady() {
  readyReq = null;
  if (readyTimer) { clearInterval(readyTimer); readyTimer = 0; }
  const el = $("readyPop"); if (el) el.hidden = true;
}
function startReadyClock() {
  if (readyTimer) clearInterval(readyTimer);
  readyTimer = setInterval(() => {
    if (!readyReq) { clearReady(); return; }
    const left = Math.max(0, Math.ceil((readyReq.endsAt - Date.now())/1000));
    if (left <= 0) {
      if (isHost()) {
        const active = readyReq.ids.filter(id => members.some(m => m.id === id));
        const yesIds = active.filter(id => readyReq.yes.has(id));
        const dropped = active.filter(id => !readyReq.yes.has(id));
        const pid = readyReq.pid;
        clearReady();
        if (yesIds.length >= 2) {
          if (dropped.length) send("rdrop", { pid, dropped });
          flash("TIMED OUT PLAYERS SKIPPED — STARTING!", 2000);
          launchRace(yesIds);
        } else {
          send("rcancel", { pid });
          flash("NOBODY SAID YES IN TIME", 2200);
        }
      } else {
        clearReady();
      }
      return;
    }
    drawReady();
  }, 500);
}
function drawReady() {
  const el = readyEl();
  if (!readyReq) { el.hidden = true; return; }
  const tr = (Number.isInteger(readyReq.track) && TRACKS[readyReq.track]) || TRACK, lps = readyReq.laps > 0 ? readyReq.laps : (tr.kind === "drag" || tr.kind === "crawl" ? 1 : THEMES[tr.theme].paved && !tr.kind ? 5 : 3);
  const wxN = { clear: "Clear", rain: "Rain", snow: "Snow", night: "Night" }[readyReq.wx || WX] || "Clear";
  const left = Math.max(0, Math.ceil((readyReq.endsAt - Date.now())/1000));
  $("rpSub").textContent = tr.name + " · " + lps + (lps === 1 ? " lap" : " laps") + " · " + wxN + " · " + left + "s left";
  if (isHost()) {
    const active = readyReq.ids.filter(id => members.some(m => m.id === id));
    const got = active.filter(id => readyReq.yes.has(id)).length;
    $("rpTitle").textContent = "Waiting for friends to say Yes (" + got + "/" + active.length + ")…";
    $("rpYes").hidden = true; $("rpNo").hidden = false; $("rpNo").textContent = "Cancel";
  } else if (readyReq.answered) {
    $("rpTitle").textContent = "You're ready! Waiting for everyone else…";
    $("rpYes").hidden = true; $("rpNo").hidden = false; $("rpNo").textContent = "Not yet";
  } else {
    $("rpTitle").textContent = readyReq.hostName + " wants to start the race!";
    $("rpYes").hidden = false; $("rpNo").hidden = false; $("rpNo").textContent = "Not yet";
  }
  el.hidden = false;
}
function launchRace(ids) {
  const r = Math.random().toString(36).slice(2, 8);
  send("start", { ids, track: curTrack, wx: WX, laps: roomLaps, r }); startCountdown(ids, r);
}
function checkReadyDone() {
  if (!readyReq || !isHost()) return;
  const active = readyReq.ids.filter(id => members.some(m => m.id === id));
  if (active.length <= 1) { clearReady(); return; }
  if (active.every(id => readyReq.yes.has(id))) {
    clearReady();
    launchRace(active);
  } else drawReady();
}
function hostStart() {
  if (!solo && !isHost()) return;
  if (state === "countdown" || readyReq) return;
  if (!solo && !online()) { flash("RECONNECTING…", 1200); return; }
  if (!solo && !isPublic && [...others.values()].some(o => o.ph === 1)) { flash("WAIT FOR EVERYONE TO FINISH", 1600); return; }
  const ids = solo ? [myId, ...[...others.keys()].filter(id => others.get(id).bot)] : members.slice(0, roomMax()).map(m => m.id);
  if (!solo && !isPublic && ids.length > 1) {
    const pid = Math.random().toString(36).slice(2, 8);
    readyReq = { pid, hostId: myId, ids, yes: new Set([myId]), track: curTrack, wx: WX, laps: roomLaps, hostName: me.name, answered: true, endsAt: Date.now() + 60000 };
    startReadyClock();
    drawReady();
    send("propose", { pid, ids, track: curTrack, wx: WX, laps: roomLaps, name: me.name });
    return;
  }
  launchRace(ids);
}
$("lbStart").onclick = hostStart;

let lastSend = 0, lastSent = "";
function netTick(now) {
  if (!channel || solo || Watch.on || members.length + Watch.count() < 2) return;
  const gap = now - lastSend;
  if (gap < (members.length <= 3 ? 66 : members.length <= 5 ? 100 : 140)) return;      // slower in big rooms so the server keeps up
  const lk = me.look || {}, p = { n: me.name, c: me.color, c2: lk.trim || undefined, c1: lk.main || undefined, cr: me.car, tk: curTrack, r: raceId, ph: myPhase(), ft: me.finished ? me.time : 0, x: Math.round(me.x), y: Math.round(me.y), z: +me.z.toFixed(2), vz: +me.vz.toFixed(1), p: +me.pitch.toFixed(2), a: +me.a.toFixed(3), vx: Math.round(me.vx), vy: Math.round(me.vy), s: +me.steer.toFixed(2), k: +(me.cw && me.cw.over > 0 ? me.cw.q : me.tumble || 0).toFixed(2), l: me.laps, pr: progressScore(me.laps, me.idx, me.nextCp) };
  p.w = wearText(); const pl = myPlate(); if (pl) p.pl = pl; const rn = myNum(); if (rn) p.rn = rn;
  const js = JSON.stringify(p);
  if (js === lastSent && gap < 1000) return;                                            // parked: once a second is enough
  lastSend = now; lastSent = js; send("st", p);
}
