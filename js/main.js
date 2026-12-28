"use strict";
// Track choice and the main loop.
// ---------- loop ----------
// ---------- track choice ----------
let curTrack = Math.min(TRACKS.length - 1, Math.max(0, parseInt(lsGet("rc_track")) || 0));
function setTrack(k, rev) {      // rev: the same track driven the other way round, only in the story
  k = ((k % TRACKS.length) + TRACKS.length) % TRACKS.length;
  if (k === curTrack && T.length && TRACK === (rev ? backwards(TRACKS[k]) : TRACKS[k])) return;
  curTrack = k; lsSet("rc_track", String(k));
  buildWorld(rev ? backwards(TRACKS[k]) : TRACKS[k]);
  applyCarPhysics();
  best = parseFloat(lsGet(bestKey())) || 0; ghost = ghostData();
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
$("lbTrack").onclick = () => { pickTrack(curTrack + 1); };
buildWorld(TRACKS[curTrack]);
applyCarPhysics();
best = parseFloat(lsGet(bestKey())) || 0; ghost = ghostData();
renderTrackPickers();
$("bCam").onclick = cycleCam;
$("tReset").addEventListener("pointerdown", e => { e.preventDefault(); if (state !== "menu" && state !== "countdown") resetToTrack(me); });
placeCar(0);
if (/[?&]debug/.test(location.search)) window.__rc = { me, key, setTrack, get FEAT() { return FEAT; }, get T() { return T; }, get N() { return N; }, get track() { return TRACK.id; }, others, get LEN() { return LEN; } };
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(0.05, (now - last)/1000)); last = now;
  if (typeof eventTick === "function") eventTick(dt, now);          // career race types, js/events.js
  if (state === "countdown") {
    const left = Math.ceil((goAt - now)/1000);
    if (left !== lastCount && left > 0 && left <= 3) { lastCount = left; flash(String(left), 700); emit("count", left); beep(440); }
    if (now >= goAt) { state = "race"; raceStart = lapStart = goAt; if (turboLap()) flash("TURBO LAP!", 1100); else flash("GO!", 700); emit("go"); beep(880, .35); }
  }
  Career.quickTick(); turboTick();
  const playing = state !== "menu";
  const tag = document.activeElement && document.activeElement.tagName;
  const typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
  const locked = state === "countdown" || state === "menu" || typing || !!document.querySelector(".panel.show");
  const nSub = Math.max(4, Math.min(16, Math.ceil(dt/0.0021)));
  for (let i = 0; i < nSub; i++) physics(me, key, dt/nSub, locked);
  recordGhost(dt);
  if (others.size) collideOthers();
  lapLogic();
  updateBots(dt);
  smoothOthers(dt, now);
  if (playing) netTick(now);
  if (state === "race" || state === "countdown") hud();
  updateAudio(dt);
  render(dt);
}
requestAnimationFrame(frame);
