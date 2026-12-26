"use strict";
// Track choice and the main loop.
// ---------- loop ----------
// ---------- track choice ----------
let curTrack = Math.min(TRACKS.length - 1, Math.max(0, parseInt(localStorage.getItem("rc_track")) || 0));
function setTrack(k) {
  k = ((k % TRACKS.length) + TRACKS.length) % TRACKS.length;
  if (k === curTrack && T.length && TRACK === TRACKS[k]) return;
  curTrack = k; localStorage.setItem("rc_track", String(k));
  buildWorld(TRACKS[k]);
  best = parseFloat(localStorage.getItem("rc_best_" + TRACK.id)) || 0; ghost = ghostData();
  for (const o of others.values()) { o.idx = -1; o.mx = null; }
  me.mx = null; placeCar(0); camPos.set(0, 0, 0);
  renderTrackPickers();
}
function pickTrack(k) {
  if (channel && !solo && (isPublic || !isHost())) return;
  setTrack(k);
  if (channel && !solo) { hello(false); placeCar(Math.max(0, members.findIndex(m => m.id === myId)) % MAX_PLAYERS); }
  updateLobby();
}
function renderTrackPickers() {
  const canPick = !channel || solo || (isHost() && !isPublic);
  for (const id of ["trackPick", "lTrackPick"]) {
    const box = $(id); if (!box) continue;
    box.innerHTML = "";
    TRACKS.forEach((t, k) => {
      const b = document.createElement("button"); b.type = "button";
      b.className = "trk" + (k === curTrack ? " on" : ""); b.innerHTML = "<span>" + t.emoji + "</span>" + t.name;
      b.disabled = !canPick && k !== curTrack; b.onclick = () => pickTrack(k);
      box.appendChild(b);
    });
  }
  const lt = $("lTrackNote"); if (lt) lt.textContent = canPick ? "Pick the track (you are the host)." : "The host picks the track.";
}
$("lbTrack").onclick = () => { pickTrack(curTrack + 1); };
buildWorld(TRACKS[curTrack]);
best = parseFloat(localStorage.getItem("rc_best_" + TRACK.id)) || 0; ghost = ghostData();
renderTrackPickers();
$("bCam").onclick = cycleCam;
$("tReset").addEventListener("pointerdown", e => { e.preventDefault(); if (state !== "menu" && state !== "countdown") resetToTrack(me); });
placeCar(0);
if (/[?&]debug/.test(location.search)) window.__rc = { me, key, setTrack, get FEAT() { return FEAT; }, get T() { return T; }, get N() { return N; }, get track() { return TRACK.id; }, others, get LEN() { return LEN; } };
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last)/1000); last = now;
  if (state === "countdown") {
    const left = Math.ceil((goAt - now)/1000);
    if (left !== lastCount && left > 0 && left <= 3) { lastCount = left; flash(String(left), 700); beep(440); }
    if (now >= goAt) { state = "race"; raceStart = lapStart = goAt; flash("GO!", 700); beep(880, .35); }
  }
  const playing = state !== "menu";
  const typing = document.activeElement && document.activeElement.tagName === "INPUT";
  const locked = state === "countdown" || state === "menu" || typing || $("lobby").classList.contains("show");
  const nSub = Math.max(4, Math.min(16, Math.ceil(dt/0.0021)));
  for (let i = 0; i < nSub; i++) physics(me, key, dt/nSub, locked);
  recordGhost(dt);
  if (others.size) collideOthers();
  lapLogic();
  updateBots(dt);
  smoothOthers(dt, now);
  if (playing) netTick(now);
  if (state === "race" || state === "countdown") hud();
  if (playing) $("spd").textContent = Math.round(Math.abs(me.speed || 0)/PH.maxF*35);
  if (AC && engOsc) {
    const s = Math.abs(me.speed || 0), load = key.up && !locked ? 1 : 0;
    const f = 200 + Math.min(1, s/PH.maxF)*1300 + load*90 + (me.air && load ? 420 : 0);    // motor screams when the wheels leave the ground
    engOsc.frequency.setTargetAtTime(f, AC.currentTime, 0.06); engOsc2.frequency.setTargetAtTime(f*2.01, AC.currentTime, 0.06);
    if (gearOsc) { gearOsc.frequency.setTargetAtTime(400 + Math.min(1, s/PH.maxF)*2600, AC.currentTime, 0.05); gearGain.gain.setTargetAtTime(muted || !playing ? 0 : Math.min(1, s/PH.maxF)*0.012, AC.currentTime, 0.1); }
    engGain.gain.setTargetAtTime(muted || !playing ? 0 : 0.012 + Math.min(s, PH.maxF)/PH.maxF*0.022 + load*0.012, AC.currentTime, 0.1);
    gravelGain.gain.setTargetAtTime(muted || !playing || me.air || me.off ? 0 : Math.min(s, 540)/540*0.05 + (me.drifting ? 0.04 : 0), AC.currentTime, 0.08);
  }
  render(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
