"use strict";
// Sound.
// ---------- sound: electric motor whine + gravel ----------
let gearOsc = null, gearGain = null;
let AC = null, engOsc, engOsc2, engGain, gravelGain, muted = localStorage.getItem("rc_muted") === "1";
$("bSound").textContent = muted ? "🔇" : "🔊";
function initAudio() {
  if (AC) { if (AC.state === "suspended") AC.resume(); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    engOsc = AC.createOscillator(); engOsc.type = "sawtooth";
    engOsc2 = AC.createOscillator(); engOsc2.type = "square";
    const f = AC.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 1400;
    engGain = AC.createGain(); engGain.gain.value = 0;
    const g2 = AC.createGain(); g2.gain.value = 0.25;
    engOsc.connect(f); engOsc2.connect(g2); g2.connect(f); f.connect(engGain); engGain.connect(AC.destination); engOsc.start(); engOsc2.start();
    gearOsc = AC.createOscillator(); gearOsc.type = "triangle"; gearGain = AC.createGain(); gearGain.gain.value = 0; gearOsc.connect(gearGain); gearGain.connect(AC.destination); gearOsc.start();
    const buf = AC.createBuffer(1, AC.sampleRate*2, AC.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random()*2 - 1;
    const noise = AC.createBufferSource(); noise.buffer = buf; noise.loop = true;
    const bp = AC.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 900; bp.Q.value = 0.7;
    gravelGain = AC.createGain(); gravelGain.gain.value = 0;
    noise.connect(bp); bp.connect(gravelGain); gravelGain.connect(AC.destination); noise.start();
  } catch (e) { AC = null; }
}
function beep(freq, dur = 0.18, vol = 0.12, type = "square") {
  if (!AC || muted) return;
  const o = AC.createOscillator(), gn = AC.createGain(); o.type = type; o.frequency.value = freq;
  gn.gain.setValueAtTime(vol, AC.currentTime); gn.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + dur);
  o.connect(gn); gn.connect(AC.destination); o.start(); o.stop(AC.currentTime + dur);
}
function thud(power) {
  if (!AC || muted) return;
  const o = AC.createOscillator(), gn = AC.createGain(); o.type = "sine";
  o.frequency.setValueAtTime(140, AC.currentTime); o.frequency.exponentialRampToValueAtTime(45, AC.currentTime + 0.2);
  gn.gain.setValueAtTime(Math.min(0.5, 0.1 + power*0.02), AC.currentTime); gn.gain.exponentialRampToValueAtTime(0.001, AC.currentTime + 0.25);
  o.connect(gn); gn.connect(AC.destination); o.start(); o.stop(AC.currentTime + 0.26);
}
$("bSound").onclick = () => { muted = !muted; localStorage.setItem("rc_muted", muted ? "1" : "0"); $("bSound").textContent = muted ? "🔇" : "🔊"; initAudio(); };
