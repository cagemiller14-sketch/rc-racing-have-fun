"use strict";
// Menu wiring and lap record board.
// ---------- menu wiring ----------
const sw = $("swatches");
me.color = localStorage.getItem("rc_color") || COLORS[(Math.random()*COLORS.length)|0];
if (!COLORS.includes(me.color)) me.color = COLORS[0];
function recolorMine() { if (myMesh) { myMesh.dispose(); myMesh = null; } if (ghostMesh) { ghostMesh.dispose(); ghostMesh = null; } }
me.car = localStorage.getItem("rc_car") || "sct"; if (!CARS.some(c => c.id === me.car)) me.car = "sct";
applyCarPhysics();
function renderCarPicker() {
  const box = $("carPick"); box.innerHTML = "";
  CARS.forEach(c => {
    const b = document.createElement("button"); b.type = "button"; b.className = "trk" + (c.id === me.car ? " on" : "");
    b.innerHTML = "<span>" + c.emoji + "</span><div>" + c.name + "<small>" + c.desc + "</small></div>";
    b.onclick = () => { me.car = c.id; localStorage.setItem("rc_car", c.id); applyCarPhysics(); recolorMine(); renderCarPicker(); };
    box.appendChild(b);
  });
}
renderCarPicker();
const SETUP_UI = [["grip", "Tire grip", "Hard", "Soft"], ["steer", "Steering", "Gentle", "Sharp"], ["susp", "Suspension", "Stiff", "Soft"], ["gear", "Gearing", "Punchy", "Top speed"], ["bal", "Weight", "Front", "Rear"]];
function renderSetup() {
  const box = $("setupRows"); box.innerHTML = "";
  for (const [k, label, lo, hi] of SETUP_UI) {
    const row = document.createElement("div"); row.className = "srow";
    row.innerHTML = "<b>" + label + "</b><span>" + lo + "</span><input type=range min=0 max=100 value=" + Math.round(setup[k]*100) + "><span>" + hi + "</span>";
    row.querySelector("input").oninput = (e) => { setup[k] = e.target.value/100; localStorage.setItem("rc_setup", JSON.stringify(setup)); applyCarPhysics(); };
    box.appendChild(row);
  }
}
$("bSetup").onclick = () => { renderSetup(); show("setup", true); };
$("bSetupDone").onclick = () => show("setup", false);
$("bSetupReset").onclick = () => { setup = { ...SETUP_DEF }; localStorage.setItem("rc_setup", JSON.stringify(setup)); applyCarPhysics(); renderSetup(); };
$("bBoard").onclick = showBoard;
$("bBoardClose").onclick = () => show("board", false);
COLORS.forEach(c => { const d = document.createElement("div"); d.className = "sw" + (c === me.color ? " on" : ""); d.style.background = c; d.onclick = () => { me.color = c; localStorage.setItem("rc_color", c); [...sw.children].forEach(x => x.classList.toggle("on", x === d)); recolorMine(); }; sw.appendChild(d); });
$("name").value = localStorage.getItem("rc_name") || "";
const qp = new URLSearchParams(location.search).get("room");
if (qp) $("joinCode").value = qp.toUpperCase().slice(0, 4);
function readName() {
  const n = $("name").value.trim().slice(0, 12);
  if (!n) { $("menuErr").textContent = "Type your name first."; $("name").focus(); return null; }
  localStorage.setItem("rc_name", n); me.name = n; $("menuErr").textContent = ""; return n;
}
function lockMenu(on) { for (const id of ["bPublic", "bCreate", "bJoin", "bSolo", "bBots"]) $(id).disabled = on; }
async function goOnline(code, typed) {
  if (!readName()) return;
  lockMenu(true); $("menuErr").textContent = "Connecting…";
  try {
    solo = false; typedCode = !!typed; await joinRoom(code);
    $("menuErr").textContent = "";
    history.replaceState(null, "", "?room=" + code);
    placeCar(Math.max(0, members.findIndex(m => m.id === myId)) % MAX_PLAYERS); camH = me.a; camPos.set(0, 0, 0);
    show("menu", false); show("lobby", true); state = "free"; updateLobby();
  } catch (e) { leaveRoom(); $("menuErr").textContent = e.message || "Couldn't connect. Try again."; }
  finally { lockMenu(false); }
}
$("bPublic").onclick = () => { initAudio(); goPublic(); };
$("bCreate").onclick = () => { initAudio(); goOnline(newCode()); };
$("bJoin").onclick = () => {
  initAudio(); const c = $("joinCode").value.trim().toUpperCase();
  if (!/^[A-Z]{4}$/.test(c)) { $("menuErr").textContent = "Room codes are 4 letters."; return; }
  goOnline(c, true);
};
$("joinCode").addEventListener("keydown", e => { if (e.key === "Enter") $("bJoin").click(); });
$("bSolo").onclick = () => { if (!readName()) return; initAudio(); solo = true; botLevel = null; for (const id of [...others.keys()]) if (others.get(id).bot) others.delete(id); show("menu", false); hostStart(); };
$("bBots").onclick = () => { if (!readName()) return; show("botMenu", true); };
$("bBotsBack").onclick = () => show("botMenu", false);
for (const lv of ["easy", "medium", "hard"]) $("bot_" + lv).onclick = () => { initAudio(); solo = true; makeBots(lv); show("botMenu", false); show("menu", false); hostStart(); };
$("bDrive").onclick = () => { show("lobby", false); toFree(); };
$("bCopy").onclick = async () => {
  const link = location.origin + location.pathname + "?room=" + roomCode;
  try { await navigator.clipboard.writeText(link); $("bCopy").textContent = "Copied!"; } catch { prompt("Copy this link:", link); }
  setTimeout(() => $("bCopy").textContent = "Copy invite link", 1500);
};
function leaveAll() {
  leaveRoom(); closeLobby(); isPublic = false; solo = false; state = "menu"; botLevel = null;
  history.replaceState(null, "", location.pathname);
  setPlayingUI(false); ["lobby","results","lobbyBar"].forEach(id => show(id, false)); show("menu", true); renderTrackPickers();
}
$("bLeave").onclick = leaveAll;

async function showBoard() {
  show("board", true);
  const box = $("bTable"); $("bTitle").textContent = "🏆 " + TRACK.name + " lap records"; box.innerHTML = "<tr><td>Loading…</td></tr>";
  try {
    const { data, error } = await getSb().from("rc_laps").select("name,car,ms").eq("track", TRACK.id).order("ms").limit(60);
    if (error) throw error;
    const seen = new Set(), rows = [];
    for (const r of data || []) { const k = r.name + "|" + r.car; if (seen.has(k)) continue; seen.add(k); rows.push(r); if (rows.length >= 10) break; }
    box.innerHTML = rows.length ? rows.map((r, i) => "<tr><td>" + (["🥇","🥈","🥉"][i] || (i+1)) + "</td><td>" + esc(r.name) + "</td><td>" + carById(r.car).emoji + "</td><td>" + fmt(r.ms/1000) + "</td></tr>").join("")
      : "<tr><td>No times yet. Race a lap to set the first record!</td></tr>";
  } catch { box.innerHTML = "<tr><td>Could not load records right now.</td></tr>"; }
}
