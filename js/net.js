"use strict";
// Online rooms (Supabase Realtime) and lap records.
function getSb() { return sb || (sb = window.supabase.createClient(SB_URL, SB_KEY, { realtime: { params: { eventsPerSecond: 30 } }, auth: { persistSession: false } })); }
function submitLap(t) {
  const ms = Math.round(t*1000); if (ms < 8000 || !me.name) return;
  try { getSb().from("rc_laps").insert({ track: TRACK.id, car: me.car, name: me.name.slice(0, 12), ms }).then(() => {}, () => {}); } catch {}
}

// ---------- multiplayer (Supabase Realtime) ----------
const ALPH = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const newCode = () => Array.from({ length: 4 }, () => ALPH[(Math.random()*ALPH.length)|0]).join("");
function isHost() { if (solo) return true; return members.length ? members[0].id === myId : true; }
function send(event, payload) { if (!solo && online()) channel.send({ type: "broadcast", event, payload: { id: myId, ...payload } }); }

const PUBLIC_MAX = 5;
let isPublic = false, raceId = "", raceBegan = 0, firstFin = 0, autoLeft = -1, typedCode = false;
const online = () => !!channel && channel.state === "joined";
const roomMax = () => isPublic ? PUBLIC_MAX : MAX_PLAYERS;
// 0 = just driving around, 1 = in a race, 2 = finished the race
function myPhase() { return state === "countdown" || (state === "race" && !me.finished) ? 1 : state === "race" ? 2 : 0; }
// Never trust what other computers send: only known colors and cars, short names, real numbers.
const RUDE = /f+u+c+k|sh[i1]t|b[i1]tch|cunt|d[i1]ck|cock|puss[yi]|n[i1]gg|f[a@]g|wh[o0]re|slut|r[a@]pe|porn|penis|vagina|nazi|hitler/i;
const cleanName = n => { n = String(n ?? "").trim().slice(0, 12); return !n || (isPublic && RUDE.test(n.replace(/[\s._\-*]/g, ""))) ? "Racer" : n; };
const cleanColor = c => COLORS.includes(c) ? c : COLORS[0];
const cleanCar = c => CARS.some(k => k.id === c) ? c : "sct";
const num = (v, d = 0) => Number.isFinite(v) ? v : d;

function markFinished(o, time) {
  if (o.fin || !Number.isFinite(time) || time <= 0) return;
  o.fin = true; o.time = time; firstFin = firstFin || performance.now(); showResults();
}
async function joinRoom(code, pub) {
  if (!window.supabase) throw new Error("Couldn't load the online part. Check your internet and refresh.");
  getSb();
  seen.clear(); memberSig = "";
  roomCode = code; isPublic = !!pub; joinedAt = 0; members = []; others.clear(); me.finished = false; botLevel = null; autoLeft = -1; raceId = "";
  const ch = channel = sb.channel((pub ? "rcrush-pub-" : "rcrush-") + code, { config: { broadcast: { self: false } } });
  const on = (event, fn) => ch.on("broadcast", { event }, ({ payload }) => { if (ch === channel && payload && payload.id !== myId) fn(payload); });
  on("hb", p => {
    if (p.joinedAt > 0) { seen.set(p.id, { id: p.id, name: cleanName(p.name), color: cleanColor(p.color), car: cleanCar(p.car), joinedAt: p.joinedAt, track: p.track, at: performance.now() }); refreshMembers(); }
    if (p.ask && joinedAt) hello(false);
  });
  on("bye", p => { seen.delete(p.id); refreshMembers(); });
  on("st", p => {
    const o = others.get(p.id), s = seen.get(p.id); if (s) s.at = performance.now();
    if (!o) { if (joinedAt && performance.now() - lastAsk > 1000) hello(true); return; }     // we missed them checking in: ask again
    if (![p.x, p.y, p.a].every(Number.isFinite)) return;
    Object.assign(o, { name: cleanName(p.n), color: cleanColor(p.c), car: cleanCar(p.cr), ph: p.ph || 0, t: performance.now() });
    if (raceId && p.r === raceId) { o.prog = num(p.pr, -1e9); o.laps = num(p.l); if (p.ft) markFinished(o, p.ft); }
    if (p.tk != null && p.tk !== curTrack) { o.x = o.dx = null; return; }   // they're on a different track right now
    Object.assign(o, { x: p.x, y: p.y, z: num(p.z), vz: num(p.vz), p: num(p.p), a: p.a, vx: num(p.vx), vy: num(p.vy), steer: num(p.s), k: num(p.k) });
    if (o.dx == null) { o.dx = p.x; o.dy = p.y; o.da = p.a; o.dz = o.z; o.dp = o.p; o.mx = null; }
  });
  on("start", p => {
    if (!Array.isArray(p.ids)) return;
    if (TRACKS[p.track]) setTrack(p.track);
    if (p.ids.includes(myId)) startCountdown(p.ids, p.r);
  });
  on("fin", p => { const o = others.get(p.id); if (o && p.r === raceId) markFinished(o, p.time); });
  on("auto", p => { if (isPublic && members[0] && p.id === members[0].id) setAuto(num(p.s, -1)); });
  await new Promise((resolve, reject) => {
    const to = setTimeout(() => reject(new Error("Couldn't connect. Try again.")), 10000);
    ch.subscribe(status => {
      if (status === "SUBSCRIBED") { clearTimeout(to); if (joinedAt) { for (const s of seen.values()) s.at = performance.now(); hello(true); } resolve(); }     // joinedAt set = we reconnected
      else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") { clearTimeout(to); reject(new Error("Couldn't connect. Try again.")); }
      else if (status === "CLOSED" && ch !== channel) { clearTimeout(to); reject(new Error("")); }          // left while connecting
      if (ch === channel && joinedAt) updateLobby();
    });
  });
  // See who is already here before joining, so the first person stays host even if clocks disagree.
  hello(true);
  await new Promise(r => setTimeout(r, 1000));
  if (ch !== channel) throw new Error("");
  if (members.length >= roomMax()) throw new Error("That room is full.");
  joinedAt = Math.max(Date.now(), ...members.map(m => m.joinedAt + 1));
  hello(true); refreshMembers();
  await new Promise(r => setTimeout(r, 400));
  if (ch !== channel) throw new Error("");
  if (members.findIndex(m => m.id === myId) >= roomMax()) throw new Error("That room is full.");
}
// Who is in the room: every game says "I'm here" every 2 seconds. (Supabase's own player list
// forgets people after a few updates while they are still connected, so we don't use it.)
const seen = new Map(); let lastAsk = 0, memberSig = "";
function hello(ask) { if (ask) lastAsk = performance.now(); send("hb", { ...myMeta(), ask: !!ask }); }
function refreshMembers() {
  if (!channel || solo) return;
  const now = performance.now();
  if (online()) for (const [id, s] of seen) if (now - s.at > 9000) seen.delete(id);
  const list = [...seen.values()]; if (joinedAt) list.push(myMeta());
  list.sort((a, b) => a.joinedAt - b.joinedAt || (a.id < b.id ? -1 : 1));
  members = list;
  const sig = list.map(m => [m.id, m.name, m.color, m.track].join()).join("|"); if (sig === memberSig) return; memberSig = sig;
  const ids = new Set(list.map(m => m.id));
  for (const id of [...others.keys()]) if (!ids.has(id)) others.delete(id);
  for (const m of list) if (m.id !== myId && !others.has(m.id)) others.set(m.id, { name: m.name, color: m.color, car: cleanCar(m.car) });
  followHostTrack();
  updateLobby();
  showResults();
}
function followHostTrack() {
  const host = members[0];
  if (!channel || solo || !host || host.id === myId || !TRACKS[host.track] || host.track === curTrack || (state !== "free" && state !== "menu")) return;
  setTrack(host.track); placeCar(Math.max(0, members.findIndex(m => m.id === myId)) % MAX_PLAYERS); camPos.set(0, 0, 0);
}
function leaveRoom() {
  if (channel) { if (joinedAt) send("bye", {}); const c = channel; channel = null; sb.removeChannel(c); }
  seen.clear(); memberSig = "";
  others.clear(); members = []; raceIds = []; raceId = ""; joinedAt = 0; me.finished = false; autoLeft = -1;
}

// ---------- random online rooms (up to 5 people) ----------
// The host of every random room listens on one shared "lobby" channel. Quick match joins the fullest room with a free seat, or opens a new one.
const rooms = new Map();
let lobby = null, lastLook = 0, matching = false, autoAt = 0, raceSeen = 0, lastInput = performance.now();
for (const ev of ["keydown", "pointerdown"]) addEventListener(ev, () => lastInput = performance.now(), { passive: true });
async function openLobby() {
  if (lobby && lobby.state === "joined") return;
  if (!window.supabase) throw new Error("Couldn't load the online part. Check your internet and refresh.");
  closeLobby();
  const ch = lobby = getSb().channel("rcrush-public-lobby", { config: { broadcast: { self: false } } });
  ch.on("broadcast", { event: "who" }, () => { if (isPublic && joinedAt && isHost() && online() && ch.state === "joined") ch.send({ type: "broadcast", event: "room", payload: { code: roomCode, n: members.length } }); });
  ch.on("broadcast", { event: "room" }, ({ payload: r }) => { if (r && /^[A-Z]{4}$/.test(r.code) && r.n >= 1) rooms.set(r.code, { code: r.code, n: r.n }); });
  await new Promise((resolve, reject) => {
    const to = setTimeout(() => reject(new Error("Couldn't connect. Try again.")), 10000);
    ch.subscribe(s => {
      if (s === "SUBSCRIBED") { clearTimeout(to); resolve(); }
      else if (s === "CHANNEL_ERROR" || s === "TIMED_OUT") { clearTimeout(to); reject(new Error("Couldn't connect. Try again.")); }
    });
  });
}
function closeLobby() { if (lobby) { const l = lobby; lobby = null; sb.removeChannel(l); } }
async function findRooms() {       // ask every room host "who has a free seat?" and wait a moment for the answers
  rooms.clear(); if (!lobby || lobby.state !== "joined") return [];
  lobby.send({ type: "broadcast", event: "who", payload: {} });
  await new Promise(r => setTimeout(r, 900));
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
}
async function goPublic() {
  if (!readName()) return;
  lockMenu(true); $("menuErr").textContent = "Finding players…"; matching = true;
  try { solo = false; await openLobby(); await quickMatch(); $("menuErr").textContent = ""; history.replaceState(null, "", location.pathname); enterPublic(); }
  catch (e) { leaveRoom(); closeLobby(); isPublic = false; $("menuErr").textContent = e.message || "Couldn't connect. Try again."; }
  finally { matching = false; lockMenu(false); }
}
function setAuto(s) {
  autoLeft = s;
  if (s === 5 && state === "race" && !me.finished) flash("NEXT RACE IN 5", 1200);
  updateLobby(); if ($("results").classList.contains("show")) $("rHint").textContent = publicText();
}
function publicText() {
  const n = members.length, seats = n + "/" + PUBLIC_MAX + " players";
  if (!online()) return "Reconnecting…";
  if (n < 2) return "🌍 Looking for players… drive around!";
  if (autoLeft >= 0) return "🌍 " + seats + " · next race in " + autoLeft + "s";
  return "🌍 " + seats + " · race going on, you're in the next one";
}
async function publicTick() {
  if (!isPublic || !channel || matching || state === "menu") return;
  const now = performance.now();
  if (members.length > 1 && now - lastInput > 240000) { leaveAll(); $("menuErr").textContent = "You left the room because you were away."; return; }
  if (!online()) { updateLobby(); return; }
  if (!lobby || lobby.state !== "joined") { if (!lobby || lobby.state === "closed" || lobby.state === "errored") { matching = true; try { await openLobby(); } catch {} matching = false; } return; }
  // Alone, and somebody else is waiting too? Go to them (only one of the two moves).
  if (members.length === 1 && state === "free" && now - lastLook > 4000) {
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
  if (members.length < 2 || waitForRace) { autoAt = 0; if (autoLeft !== -1) { setAuto(-1); send("auto", { s: -1 }); } return; }
  if (!autoAt) autoAt = now + 15000;
  if (members.length >= PUBLIC_MAX) autoAt = Math.min(autoAt, now + 6000);
  const left = Math.ceil((autoAt - now)/1000);
  if (left <= 0) {
    autoAt = 0; raceSeen = 0;
    if (raceId) setTrack(curTrack + 1);          // a new track every race
    hello(false); hostStart();
  } else { setAuto(left); send("auto", { s: left }); }
}
setInterval(publicTick, 1000);
setInterval(() => { if (channel && !solo && joinedAt) { hello(false); refreshMembers(); if (!online()) updateLobby(); } }, 2000);
addEventListener("pagehide", () => { if (joinedAt) send("bye", {}); });
addEventListener("pageshow", e => { if (e.persisted && joinedAt) hello(true); });
function myMeta() { return { id: myId, name: me.name, color: me.color, car: me.car, joinedAt, track: curTrack }; }
function updateLobby() {
  $("lCode").textContent = roomCode;
  renderTrackPickers();
  $("lPlayers").innerHTML = members.map((m, i) => `<li><span class="dot" style="background:${m.color}"></span>${esc(m.name)}${m.id === myId ? " (you)" : ""}${i === 0 ? '<span class="tag">HOST</span>' : ""}</li>`).join("");
  $("lbText").textContent = "Room " + roomCode + " · " + members.length + " player" + (members.length === 1 ? "" : "s");
  $("lbTrack").textContent = TRACK.emoji + " " + TRACK.name + (isHost() ? " ▸" : "");
  $("lbStart").style.display = isHost() ? "" : "none"; $("lbTrack").style.display = isPublic ? "none" : "";
  if (!isHost()) $("lbText").textContent += " · waiting for host";
  if (channel && !online()) $("lbText").textContent = "Reconnecting…";
  $("lNote").textContent = typedCode && members.length === 1 ? "Nobody else is in this room yet. If your friend is waiting, check the code." : "";
  if (isPublic) { $("lbText").textContent = publicText(); $("lbStart").style.display = "none"; }
}
function hostStart() {
  if (!solo && !online()) { flash("RECONNECTING…", 1200); return; }
  const ids = solo ? [myId, ...[...others.keys()].filter(id => others.get(id).bot)] : members.slice(0, roomMax()).map(m => m.id);
  const r = Math.random().toString(36).slice(2, 8);
  send("start", { ids, track: curTrack, r }); startCountdown(ids, r);
}
$("lbStart").onclick = hostStart;

let lastSend = 0, lastSent = "";
function netTick(now) {
  if (!channel || solo || members.length < 2) return;
  const gap = now - lastSend;
  if (gap < (members.length <= 3 ? 66 : members.length <= 5 ? 100 : 140)) return;      // slower in big rooms so the server keeps up
  const p = { n: me.name, c: me.color, cr: me.car, tk: curTrack, r: raceId, ph: myPhase(), ft: me.finished ? me.time : 0, x: Math.round(me.x), y: Math.round(me.y), z: +me.z.toFixed(2), vz: +me.vz.toFixed(1), p: +me.pitch.toFixed(2), a: +me.a.toFixed(3), vx: Math.round(me.vx), vy: Math.round(me.vy), s: +me.steer.toFixed(2), k: +(me.tumble || 0).toFixed(2), l: me.laps, pr: progressScore(me.laps, me.idx, me.nextCp) };
  const js = JSON.stringify(p);
  if (js === lastSent && gap < 1000) return;                                            // parked: once a second is enough
  lastSend = now; lastSent = js; send("st", p);
}
