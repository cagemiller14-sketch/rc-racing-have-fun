"use strict";
// Minimap, race HUD and race states.
// ---------- minimap ----------
const mini = $("mini"), mctx = mini.getContext("2d");
let W = 0, H = 0, MW = 0, MH = 0;
function resize() {
  W = innerWidth; H = innerHeight;
  renderer.setSize(W, H, false);
  camera.aspect = W/H; camera.updateProjectionMatrix();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  MW = W < 700 ? 130 : 190; MH = MW*WORLD.h/WORLD.w;
  mini.width = (MW+12)*dpr; mini.height = (MH+12)*dpr; mini.style.width = (MW+12) + "px"; mini.style.height = (MH+12) + "px";
  mctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener("resize", resize); resize();
function drawMinimap() {
  const s = MW/WORLD.w, x0 = 6, y0 = 6;
  mctx.clearRect(0, 0, MW+12, MH+12);
  mctx.fillStyle = "rgba(20,22,28,.7)"; mctx.fillRect(0, 0, MW+12, MH+12);
  mctx.beginPath(); mctx.moveTo(x0 + T[0].x*s, y0 + T[0].y*s); for (let i = 1; i < N; i += 3) mctx.lineTo(x0 + T[i].x*s, y0 + T[i].y*s); mctx.closePath();
  mctx.strokeStyle = "#c79a68"; mctx.lineWidth = 4; mctx.lineJoin = "round"; mctx.stroke();
  mctx.fillStyle = "#ffcc00"; for (const f of FEAT) { const t = T[(f.i + 8) % N]; mctx.fillRect(x0 + t.x*s - 2.5, y0 + t.y*s - 2.5, 5, 5); }
  mctx.fillStyle = "#fff"; mctx.fillRect(x0 + T[0].x*s - 5, y0 + T[0].y*s - 1.5, 10, 3);
  const dot = (x, y, col, r) => { mctx.fillStyle = col; mctx.beginPath(); mctx.arc(x0 + x*s, y0 + y*s, r, 0, 7); mctx.fill(); mctx.strokeStyle = "#000"; mctx.lineWidth = 1.5; mctx.stroke(); };
  for (const o of others.values()) if (o.dx != null) dot(o.dx, o.dy, o.color, 4);
  dot(me.x, me.y, me.color, 5.5);
}

// ---------- HUD ----------
const fmt = t => { if (t == null || !isFinite(t)) return "–"; const d = Math.round(t*10), m = Math.floor(d/600), s = (d - m*600)/10; return m + ":" + (s < 10 ? "0" : "") + s.toFixed(1); };
let best = 0;
let flashTimer = 0;
function flash(txt, ms) { const b = $("big"); b.textContent = txt; b.style.fontSize = txt.length > 3 ? "min(13vw,110px)" : ""; b.classList.add("show"); clearTimeout(flashTimer); flashTimer = setTimeout(() => b.classList.remove("show"), ms); }
function racers() {
  const list = [{ id: myId, name: me.name, color: me.color, fin: me.finished, time: me.time, score: progressScore(me.laps, me.idx, me.nextCp) }];
  for (const [id, o] of others) if (raceIds.includes(id)) list.push({ id, name: o.name, color: o.color, fin: !!o.fin, time: o.time, score: o.prog ?? -1e9 });
  list.sort((a, b) => (a.fin && b.fin) ? a.time - b.time : a.fin ? -1 : b.fin ? 1 : b.score - a.score);
  return list;
}
function hud() {
  $("hLap").textContent = Math.min(LAPS, me.laps + 1) + "/" + LAPS;
  const r = racers(); $("hPos").textContent = (r.findIndex(p => p.id === myId) + 1) + "/" + r.length;
  const t = state === "race" ? (me.finished ? me.time : (performance.now() - raceStart)/1000) : 0;
  $("hTime").textContent = fmt(t);
  $("hBest").textContent = best ? fmt(best) : "–";
}

// ---------- states ----------
let state = "menu";
let solo = false, raceIds = [], raceStart = 0, lapStart = 0, goAt = 0, lastCount = -1;
let channel = null, sb = null, roomCode = "", joinedAt = 0, members = [];
function show(id, on) { $(id).classList.toggle("show", !!on); }
function setPlayingUI(on) { show("hud", on); show("topbtns", on); show("touch", on && isTouch); show("speedo", on); }

function startCountdown(ids, rid) {
  raceId = rid || ""; raceBegan = performance.now(); firstFin = 0; autoLeft = -1;
  raceIds = ids.slice(); const slot = Math.max(0, raceIds.indexOf(myId));
  for (const id of raceIds) { const o = others.get(id); if (o) { o.fin = false; o.time = 0; o.prog = -1e9; } }
  raceIds.forEach((id, k) => { const o = others.get(id); if (o && o.bot) initBot(o, k); });
  placeCar(slot); camH = me.a; camPos.set(0, 0, 0);
  show("results", false); show("lobby", false); show("lobbyBar", false);
  state = "countdown"; goAt = performance.now() + 3200; lastCount = -1; setPlayingUI(true);
}
function finishRace() {
  me.finished = true; me.time = (performance.now() - raceStart)/1000; firstFin = firstFin || performance.now();
  beep(660, .15); setTimeout(() => beep(990, .3), 160);
  flash("FINISH!", 1300);
  send("fin", { time: me.time, r: raceId });
  setTimeout(showResults, 1200);
}
function showResults() {
  if (!me.finished || state !== "race") return;      // already driving around, or left
  const r = racers(), medals = ["🥇","🥈","🥉"];
  const pos = r.findIndex(p => p.id === myId);
  $("rTitle").textContent = solo && !botLevel ? "Finished in " + fmt(me.time) : pos === 0 ? "You win! 🏆" : "You came " + (["1st","2nd","3rd"][pos] || (pos+1) + "th");
  $("rTable").innerHTML = r.map((p, i) => `<tr><td>${medals[i] || (i+1)}</td><td><span class="dot" style="display:inline-block;vertical-align:middle;background:${p.color}"></span> ${esc(p.name)}${p.id === myId ? " (you)" : ""}</td><td>${p.fin ? fmt(p.time) : "racing…"}</td></tr>`).join("");
  const btns = $("rBtns"); btns.innerHTML = "";
  if (solo || (isHost() && !isPublic)) { const b = document.createElement("button"); b.className = "hot"; b.textContent = "Race again"; b.onclick = () => hostStart(); btns.appendChild(b); }
  const d = document.createElement("button"); d.className = "plain"; d.textContent = "Drive around"; d.onclick = () => { show("results", false); toFree(); }; btns.appendChild(d);
  $("rHint").textContent = isPublic ? publicText() : solo ? "Best lap: " + fmt(best) : isHost() ? "You're the host: press Race again when everyone's ready." : "Waiting for the host to start the next race.";
  show("results", true);
}
function toFree() { state = "free"; raceIds = []; setPlayingUI(true); show("hud", false); show("lobbyBar", !solo); followHostTrack(); updateLobby(); }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));
