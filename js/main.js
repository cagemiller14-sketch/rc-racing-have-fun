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
  best = recordOf(); ghost = ghostData();
  for (const o of others.values()) { o.idx = -1; o.mx = null; }
  me.mx = null; placeCar(0); camPos.set(0, 0, 0);
  renderTrackPickers();
  if (typeof last !== "undefined") last = performance.now();
}
function pickTrack(k) {
  if (channel && !solo && (isPublic || !isHost())) return;
  setTrack(k);
  if (channel && !solo) { hello(false); placeCar(Math.max(0, members.findIndex(m => m.id === myId)) % MAX_PLAYERS); }
  updateLobby();
}
if ($("lbTrack") && typeof toggleLobbyDrop === "function") $("lbTrack").onclick = () => toggleLobbyDrop();
buildWorld(TRACKS[curTrack]);
applyCarPhysics();
best = recordOf(); ghost = ghostData();
renderTrackPickers();
$("bCam").onclick = cycleCam;
$("tReset").addEventListener("pointerdown", e => { e.preventDefault(); if (state !== "menu" && state !== "countdown" && !me.finished && !Watch.on) resetToTrack(me); });
placeCar(0);
if (/[?&]debug/.test(location.search) && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__rc = { me, key, setTrack, get FEAT() { return FEAT; }, get T() { return T; }, get N() { return N; }, get track() { return TRACK.id; }, others, get LEN() { return LEN; } };
let last = performance.now(), gamePaused = false;
function frame(now) {
  requestAnimationFrame(frame);
  const gap = now - last, dt = Math.max(0, Math.min(0.05, gap/1000)); last = now;
  const panelOpen = !!document.querySelector(".panel.show");
  const popOpen = !!($("votePop") && !$("votePop").hidden || $("pitPop") && !$("pitPop").hidden || $("spGate") && !$("spGate").hidden);
  if (state === "menu" || panelOpen || popOpen) pollPad();
  const paused = gamePaused = solo && panelOpen && (state === "race" || state === "countdown") && !me.finished;
  if (paused) {
    const ms = Math.max(0, gap);
    if (state === "countdown") goAt += ms;
    else { raceStart += ms; lapStart += ms; hudLapStart += ms; }
    if (typeof EV !== "undefined") EV.last = now;
    uiLoop(now);
    updateAudio(dt);
    render(dt);
    return;
  }
  // Tab-hide / long-hitch clock compensation for solo Practice & Bot races (Career.ev is handled by eventTick)
  if (solo && !(typeof Career !== "undefined" && Career.ev) && gap > 250 && (state === "race" || state === "countdown") && !me.finished) {
    const d = gap - 50;
    if (state === "countdown") goAt += d; else { raceStart += d; lapStart += d; hudLapStart += d; }
  }
  if (typeof eventTick === "function") eventTick(dt, now);          // career race types, js/events.js
  if (state === "countdown") {
    const left = Math.ceil((goAt - now)/1000);
    if (left !== lastCount && left > 0 && left <= 3) { lastCount = left; flash(String(left), 700); emit("count", left); beep(440); }
    if (now >= goAt) { state = "race"; raceStart = lapStart = goAt; flash("GO!", 700); emit("go"); beep(880, .35); }
  }
  Career.quickTick(); Crawl.tick();
  const playing = state !== "menu";
  const tag = document.activeElement && document.activeElement.tagName;
  const typing = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
  const locked = state === "countdown" || state === "menu" || typing || panelOpen || popOpen;
  const nSub = Math.max(4, Math.min(16, Math.ceil(dt/0.0021)));
  if (!Watch.on) {
    for (let i = 0; i < nSub; i++) physics(me, key, dt/nSub, locked);
    recordGhost(dt);
    if (others.size) collideOthers(dt);
    lapLogic();
  }
  updateBots(dt);
  smoothOthers(dt, now);
  if (playing) netTick(now); Watch.tick(dt, now);
  if (state === "race" || state === "countdown") hud();
  if (typeof Drift !== "undefined" && Drift.auto && Drift.score) { Drift.tick(dt); Drift.draw(dt); }
  uiLoop(now);
  updateAudio(dt);
  render(dt);
}
requestAnimationFrame(frame);
