"use strict";
// Sound: everything is synthesised with Web Audio, nothing to download.
let AC = null, muted = lsGet("rc_muted") === "1", volume = Math.max(0, Math.min(1, parseFloat(lsGet("rc_vol") ?? "0.8")));
if (!isFinite(volume)) volume = 0.8;
let SND = null;                                        // the running sound graph

const masterLevel = () => muted || document.hidden ? 0 : volume*volume*1.1;
function applyVolume() { if (AC && SND) SND.master.gain.setTargetAtTime(masterLevel(), AC.currentTime, 0.04); }
function initAudio() {
  if (AC) { if (AC.state === "suspended") AC.resume().catch(() => {}); return; }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
    SND = buildSound(AC); applyVolume();
  } catch (e) { console.warn("sound off", e); AC = null; SND = null; }
}
function noiseBuffer(ac, secs, kind) {
  const n = Math.floor(ac.sampleRate*secs), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  if (kind === "grit") {                               // small stones: random short ticks
    for (let i = 0, next = 0; i < n; i++) if (i >= next) { const a = Math.pow(Math.random(), 3), len = 20 + Math.random()*90; for (let k = 0; k < len && i + k < n; k++) d[i + k] += (Math.random()*2 - 1)*a*(1 - k/len); next = i + ac.sampleRate*(0.002 + Math.random()*0.016); }
    return b;
  }
  let p0 = 0, p1 = 0, p2 = 0;                          // pink noise: softer than white
  for (let i = 0; i < n; i++) { const w = Math.random()*2 - 1; p0 = 0.99765*p0 + w*0.099; p1 = 0.963*p1 + w*0.2965; p2 = 0.57*p2 + w*1.0527; d[i] = (p0 + p1 + p2 + w*0.1848)*0.18; }
  const f = Math.floor(ac.sampleRate*0.05); for (let i = 0; i < f; i++) d[i] = d[i]*(i/f) + d[n - f + i]*(1 - i/f);      // no click at the loop point
  return b;
}
function buildSound(ac) {
  const s = { rpm: 0, load: 0, theme: "", nextAmb: 0, chargeN: 0 };
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 14; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.18;
  s.master = ac.createGain(); s.master.gain.value = 0; comp.connect(s.master); s.master.connect(ac.destination);
  const gain = (v, to) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g; };
  const filt = (type, f, q, to) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const osc = (type, f, to) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(); return o; };
  s.fx = gain(1, comp); s.world = gain(1, comp);
  s.pink = noiseBuffer(ac, 3.1, "pink"); s.gritBuf = noiseBuffer(ac, 2.3, "grit");
  const loop = (buf, to, rate = 1) => { const n = ac.createBufferSource(); n.buffer = buf; n.loop = true; n.playbackRate.value = rate; n.connect(to); n.start(); return n; };
  // motor: a soft hum, its octave, the gear mesh on top and a breath of brush noise; the filter opens under load
  const motor = to => {
    const m = {}; m.out = gain(0, to); m.lp = filt("lowpass", 500, 0.6, m.out);
    m.a = osc("sawtooth", 90, gain(0.34, m.lp)); m.b = osc("triangle", 180, gain(0.6, m.lp)); m.b.detune.value = 6;
    m.gearG = gain(0, m.out); m.c = osc("sine", 500, m.gearG);
    m.hissG = gain(0, m.out); m.hiss = filt("bandpass", 900, 3, m.hissG); loop(s.pink, m.hiss, 1.2);
    return m;
  };
  s.me = motor(comp); s.pan = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); s.pan.connect(comp); s.rival = motor(s.pan);
  // tires on dirt
  s.rollG = gain(0, comp); s.rollF = filt("bandpass", 600, 0.6, s.rollG); loop(s.pink, s.rollF);
  s.gritG = gain(0, comp); s.gritF = filt("highpass", 1400, 0.5, s.gritG); loop(s.gritBuf, s.gritF);
  s.scrubG = gain(0, comp); s.scrubF = filt("bandpass", 720, 1.8, s.scrubG); loop(s.pink, s.scrubF, 0.9);
  // rubber squealing on a road (and drift cars everywhere): two narrow whistles in noise, plus a wavering note
  s.sqG = gain(0, comp); s.sqA = filt("bandpass", 980, 14, gain(2.6, s.sqG)); s.sqB = filt("bandpass", 1560, 18, gain(1.8, s.sqG)); loop(s.pink, s.sqA, 1.1); loop(s.pink, s.sqB, 1.4);
  s.sqL = filt("lowpass", 2600, 0.5, gain(0.05, s.sqG)); s.sqO = osc("sawtooth", 820, s.sqL); s.sqP = osc("sawtooth", 833, s.sqL); const wob = gain(26, s.sqO.frequency); wob.connect(s.sqP.frequency); loop(s.pink, filt("lowpass", 24, 0.5, gain(5, wob)), 0.5);
  s.windG = gain(0, comp); s.windF = filt("lowpass", 500, 0.4, s.windG); loop(s.pink, s.windF, 0.7);
  s.boostG = gain(0, comp); s.boostF = filt("bandpass", 900, 0.8, s.boostG); loop(s.pink, s.boostF, 1.3);
  // the place around you
  s.ambG = gain(0, s.world); s.ambF = filt("bandpass", 400, 0.5, s.ambG); loop(s.pink, s.ambF, 0.6);
  s.crowdG = gain(0, s.world); s.crowdF = filt("bandpass", 950, 0.9, s.crowdG); loop(s.pink, s.crowdF, 0.8);
  return s;
}
const ramp = (p, v, k = 0.06) => { if (Number.isFinite(v)) p.setTargetAtTime(v, AC.currentTime, k); };

// one short note or noise hit
function tone(f0, f1, dur, vol, type = "sine", at = 0, out) {
  if (!AC || !SND || muted || document.hidden || AC.state !== "running" || !(dur > 0) || !(vol > 0)) return;
  f0 = Math.max(20, f0 || 20);
  const t = AC.currentTime + at, o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
  o.connect(g); g.connect(out || SND.fx); o.start(t); o.stop(t + dur + 0.02);
}
function hiss(f0, f1, dur, vol, q = 1, at = 0, type = "bandpass", attack = 0.005, out) {
  if (!AC || !SND || muted || document.hidden || AC.state !== "running") return;
  const t = AC.currentTime + at, n = AC.createBufferSource(), b = AC.createBiquadFilter(), g = AC.createGain(); n.buffer = SND.pink; b.type = type; b.Q.value = q;
  b.frequency.setValueAtTime(Math.max(20, f0), t); b.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0006, t + dur);
  n.connect(b); b.connect(g); g.connect(out || SND.fx); n.start(t, Math.random()*2); n.stop(t + dur + 0.02);
}
const bell = (f, at, dur = 0.5, vol = 0.13) => { tone(f, f, dur, vol, "triangle", at); tone(f*2, f*2, dur*0.6, vol*0.35, "sine", at); };
function beep(freq, dur = 0.18, vol = 0.12, type = "triangle") {       // countdown and simple signals
  const v = vol*1.7; tone(freq, freq, dur + 0.12, v, type === "square" ? "triangle" : type); tone(freq*2, freq*2, dur, v*0.3, "sine"); tone(freq/2, freq/2, dur + 0.05, v*0.45, "sine");
}
function thud(power) {
  const p = Math.min(1, 0.2 + power/24);
  tone(150, 42, 0.26, 0.55*p); hiss(900, 160, 0.16, 0.7*p, 0.6, 0, "lowpass");
}
const clack = (p, at = 0) => { tone(620 + Math.random()*120, 260, 0.05, 0.16*p, "triangle", at); hiss(2600, 1500, 0.045, 0.4*p, 1.4, at); };
function uiSound(kind) {
  if (kind === "hover") tone(1150, 1150, 0.035, 0.018, "sine");
  else if (kind === "back") { tone(520, 380, 0.08, 0.07, "triangle"); }
  else if (kind === "start") { tone(330, 660, 0.16, 0.1, "triangle"); hiss(600, 3200, 0.28, 0.16, 0.8, 0, "bandpass", 0.08); }
  else { tone(760, 620, 0.06, 0.07, "triangle"); hiss(3000, 2200, 0.025, 0.1, 1); }
}

// ---------- game events ----------
on("land", d => { const p = Math.min(1, (d.impact || 0)/22); if (d.impact > 4) { clack(0.4 + p*0.6, 0.02); clack(0.3*p, 0.07); hiss(1500, 500, 0.3, 0.22*p, 0.6, 0.01, "bandpass", 0.02); } if (d.clean && d.airT > 0.6) cheer(0.5); });
on("bump", d => { const p = 0.35 + 0.65*Math.min(1, d.power || 0.5); clack(p); tone(210, 90, 0.1, 0.22*p); });
on("crash", () => { for (let i = 0; i < 5; i++) clack(1 - i*0.15, i*0.09 + Math.random()*0.03); hiss(1800, 300, 0.6, 0.45, 0.5, 0, "lowpass"); });
on("charge", d => { const f = d.level > 1 ? 880 : 660; tone(f, f, 0.09, 0.1, "triangle"); tone(f*1.5, f*1.5, 0.14, 0.08, "triangle", 0.06); });
on("boost", d => { const p = d.level > 1 ? 1 : 0.7; hiss(420, 3400, 0.55, 0.55*p, 0.7, 0, "bandpass", 0.07); tone(130, 420, 0.4, 0.13*p, "triangle"); });
on("reset", () => { if (typeof state !== "undefined" && state !== "menu") { tone(300, 520, 0.13, 0.08, "triangle"); } });
on("lap", d => { if (d.left === 0) return; const n = d.best ? [659.3, 830.6, 987.8, 1318.5] : [659.3, 987.8]; n.forEach((f, i) => bell(f, i*0.09, 0.45, 0.11)); if (d.best) cheer(0.7); });
on("finish", d => { const win = d.pos === 1; (win ? [523.3, 659.3, 784, 1046.5] : [523.3, 659.3, 784]).forEach((f, i) => bell(f, i*0.13, 0.55, 0.13)); [523.3, 659.3, 784].forEach(f => bell(win ? f*2 : f, win ? 0.56 : 0.42, 1.3, 0.07)); cheer(1); });
on("ui", d => { if (d.kind === "overtake") bell(1174.7, 0, 0.22, 0.05); });
function cheer(p) { if (AC && SND && !muted && !document.hidden && TRACK.theme === "stadium") { hiss(700, 1250, 2.2, 0.35*p, 0.7, 0, "bandpass", 0.35, SND.world); hiss(1500, 2100, 1.8, 0.15*p, 1.2, 0.1, "bandpass", 0.4, SND.world); } }

// ---------- every frame ----------
// Called by main.js once a frame. hud.js calls audioFrame itself if main.js does not.
function updateAudio(dt) { audioCalledAt = performance.now(); audioFrame(dt); }
const SURF = { farm: [560, 1500, 1], desert: [900, 2300, 0.75], snow: [1300, 3000, 0.45], stadium: [430, 1300, 0.9], beach: [980, 2500, 0.6], city: [500, 1500, 1], docks: [620, 1900, 0.35], touge: [640, 2000, 0.35], airfield: [540, 1700, 0.5], dragpark: [640, 2000, 0.3], neon: [620, 1950, 0.32], coast: [600, 1900, 0.35], crag: [520, 1700, 0.8] };      // rolling sound: main tone, grit tone, grit amount
const AMB = { farm: [520, 0.05], desert: [330, 0.13], snow: [620, 0.1], stadium: [300, 0.03], beach: [430, 0.15], city: [120, 0.12], docks: [260, 0.11], touge: [560, 0.09], airfield: [380, 0.13], dragpark: [420, 0.09], neon: [130, 0.12], coast: [430, 0.14], crag: [540, 0.1] };
function driveMotor(m, rpm, load, vol, k = 0.05) {
  rpm = Math.max(0, rpm || 0);
  const f = 62 + Math.pow(rpm, 0.85)*360;
  ramp(m.a.frequency, f, k); ramp(m.b.frequency, f*2, k); ramp(m.c.frequency, f*6.03, k); ramp(m.hiss.frequency, 500 + rpm*2200, k);
  ramp(m.lp.frequency, 280 + rpm*900 + load*620, 0.08);
  ramp(m.gearG.gain, 0.02 + rpm*0.05, 0.08); ramp(m.hissG.gain, rpm*0.16 + load*0.06, 0.08); ramp(m.out.gain, vol, 0.08);
}
let audioAcc = 0;
function audioFrame(dt) {
  audioAcc += dt; if (!AC || !SND || audioAcc < 0.03) return;            // 30 times a second is plenty
  const h = audioAcc, s = SND; audioAcc = 0;
  const live = state !== "menu" && !(typeof gamePaused !== "undefined" && gamePaused), top = Crawl.on ? 105 : PH.maxF*(TIRE.zip || 1), v = Math.hypot(me.vx || 0, me.vy || 0), sp = Math.min(1.15, v/top), gas = live && state !== "countdown" ? Math.max(0, me.thr || 0) : live && key.up ? 0.45 : 0, onG = !me.air && !(me.crash > 0);
  const slip = Math.min(1, Math.abs(me.slipR || 0)/0.5), bst = me.boost || 0;
  // the motor revs up in the air and when the wheels spin, and runs down slowly when you let go
  const want = me.air ? (gas > 0 ? 1.1 : sp*0.75) : Math.max(sp, gas*0.16) + slip*gas*0.12 + bst*0.1;
  s.rpm += (want - s.rpm)*Math.min(1, h*(want > s.rpm ? 9 : 5)); s.load += (gas - s.load)*Math.min(1, h*10);
  driveMotor(s.me, s.rpm, s.load, Watch.on ? 0 : live ? 0.05 + Math.min(1, s.rpm)*0.075 + s.load*0.045 : 0);
  // the closest rival
  let near = null, nd = 700;
  if (live) for (const o of others.values()) if (o.dx != null) { const d = Math.hypot(o.dx - me.x, o.dy - me.y); if (d < nd) { nd = d; near = o; } }
  if (near) { const rv = Math.min(1.1, Math.hypot(near.vx || 0, near.vy || 0)/top), side = angDiff(Math.atan2(near.dy - me.y, near.dx - me.x), me.a); if (s.pan.pan) ramp(s.pan.pan, Math.sin(side)*0.7, 0.1); driveMotor(s.rival, rv*0.94, 0.4, 0.1*Math.pow(1 - nd/700, 2)*(0.3 + rv), 0.1); }
  else ramp(s.rival.out.gain, 0, 0.2);
  // tires
  const [rf, gf, ga] = SURF[TRACK.theme] || SURF.farm, roll = live && onG ? Math.min(1, v/560) : 0, off = me.off ? 1 : 0;
  ramp(s.rollF.frequency, rf*(0.7 + sp*0.7)*(off ? 1.5 : 1), 0.1); ramp(s.rollG.gain, Math.pow(roll, 1.3)*(0.3 + off*0.14));
  ramp(s.gritF.frequency, gf, 0.2); ramp(s.gritG.gain, roll*roll*ga*(off ? 0.09 : 0.2) + (onG && live ? slip*roll*ga*0.16 : 0));
  const dr = live && onG && me.drifting ? Math.min(1, 0.35 + slip)*Math.min(1, v/300) : 0;
  const dkc = typeof Drift !== "undefined" && Drift.on(me), paved = !!THEMES[TRACK.theme]?.paved, rubber = live && onG && !off && (paved || dkc), burn = dkc && me.burn > 0 ? Math.min(1, 0.4 + me.burn) : 0, side = Math.min(1, Math.abs(me.lat || 0)/230);
  const sq = rubber ? Math.max(burn*0.8, me.drifting ? Math.pow(side, 1.3) : 0) : 0, wav = Math.sin(AC.currentTime*7.3)*0.5 + Math.sin(AC.currentTime*3.1);
  ramp(s.sqG.gain, sq*(paved ? 0.34 : 0.2), 0.07); ramp(s.sqA.frequency, 860 + side*210 + wav*40, 0.08); ramp(s.sqB.frequency, 1380 + side*330 - wav*60, 0.08); ramp(s.sqO.frequency, 700 + side*190 + wav*30, 0.08); ramp(s.sqP.frequency, 712 + side*194 + wav*30, 0.08);
  if (burn) s.rpm += (1.05 - s.rpm)*Math.min(1, h*7);
  ramp(s.scrubG.gain, dr*0.62*(rubber && paved ? 0.45 : 1), 0.05); ramp(s.scrubF.frequency, 520 + slip*380 + sp*200, 0.06);
  ramp(s.windG.gain, live ? sp*sp*(me.air ? 0.34 : 0.17) : 0, 0.12); ramp(s.windF.frequency, 260 + sp*900, 0.1);
  ramp(s.boostG.gain, bst*0.2, 0.05); ramp(s.boostF.frequency, 700 + bst*900, 0.08);
  // surroundings
  const th = TRACK.theme, t = AC.currentTime, [af, ag] = AMB[th] || AMB.farm, gust = 0.6 + 0.4*Math.sin(t*0.37)*Math.sin(t*0.13 + 1), surf = th === "beach" || th === "coast" ? 0.35 + 0.9*Math.pow(0.5 + 0.5*Math.sin(t*0.62), 2) : 1;      // waves come and go
  if (s.theme !== th) { s.theme = th; s.nextAmb = t + 1; }
  ramp(s.ambF.frequency, af*(0.8 + gust*0.5), 0.6); ramp(s.ambG.gain, ag*gust*1.6*surf, 0.6);
  ramp(s.crowdG.gain, th === "stadium" ? 0.1 + 0.035*Math.sin(t*0.5) : 0, 0.5);
  if (t > s.nextAmb && !document.hidden) {
    s.nextAmb = t + 2.2 + Math.random()*5;
    if (th === "farm" && WX === "clear") { const f = 2300 + Math.random()*1300, n = 2 + (Math.random()*4 | 0), up = Math.random() < 0.5; for (let i = 0; i < n; i++) tone(f*(up ? 1 : 1.25), f*(up ? 1.25 : 0.95), 0.07 + Math.random()*0.05, 0.02 + Math.random()*0.014, "sine", i*(0.11 + Math.random()*0.03), s.world); }
    else if (th === "beach" || th === "coast") { const f = 1250 + Math.random()*350, n = 2 + (Math.random()*4 | 0), v = 0.012 + Math.random()*0.016; for (let i = 0; i < n; i++) { tone(f*1.3, f*0.82, 0.24, v, "triangle", i*0.3, s.world); tone(f*2.6, f*1.6, 0.2, v*0.35, "sine", i*0.3, s.world); } }      // gulls
    else if (th === "docks") { if (Math.random() < 0.35) { for (const f of [82, 110]) tone(f, f*0.985, 2.2, 0.05, "sawtooth", 0, s.world); } else { const f = 1200 + Math.random()*300; for (let i = 0; i < 3; i++) tone(f*1.3, f*0.82, 0.24, 0.014, "triangle", i*0.3, s.world); } }      // ship horn, gulls
    else if ((th === "touge" || th === "airfield") && WX === "clear") { const f = 2600 + Math.random()*1500, n = 2 + (Math.random()*3 | 0); for (let i = 0; i < n; i++) tone(f*(1 + 0.12*(i%2)), f*1.25, 0.09, 0.014, "sine", i*0.13, s.world); }      // small birds
    else if (th === "city" || th === "neon") { const r = Math.random(); if (r < 0.35) for (let i = 0; i < 4; i++) tone(1040, 1040, 0.16, 0.012, "square", i*0.42, s.world); else if (r < 0.7) { const f = 420 + Math.random()*500; for (const [m, v] of [[1, 0.03], [2.76, 0.018], [5.4, 0.008]]) tone(f*m, f*m, 0.7, v, "sine", 0, s.world); } else hiss(300, 180, 1.6, 0.09, 0.8, 0, "bandpass", 0.3, s.world); }      // reversing beeper, steel, a far truck
    else if (th === "stadium" && Math.random() < 0.35) hiss(800, 1200, 1.8, 0.12, 0.8, 0, "bandpass", 0.6, s.world);
  }
}

// ---------- sound button, volume, clicks ----------
function showVolume() {
  const off = muted || volume <= 0;
  for (const id of ["bSound", "bMute"]) { const b = $(id); b.innerHTML = icon(off ? "mute" : "sound"); b.setAttribute("aria-pressed", String(!off)); b.setAttribute("aria-label", off ? "Unmute sound" : "Mute sound"); }
  $("bSound").title = off ? "Sound is off" : "Sound is on"; const v = $("vol"); v.value = Math.round(volume*100); v.style.setProperty("--v", v.value + "%"); $("volOut").textContent = off ? "Off" : v.value;
}
function setMuted(m) { muted = m; if (!m && volume <= 0) { volume = 0.8; lsSet("rc_vol", "0.8"); } lsSet("rc_muted", m ? "1" : "0"); if (!m) initAudio(); applyVolume(); showVolume(); }
$("bSound").onclick = $("bMute").onclick = () => setMuted(!(muted || volume <= 0));
$("vol").oninput = () => { volume = $("vol").value/100; lsSet("rc_vol", String(volume)); if (muted && volume > 0) setMuted(false); applyVolume(); showVolume(); };
$("vol").onchange = () => uiSound("click");
showVolume();
addEventListener("pointerdown", () => initAudio(), { passive: true });
let hideTimer = 0;
document.addEventListener("visibilitychange", () => { applyVolume(); clearTimeout(hideTimer); hideTimer = 0; if (AC) { if (document.hidden) hideTimer = setTimeout(() => { hideTimer = 0; if (document.hidden) AC.suspend().catch(() => {}); }, 300); else AC.resume().catch(() => {}); } });
document.addEventListener("pointerover", e => { if (e.pointerType !== "mouse") return; const b = e.target.closest && e.target.closest("button"); if (b && !b.disabled && !(e.relatedTarget && b.contains(e.relatedTarget))) uiSound("hover"); });
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("button"); if (!b) return; initAudio(); uiSound(/^(bBotsBack|bLeave|bLobbyLeave)$/.test(b.id) ? "back" : /^(bot_|bSolo|bGo|bPublic|lbStart|bLobbyStart)/.test(b.id) || b.textContent === "Race again" ? "start" : "click"); }, true);
