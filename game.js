// RC Rush – realistic 3D RC dirt racing with jumps, online multiplayer via Supabase Realtime.
(() => {
"use strict";
if (!window.THREE) { document.getElementById("loadErr").style.display = "flex"; return; }
// ---------- config ----------
const SB_URL = "https://oajikunohrbmotvmhvml.supabase.co";
const SB_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9hamlrdW5vaHJibW90dm1odm1sIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3NDcwNTMsImV4cCI6MjExMTMyMzA1M30.HdQz_CNfo9a-ji5BcXRjSNzQOxTejdLLU_AVN4x_KQA";
const LAPS = 3, MAX_PLAYERS = 8;
const COLORS = ["#e8381f","#1f6fe8","#f2c418","#1fae5a","#8a3df0","#f05aa8","#f08a1f","#f2f2f2"];
const $ = id => document.getElementById(id);
const S = 0.1;      // world px -> 3D units
const G = 38;       // gravity, units/s²
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

// ---------- track ----------
const WORLD = { w: 3200, h: 2300 };
const CTRL = [[420,1750],[400,1000],[520,560],[900,330],[1300,420],[1420,760],[1320,1060],[1560,1260],[1960,1050],[2060,620],[2380,360],[2780,440],[2900,820],[2780,1240],[2500,1460],[2760,1780],[2560,2050],[2000,2000],[1640,1760],[1180,1900],[760,2060]];
const TW = 190;
const T = [];
(function buildTrack() {
  const n = CTRL.length, SEG = 30;
  for (let i = 0; i < n; i++) {
    const p0 = CTRL[(i-1+n)%n], p1 = CTRL[i], p2 = CTRL[(i+1)%n], p3 = CTRL[(i+2)%n];
    for (let s = 0; s < SEG; s++) {
      const t = s/SEG, t2 = t*t, t3 = t2*t;
      const f = k => 0.5*((2*p1[k]) + (-p0[k]+p2[k])*t + (2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t2 + (-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t3);
      T.push({ x: f(0), y: f(1) });
    }
  }
  for (let i = 0; i < T.length; i++) {
    const a = T[(i-1+T.length)%T.length], b = T[(i+1)%T.length];
    T[i].a = Math.atan2(b.y-a.y, b.x-a.x);
  }
})();
const N = T.length;
const Ls = new Float64Array(N + 1);
for (let i = 0; i < N; i++) { const a = T[i], b = T[(i+1)%N]; Ls[i+1] = Ls[i] + Math.hypot(b.x-a.x, b.y-a.y); }
const LEN = Ls[N];

function nearest(x, y, hint) {
  let best = 0, bd = Infinity;
  if (hint == null || hint < 0) {
    for (let i = 0; i < N; i++) { const dx = T[i].x-x, dy = T[i].y-y, d = dx*dx+dy*dy; if (d < bd) { bd = d; best = i; } }
  } else {
    for (let k = -70; k <= 70; k++) { const i = (hint+k+N)%N; const dx = T[i].x-x, dy = T[i].y-y, d = dx*dx+dy*dy; if (d < bd) { bd = d; best = i; } }
    if (bd > (TW*2)**2) return nearest(x, y, -1);
  }
  // lateral distance from the centre line (more exact than distance to the sample point)
  const t = T[best], lat = Math.abs(-(x-t.x)*Math.sin(t.a) + (y-t.y)*Math.cos(t.a));
  return { i: best, d: lat };
}
function sOf(x, y, idx) { const t = T[idx]; const s = Ls[idx] + (x-t.x)*Math.cos(t.a) + (y-t.y)*Math.sin(t.a); return ((s % LEN) + LEN) % LEN; }

// ---------- jumps & whoops ----------
// hand-placed on the straightest parts of the track (sample index, type)
const FEAT = [[22, "ramp"], [352, "whoops"], [492, "ramp"], [556, "ramp"]].map(([i, type]) => ({ i, s0: Ls[i], type }));
const RAMP = { up: 150, top: 55, down: 170, H: 2.7 };
const RAMP_LEN = RAMP.up + RAMP.top + RAMP.down, WHOOP_LEN = 6*72;
function rampH(d) {
  if (d < 0 || d > RAMP_LEN) return 0;
  if (d < RAMP.up) return RAMP.H * Math.pow(d/RAMP.up, 1.6);      // kicker with a lip
  if (d < RAMP.up + RAMP.top) return RAMP.H;
  const t = (d - RAMP.up - RAMP.top)/RAMP.down; return RAMP.H * 0.5*(1 + Math.cos(Math.PI*t));
}
function whoopH(d) { if (d < 0 || d > WHOOP_LEN) return 0; const s = Math.sin(Math.PI*d/72); return 0.55*s*s; }
function trackH(s) {
  let h = 0;
  for (const f of FEAT) {
    let d = s - f.s0; if (d < -LEN/2) d += LEN; if (d > LEN/2) d -= LEN;
    h += f.type === "ramp" ? rampH(d) : whoopH(d);
  }
  return h;
}
function groundAt(x, y, idx, lat) { return lat <= TW/2 ? trackH(sOf(x, y, idx)) : 0; }
let rnd = 7; const rand = () => (rnd = (rnd*16807) % 2147483647) / 2147483647;

// ---------- renderer & scene ----------
const isTouch = matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
if (isTouch) document.body.classList.add("touch");
const LOW = isTouch;   // phones get lighter settings
const cv = $("c");
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: !LOW, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, LOW ? 1.4 : 1.75));
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const HAZE = 0xc9dff0;
scene.fog = new THREE.Fog(HAZE, 140, 560);
const camera = new THREE.PerspectiveCamera(60, 1, 0.3, 1600);
const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x6b5233, 1.15); scene.add(hemi);
const sunL = new THREE.DirectionalLight(0xffe8c4, 3.4);
sunL.castShadow = true;
sunL.shadow.mapSize.set(LOW ? 1024 : 2048, LOW ? 1024 : 2048);
Object.assign(sunL.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 10, far: 260 });
sunL.shadow.bias = -0.0006; sunL.shadow.normalBias = 0.04;
scene.add(sunL, sunL.target);
const SUN_DIR = new THREE.Vector3(-0.55, 0.75, 0.38).normalize();

function canvasTex(w, h, paint, repeat) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; paint(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}
// sky dome
{
  const skyTex = canvasTex(4, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, "#3d7cc9"); gr.addColorStop(0.32, "#78ade3"); gr.addColorStop(0.47, "#c9dff0"); gr.addColorStop(0.5, "#dfe9ef"); gr.addColorStop(1, "#b9c7a6");
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 24, 16), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -1; scene.add(sky); scene.userData.sky = sky;
  // soft clouds
  const cloudTex = canvasTex(128, 64, (g) => { for (let i = 0; i < 9; i++) { const x = 20 + rand()*88, y = 22 + rand()*20, r = 14 + rand()*16; const gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, "rgba(255,255,255,.95)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 64); } });
  for (let i = 0; i < 14; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, fog: false, transparent: true, depthWrite: false, opacity: 0.85 }));
    const an = rand()*Math.PI*2, r = 500 + rand()*350;
    sp.position.set(160 + Math.cos(an)*r, 150 + rand()*120, 115 + Math.sin(an)*r); const s = 160 + rand()*160; sp.scale.set(s, s*0.45, 1);
    sky.add(sp); sp.position.sub(new THREE.Vector3(160, 0, 115));
  }
}
// ground
const grassTex = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = "#557f35"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26000; i++) { g.fillStyle = ["#4b7530","#5f8c3b","#46692b","#6c9845","#53783a","#7a9a4a"][i%6]; g.fillRect(rand()*w, rand()*h, 1 + rand()*2, 2 + rand()*3); }
  for (let i = 0; i < 40; i++) { g.fillStyle = "rgba(120,100,60,.10)"; g.beginPath(); g.arc(rand()*w, rand()*h, 10 + rand()*30, 0, 7); g.fill(); }
}, true);
const groundSize = 1800;
grassTex.repeat.set(groundSize/18, groundSize/18);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(groundSize, groundSize), new THREE.MeshLambertMaterial({ map: grassTex }));
ground.rotation.x = -Math.PI/2; ground.position.set(WORLD.w*S/2, 0, WORLD.h*S/2); ground.receiveShadow = true; scene.add(ground);
// distant hills
{
  const hillMat = new THREE.MeshLambertMaterial({ color: 0x5f7f4a });
  for (let i = 0; i < 26; i++) {
    const an = i/26*Math.PI*2 + rand()*0.2, r = 520 + rand()*140;
    const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8, 0, Math.PI*2, 0, Math.PI/2), hillMat);
    hill.scale.set(90 + rand()*120, 30 + rand()*55, 90 + rand()*120);
    hill.position.set(160 + Math.cos(an)*r, -2, 115 + Math.sin(an)*r); scene.add(hill);
  }
}

// ---------- dirt track with jumps ----------
const dirtTex = canvasTex(512, 1024, (g, w, h) => {
  g.fillStyle = "#8d6038"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) { g.fillStyle = rand() < .5 ? "rgba(60,38,18,.10)" : "rgba(170,130,85,.10)"; g.beginPath(); g.ellipse(rand()*w, rand()*h, 20 + rand()*60, 10 + rand()*40, rand()*3, 0, 7); g.fill(); }
  for (let i = 0; i < 40000; i++) { g.fillStyle = ["#7f5531","#9a6b41","#71492a","#a57a4d","#866039","#5d3c22"][i%6]; const s = 1 + rand()*2.5; g.fillRect(rand()*w, rand()*h, s, s); }
  for (const cx of [0.32, 0.68]) {                        // packed racing line ruts
    for (let y = 0; y < h; y += 2) { const x = cx*w + Math.sin(y*0.03)*6; g.fillStyle = "rgba(55,33,15,.10)"; g.fillRect(x - 30, y, 60, 2); g.fillStyle = "rgba(45,27,12,.14)"; g.fillRect(x - 12, y, 24, 2); }
  }
  for (let i = 0; i < 500; i++) { const r = 1 + rand()*2.4; g.fillStyle = ["#c8bba8","#8e857a","#5e564c"][i%3]; g.beginPath(); g.arc(rand()*w, rand()*h, r, 0, 7); g.fill(); g.fillStyle = "rgba(0,0,0,.25)"; g.fillRect(rand()*w, rand()*h, 1, 1); }
  const eg = g.createLinearGradient(0, 0, w, 0); eg.addColorStop(0, "rgba(70,45,22,.55)"); eg.addColorStop(.07, "rgba(70,45,22,0)"); eg.addColorStop(.93, "rgba(70,45,22,0)"); eg.addColorStop(1, "rgba(70,45,22,.55)");
  g.fillStyle = eg; g.fillRect(0, 0, w, h);
}, true);
const bermTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = "#77502e"; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 9000; i++) { g.fillStyle = ["#694526","#8a5e37","#5a3a1f","#9a6d44"][i%4]; g.fillRect(rand()*w, rand()*h, 2, 2); }
  for (let i = 0; i < 30; i++) { g.fillStyle = "rgba(80,120,50,.35)"; g.fillRect(rand()*w, rand()*h, 2, 6); }
}, true);

const nrm = a => [-Math.sin(a), Math.cos(a)];
// sub-sampled centre line so jump faces are smooth
const SUB = 4, TS = [];
for (let i = 0; i < N; i++) {
  const a = T[i], b = T[(i+1)%N];
  for (let k = 0; k < SUB; k++) {
    const f = k/SUB;
    TS.push({ x: a.x + (b.x-a.x)*f, y: a.y + (b.y-a.y)*f, a: a.a + angDiff(b.a, a.a)*f, s: Ls[i] + (Ls[i+1]-Ls[i])*f });
  }
}
TS.forEach(t => t.h = trackH(t.s));
function ribbon(edgeA, edgeB, mat, vScale, shadows) {
  const M = TS.length, pos = [], uv = [], idx = [];
  for (let i = 0; i <= M; i++) {
    const t = TS[i%M], L = i === M ? LEN : t.s;
    const a = edgeA(t), b = edgeB(t);
    pos.push(a[0]*S, a[1], a[2]*S, b[0]*S, b[1], b[2]*S); uv.push(0, L/vScale, 1, L/vScale);
    if (i < M) { const k = i*2; idx.push(k, k+2, k+1, k+1, k+2, k+3); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = !!shadows; scene.add(m); return m;
}
const edge = (t, d, h) => { const n = nrm(t.a); return [t.x + n[0]*d, h, t.y + n[1]*d]; };
const dirtMat = new THREE.MeshLambertMaterial({ map: dirtTex, side: THREE.DoubleSide });
ribbon(t => edge(t, TW/2, 0.06 + t.h), t => edge(t, -TW/2, 0.06 + t.h), dirtMat, 300, true);
const sideMat = new THREE.MeshLambertMaterial({ map: bermTex, side: THREE.DoubleSide });
for (const s of [1, -1]) ribbon(t => edge(t, s*TW/2, 0.06 + t.h), t => edge(t, s*(TW/2 + 3 + t.h*2.2), 0.02), sideMat, 90, true);   // jump side slopes
const bermMat = new THREE.MeshLambertMaterial({ map: bermTex, side: THREE.DoubleSide });
for (const s of [1, -1]) {
  ribbon(t => edge(t, s*(TW/2 + 3 + t.h*2.2), 0.04), t => edge(t, s*(TW/2 + 20 + t.h*2.2), 1.2), bermMat, 120, true);
  ribbon(t => edge(t, s*(TW/2 + 20 + t.h*2.2), 1.2), t => edge(t, s*(TW/2 + 40 + t.h*2.2), 0.02), bermMat, 120, true);
}
// start line + gate
{
  const s0 = T[0];
  const chk = canvasTex(256, 32, (g) => { for (let x = 0; x < 16; x++) for (let y = 0; y < 2; y++) { g.fillStyle = (x+y)%2 ? "#151515" : "#ececec"; g.fillRect(x*16, y*16, 16, 16); } });
  const line = new THREE.Mesh(new THREE.PlaneGeometry(TW*S, 2.4), new THREE.MeshLambertMaterial({ map: chk, transparent: true, opacity: .8 }));
  line.rotation.x = -Math.PI/2; line.rotation.z = -s0.a + Math.PI/2; line.position.set(s0.x*S, 0.09, s0.y*S); line.receiveShadow = true; scene.add(line);
  const gate = new THREE.Group();
  const postM = new THREE.MeshStandardMaterial({ color: 0x2b2d31, roughness: 0.6, metalness: 0.4 });
  for (const sd of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.9, 9, 0.9), postM); p.position.set(0, 4.5, sd*(TW*S/2 + 4.5)); p.castShadow = true; gate.add(p); }
  const paintBanner = (g) => {
    for (let x = 0; x < 32; x++) for (let y = 0; y < 4; y++) { g.fillStyle = (x+y)%2 ? "#151515" : "#f2f2f2"; g.fillRect(x*32, y*32, 32, 32); }
    g.fillStyle = "#ff6a1f"; g.fillRect(300, 14, 424, 100); g.strokeStyle = "#151515"; g.lineWidth = 8; g.strokeRect(300, 14, 424, 100);
    g.fillStyle = "#fff"; g.font = "78px 'Russo One', Impact, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("RC RUSH", 512, 68);
  };
  const ban = canvasTex(1024, 128, paintBanner);
  const banMat = new THREE.MeshLambertMaterial({ map: ban });
  const banner = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.6, TW*S + 10), [postM, postM, postM, postM, banMat, banMat]);
  banner.position.y = 8.2; banner.castShadow = true; gate.add(banner);
  gate.position.set(s0.x*S, 0, s0.y*S); gate.rotation.y = -s0.a; scene.add(gate);
  if (document.fonts) document.fonts.ready.then(() => { paintBanner(ban.image.getContext("2d")); ban.needsUpdate = true; });
}
// jump signs
{
  const signTex = (txt) => canvasTex(256, 128, (g) => { g.fillStyle = "#ffcc00"; g.fillRect(0, 0, 256, 128); g.strokeStyle = "#111"; g.lineWidth = 10; g.strokeRect(5, 5, 246, 118); g.fillStyle = "#111"; g.font = "bold 62px 'Russo One', Impact, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 128, 68); });
  const jumpTex = signTex("JUMP!"), bumpTex = signTex("BUMPS");
  const postMat = new THREE.MeshLambertMaterial({ color: 0x555555 });
  for (const f of FEAT) {
    const t = T[(f.i - 6 + N) % N];
    for (const sd of [1, -1]) {
      const p = edge(t, sd*(TW/2 + 52), 0);
      const sg = new THREE.Group();
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.4, 0.25), postMat); post.position.y = 1.7; sg.add(post);
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.6, 3.2), [postMat, postMat, postMat, postMat, new THREE.MeshLambertMaterial({ map: f.type === "ramp" ? jumpTex : bumpTex }), new THREE.MeshLambertMaterial({ map: f.type === "ramp" ? jumpTex : bumpTex })]);
      board.position.y = 3.6; sg.add(board);
      sg.traverse(o => o.castShadow = true);
      sg.position.set(p[0]*S, 0, p[2]*S); sg.rotation.y = -t.a + Math.PI/2; scene.add(sg);
    }
  }
}
// scenery: trees, tyre stacks, hay bales, fence
{
  const dummy = new THREE.Object3D();
  const trees = [];
  for (let k = 0; k < 700 && trees.length < (LOW ? 170 : 240); k++) {
    const x = -450 + rand()*(WORLD.w+900), y = -450 + rand()*(WORLD.h+900);
    if (nearest(x, y).d < TW/2 + 120 || Math.hypot(x - T[nearest(x, y).i].x, y - T[nearest(x, y).i].y) < TW/2 + 120) continue;
    trees.push([x, y, 0.8 + rand()*0.8, rand()]);
  }
  const trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.4, 0.65, 4, 7), new THREE.MeshLambertMaterial({ color: 0x5b3f26 }), trees.length);
  const leafGeo = new THREE.IcosahedronGeometry(3.4, 1);
  const leafA = new THREE.InstancedMesh(new THREE.ConeGeometry(3.6, 9.5, 9), new THREE.MeshLambertMaterial({ color: 0xffffff }), trees.length);
  const leafB = new THREE.InstancedMesh(new THREE.ConeGeometry(2.7, 6.5, 9), new THREE.MeshLambertMaterial({ color: 0xffffff }), trees.length);
  const bush = new THREE.InstancedMesh(leafGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), trees.length);
  const col = new THREE.Color();
  let nb = 0;
  trees.forEach(([x, y, s, kind], i) => {
    dummy.rotation.set(0, rand()*6, 0); dummy.scale.set(s, s, s);
    dummy.position.set(x*S, 2*s, y*S); dummy.updateMatrix(); trunk.setMatrixAt(i, dummy.matrix);
    const tint = col.setHSL(0.27 + rand()*0.06, 0.45 + rand()*0.2, 0.2 + rand()*0.08);
    if (kind < 0.62) {                 // pine
      dummy.position.y = 7.2*s; dummy.updateMatrix(); leafA.setMatrixAt(i, dummy.matrix); leafA.setColorAt(i, tint);
      dummy.position.y = 10.6*s; dummy.updateMatrix(); leafB.setMatrixAt(i, dummy.matrix); leafB.setColorAt(i, tint.clone().offsetHSL(0, 0, 0.04));
      dummy.scale.set(0, 0, 0); dummy.updateMatrix(); bush.setMatrixAt(i, dummy.matrix); bush.setColorAt(i, tint);
    } else {                           // round leafy tree
      dummy.position.y = 6.2*s; dummy.scale.set(s*1.1, s*0.95, s*1.1); dummy.updateMatrix(); bush.setMatrixAt(i, dummy.matrix); bush.setColorAt(i, tint.offsetHSL(-0.02, 0, 0.05)); nb++;
      dummy.scale.set(0, 0, 0); dummy.updateMatrix(); leafA.setMatrixAt(i, dummy.matrix); leafB.setMatrixAt(i, dummy.matrix); leafA.setColorAt(i, tint); leafB.setColorAt(i, tint);
    }
  });
  for (const m of [trunk, leafA, leafB, bush]) { m.castShadow = true; scene.add(m); }

  const tyres = [];
  for (let i = 0; i < N; i += 7) {
    const t = T[i], nx = T[(i+12)%N], turn = angDiff(nx.a, t.a);
    if (Math.abs(turn) < 0.3) continue;
    const side = turn > 0 ? -1 : 1, p = edge(t, side*(TW/2 + 54), 0);
    if (nearest(p[0], p[2]).d < TW/2 + 44) continue;
    tyres.push(p);
  }
  const tyreGeo = new THREE.TorusGeometry(0.9, 0.42, 8, 16); tyreGeo.rotateX(Math.PI/2);
  const tyre = new THREE.InstancedMesh(tyreGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), Math.max(1, tyres.length*3));
  tyres.forEach((p, i) => { for (let h = 0; h < 3; h++) { dummy.position.set(p[0]*S, 0.42 + h*0.8, p[2]*S); dummy.scale.set(1,1,1); dummy.rotation.set(0, rand(), 0); dummy.updateMatrix(); tyre.setMatrixAt(i*3+h, dummy.matrix); tyre.setColorAt(i*3+h, col.set(h === 1 ? (i%2 ? 0xc8261b : 0xdddddd) : 0x1a1a1a)); } });
  tyre.castShadow = true; scene.add(tyre);

  const baleTex = canvasTex(128, 64, (g) => { g.fillStyle = "#c9a24f"; g.fillRect(0, 0, 128, 64); for (let i = 0; i < 900; i++) { g.strokeStyle = ["#b38c3e","#dfbc6a","#a07a33"][i%3]; g.beginPath(); const x = rand()*128, y = rand()*64; g.moveTo(x, y); g.lineTo(x + rand()*10 - 5, y + rand()*4); g.stroke(); } g.fillStyle = "#6b5a3a"; g.fillRect(40, 0, 3, 64); g.fillRect(86, 0, 3, 64); });
  const bales = [];
  for (let i = 3; i < N; i += 16) {
    const t = T[i], nx = T[(i+12)%N];
    if (Math.abs(angDiff(nx.a, t.a)) > 0.2) continue;
    for (const sd of [1, -1]) { const p = edge(t, sd*(TW/2 + 50), 0); if (nearest(p[0], p[2]).d > TW/2 + 44) bales.push([p[0], p[2], t.a]); }
  }
  const bale = new THREE.InstancedMesh(new THREE.BoxGeometry(3.4, 1.6, 1.7), new THREE.MeshLambertMaterial({ map: baleTex }), Math.max(1, bales.length));
  bales.forEach(([x, y, a], i) => { dummy.position.set(x*S, 0.8, y*S); dummy.rotation.set(0, -a, 0); dummy.scale.set(1,1,1); dummy.updateMatrix(); bale.setMatrixAt(i, dummy.matrix); });
  bale.castShadow = true; scene.add(bale);

  const fence = [], step = 60;
  for (let x = step/2; x < WORLD.w; x += step) fence.push([x, 0, 0], [x, WORLD.h, 0]);
  for (let y = step/2; y < WORLD.h; y += step) fence.push([0, y, Math.PI/2], [WORLD.w, y, Math.PI/2]);
  const wood = new THREE.MeshLambertMaterial({ color: 0x7d5f3e });
  const rail = new THREE.InstancedMesh(new THREE.BoxGeometry(step*S, 0.3, 0.22), wood, fence.length*2);
  const postI = new THREE.InstancedMesh(new THREE.BoxGeometry(0.35, 2.4, 0.35), wood, fence.length);
  fence.forEach(([x, y, r], i) => {
    for (let h = 0; h < 2; h++) { dummy.position.set(x*S, 0.9 + h*0.9, y*S); dummy.rotation.set(0, r, 0); dummy.scale.set(1,1,1); dummy.updateMatrix(); rail.setMatrixAt(i*2+h, dummy.matrix); }
    dummy.position.set(x*S - (r ? 0 : step*S/2), 1.2, y*S - (r ? step*S/2 : 0)); dummy.updateMatrix(); postI.setMatrixAt(i, dummy.matrix);
  });
  scene.add(rail, postI);
}

// ---------- tyre tracks in the dirt ----------
const MARKS = LOW ? 500 : 1100;
const markGeo = new THREE.PlaneGeometry(0.9, 0.5); markGeo.rotateX(-Math.PI/2);
const marks = new THREE.InstancedMesh(markGeo, new THREE.MeshBasicMaterial({ color: 0x3a2412, transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), MARKS);
marks.frustumCulled = false;
{ const d = new THREE.Object3D(); d.scale.set(0, 0, 0); d.updateMatrix(); for (let i = 0; i < MARKS; i++) marks.setMatrixAt(i, d.matrix); }
scene.add(marks);
let markI = 0; const markD = new THREE.Object3D();
function addMark(x, y, h, a) {
  markD.position.set(x*S, h + 0.08, y*S); markD.rotation.set(0, -a, 0); markD.scale.set(1, 1, 1); markD.updateMatrix();
  marks.setMatrixAt(markI++ % MARKS, markD.matrix); marks.instanceMatrix.needsUpdate = true;
}
function trackMarks(c, x, y, a, h, onDirt) {
  if (!onDirt) return;
  const d = Math.hypot(x - (c.mx ?? x), y - (c.my ?? y));
  if (c.mx == null || d > 60) { c.mx = x; c.my = y; return; }
  if (d < 7) return;
  c.mx = x; c.my = y;
  const fx = Math.cos(a), fy = Math.sin(a);
  for (const sd of [-1, 1]) addMark(x - fx*14 - fy*11*sd, y - fy*14 + fx*11*sd, h, a);
}

// ---------- cars ----------
const blobTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, "rgba(0,0,0,.5)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const tyreMat = new THREE.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.95 });
const rimMat = new THREE.MeshStandardMaterial({ color: 0xd9d9d9, roughness: 0.35, metalness: 0.6 });
const darkMat = new THREE.MeshStandardMaterial({ color: 0x1f2124, roughness: 0.7, metalness: 0.2 });
const alloyMat = new THREE.MeshStandardMaterial({ color: 0x9aa3ad, roughness: 0.3, metalness: 0.8 });
const shockMat = new THREE.MeshStandardMaterial({ color: 0xd4a017, roughness: 0.3, metalness: 0.7 });
const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f1820, roughness: 0.1, metalness: 0.3 });
const WR = 0.78;
const tyreGeoW = new THREE.CylinderGeometry(WR, WR, 0.66, 18); tyreGeoW.rotateX(Math.PI/2);
const rimGeoW = new THREE.CylinderGeometry(0.46, 0.46, 0.7, 12); rimGeoW.rotateX(Math.PI/2);
const knobGeo = new THREE.BoxGeometry(0.17, 0.12, 0.2);
const spokeGeo = new THREE.BoxGeometry(0.08, 0.42, 0.06);
const shellShape = (() => {
  const s = new THREE.Shape();
  s.moveTo(-2.05, 0.05); s.lineTo(2.0, 0.05); s.lineTo(2.2, 0.32); s.lineTo(1.45, 0.52); s.lineTo(0.62, 0.6);
  s.lineTo(0.12, 1.12); s.lineTo(-0.88, 1.14); s.lineTo(-1.45, 0.72); s.lineTo(-2.1, 0.62); s.lineTo(-2.05, 0.05);
  return s;
})();
const shellGeo = new THREE.ExtrudeGeometry(shellShape, { depth: 1.62, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2, curveSegments: 4 });
shellGeo.translate(0, 0, -0.81);
const winShape = (() => { const s = new THREE.Shape(); s.moveTo(0.52, 0.66); s.lineTo(0.13, 1.06); s.lineTo(-0.84, 1.07); s.lineTo(-1.34, 0.72); s.lineTo(0.52, 0.66); return s; })();
const winGeo = new THREE.ExtrudeGeometry(winShape, { depth: 1.84, bevelEnabled: false }); winGeo.translate(0, 0, -0.92);

function makeCar(color, label) {
  const g = new THREE.Group(); g.rotation.order = "YZX";
  const paint = new THREE.MeshStandardMaterial({ color: new THREE.Color(color), roughness: 0.32, metalness: 0.15 });
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 3.4), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI/2; scene.add(blob);
  const body = new THREE.Group(); g.add(body);
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.22, 1.3), darkMat); chassis.position.y = 0.62; body.add(chassis);
  const shell = new THREE.Mesh(shellGeo, paint); shell.position.y = 0.82; body.add(shell);
  const win = new THREE.Mesh(winGeo, glassMat); win.position.y = 0.82; body.add(win);
  const rearW = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.03, 1.45), glassMat); rearW.position.set(-1.2 - 0.6*0.035, 0.82 + 0.93 + 0.8*0.035, 0); rearW.rotation.z = 0.6435; body.add(rearW);
  const frontW = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.03, 1.45), glassMat); frontW.position.set(0.37 + 0.73*0.04, 0.82 + 0.86 + 0.69*0.04, 0); frontW.rotation.z = -0.814; body.add(frontW);
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  for (const sd of [-1, 1]) { const st = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.14, 0.02), stripeMat); st.position.set(0, 1.12, sd*0.905); body.add(st); }
  const numTex = canvasTex(128, 128, (c) => { c.fillStyle = "#fff"; c.beginPath(); c.arc(64, 64, 58, 0, 7); c.fill(); c.fillStyle = "#111"; c.font = "bold 80px 'Russo One', Impact, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(String(1 + Math.floor(Math.random()*99)), 64, 70); });
  const numMat = new THREE.MeshStandardMaterial({ map: numTex, transparent: true, roughness: 0.4 });
  for (const sd of [-1, 1]) { const nplate = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.55), numMat); nplate.position.set(-0.45, 1.42, sd*0.91); if (sd < 0) nplate.rotation.y = Math.PI; body.add(nplate); }
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.25, 1.5), darkMat); bumper.position.set(2.25, 0.62, 0); body.add(bumper);
  const rbumper = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.22, 1.4), darkMat); rbumper.position.set(-2.2, 0.66, 0); body.add(rbumper);
  for (const sd of [-0.62, 0.62]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.6, 0.1), darkMat); st.position.set(-1.75, 1.75, sd); body.add(st); }
  const wing = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.07, 2.1), darkMat); wing.position.set(-1.8, 2.06, 0); wing.rotation.z = 0.12; body.add(wing);
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.8, 4), darkMat); ant.position.set(-1.0, 2.2, 0.55); ant.rotation.z = 0.2; body.add(ant);
  const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 4), paint); antTip.position.set(-1.18, 3.08, 0.55); body.add(antTip);
  const lightMat = new THREE.MeshBasicMaterial({ color: 0xfff3c2 });
  for (const sd of [-0.5, 0.5]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.28), lightMat); l.position.set(2.24, 1.08, sd); body.add(l); }
  body.traverse(o => { if (o.isMesh) o.castShadow = true; });
  const wheels = [];
  for (const [x, z, front] of [[1.45, 1.08, 1], [1.45, -1.08, 1], [-1.4, 1.12, 0], [-1.4, -1.12, 0]]) {
    const pivot = new THREE.Group(); pivot.position.set(x, WR, z);
    const w = new THREE.Group();
    w.add(new THREE.Mesh(tyreGeoW, tyreMat)); w.add(new THREE.Mesh(rimGeoW, rimMat));
    for (let k = 0; k < 14; k++) { const kn = new THREE.Mesh(knobGeo, tyreMat); const an = k/14*Math.PI*2; kn.position.set(Math.cos(an)*WR, Math.sin(an)*WR, (k%2 ? 0.17 : -0.17)); kn.rotation.z = an; w.add(kn); }
    const face = z > 0 ? 0.36 : -0.36;
    for (let k = 0; k < 5; k++) { const sp = new THREE.Mesh(spokeGeo, alloyMat); const an = k/5*Math.PI*2; sp.position.set(Math.cos(an)*0.2, Math.sin(an)*0.2, face); sp.rotation.z = an + Math.PI/2; w.add(sp); }
    w.traverse(o => { if (o.isMesh) o.castShadow = true; });
    pivot.add(w); g.add(pivot);
    const shock = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 6), shockMat); shock.castShadow = true; g.add(shock);
    wheels.push({ pivot, w, front, x, z, shock });
  }
  if (label) {
    const lt = canvasTex(256, 64, (c, W2) => {
      c.font = "34px 'Russo One', sans-serif"; const tw = Math.min(240, c.measureText(label).width + 26);
      c.fillStyle = "rgba(20,22,28,.78)"; c.fillRect((W2-tw)/2, 6, tw, 50);
      c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(label, W2/2, 33);
    });
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: lt, depthTest: false, transparent: true, fog: false })); sp.scale.set(6, 1.5, 1); sp.position.y = 4.4; sp.renderOrder = 10; g.add(sp);
  }
  scene.add(g);
  return { g, body, blob, wheels, spin: 0, sus: 0, susV: 0, pitchA: 0, roll: 0, lastZ: null, lastVz: 0, lastAir: false, lastSpeed: 0, dispose() { scene.remove(g); scene.remove(blob); } };
}
const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3();
// x,y in world px; z = height (units); pitch = slope angle; air = airborne
function poseCar(m, x, y, z, a, pitch, steer, speed, air, gh, dt) {
  if (m.lastZ == null) m.lastZ = z;
  const vz = dt > 0 ? (z - m.lastZ)/dt : 0; m.lastZ = z;
  if (m.lastAir && !air) m.susV -= Math.min(5, Math.max(0, -m.lastVz)*0.28);        // landing squish
  m.lastAir = air; m.lastVz = vz;
  const susRest = air ? 0.22 : 0;                                                     // suspension droops in the air
  m.susV += (-(m.sus - susRest)*170 - m.susV*11)*dt; m.sus += m.susV*dt;
  m.sus = Math.max(-0.38, Math.min(0.3, m.sus));
  const acc = dt > 0 ? (speed - m.lastSpeed)/dt : 0; m.lastSpeed = speed;
  m.pitchA += (Math.max(-0.07, Math.min(0.07, acc*0.00013)) - m.pitchA)*Math.min(1, dt*6);   // weight transfer
  const sp = Math.min(1, Math.abs(speed)/400);
  m.roll += ((air ? 0 : -steer*sp*0.09) - m.roll)*Math.min(1, dt*7);
  m.g.position.set(x*S, z, y*S);
  m.g.rotation.set(0, -a, pitch);
  m.body.position.y = m.sus + Math.sin(performance.now()*0.035 + x)*0.025*sp*(air ? 0 : 1);
  m.body.rotation.set(m.roll, 0, m.pitchA);
  m.spin -= (air ? speed*0.6 : speed)*S/WR*dt;
  for (const w of m.wheels) {
    w.w.rotation.z = m.spin; w.pivot.rotation.y = w.front ? -steer*0.48 : 0;
    w.pivot.position.y = WR;
    // shock absorber from chassis to hub
    tmpV.set(w.x*0.86, WR + 0.95 + m.sus, w.z*0.55); tmpV2.set(w.x, WR, w.z*0.82);
    w.shock.position.copy(tmpV).add(tmpV2).multiplyScalar(0.5);
    const len = tmpV.distanceTo(tmpV2); w.shock.scale.set(1, len, 1);
    w.shock.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, tmpV.sub(tmpV2).normalize());
  }
  // soft contact shadow on the ground, fades with height
  const hgt = Math.max(0, z - gh);
  m.blob.position.set(x*S, gh + 0.1, y*S); m.blob.rotation.z = -a;
  m.blob.material.opacity = Math.max(0, 0.9 - hgt*0.25); m.blob.scale.setScalar(1 + hgt*0.12);
}

// ---------- dust ----------
const dustTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.5, "rgba(255,255,255,.5)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const dust = []; let dustI = 0;
for (let i = 0; i < (LOW ? 120 : 220); i++) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dustTex, color: 0xb38a5f, transparent: true, depthWrite: false, opacity: 0 }));
  sp.visible = false; scene.add(sp); dust.push({ sp, life: 0, max: 1, vx: 0, vy: 0, vz: 0, big: 1 });
}
function puff(x, y, h, vx, vy, big) {
  const d = dust[dustI++ % dust.length];
  d.life = 0; d.max = 0.8 + Math.random()*0.9; d.big = big;
  d.sp.position.set(x*S + (Math.random()-.5)*0.6, h + 0.4, y*S + (Math.random()-.5)*0.6);
  d.vx = -vx*S*0.12 + (Math.random()-.5)*2.5; d.vz = -vy*S*0.12 + (Math.random()-.5)*2.5; d.vy = 0.8 + Math.random()*1.6;
  d.sp.material.rotation = Math.random()*6;
  d.sp.visible = true;
}
function updateDust(dt) {
  for (const d of dust) {
    if (!d.sp.visible) continue;
    d.life += dt; if (d.life >= d.max) { d.sp.visible = false; continue; }
    const k = d.life/d.max;
    d.sp.position.x += d.vx*dt; d.sp.position.y += d.vy*dt; d.sp.position.z += d.vz*dt; d.vx *= 0.95; d.vz *= 0.95; d.vy *= 0.97;
    const s = (1.2 + k*5)*d.big; d.sp.scale.set(s, s, s); d.sp.material.opacity = 0.5*(1-k)*(1-k);
  }
}
function carDust(x, y, h, a, vx, vy, lat, onDirt, drifting) {
  const sp = Math.hypot(vx, vy); if (sp < 90 || !onDirt) return;
  const chance = Math.min(1, (sp - 90)/350)*0.65 + (Math.abs(lat) > 90 || drifting ? 0.6 : 0);
  if (Math.random() > chance*(LOW ? 0.6 : 1)) return;
  const fx = Math.cos(a), fy = Math.sin(a), side = Math.random() < .5 ? -1 : 1;
  puff(x - fx*15 - fy*11*side, y - fy*15 + fx*11*side, h, vx, vy, drifting || Math.abs(lat) > 120 ? 1.5 : 1);
}
function landingDust(x, y, h, vx, vy, n) { for (let i = 0; i < n; i++) puff(x + (Math.random()-.5)*40, y + (Math.random()-.5)*40, h, vx*0.3, vy*0.3, 1.8); }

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

// ---------- input ----------
const key = { up:false, down:false, left:false, right:false, drift:false };
const KMAP = { ArrowUp:"up", KeyW:"up", ArrowDown:"down", KeyS:"down", ArrowLeft:"left", KeyA:"left", ArrowRight:"right", KeyD:"right", Space:"drift", ShiftLeft:"drift" };
addEventListener("keydown", e => { if (document.activeElement && document.activeElement.tagName === "INPUT") return; const k = KMAP[e.code]; if (k) { key[k] = true; e.preventDefault(); } initAudio(); });
addEventListener("keyup", e => { const k = KMAP[e.code]; if (k) key[k] = false; });
addEventListener("blur", () => { for (const k in key) key[k] = false; });
[["tL","left"],["tR","right"],["tG","up"],["tB","down"],["tD","drift"]].forEach(([id, k]) => {
  const el = $(id);
  const on = e => { e.preventDefault(); key[k] = true; el.classList.add("on"); initAudio(); };
  const offf = e => { e.preventDefault(); key[k] = false; el.classList.remove("on"); };
  el.addEventListener("pointerdown", on); el.addEventListener("pointerup", offf); el.addEventListener("pointercancel", offf); el.addEventListener("pointerleave", offf);
});

// ---------- sound: electric motor whine + gravel ----------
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

// ---------- player / physics ----------
const myId = Math.random().toString(36).slice(2, 10);
const me = { id: myId, name: "", color: COLORS[0], x:0, y:0, z:0, vz:0, a:0, vx:0, vy:0, steer:0, idx:-1, nextCp:1, laps:0, off:false, finished:false, time:0, speed:0, lat:0, air:false, airT:0, gh:0, lastGh:0, pitch:0 };
const others = new Map();
let myMesh = null;
const carMeshes = new Map();

function gridSpot(slot) {
  const row = Math.floor(slot/2), col = slot%2;
  const i = (N - 7 - row*5 + N) % N, t = T[i], o = (col ? 1 : -1) * 42;
  return { x: t.x - Math.sin(t.a)*o, y: t.y + Math.cos(t.a)*o, a: t.a, i };
}
function placeCar(slot) {
  const g = gridSpot(slot);
  Object.assign(me, { x:g.x, y:g.y, z:0, vz:0, a:g.a, vx:0, vy:0, steer:0, idx:g.i, nextCp:1, laps:0, finished:false, time:0, air:false, airT:0, gh:0, lastGh:0, pitch:0 });
}

// loose dirt: modest grip, weight shifts, real airborne physics
const PH = { accel:560, brake:1050, rev:300, maxF:540, maxR:180, grassMax:210, turn:3.0, grip:6.2, driftGrip:1.7 };
let shake = 0;
function physics(c, inp, dt, locked) {
  let fx = Math.cos(c.a), fy = Math.sin(c.a);
  let fwd = c.vx*fx + c.vy*fy, lat = -c.vx*fy + c.vy*fx;
  const n = nearest(c.x, c.y, c.idx); c.idx = n.i;
  c.off = n.d > TW/2 - 6;
  const air = c.air;
  if (!locked && !air) {
    if (inp.up) fwd += PH.accel*(1 - Math.max(0, fwd)/(PH.maxF*1.25))*dt*1.25;   // torque fades near top speed
    if (inp.down) fwd -= (fwd > 15 ? PH.brake : PH.rev)*dt;
  }
  if (!air && (locked || (!inp.up && !inp.down))) fwd *= Math.exp(-1.0*dt);
  if (air) fwd *= Math.exp(-0.05*dt);
  const max = c.off ? PH.grassMax : PH.maxF;
  if (!air && fwd > max) fwd += (max - fwd)*Math.min(1, dt*(c.off ? 3.5 : 2));
  if (fwd < -PH.maxR && !air) fwd = -PH.maxR;
  const drifting = inp.drift && !locked && !air && Math.abs(fwd) > 120;
  if (!air) lat *= Math.exp(-(drifting ? PH.driftGrip : (c.off ? 4.5 : PH.grip))*dt);
  const s = locked ? 0 : (inp.left ? -1 : 0) + (inp.right ? 1 : 0);
  const maxSteer = 1 - Math.min(0.35, Math.abs(fwd)/PH.maxF*0.35);                // less lock at speed
  c.steer += (s*maxSteer - c.steer)*Math.min(1, dt*10);
  const sp = Math.min(1, Math.abs(fwd)/220);
  c.a += c.steer*PH.turn*(drifting ? 1.4 : 1)*sp*dt*Math.sign(fwd || 1)*(air ? 0.25 : 1);
  fx = Math.cos(c.a); fy = Math.sin(c.a);
  c.vx = fwd*fx - lat*fy; c.vy = fwd*fy + lat*fx;
  c.x += c.vx*dt; c.y += c.vy*dt;
  if (c.x < 25) { c.x = 25; c.vx = Math.abs(c.vx)*.3; } if (c.x > WORLD.w-25) { c.x = WORLD.w-25; c.vx = -Math.abs(c.vx)*.3; }
  if (c.y < 25) { c.y = 25; c.vy = Math.abs(c.vy)*.3; } if (c.y > WORLD.h-25) { c.y = WORLD.h-25; c.vy = -Math.abs(c.vy)*.3; }
  // vertical: the ground pushes you up ramps; past the lip you fly
  const n2 = nearest(c.x, c.y, c.idx);
  const gh = groundAt(c.x, c.y, n2.i, n2.d);
  const gvel = dt > 0 ? (gh - c.lastGh)/dt : 0; c.lastGh = gh; c.gh = gh;
  c.vz -= G*dt; c.z += c.vz*dt;
  if (c.z <= gh) {
    if (c.air) landed(c, gvel - c.vz);
    c.z = gh; c.vz = Math.max(gvel, -2); c.air = false;
    // slope pitch from the track shape
    const sNow = sOf(c.x, c.y, n2.i);
    const slope = n2.d <= TW/2 ? (trackH(sNow + 6) - trackH(sNow - 6))/(12*S) : 0;
    const dir = Math.cos(angDiff(c.a, T[n2.i].a));
    c.pitch += (Math.atan(slope*dir) - c.pitch)*Math.min(1, dt*14);
  } else if (c.z > gh + 0.06) {
    if (!c.air) c.airT = 0;
    c.air = true; c.airT += dt;
    const fwdU = (c.vx*fx + c.vy*fy)*S;
    c.pitch += (Math.atan2(c.vz, Math.max(8, Math.abs(fwdU)))*0.75 - c.pitch)*Math.min(1, dt*2.2);
  }
  c.speed = fwd; c.lat = lat; c.drifting = drifting;
}
function landed(c, impact) {
  if (c !== me) return;
  if (impact > 6) { thud(impact); landingDust(c.x, c.y, c.gh, c.vx, c.vy, Math.min(10, Math.round(impact/2))); shake = Math.min(0.6, impact*0.03); }
  if (impact > 16) { c.vx *= 0.9; c.vy *= 0.9; }          // hard landings cost a little speed
  if (c.airT > 0.75 && (state === "race" || state === "free")) flash(c.airT > 1.1 ? "HUGE AIR!" : "BIG AIR!", 800);
}
function collideOthers() {
  for (const o of others.values()) {
    if (o.dx == null) continue;
    if (Math.abs((o.dz || 0) - me.z) > 1.6) continue;      // one of you is in the air
    const dx = me.x - o.dx, dy = me.y - o.dy, d = Math.hypot(dx, dy);
    if (d > 0.01 && d < 38) {
      const nx = dx/d, ny = dy/d, push = (38 - d);
      me.x += nx*push*0.6; me.y += ny*push*0.6;
      const rel = (me.vx - (o.vx||0))*nx + (me.vy - (o.vy||0))*ny;
      if (rel < 0) { me.vx -= rel*nx*1.2; me.vy -= rel*ny*1.2; }
    }
  }
}
function lapLogic() {
  if (state !== "race" || me.finished) return;
  const target = Math.floor(me.nextCp*N/4);
  if (me.nextCp <= 3) {
    const diff = Math.abs(me.idx - target);
    if (Math.min(diff, N - diff) < 25) me.nextCp++;
  } else if (me.idx < 25) {
    me.laps++; me.nextCp = 1;
    const now = performance.now(), lapT = (now - lapStart)/1000; lapStart = now;
    if (!best || lapT < best) { best = lapT; localStorage.setItem("rc_best_jumps", String(best)); flash("BEST LAP!", 900); }
    if (me.laps >= LAPS) finishRace(); else { beep(880, .12); if (me.laps === LAPS-1) flash("FINAL LAP", 1000); }
  }
}
function progressScore(laps, idx, nextCp) {
  let p = idx; if (nextCp === 1 && idx > N*0.75) p = idx - N;
  return laps*N + p;
}

// ---------- camera / render ----------
let camH = 0, camInit = false, camY = 5;
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), camWant = new THREE.Vector3();
function render(dt) {
  if (!myMesh) myMesh = makeCar(me.color, null);
  poseCar(myMesh, me.x, me.y, me.z, me.a, me.pitch, me.steer, me.speed || 0, me.air, me.gh, dt);
  for (const [id, o] of others) {
    if (o.dx == null) continue;
    let m = carMeshes.get(id);
    if (!m || m.color !== o.color || m.name !== o.name) { if (m) m.dispose(); m = makeCar(o.color, o.name); m.color = o.color; m.name = o.name; carMeshes.set(id, m); }
    const n = nearest(o.dx, o.dy, o.idx ?? -1); o.idx = n.i;
    const gh = groundAt(o.dx, o.dy, n.i, n.d);
    const z = Math.max(gh, o.dz || 0), air = z > gh + 0.12;
    const spd = (o.vx||0)*Math.cos(o.da) + (o.vy||0)*Math.sin(o.da);
    const sNow = sOf(o.dx, o.dy, n.i), slope = n.d <= TW/2 ? (trackH(sNow + 6) - trackH(sNow - 6))/(12*S) : 0;
    o.pitchV = (o.pitchV || 0) + ((air ? (o.dp || 0) : Math.atan(slope*Math.cos(angDiff(o.da, T[n.i].a)))) - (o.pitchV || 0))*Math.min(1, dt*8);
    poseCar(m, o.dx, o.dy, z, o.da, o.pitchV, o.steer || 0, spd, air, gh, dt);
    if (!air) { carDust(o.dx, o.dy, gh, o.da, o.vx||0, o.vy||0, 0, n.d <= TW/2, false); trackMarks(o, o.dx, o.dy, o.da, gh, n.d <= TW/2); }
  }
  for (const [id, m] of carMeshes) if (!others.has(id)) { m.dispose(); carMeshes.delete(id); }
  if (state !== "menu" && !me.air) { carDust(me.x, me.y, me.gh, me.a, me.vx, me.vy, me.lat, !me.off, me.drifting); trackMarks(me, me.x, me.y, me.a, me.gh, !me.off && Math.hypot(me.vx, me.vy) > 30); }
  updateDust(dt);
  // chase camera
  if (!camInit) { camH = me.a; camInit = true; }
  camH += angDiff(me.a, camH)*Math.min(1, dt*3.0);
  const sp = Math.min(1, Math.hypot(me.vx, me.vy)/540);
  const dist = 10.5 + sp*3, high = 4.4 + sp*1.0;
  const tx = me.x*S, tz = me.y*S, ch = Math.cos(camH), sh = Math.sin(camH);
  camY += ((me.air ? Math.max(me.gh, me.z*0.6) : me.z) + high - camY)*Math.min(1, dt*(me.air ? 2.5 : 6));
  camWant.set(tx - ch*dist, camY, tz - sh*dist);
  if (camPos.lengthSq() === 0) camPos.copy(camWant);
  camPos.lerp(camWant, Math.min(1, dt*7));
  camera.position.copy(camPos);
  if (shake > 0) { camera.position.x += (Math.random()-.5)*shake; camera.position.y += (Math.random()-.5)*shake; shake = Math.max(0, shake - dt*1.8); }
  camLook.set(tx + ch*5, me.z + 1.4, tz + sh*5);
  camera.lookAt(camLook);
  const wantFov = (W < H ? 76 : 60) + sp*7;
  if (Math.abs(camera.fov - wantFov) > 0.05) { camera.fov += (wantFov - camera.fov)*Math.min(1, dt*3); camera.updateProjectionMatrix(); }
  // the sun's shadow box follows the player
  sunL.target.position.set(tx, 0, tz); sunL.position.copy(SUN_DIR).multiplyScalar(140).add(sunL.target.position);
  scene.userData.sky.position.copy(camera.position);
  renderer.render(scene, camera);
  drawMinimap();
}

// ---------- HUD ----------
const fmt = t => { if (t == null || !isFinite(t)) return "–"; const m = Math.floor(t/60), s = t - m*60; return m + ":" + (s < 10 ? "0" : "") + s.toFixed(1); };
let best = parseFloat(localStorage.getItem("rc_best_jumps")) || 0;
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

function startCountdown(ids) {
  raceIds = ids.slice(); const slot = Math.max(0, raceIds.indexOf(myId));
  for (const id of raceIds) { const o = others.get(id); if (o) { o.fin = false; o.time = 0; o.prog = -1e9; } }
  placeCar(slot); camH = me.a; camPos.set(0, 0, 0);
  show("results", false); show("lobby", false); show("lobbyBar", false);
  state = "countdown"; goAt = performance.now() + 3200; lastCount = -1; setPlayingUI(true);
}
function finishRace() {
  me.finished = true; me.time = (performance.now() - raceStart)/1000;
  beep(660, .15); setTimeout(() => beep(990, .3), 160);
  flash("FINISH!", 1300);
  send("fin", { time: me.time });
  setTimeout(showResults, 1200);
}
function showResults() {
  if (!me.finished) return;
  const r = racers(), medals = ["🥇","🥈","🥉"];
  const pos = r.findIndex(p => p.id === myId);
  $("rTitle").textContent = solo ? "Finished in " + fmt(me.time) : pos === 0 ? "You win! 🏆" : "You came " + (["1st","2nd","3rd"][pos] || (pos+1) + "th");
  $("rTable").innerHTML = r.map((p, i) => `<tr><td>${medals[i] || (i+1)}</td><td><span class="dot" style="display:inline-block;vertical-align:middle;background:${p.color}"></span> ${esc(p.name)}${p.id === myId ? " (you)" : ""}</td><td>${p.fin ? fmt(p.time) : "racing…"}</td></tr>`).join("");
  const btns = $("rBtns"); btns.innerHTML = "";
  if (solo || isHost()) { const b = document.createElement("button"); b.className = "hot"; b.textContent = "Race again"; b.onclick = () => hostStart(); btns.appendChild(b); }
  const d = document.createElement("button"); d.className = "plain"; d.textContent = "Drive around"; d.onclick = () => { show("results", false); toFree(); }; btns.appendChild(d);
  $("rHint").textContent = solo ? "Best lap: " + fmt(best) : isHost() ? "You're the host: press Race again when everyone's ready." : "Waiting for the host to start the next race.";
  show("results", true);
}
function toFree() { state = "free"; raceIds = []; setPlayingUI(true); show("hud", false); show("lobbyBar", !solo); updateLobby(); }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[c]));

// ---------- multiplayer (Supabase Realtime) ----------
const ALPH = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const newCode = () => Array.from({ length: 4 }, () => ALPH[(Math.random()*ALPH.length)|0]).join("");
function isHost() { if (solo) return true; return members.length ? members[0].id === myId : true; }
function send(event, payload) { if (channel && !solo) channel.send({ type: "broadcast", event, payload: { id: myId, ...payload } }); }

async function joinRoom(code) {
  if (!window.supabase) throw new Error("Couldn't load the online part. Check your internet and refresh.");
  sb = sb || window.supabase.createClient(SB_URL, SB_KEY, { realtime: { params: { eventsPerSecond: 30 } }, auth: { persistSession: false } });
  roomCode = code; joinedAt = Date.now();
  channel = sb.channel("rcrush-" + code, { config: { broadcast: { self: false }, presence: { key: myId } } });
  channel.on("presence", { event: "sync" }, onPresence);
  channel.on("broadcast", { event: "st" }, ({ payload: p }) => {
    let o = others.get(p.id); if (!o) { o = { name: p.n, color: p.c }; others.set(p.id, o); }
    Object.assign(o, { name: p.n, color: p.c, x: p.x, y: p.y, z: p.z || 0, vz: p.vz || 0, p: p.p || 0, a: p.a, vx: p.vx, vy: p.vy, steer: p.s, prog: p.pr, laps: p.l, t: performance.now() });
    if (o.dx == null) { o.dx = p.x; o.dy = p.y; o.da = p.a; o.dz = o.z; o.dp = o.p; }
  });
  channel.on("broadcast", { event: "start" }, ({ payload: p }) => startCountdown(p.ids));
  channel.on("broadcast", { event: "fin" }, ({ payload: p }) => { const o = others.get(p.id); if (o) { o.fin = true; o.time = p.time; } if (me.finished) showResults(); });
  await new Promise((resolve, reject) => {
    const to = setTimeout(() => reject(new Error("Couldn't connect. Try again.")), 10000);
    channel.subscribe(async status => {
      if (status === "SUBSCRIBED") { clearTimeout(to); await channel.track({ id: myId, name: me.name, color: me.color, joinedAt }); resolve(); }
      else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") { clearTimeout(to); reject(new Error("Couldn't connect. Try again.")); }
    });
  });
}
function onPresence() {
  const st = channel.presenceState(); const list = [];
  for (const k in st) { const m = st[k][0]; if (m) list.push(m); }
  list.sort((a, b) => a.joinedAt - b.joinedAt || (a.id < b.id ? -1 : 1));
  members = list;
  const ids = new Set(list.map(m => m.id));
  for (const id of [...others.keys()]) if (!ids.has(id)) others.delete(id);
  for (const m of list) if (m.id !== myId && !others.has(m.id)) others.set(m.id, { name: m.name, color: m.color });
  updateLobby();
  if (me.finished) showResults();
}
function updateLobby() {
  $("lCode").textContent = roomCode;
  $("lPlayers").innerHTML = members.map((m, i) => `<li><span class="dot" style="background:${m.color}"></span>${esc(m.name)}${m.id === myId ? " (you)" : ""}${i === 0 ? '<span class="tag">HOST</span>' : ""}</li>`).join("");
  $("lbText").textContent = "Room " + roomCode + " · " + members.length + " player" + (members.length === 1 ? "" : "s");
  $("lbStart").style.display = isHost() ? "" : "none";
  if (!isHost()) $("lbText").textContent += " · waiting for host";
}
function hostStart() {
  const ids = solo ? [myId] : members.slice(0, MAX_PLAYERS).map(m => m.id);
  send("start", { ids }); startCountdown(ids);
}
$("lbStart").onclick = hostStart;

let lastSend = 0;
function netTick(now) {
  if (!channel || solo || now - lastSend < 66) return; lastSend = now;
  send("st", { n: me.name, c: me.color, x: Math.round(me.x), y: Math.round(me.y), z: +me.z.toFixed(2), vz: +me.vz.toFixed(1), p: +me.pitch.toFixed(2), a: +me.a.toFixed(3), vx: Math.round(me.vx), vy: Math.round(me.vy), s: +me.steer.toFixed(2), l: me.laps, pr: progressScore(me.laps, me.idx, me.nextCp) });
}
function smoothOthers(dt, now) {
  for (const o of others.values()) {
    if (o.x == null) continue;
    const age = Math.min(0.3, (now - o.t)/1000), tx = o.x + o.vx*age, ty = o.y + o.vy*age, k = Math.min(1, dt*12);
    if (Math.hypot(tx - o.dx, ty - o.dy) > 300) { o.dx = tx; o.dy = ty; }
    o.dx += (tx - o.dx)*k; o.dy += (ty - o.dy)*k;
    o.da += angDiff(o.a, o.da)*k;
    const tz = Math.max(0, o.z + o.vz*age - 0.5*G*age*age*(o.z > 0.2 ? 1 : 0));
    o.dz += (tz - o.dz)*k; o.dp += (o.p - o.dp)*k;
  }
}

// ---------- menu wiring ----------
const sw = $("swatches");
me.color = localStorage.getItem("rc_color") || COLORS[(Math.random()*COLORS.length)|0];
if (!COLORS.includes(me.color)) me.color = COLORS[0];
function recolorMine() { if (myMesh) { myMesh.dispose(); myMesh = null; } }
COLORS.forEach(c => { const d = document.createElement("div"); d.className = "sw" + (c === me.color ? " on" : ""); d.style.background = c; d.onclick = () => { me.color = c; localStorage.setItem("rc_color", c); [...sw.children].forEach(x => x.classList.toggle("on", x === d)); recolorMine(); }; sw.appendChild(d); });
$("name").value = localStorage.getItem("rc_name") || "";
const qp = new URLSearchParams(location.search).get("room");
if (qp) $("joinCode").value = qp.toUpperCase().slice(0, 4);
function readName() {
  const n = $("name").value.trim().slice(0, 12);
  if (!n) { $("menuErr").textContent = "Type your name first."; $("name").focus(); return null; }
  localStorage.setItem("rc_name", n); me.name = n; $("menuErr").textContent = ""; return n;
}
async function goOnline(code) {
  if (!readName()) return;
  const btns = [$("bCreate"), $("bJoin"), $("bSolo")]; btns.forEach(b => b.disabled = true);
  $("menuErr").textContent = "Connecting…";
  try {
    solo = false; await joinRoom(code);
    $("menuErr").textContent = "";
    history.replaceState(null, "", "?room=" + code);
    placeCar(Math.max(0, members.findIndex(m => m.id === myId)) % MAX_PLAYERS); camH = me.a; camPos.set(0, 0, 0);
    show("menu", false); show("lobby", true); state = "free"; updateLobby();
  } catch (e) {
    $("menuErr").textContent = e.message; if (channel) { sb.removeChannel(channel); channel = null; }
  } finally { btns.forEach(b => b.disabled = false); }
}
$("bCreate").onclick = () => { initAudio(); goOnline(newCode()); };
$("bJoin").onclick = () => {
  initAudio(); const c = $("joinCode").value.trim().toUpperCase();
  if (!/^[A-Z]{4}$/.test(c)) { $("menuErr").textContent = "Room codes are 4 letters."; return; }
  goOnline(c);
};
$("joinCode").addEventListener("keydown", e => { if (e.key === "Enter") $("bJoin").click(); });
$("bSolo").onclick = () => { if (!readName()) return; initAudio(); solo = true; show("menu", false); hostStart(); };
$("bDrive").onclick = () => { show("lobby", false); toFree(); };
$("bCopy").onclick = async () => {
  const link = location.origin + location.pathname + "?room=" + roomCode;
  try { await navigator.clipboard.writeText(link); $("bCopy").textContent = "Copied!"; } catch { prompt("Copy this link:", link); }
  setTimeout(() => $("bCopy").textContent = "Copy invite link", 1500);
};
$("bLeave").onclick = () => {
  if (channel) { sb.removeChannel(channel); channel = null; }
  others.clear(); members = []; solo = false; state = "menu"; raceIds = [];
  history.replaceState(null, "", location.pathname);
  setPlayingUI(false); ["lobby","results","lobbyBar"].forEach(id => show(id, false)); show("menu", true);
};
if (/[?&]debug/.test(location.search)) window.__rc = { me, FEAT, T, N, Ls, key };

// ---------- loop ----------
placeCar(0);
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last)/1000); last = now;
  if (state === "countdown") {
    const left = Math.ceil((goAt - now)/1000);
    if (left !== lastCount && left > 0 && left <= 3) { lastCount = left; flash(String(left), 700); beep(440); }
    if (now >= goAt) { state = "race"; raceStart = lapStart = now; flash("GO!", 700); beep(880, .35); }
  }
  const playing = state !== "menu";
  const typing = document.activeElement && document.activeElement.tagName === "INPUT";
  const locked = state === "countdown" || state === "menu" || typing || $("lobby").classList.contains("show");
  for (let i = 0; i < 3; i++) physics(me, key, dt/3, locked);
  if (others.size) collideOthers();
  lapLogic();
  smoothOthers(dt, now);
  if (playing) netTick(now);
  if (state === "race" || state === "countdown") hud();
  if (playing) $("spd").textContent = Math.round(Math.abs(me.speed || 0)/540*38);
  if (AC && engOsc) {
    const s = Math.abs(me.speed || 0), load = key.up && !locked ? 1 : 0;
    const f = 90 + s*1.1 + load*60 + (me.air && load ? 260 : 0);    // motor screams when the wheels leave the ground
    engOsc.frequency.setTargetAtTime(f, AC.currentTime, 0.06); engOsc2.frequency.setTargetAtTime(f*2.01, AC.currentTime, 0.06);
    engGain.gain.setTargetAtTime(muted || !playing ? 0 : 0.018 + Math.min(s, 560)/560*0.035 + load*0.01, AC.currentTime, 0.1);
    gravelGain.gain.setTargetAtTime(muted || !playing || me.air || me.off ? 0 : Math.min(s, 540)/540*0.05 + (me.drifting ? 0.04 : 0), AC.currentTime, 0.08);
  }
  render(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
})();
