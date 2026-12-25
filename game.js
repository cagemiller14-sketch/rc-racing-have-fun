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
const G = 70;       // gravity, units/s² (true scale: 1 unit ≈ 13 cm on a 1/10 truck)
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

// ---------- tracks ----------
// Each track: control points of a closed loop (world px), hand-placed jumps [sample index, type], and a look.
const TRACKS = [
  { id: "farm", name: "Farm Field", emoji: "🌲",
    ctrl: [[420,1750],[400,1000],[520,560],[900,330],[1300,420],[1420,760],[1320,1060],[1560,1260],[1960,1050],[2060,620],[2380,360],[2780,440],[2900,820],[2780,1240],[2500,1460],[2760,1780],[2560,2050],[2000,2000],[1640,1760],[1180,1900],[760,2060]],
    feat: [[22,"double"],[352,"whoops"],[492,"table"],[556,"ramp"]], theme: "farm" },
  { id: "desert", name: "Desert Canyon", emoji: "🌵",
    ctrl: [[400,1900],[400,1300],[400,700],[650,380],[1100,320],[1700,320],[2300,320],[2750,450],[2900,850],[2700,1200],[2200,1260],[1700,1260],[1300,1360],[1150,1650],[950,2000],[600,2130]],
    feat: [[16,"ramp"],[110,"ramp"],[146,"whoops"],[288,"double"],[376,"table"]], theme: "desert" },
  { id: "snow", name: "Snowy Pines", emoji: "❄️",
    ctrl: [[500,1800],[500,1100],[700,600],[1200,450],[1500,800],[1900,1000],[2400,700],[2800,800],[2850,1300],[2500,1700],[2000,1700],[1500,1750],[1000,2000]],
    feat: [[16,"table"],[158,"double"],[284,"ramp"],[314,"whoops"]], theme: "snow" },
  { id: "stadium", name: "Sunset Stadium", emoji: "🏟️",
    ctrl: [[600,1500],[600,800],[900,500],[1500,500],[2100,500],[2400,800],[2400,1100],[2000,1250],[1500,1250],[1200,1450],[1500,1700],[2100,1700],[2400,1900],[2100,2100],[1000,2100],[700,1950]],
    feat: [[76,"double"],[198,"whoops"],[306,"table"],[390,"ramp"],[415,"ramp"]], theme: "stadium" },
];
const THEMES = {
  farm: { ground: "#557f35", gShades: ["#4b7530","#5f8c3b","#46692b","#6c9845","#53783a","#7a9a4a"], patch: "rgba(120,100,60,.10)",
    dirt: "#8d6038", dShades: ["#7f5531","#9a6b41","#71492a","#a57a4d","#866039","#5d3c22"], berm: "#77502e", bShades: ["#694526","#8a5e37","#5a3a1f","#9a6d44"], bermFleck: "rgba(80,120,50,.35)",
    sky: ["#3d7cc9","#78ade3","#c9dff0","#dfe9ef","#b9c7a6"], fog: 0xc9dff0, fogFar: 560, hemi: [0xcfe6ff, 0x6b5233, 1.15], sun: [0xffe8c4, 3.4], sunDir: [-0.55, 0.75, 0.38], exposure: 1.05, hills: 0x5f7f4a, clouds: 14, mu: 1.0 },
  desert: { ground: "#d3ab72", gShades: ["#c9a066","#dcb985","#bf955c","#e2c294","#b88d55","#d6ae78"], patch: "rgba(150,95,55,.10)",
    dirt: "#b0623a", dShades: ["#a25934","#bd6f45","#96512e","#c67a4e","#a8603a","#7e4425"], berm: "#9a5533", bShades: ["#8a4a2c","#a8603a","#7a4126","#b46b42"], bermFleck: "rgba(220,190,140,.35)",
    sky: ["#2f78cc","#86bde9","#e9d6b0","#f1dfbd","#cfa874"], fog: 0xeed7b0, fogFar: 650, hemi: [0xfff0d8, 0x9a6a3a, 1.2], sun: [0xfff0d0, 3.7], sunDir: [-0.5, 0.8, 0.3], exposure: 1.0, hills: 0xa95d38, clouds: 5, mu: 0.9 },
  snow: { ground: "#e8eef3", gShades: ["#dfe7ee","#f4f7fa","#d6e0e8","#ffffff","#e4ebf1","#cfdae3"], patch: "rgba(140,160,185,.12)",
    dirt: "#6e4b2f", dShades: ["#634329","#7a5536","#573a23","#85603f","#6b482d","#4a3020"], berm: "#d6dfe7", bShades: ["#c9d4de","#e6edf3","#bfcbd6","#f2f6f9"], bermFleck: "rgba(110,75,47,.45)",
    sky: ["#6f8db0","#a9bfd4","#dfe7ee","#e9eef3","#dfe6ec"], fog: 0xdfe7ee, fogFar: 420, hemi: [0xe3ecf7, 0x8a8f96, 1.35], sun: [0xf0f4ff, 2.3], sunDir: [-0.4, 0.6, 0.5], exposure: 0.95, hills: 0xe6edf2, clouds: 0, snowfall: true, mu: 0.75 },
  stadium: { ground: "#6a4c31", gShades: ["#5e432b","#755538","#523a25","#7d5c3d","#664830","#4a3421"], patch: "rgba(40,25,12,.14)",
    dirt: "#a77a4b", dShades: ["#9a6f43","#b48756","#8c643c","#bd9261","#a07446","#7a5533"], berm: "#5e4128", bShades: ["#523822","#6b4a2e","#47301c","#76543a"], bermFleck: "rgba(30,20,10,.3)",
    sky: ["#28306f","#7a4f8f","#f08a4b","#ffb36b","#6b4a3a"], fog: 0xd8916b, fogFar: 700, hemi: [0xffc9a3, 0x4a3426, 1.0], sun: [0xffad6a, 3.3], sunDir: [-0.85, 0.3, 0.3], exposure: 1.1, hills: 0x4c3a4a, clouds: 6, stands: true, mu: 1.12 },
};

const PHOTO = {
  farm:    { track: "park_dirt",       ground: "leafy_grass",   berm: "park_dirt",   sky: "kloofendal_48d_partly_cloudy_puresky" },
  desert:  { track: "red_dirt_mud_01", ground: "aerial_sand",   berm: "red_dirt_mud_01", sky: "drakensberg_solitary_mountain_puresky" },
  snow:    { track: "brown_mud_03",    ground: "snow_02",       berm: "snow_02",     sky: "snow_field_2_puresky" },
  stadium: { track: "dirt_floor",      ground: "dry_ground_01", berm: "dirt_floor",  sky: "belfast_sunset_puresky" },
};
const texLoader = new THREE.TextureLoader();
const photoCache = new Map();
function loadPhoto(file, color) {
  const key = file + (color ? "c" : "n");
  if (photoCache.has(key)) return photoCache.get(key);
  const p = new Promise(res => texLoader.load(file, t => { if (color) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); res(t); }, undefined, () => res(null)));
  photoCache.set(key, p); return p;
}
// swap a material over to a photo texture (diffuse + normal) once it has downloaded
function usePhoto(mat, name, rx, ry, tint) {
  const myWorld = world;
  Promise.all([loadPhoto("assets/tex/" + name + "_diff.jpg", true), LOW ? null : loadPhoto("assets/tex/" + name + "_nor.jpg", false)]).then(([d, n]) => {
    if (!d || world !== myWorld) return;
    const dm = d.clone(); dm.needsUpdate = true; dm.repeat.set(rx, ry); mat.map = dm;
    if (n) { const nm = n.clone(); nm.needsUpdate = true; nm.repeat.set(rx, ry); mat.normalMap = nm; mat.normalScale = new THREE.Vector2(0.9, 0.9); }
    mat.bumpMap = null; if (tint != null) mat.color.set(tint);
    mat.needsUpdate = true;
  });
}
let pmrem = null;

// live track state (rebuilt when the track changes)
let TRACK = TRACKS[0], WORLD = { w: 3200, h: 2300 };
let T = [], N = 0, Ls = new Float64Array(1), LEN = 1, FEAT = [], TS = [];
const TW = 190;
function computeTrack(def) {
  const CTRL = def.ctrl, n = CTRL.length, SEG = 30;
  T = [];
  for (let i = 0; i < n; i++) {
    const p0 = CTRL[(i-1+n)%n], p1 = CTRL[i], p2 = CTRL[(i+1)%n], p3 = CTRL[(i+2)%n];
    for (let s = 0; s < SEG; s++) {
      const t = s/SEG, t2 = t*t, t3 = t2*t;
      const f = k => 0.5*((2*p1[k]) + (-p0[k]+p2[k])*t + (2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*t2 + (-p0[k]+3*p1[k]-3*p2[k]+p3[k])*t3);
      T.push({ x: f(0), y: f(1) });
    }
  }
  N = T.length;
  for (let i = 0; i < N; i++) { const a = T[(i-1+N)%N], b = T[(i+1)%N]; T[i].a = Math.atan2(b.y-a.y, b.x-a.x); }
  Ls = new Float64Array(N + 1);
  for (let i = 0; i < N; i++) { const a = T[i], b = T[(i+1)%N]; Ls[i+1] = Ls[i] + Math.hypot(b.x-a.x, b.y-a.y); }
  LEN = Ls[N];
  FEAT = def.feat.map(([i, type]) => ({ i, s0: Ls[i], type }));
  let mx = 0, my = 0; for (const [x, y] of CTRL) { mx = Math.max(mx, x); my = Math.max(my, y); }
  WORLD = { w: mx + 380, h: my + 380 };
  TS = [];
  const SUB = 4;
  for (let i = 0; i < N; i++) {
    const a = T[i], b = T[(i+1)%N];
    for (let k = 0; k < SUB; k++) { const f = k/SUB; TS.push({ x: a.x + (b.x-a.x)*f, y: a.y + (b.y-a.y)*f, a: a.a + angDiff(b.a, a.a)*f, s: Ls[i] + (Ls[i+1]-Ls[i])*f }); }
  }
  TS.forEach(t => t.h = trackH(t.s));
}

function nearest(x, y, hint) {
  let best = 0, bd = Infinity;
  if (hint == null || hint < 0 || hint >= N) {
    for (let i = 0; i < N; i++) { const dx = T[i].x-x, dy = T[i].y-y, d = dx*dx+dy*dy; if (d < bd) { bd = d; best = i; } }
  } else {
    for (let k = -70; k <= 70; k++) { const i = (hint+k+N)%N; const dx = T[i].x-x, dy = T[i].y-y, d = dx*dx+dy*dy; if (d < bd) { bd = d; best = i; } }
    if (bd > (TW*2)**2) return nearest(x, y, -1);
  }
  const t = T[best], lat = Math.abs(-(x-t.x)*Math.sin(t.a) + (y-t.y)*Math.cos(t.a));
  return { i: best, d: lat, dist: Math.sqrt(bd) };
}
function sOf(x, y, idx) { const t = T[idx]; const s = Ls[idx] + (x-t.x)*Math.cos(t.a) + (y-t.y)*Math.sin(t.a); return ((s % LEN) + LEN) % LEN; }

// ---------- jumps & whoops ----------
const RAMP = { up: 150, top: 55, down: 260, H: 2.8 };
const RAMP_LEN = RAMP.up + RAMP.top + RAMP.down, WHOOP_LEN = 6*72;
function rampH(d) {
  if (d < 0 || d > RAMP_LEN) return 0;
  if (d < RAMP.up) return RAMP.H * Math.pow(d/RAMP.up, 1.6);      // kicker with a lip
  if (d < RAMP.up + RAMP.top) return RAMP.H;
  const t = (d - RAMP.up - RAMP.top)/RAMP.down; return RAMP.H * 0.5*(1 + Math.cos(Math.PI*t));
}
const TABLE = { up: 150, top: 300, down: 220, H: 2.4 }, TABLE_LEN = TABLE.up + TABLE.top + TABLE.down;
function tableH(d) {
  if (d < 0 || d > TABLE_LEN) return 0;
  if (d < TABLE.up) return TABLE.H*Math.pow(d/TABLE.up, 1.5);
  if (d < TABLE.up + TABLE.top) return TABLE.H;
  const t = (d - TABLE.up - TABLE.top)/TABLE.down; return TABLE.H*0.5*(1 + Math.cos(Math.PI*t));
}
// double: a kicker, a gap, then a landing mound. Come up short and you case it.
const DBL = { up: 140, drop: 45, gap: 210, face: 70, down: 240, H: 2.7, H2: 2.4 }, DBL_LEN = DBL.up + DBL.drop + DBL.gap + DBL.face + DBL.down;
function doubleH(d) {
  if (d < 0 || d > DBL_LEN) return 0;
  if (d < DBL.up) return DBL.H*Math.pow(d/DBL.up, 1.6);
  d -= DBL.up; if (d < DBL.drop) return DBL.H*(1 - d/DBL.drop);
  d -= DBL.drop; if (d < DBL.gap) return 0;
  d -= DBL.gap; if (d < DBL.face) return DBL.H2*Math.sin(d/DBL.face*Math.PI/2);
  d -= DBL.face; return DBL.H2*0.5*(1 + Math.cos(Math.PI*d/DBL.down));
}
function featH(type, d) { return type === "ramp" ? rampH(d) : type === "table" ? tableH(d) : type === "double" ? doubleH(d) : whoopH(d); }
function whoopH(d) { if (d < 0 || d > WHOOP_LEN) return 0; const s = Math.sin(Math.PI*d/72); return 0.55*s*s; }
function trackH(s) {
  let h = 0;
  for (const f of FEAT) {
    let d = s - f.s0; if (d < -LEN/2) d += LEN; if (d > LEN/2) d -= LEN;
    h += featH(f.type, d);
  }
  return h;
}
function groundAt(x, y, idx, lat) { return lat <= TW/2 ? trackH(sOf(x, y, idx)) : 0; }
let rnd = 7; const rand = () => (rnd = (rnd*16807) % 2147483647) / 2147483647;

// ---------- renderer & scene ----------
const isTouch = matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
if (isTouch) document.body.classList.add("touch");
const LOW = isTouch;
const cv = $("c");
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: !LOW, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, LOW ? 1.4 : 1.75));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xc9dff0, 140, 560);
const camera = new THREE.PerspectiveCamera(60, 1, 0.3, 1600);
const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x6b5233, 1.15); scene.add(hemi);
const sunL = new THREE.DirectionalLight(0xffe8c4, 3.4);
sunL.castShadow = true;
sunL.shadow.mapSize.set(LOW ? 1024 : 2048, LOW ? 1024 : 2048);
Object.assign(sunL.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 10, far: 300 });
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
const nrm = a => [-Math.sin(a), Math.cos(a)];
const edge = (t, d, h) => { const n = nrm(t.a); return [t.x + n[0]*d, h, t.y + n[1]*d]; };

// everything that belongs to one track lives in `world` so it can be swapped
let world = new THREE.Group(); scene.add(world);
let sky = null, snow = null;
function disposeWorld() {
  world.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of ms) { if (m.map) m.map.dispose(); m.dispose(); }
  });
  scene.remove(world); world = new THREE.Group(); scene.add(world);
}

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
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = !!shadows; world.add(m); return m;
}
function farFromTrack(x, y, min) { const n = nearest(x, y); return n.d > min && n.dist > min; }

function buildWorld(def) {
  disposeWorld();
  rnd = 7 + TRACKS.indexOf(def)*101;
  TRACK = def; computeTrack(def);
  const th = THEMES[def.theme];
  // lighting & atmosphere
  scene.fog.color.set(th.fog); scene.fog.far = th.fogFar; scene.fog.near = th.fogFar*0.25;
  hemi.color.set(th.hemi[0]); hemi.groundColor.set(th.hemi[1]); hemi.intensity = th.hemi[2];
  sunL.color.set(th.sun[0]); sunL.intensity = th.sun[1]; SUN_DIR.set(...th.sunDir).normalize();
  renderer.toneMappingExposure = th.exposure;
  const cx = WORLD.w*S/2, cz = WORLD.h*S/2;
  // sky dome + clouds
  const skyTex = canvasTex(4, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, th.sky[0]); gr.addColorStop(0.32, th.sky[1]); gr.addColorStop(0.47, th.sky[2]); gr.addColorStop(0.5, th.sky[3]); gr.addColorStop(1, th.sky[4]);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 24, 16), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -1; world.add(sky);
  {
    const myWorld = world, ph = PHOTO[def.theme];
    loadPhoto("assets/sky/" + ph.sky + ".jpg", true).then(t => {
      if (!t || world !== myWorld) return;
      const st = t.clone(); st.needsUpdate = true; st.wrapS = THREE.RepeatWrapping; st.repeat.x = -1;   // inside of the sphere
      sky.material.map = st; sky.material.toneMapped = false; sky.material.needsUpdate = true;
      for (const c of [...sky.children]) sky.remove(c);           // real clouds now, drop the sprite ones
      if (!LOW) {
        if (!pmrem) pmrem = new THREE.PMREMGenerator(renderer);
        const et = t.clone(); et.needsUpdate = true; et.mapping = THREE.EquirectangularReflectionMapping;
        if (scene.environment) scene.environment.dispose();
        scene.environment = pmrem.fromEquirectangular(et).texture;
      }
    });
  }
  if (th.clouds) {
    const cloudTex = canvasTex(128, 64, (g) => { for (let i = 0; i < 9; i++) { const x = 20 + rand()*88, y = 22 + rand()*20, r = 14 + rand()*16; const gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, "rgba(255,255,255,.95)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 64); } });
    const cMat = new THREE.SpriteMaterial({ map: cloudTex, fog: false, transparent: true, depthWrite: false, opacity: def.theme === "stadium" ? 0.55 : 0.85, color: def.theme === "stadium" ? 0xffc4a0 : 0xffffff });
    for (let i = 0; i < th.clouds; i++) {
      const sp = new THREE.Sprite(cMat); const an = rand()*Math.PI*2, r = 500 + rand()*350;
      sp.position.set(Math.cos(an)*r, 150 + rand()*120, Math.sin(an)*r); const s = 160 + rand()*160; sp.scale.set(s, s*0.45, 1); sky.add(sp);
    }
  }
  // ground
  const gTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = th.ground; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) { g.fillStyle = th.gShades[i%6]; g.fillRect(rand()*w, rand()*h, 1 + rand()*2, 2 + rand()*3); }
    for (let i = 0; i < 40; i++) { g.fillStyle = th.patch; g.beginPath(); g.arc(rand()*w, rand()*h, 10 + rand()*30, 0, 7); g.fill(); }
  }, true);
  const groundSize = 1900; gTex.repeat.set(groundSize/18, groundSize/18);
  const groundMat = new THREE.MeshLambertMaterial({ map: gTex });
  usePhoto(groundMat, PHOTO[def.theme].ground, groundSize/14, groundSize/14, 0xffffff);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(groundSize, groundSize), groundMat);
  ground.rotation.x = -Math.PI/2; ground.position.set(cx, 0, cz); ground.receiveShadow = true; world.add(ground);
  // far scenery: hills, mesas or nothing (stadium has stands)
  if (!th.stands) {
    const hillMat = new THREE.MeshLambertMaterial({ color: th.hills });
    for (let i = 0; i < 26; i++) {
      const an = i/26*Math.PI*2 + rand()*0.2, r = 540 + rand()*140;
      let hill;
      if (def.theme === "desert") { hill = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.25, 1, 9), hillMat); hill.scale.set(60 + rand()*90, 40 + rand()*70, 60 + rand()*90); hill.position.y = hill.scale.y/2 - 2; }
      else { hill = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8, 0, Math.PI*2, 0, Math.PI/2), hillMat); hill.scale.set(90 + rand()*120, 30 + rand()*55, 90 + rand()*120); hill.position.y = -2; }
      hill.position.x = cx + Math.cos(an)*r; hill.position.z = cz + Math.sin(an)*r; world.add(hill);
    }
  }
  // dirt track
  const dirtTex = canvasTex(512, 1024, (g, w, h) => {
    g.fillStyle = th.dirt; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { g.fillStyle = rand() < .5 ? "rgba(40,25,12,.10)" : "rgba(200,160,110,.08)"; g.beginPath(); g.ellipse(rand()*w, rand()*h, 20 + rand()*60, 10 + rand()*40, rand()*3, 0, 7); g.fill(); }
    for (let i = 0; i < 40000; i++) { g.fillStyle = th.dShades[i%6]; const s = 1 + rand()*2.5; g.fillRect(rand()*w, rand()*h, s, s); }
    for (const cxr of [0.32, 0.68]) {
      for (let y = 0; y < h; y += 2) { const x = cxr*w + Math.sin(y*0.03)*6; g.fillStyle = "rgba(40,24,10,.10)"; g.fillRect(x - 30, y, 60, 2); g.fillStyle = "rgba(35,20,8,.14)"; g.fillRect(x - 12, y, 24, 2); }
    }
    for (let i = 0; i < 500; i++) { const r = 1 + rand()*2.4; g.fillStyle = ["#c8bba8","#8e857a","#5e564c"][i%3]; g.beginPath(); g.arc(rand()*w, rand()*h, r, 0, 7); g.fill(); }
    const eg = g.createLinearGradient(0, 0, w, 0); eg.addColorStop(0, "rgba(50,32,15,.5)"); eg.addColorStop(.07, "rgba(50,32,15,0)"); eg.addColorStop(.93, "rgba(50,32,15,0)"); eg.addColorStop(1, "rgba(50,32,15,.5)");
    g.fillStyle = eg; g.fillRect(0, 0, w, h);
  }, true);
  const bermTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = th.berm; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { g.fillStyle = th.bShades[i%4]; g.fillRect(rand()*w, rand()*h, 2, 2); }
    for (let i = 0; i < 40; i++) { g.fillStyle = th.bermFleck; g.fillRect(rand()*w, rand()*h, 2, 6); }
  }, true);
  const dirtMat = LOW ? new THREE.MeshLambertMaterial({ map: dirtTex, bumpMap: dirtTex, bumpScale: 1.2, side: THREE.DoubleSide })
                      : new THREE.MeshStandardMaterial({ map: dirtTex, bumpMap: dirtTex, bumpScale: 1.6, roughness: 0.93, metalness: 0, side: THREE.DoubleSide });
  usePhoto(dirtMat, PHOTO[def.theme].track, 2, 3, 0xffffff); if (dirtMat.isMeshStandardMaterial) dirtMat.envMapIntensity = 0.35;
  ribbon(t => edge(t, TW/2, 0.06 + t.h), t => edge(t, -TW/2, 0.06 + t.h), dirtMat, 300, true);
  const bermMat = new THREE.MeshLambertMaterial({ map: bermTex, side: THREE.DoubleSide });
  usePhoto(bermMat, PHOTO[def.theme].berm, 0.6, 1, def.theme === "snow" ? 0xffffff : 0xb8a89a);
  for (const s of [1, -1]) {
    ribbon(t => edge(t, s*TW/2, 0.06 + t.h), t => edge(t, s*(TW/2 + 3 + t.h*2.2), 0.02), bermMat, 90, true);
    ribbon(t => edge(t, s*(TW/2 + 3 + t.h*2.2), 0.04), t => edge(t, s*(TW/2 + 20 + t.h*2.2), 1.2), bermMat, 120, true);
    ribbon(t => edge(t, s*(TW/2 + 20 + t.h*2.2), 1.2), t => edge(t, s*(TW/2 + 40 + t.h*2.2), 0.02), bermMat, 120, true);
  }
  buildGate(); buildSigns(); buildTrackside(th); buildPipes(); buildDriverStand();
  if (def.theme === "farm") buildFarm();
  if (def.theme === "desert") buildDesert();
  if (def.theme === "snow") buildSnow();
  if (th.stands) buildStadium();
  if (!th.stands) buildFence(def.theme === "snow" ? 0x6b5a4a : 0x7d5f3e);
  // falling snow
  snow = null;
  if (th.snowfall) {
    const cnt = LOW ? 700 : 1600, pos = new Float32Array(cnt*3);
    for (let i = 0; i < cnt; i++) { pos[i*3] = (Math.random()-.5)*120; pos[i*3+1] = Math.random()*50; pos[i*3+2] = (Math.random()-.5)*120; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    snow = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.35, transparent: true, opacity: 0.9, depthWrite: false }));
    snow.frustumCulled = false; world.add(snow);
  }
  clearMarks();
  resize();
}
function updateSnow(dt) {
  if (!snow) return;
  const p = snow.geometry.attributes.position, a = p.array, t = performance.now()*0.001;
  for (let i = 0; i < a.length; i += 3) {
    a[i+1] -= dt*(4 + (i%7)); a[i] += Math.sin(t + i)*dt*0.8;
    if (a[i+1] < 0) { a[i+1] = 45 + Math.random()*8; a[i] = (Math.random()-.5)*120; a[i+2] = (Math.random()-.5)*120; }
  }
  p.needsUpdate = true; snow.position.set(camera.position.x, 0, camera.position.z);
}
function buildGate() {
  const s0 = T[0];
  const chk = canvasTex(256, 32, (g) => { for (let x = 0; x < 16; x++) for (let y = 0; y < 2; y++) { g.fillStyle = (x+y)%2 ? "#151515" : "#ececec"; g.fillRect(x*16, y*16, 16, 16); } });
  const line = new THREE.Mesh(new THREE.PlaneGeometry(TW*S, 2.4), new THREE.MeshLambertMaterial({ map: chk, transparent: true, opacity: .8 }));
  line.rotation.x = -Math.PI/2; line.rotation.z = -s0.a + Math.PI/2; line.position.set(s0.x*S, 0.09, s0.y*S); line.receiveShadow = true; world.add(line);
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
  gate.position.set(s0.x*S, 0, s0.y*S); gate.rotation.y = -s0.a; world.add(gate);
  if (document.fonts) document.fonts.ready.then(() => { if (ban.image) { paintBanner(ban.image.getContext("2d")); ban.needsUpdate = true; } });
}
// white PVC pipe lining both edges of the racing surface, like a real RC club track
function buildPipes() {
  const mat = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.45, metalness: 0 });
  const stakeM = new THREE.MeshLambertMaterial({ color: 0x3a3a3a });
  for (const sd of [1, -1]) {
    const pts = [];
    for (let i = 0; i < TS.length; i += 6) { const t = TS[i], p = edge(t, sd*(TW/2 + 1.5), t.h + 0.32); pts.push(new THREE.Vector3(p[0]*S, p[1], p[2]*S)); }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.min(1400, pts.length*3), 0.3, LOW ? 6 : 8, true), mat);
    tube.castShadow = !LOW; tube.receiveShadow = true; world.add(tube);
    // stakes holding the pipe down
    const cnt = Math.floor(pts.length/3), st = inst(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 4), stakeM, cnt, false);
    for (let k = 0; k < cnt; k++) { const q = pts[k*3]; setInst(st, k, q.x, q.y - 0.2, q.z, 0, 1); }
  }
}
// raised driver stand where the racers stand with their radios
function buildDriverStand() {
  const sp = standPos(), g = new THREE.Group();
  const wood = new THREE.MeshLambertMaterial({ color: 0x8a6a45 }), steel = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.5, metalness: 0.6 });
  const roofM = new THREE.MeshLambertMaterial({ color: 0x2f5d8a });
  const W = 34, D = 7, H = sp.y - 1.7;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(W, 0.5, D), wood); deck.position.y = H; g.add(deck);
  for (const x of [-W/2 + 0.5, -W/4, 0, W/4, W/2 - 0.5]) for (const z of [-D/2 + 0.4, D/2 - 0.4]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.4, H, 0.4), steel); leg.position.set(x, H/2, z); g.add(leg);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.25, 7, 0.25), steel); post.position.set(x, H + 3.5, z); g.add(post);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(W, 0.15, 0.15), steel); rail.position.set(0, H + 1.1, D/2 - 0.3); g.add(rail);
  const banner = canvasTex(512, 64, (c) => { c.fillStyle = "#ff6a1f"; c.fillRect(0, 0, 512, 64); c.fillStyle = "#fff"; c.font = "bold 40px 'Russo One', Impact, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("DRIVER STAND", 256, 34); });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(W, 1.1), new THREE.MeshLambertMaterial({ map: banner, side: THREE.DoubleSide })); front.position.set(0, H + 0.55, D/2 - 0.25); g.add(front);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 2, 0.3, D + 2), roofM); roof.position.y = H + 7; g.add(roof);
  for (let s = 0; s < 10; s++) { const step = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, 1.2), wood); step.position.set(W/2 + 1.4, H - s*H/10, -D/2 + 1 + s*0.9*0); step.position.x = W/2 + 1.4 + s*1.1; g.add(step); }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.position.set(sp.x, 0, sp.z);
  const t = T[(N - 30) % N]; g.lookAt(t.x*S, 0, t.y*S);
  world.add(g);
}
function buildSigns() {
  const signTex = (txt) => canvasTex(256, 128, (g) => { g.fillStyle = "#ffcc00"; g.fillRect(0, 0, 256, 128); g.strokeStyle = "#111"; g.lineWidth = 10; g.strokeRect(5, 5, 246, 118); g.fillStyle = "#111"; g.font = "bold 62px 'Russo One', Impact, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 128, 68); });
  const jumpM = new THREE.MeshLambertMaterial({ map: signTex("JUMP!") }), bumpM = new THREE.MeshLambertMaterial({ map: signTex("BUMPS") });
  const tableM = new THREE.MeshLambertMaterial({ map: signTex("TABLE") }), dblM = new THREE.MeshLambertMaterial({ map: signTex("DOUBLE") });
  const postMat = new THREE.MeshLambertMaterial({ color: 0x555555 });
  for (const f of FEAT) {
    const t = T[(f.i - 6 + N) % N];
    for (const sd of [1, -1]) {
      const p = edge(t, sd*(TW/2 + 52), 0);
      const sg = new THREE.Group();
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.4, 0.25), postMat); post.position.y = 1.7; sg.add(post);
      const fm = f.type === "ramp" ? jumpM : f.type === "table" ? tableM : f.type === "double" ? dblM : bumpM;
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.6, 3.2), [postMat, postMat, postMat, postMat, fm, fm]);
      board.position.y = 3.6; sg.add(board);
      sg.traverse(o => o.castShadow = true);
      sg.position.set(p[0]*S, 0, p[2]*S); sg.rotation.y = -t.a + Math.PI/2; world.add(sg);
    }
  }
}
const dummy = new THREE.Object3D();
const col = new THREE.Color();
function inst(geo, mat, count, shadow) { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, count)); m.castShadow = !!shadow; world.add(m); return m; }
function setInst(m, i, x, y, z, ry, sx, sy, sz) { dummy.position.set(x, y, z); dummy.rotation.set(0, ry, 0); dummy.scale.set(sx, sy ?? sx, sz ?? sx); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); }
function buildTrackside(th) {
  // tyre stacks on the outside of corners, hay bales on straights
  const tyres = [];
  for (let i = 0; i < N; i += 7) {
    const t = T[i], nx = T[(i+12)%N], turn = angDiff(nx.a, t.a);
    if (Math.abs(turn) < 0.3) continue;
    const side = turn > 0 ? -1 : 1, p = edge(t, side*(TW/2 + 54), 0);
    if (!farFromTrack(p[0], p[2], TW/2 + 44)) continue;
    tyres.push(p);
  }
  const tyreGeo = new THREE.TorusGeometry(0.9, 0.42, 8, 16); tyreGeo.rotateX(Math.PI/2);
  const tyre = inst(tyreGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), tyres.length*3, true);
  tyres.forEach((p, i) => { for (let h = 0; h < 3; h++) { setInst(tyre, i*3+h, p[0]*S, 0.42 + h*0.8, p[2]*S, rand(), 1); tyre.setColorAt(i*3+h, col.set(h === 1 ? (i%2 ? 0xc8261b : 0xdddddd) : 0x1a1a1a)); } });
  const baleTex = canvasTex(128, 64, (g) => { g.fillStyle = "#c9a24f"; g.fillRect(0, 0, 128, 64); for (let i = 0; i < 900; i++) { g.strokeStyle = ["#b38c3e","#dfbc6a","#a07a33"][i%3]; g.beginPath(); const x = rand()*128, y = rand()*64; g.moveTo(x, y); g.lineTo(x + rand()*10 - 5, y + rand()*4); g.stroke(); } g.fillStyle = "#6b5a3a"; g.fillRect(40, 0, 3, 64); g.fillRect(86, 0, 3, 64); });
  const bales = [];
  for (let i = 3; i < N; i += 16) {
    const t = T[i], nx = T[(i+12)%N];
    if (Math.abs(angDiff(nx.a, t.a)) > 0.2) continue;
    for (const sd of [1, -1]) { const p = edge(t, sd*(TW/2 + 50), 0); if (farFromTrack(p[0], p[2], TW/2 + 44)) bales.push([p[0], p[2], t.a]); }
  }
  const bale = inst(new THREE.BoxGeometry(3.4, 1.6, 1.7), new THREE.MeshLambertMaterial({ map: baleTex }), bales.length, true);
  bales.forEach(([x, y, a], i) => setInst(bale, i, x*S, 0.8, y*S, -a, 1));
}
function scatter(count, minDist, spread) {
  const out = [];
  for (let k = 0; k < count*4 && out.length < count; k++) {
    const x = -spread + rand()*(WORLD.w + spread*2), y = -spread + rand()*(WORLD.h + spread*2);
    if (farFromTrack(x, y, minDist)) out.push([x, y, rand()]);
  }
  return out;
}
function buildTrees(list, snowy) {
  const trunk = inst(new THREE.CylinderGeometry(0.4, 0.65, 4, 7), new THREE.MeshLambertMaterial({ color: 0x5b3f26 }), list.length, true);
  const leafA = inst(new THREE.ConeGeometry(3.6, 9.5, 9), new THREE.MeshLambertMaterial({ color: 0xffffff }), list.length, true);
  const leafB = inst(new THREE.ConeGeometry(2.7, 6.5, 9), new THREE.MeshLambertMaterial({ color: 0xffffff }), list.length, true);
  const bush = inst(new THREE.IcosahedronGeometry(3.4, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), list.length, true);
  const cap = snowy ? inst(new THREE.ConeGeometry(1.9, 3.6, 9), new THREE.MeshLambertMaterial({ color: 0xf4f8fb }), list.length, false) : null;
  list.forEach(([x, y, kind], i) => {
    const s = 0.8 + rand()*0.8, ry = rand()*6;
    setInst(trunk, i, x*S, 2*s, y*S, ry, s);
    const tint = col.setHSL(0.27 + rand()*0.06, snowy ? 0.3 : 0.45 + rand()*0.2, snowy ? 0.17 + rand()*0.05 : 0.2 + rand()*0.08);
    if (snowy || kind < 0.62) {
      setInst(leafA, i, x*S, 7.2*s, y*S, ry, s); leafA.setColorAt(i, tint);
      setInst(leafB, i, x*S, 10.6*s, y*S, ry, s); leafB.setColorAt(i, tint.clone().offsetHSL(0, 0, 0.04));
      setInst(bush, i, 0, -99, 0, 0, 0); bush.setColorAt(i, tint);
      if (cap) setInst(cap, i, x*S, 12.6*s, y*S, ry, s);
    } else {
      setInst(bush, i, x*S, 6.2*s, y*S, ry, s*1.1, s*0.95, s*1.1); bush.setColorAt(i, tint.offsetHSL(-0.02, 0, 0.05));
      setInst(leafA, i, 0, -99, 0, 0, 0); setInst(leafB, i, 0, -99, 0, 0, 0); leafA.setColorAt(i, tint); leafB.setColorAt(i, tint);
    }
  });
}
function buildFarm() { buildTrees(scatter(LOW ? 170 : 240, TW/2 + 120, 450), false); }
function buildSnow() {
  buildTrees(scatter(LOW ? 190 : 270, TW/2 + 120, 450), true);
  const rocks = scatter(40, TW/2 + 90, 200);
  const rock = inst(new THREE.DodecahedronGeometry(1.5, 0), new THREE.MeshLambertMaterial({ color: 0x8b8f94 }), rocks.length, true);
  rocks.forEach(([x, y], i) => setInst(rock, i, x*S, 0.5, y*S, rand()*6, 0.6 + rand()*1.4, 0.4 + rand()*0.8, 0.6 + rand()*1.4));
  // a few snowmen
  const white = new THREE.MeshLambertMaterial({ color: 0xffffff }), carrot = new THREE.MeshLambertMaterial({ color: 0xff7a1a }), coal = new THREE.MeshLambertMaterial({ color: 0x111111 });
  for (const [x, y] of scatter(8, TW/2 + 80, 0)) {
    const g = new THREE.Group();
    [[1.3, 1.2], [0.95, 3.1], [0.65, 4.5]].forEach(([r, h]) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), white); b.position.y = h; b.castShadow = true; g.add(b); });
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.6, 6), carrot); nose.rotation.z = -Math.PI/2; nose.position.set(0.85, 4.5, 0); g.add(nose);
    for (const z of [-0.22, 0.22]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), coal); e.position.set(0.58, 4.7, z); g.add(e); }
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.7, 10), coal); hat.position.y = 5.3; g.add(hat);
    g.position.set(x*S, 0, y*S); g.rotation.y = rand()*6; world.add(g);
  }
}
function buildDesert() {
  const cacti = scatter(LOW ? 110 : 160, TW/2 + 100, 450);
  const cm = new THREE.MeshLambertMaterial({ color: 0x4f7a3a });
  const trunk = inst(new THREE.CylinderGeometry(0.55, 0.65, 7, 8), cm, cacti.length, true);
  const armA = inst(new THREE.CylinderGeometry(0.38, 0.38, 3, 7), cm, cacti.length, true);
  const armB = inst(new THREE.CylinderGeometry(0.38, 0.38, 2.4, 7), cm, cacti.length, true);
  const top = inst(new THREE.SphereGeometry(0.58, 8, 6), cm, cacti.length, true);
  cacti.forEach(([x, y], i) => {
    const s = 0.7 + rand()*0.7, ry = rand()*6, c = Math.cos(ry), sn = Math.sin(ry);
    setInst(trunk, i, x*S, 3.5*s, y*S, ry, s); setInst(top, i, x*S, 7*s, y*S, ry, s);
    setInst(armA, i, x*S + c*1.2*s, 4.6*s, y*S - sn*1.2*s, ry, s);
    setInst(armB, i, x*S - c*1.1*s, 3.8*s, y*S + sn*1.1*s, ry, s);
  });
  const rocks = scatter(LOW ? 70 : 110, TW/2 + 80, 400);
  const rock = inst(new THREE.DodecahedronGeometry(2, 0), new THREE.MeshLambertMaterial({ color: 0xffffff }), rocks.length, true);
  rocks.forEach(([x, y], i) => { setInst(rock, i, x*S, 0.6, y*S, rand()*6, 0.5 + rand()*2.2, 0.4 + rand()*1.4, 0.5 + rand()*2.2); rock.setColorAt(i, col.setHSL(0.05 + rand()*0.03, 0.45, 0.32 + rand()*0.12)); });
  const bushes = scatter(80, TW/2 + 60, 300);
  const db = inst(new THREE.IcosahedronGeometry(0.9, 0), new THREE.MeshLambertMaterial({ color: 0x8a8a4a }), bushes.length, false);
  bushes.forEach(([x, y], i) => setInst(db, i, x*S, 0.5, y*S, rand()*6, 0.8 + rand(), 0.6, 0.8 + rand()));
}
function buildFence(color) {
  const fence = [], step = 60;
  for (let x = step/2; x < WORLD.w; x += step) fence.push([x, 0, 0], [x, WORLD.h, 0]);
  for (let y = step/2; y < WORLD.h; y += step) fence.push([0, y, Math.PI/2], [WORLD.w, y, Math.PI/2]);
  const wood = new THREE.MeshLambertMaterial({ color });
  const rail = inst(new THREE.BoxGeometry(step*S, 0.3, 0.22), wood, fence.length*2, false);
  const post = inst(new THREE.BoxGeometry(0.35, 2.4, 0.35), wood, fence.length, false);
  fence.forEach(([x, y, r], i) => {
    for (let h = 0; h < 2; h++) setInst(rail, i*2+h, x*S, 0.9 + h*0.9, y*S, r, 1);
    setInst(post, i, x*S - (r ? 0 : step*S/2), 1.2, y*S - (r ? step*S/2 : 0), 0, 1);
  });
}
function buildStadium() {
  // concrete wall + grandstands full of fans + light towers
  const crowdTex = canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = "#3a3f4a"; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 64; i++) { g.fillStyle = `hsl(${rand()*360},60%,${45 + rand()*25}%)`; g.beginPath(); g.arc(i*8 + 4 + rand()*2, r*32 + 14, 3.2, 0, 7); g.fill(); g.fillStyle = "#e9c3a0"; g.beginPath(); g.arc(i*8 + 4, r*32 + 8, 2.2, 0, 7); g.fill(); }
    for (let r = 0; r < 4; r++) { g.fillStyle = "#2a2e36"; g.fillRect(0, r*32 + 26, w, 6); }
  }, true);
  const standMat = new THREE.MeshLambertMaterial({ map: crowdTex });
  const concrete = new THREE.MeshLambertMaterial({ color: 0x9c9a96 });
  const sides = [
    { x: WORLD.w*S/2, z: -6, len: WORLD.w*S + 40, ry: 0 }, { x: WORLD.w*S/2, z: WORLD.h*S + 6, len: WORLD.w*S + 40, ry: Math.PI },
    { x: -6, z: WORLD.h*S/2, len: WORLD.h*S + 40, ry: Math.PI/2 }, { x: WORLD.w*S + 6, z: WORLD.h*S/2, len: WORLD.h*S + 40, ry: -Math.PI/2 },
  ];
  for (const sd of sides) {
    const g = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.BoxGeometry(sd.len, 2.2, 1), concrete); wall.position.set(0, 1.1, 4); wall.castShadow = true; g.add(wall);
    for (let r = 0; r < 6; r++) {
      const tex = crowdTex.clone(); tex.needsUpdate = true; tex.repeat.set(sd.len/40, 1);
      const m = new THREE.Mesh(new THREE.BoxGeometry(sd.len, 2.6, 4), [concrete, concrete, concrete, concrete, new THREE.MeshLambertMaterial({ map: tex }), concrete]);
      m.position.set(0, 2.2 + r*2.6, -r*4); g.add(m);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(sd.len, 0.6, 18), new THREE.MeshLambertMaterial({ color: 0xd9d9d9 })); roof.position.set(0, 21, -10); g.add(roof);
    g.position.set(sd.x, 0, sd.z); g.rotation.y = sd.ry; world.add(g);
  }
  standMat.dispose();
  const poleMat = new THREE.MeshLambertMaterial({ color: 0x777777 }), lampMat = new THREE.MeshBasicMaterial({ color: 0xfff6d8 });
  for (const [x, z] of [[8, 8], [WORLD.w*S - 8, 8], [8, WORLD.h*S - 8], [WORLD.w*S - 8, WORLD.h*S - 8], [WORLD.w*S/2, 8], [WORLD.w*S/2, WORLD.h*S - 8]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 40, 8), poleMat); pole.position.set(x, 20, z); pole.castShadow = true; world.add(pole);
    const head = new THREE.Mesh(new THREE.BoxGeometry(6, 3, 1.2), lampMat); head.position.set(x, 41, z); head.lookAt(WORLD.w*S/2, 0, WORLD.h*S/2); world.add(head);
  }
  // tyre walls lining the inside of the arena
  const flags = scatter(30, TW/2 + 70, 0);
  const flagM = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const fl = inst(new THREE.PlaneGeometry(1.6, 1), flagM, flags.length, false), fp = inst(new THREE.CylinderGeometry(0.06, 0.06, 4, 4), poleMat, flags.length, false);
  flags.forEach(([x, y], i) => { setInst(fp, i, x*S, 2, y*S, 0, 1); setInst(fl, i, x*S + 0.8, 3.4, y*S, rand()*6, 1); fl.setColorAt(i, col.setHSL(rand(), 0.8, 0.55)); });
}

// ---------- tyre tracks in the dirt ----------
const MARKS = LOW ? 500 : 1100;
const markGeo = new THREE.PlaneGeometry(0.9, 0.5); markGeo.rotateX(-Math.PI/2);
const marks = new THREE.InstancedMesh(markGeo, new THREE.MeshBasicMaterial({ color: 0x2e1c0e, transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), MARKS);
marks.frustumCulled = false; scene.add(marks);
let markI = 0; const markD = new THREE.Object3D();
function clearMarks() { markD.scale.set(0, 0, 0); markD.position.set(0, -50, 0); markD.updateMatrix(); for (let i = 0; i < MARKS; i++) marks.setMatrixAt(i, markD.matrix); marks.instanceMatrix.needsUpdate = true; markI = 0; }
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

// six kinds of real 1/10 scale RC cars, each with its own shape and handling
const CARS = [
  { id: "sct", name: "Short Course", emoji: "🛻", desc: "All-rounder", wrF: 0.78, wrR: 0.78, twF: 0.66, twR: 0.66, wx: [1.45, -1.4], wz: [1.08, 1.12], knobs: true,
    shell: [[-2.1,0.05],[2.05,0.05],[2.25,0.34],[1.45,0.55],[0.62,0.62],[0.12,1.14],[-0.9,1.16],[-1.45,0.74],[-2.12,0.64]], depth: 1.72, y: 0.8,
    win: [[0.5,0.68],[0.12,1.07],[-0.84,1.09],[-1.32,0.74]], lights: true, wing: { x: -1.85, y: 1.98, len: 0.75, w: 2.0, posts: 0.55 }, phys: {} },
  { id: "buggy", name: "Buggy", emoji: "🏎️", desc: "Light & nimble", wrF: 0.6, wrR: 0.74, twF: 0.42, twR: 0.7, wx: [1.55, -1.45], wz: [1.12, 1.15], knobs: true, ribFront: true,
    shell: [[-1.9,0.05],[1.95,0.05],[2.2,0.18],[1.25,0.42],[0.35,0.82],[-0.45,0.9],[-1.15,0.72],[-1.95,0.52]], depth: 0.95, y: 0.5,
    win: [[0.75,0.62],[0.3,0.86],[-0.3,0.9],[-0.1,0.6]], wing: { x: -1.95, y: 1.85, len: 1.0, w: 1.95, posts: 0.9 }, phys: { mu: 1.08, drive: 1600, vMax: 790, I: 180, h: 4 } },
  { id: "truggy", name: "Truggy", emoji: "🚙", desc: "Big & stable", wrF: 0.92, wrR: 0.92, twF: 0.74, twR: 0.74, wx: [1.75, -1.75], wz: [1.32, 1.32], knobs: true,
    shell: [[-2.3,0.05],[2.3,0.05],[2.55,0.22],[1.45,0.5],[0.4,0.95],[-0.55,1.02],[-1.4,0.82],[-2.35,0.6]], depth: 1.2, y: 0.72,
    win: [[0.85,0.72],[0.35,0.95],[-0.4,1.0],[-0.15,0.68]], wing: { x: -2.3, y: 2.25, len: 1.15, w: 2.4, posts: 1.1 }, phys: { mu: 1.02, drive: 1550, vMax: 770, I: 240, h: 5.5, a: 18, b: 16 } },
  { id: "monster", name: "Monster Truck", emoji: "🚚", desc: "Huge wheels, tips in turns", wrF: 1.3, wrR: 1.3, twF: 1.0, twR: 1.0, wx: [1.55, -1.55], wz: [1.45, 1.45], knobs: true, chassisY: 1.35, shockH: 1.5,
    shell: [[-2.2,0.0],[2.2,0.0],[2.32,0.45],[1.05,0.62],[0.5,1.25],[-0.6,1.25],[-0.85,0.66],[-2.2,0.66]], depth: 1.95, y: 2.0,
    win: [[0.42,1.18],[0.85,0.68],[-0.78,0.68],[-0.55,1.18]], lightbar: true, rearSteer: 0.6, phys: { mu: 0.98, drive: 1350, vMax: 640, I: 240, h: 6, a: 15, b: 17, rearSteer: 0.6 } },
  { id: "rally", name: "Rally Car", emoji: "🚗", desc: "Fast & grippy, hates grass", wrF: 0.58, wrR: 0.58, twF: 0.5, twR: 0.5, wx: [1.4, -1.35], wz: [0.98, 0.98], knobs: false,
    shell: [[-2.0,0.05],[2.05,0.05],[2.18,0.35],[1.2,0.62],[0.4,0.72],[-0.2,1.25],[-1.5,1.25],[-1.95,1.0],[-2.05,0.55]], depth: 1.86, y: 0.42,
    win: [[0.3,0.8],[-0.18,1.18],[-1.45,1.18],[-1.85,0.95],[-1.9,0.8]], lights: true, mirrors: true, wing: { x: -1.8, y: 1.78, len: 0.55, w: 1.7, posts: 0.12 }, phys: { mu: 1.0, muOff: 0.55, drive: 1500, vMax: 820, I: 200, h: 4 } },
  { id: "stadium", name: "Stadium Truck", emoji: "🏁", desc: "Wide & planted", wrF: 0.8, wrR: 0.8, twF: 0.78, twR: 0.78, wx: [1.5, -1.5], wz: [1.25, 1.25], knobs: true,
    shell: [[-2.0,0.05],[2.1,0.05],[2.25,0.35],[1.2,0.55],[0.55,0.6],[0.15,1.05],[-0.7,1.05],[-0.9,0.6],[-2.0,0.6]], depth: 1.3, y: 0.8,
    win: [[0.5,0.66],[0.13,1.0],[-0.65,1.0],[-0.82,0.66]], wing: { x: -1.95, y: 1.95, len: 0.8, w: 1.9, posts: 0.55 }, phys: { mu: 1.03, drive: 1500, vMax: 770, I: 200, h: 5 } },
];
const carById = (id) => CARS.find(c => c.id === id) || CARS[0];
const geoCache = new Map();
function cgeo(key, make) { if (!geoCache.has(key)) geoCache.set(key, make()); return geoCache.get(key); }
function extrudePts(pts, depth) {
  const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) s.lineTo(p[0], p[1]); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 2, curveSegments: 4 }); g.translate(0, 0, -depth/2); return g;
}
function makeCar(color, label, carId) { return buildCar(color, label, carById(carId)); }
// ---- detailed parts shared by every car ----
const SPONSORS = ["VOLT", "GRIP+", "TURBO", "RC RUSH", "APEX", "NITRO", "TORQ"];
function liveryTex(color, num, aspect, style) {
  return canvasTex(1024, 512, (c, W, H) => {
    const col = new THREE.Color(color), hex = "#" + col.getHexString();
    const light = col.getHSL({}).l > 0.6, ink = light ? "#16181c" : "#ffffff", acc = light ? "#ff5a1f" : "#16181c";
    c.fillStyle = hex; c.fillRect(0, 0, W, H);
    c.save(); c.translate(0, H*0.3); H = H*0.7;
    // glossy highlight band and darker rocker panel
    let g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "rgba(255,255,255,.28)"); g.addColorStop(0.35, "rgba(255,255,255,0)"); g.addColorStop(0.8, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.35)");
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = "#1a1c20"; c.fillRect(0, H*0.86, W, H*0.14);
    // swooshes
    c.fillStyle = acc; c.beginPath(); c.moveTo(W*0.05, H*0.80); c.bezierCurveTo(W*0.35, H*0.55, W*0.6, H*0.75, W*0.98, H*0.42); c.lineTo(W*0.98, H*0.52); c.bezierCurveTo(W*0.6, H*0.86, W*0.35, H*0.66, W*0.05, H*0.86); c.fill();
    c.fillStyle = ink; c.beginPath(); c.moveTo(W*0.05, H*0.86); c.bezierCurveTo(W*0.35, H*0.66, W*0.6, H*0.86, W*0.98, H*0.52); c.lineTo(W*0.98, H*0.56); c.bezierCurveTo(W*0.6, H*0.9, W*0.35, H*0.72, W*0.05, H*0.9); c.fill();
    // race number on a white oval (corrected for the body's shape)
    const sx = (H/W)*aspect;
    c.save(); c.translate(W*0.42, H*0.5); c.scale(1/sx, 1);
    c.fillStyle = "#fff"; c.beginPath(); c.arc(0, 0, H*0.17, 0, 7); c.fill(); c.lineWidth = 6; c.strokeStyle = "#111"; c.stroke();
    c.fillStyle = "#111"; c.font = "bold " + Math.round(H*0.22) + "px 'Russo One', Impact, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(String(num), 0, H*0.015);
    c.restore();
    // sponsor stickers
    const stick = (x, y, txt, bg, fg) => { c.save(); c.translate(x, y); c.scale(1/sx, 1); c.font = "bold " + Math.round(H*0.075) + "px 'Russo One', Impact, sans-serif"; const tw = c.measureText(txt).width + 18;
      c.fillStyle = bg; c.beginPath(); c.roundRect(-tw/2, -H*0.055, tw, H*0.11, 8); c.fill(); c.fillStyle = fg; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(txt, 0, 2); c.restore(); };
    const sp = SPONSORS.slice().sort((p, q) => ((p.charCodeAt(0)*num) % 7) - ((q.charCodeAt(0)*num) % 7));
    stick(W*0.72, H*0.36, sp[0], "#111", "#ffd21f"); stick(W*0.2, H*0.42, sp[1], "#fff", "#d01c1c"); stick(W*0.82, H*0.66, sp[2], "#ffd21f", "#111");
    c.restore(); H = H/0.7;
    // roof strip (top 28%): paint with thin twin racing stripes running front to back
    c.fillStyle = hex; c.fillRect(0, 0, W, H*0.29);
    let rg = c.createLinearGradient(0, 0, 0, H*0.29); rg.addColorStop(0, "rgba(0,0,0,.12)"); rg.addColorStop(0.5, "rgba(255,255,255,.12)"); rg.addColorStop(1, "rgba(0,0,0,.12)"); c.fillStyle = rg; c.fillRect(0, 0, W, H*0.29);
    c.fillStyle = ink; c.fillRect(0, H*0.105, W, H*0.022); c.fillRect(0, H*0.163, W, H*0.022);
  });
}
function smoothShape(pts) {
  const v = pts.map(p => new THREE.Vector2(p[0], p[1]));
  const curve = new THREE.SplineCurve([...v, v[0]]);
  const s = new THREE.Shape(curve.getPoints(90)); return s;
}
function shellGeom(spec, depth, withLivery, thinBevel) {
  const shape = smoothShape(spec);
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: thinBevel ? 0.015 : 0.12, bevelThickness: thinBevel ? 0.02 : 0.14, bevelSegments: thinBevel ? 1 : 4, curveSegments: 6 });
  g.translate(0, 0, -depth/2);
  if (withLivery) {
    g.computeBoundingBox(); const bb = g.boundingBox, w = bb.max.x - bb.min.x, hh = bb.max.y - bb.min.y;
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const u = (p.getX(i) - bb.min.x)/w;
      if (Math.abs(n.getZ(i)) > 0.7) uv.setXY(i, u, (p.getY(i) - bb.min.y)/hh*0.7);            // sides of the car: full livery
      else uv.setXY(i, u, 0.72 + 0.27*((p.getZ(i) + depth/2)/depth));                          // roof/hood: racing stripes
    }
    uv.needsUpdate = true; g.userData.aspect = w/hh;
  }
  return g;
}
const treadTex = canvasTex(512, 128, (c, W, H) => {
  c.fillStyle = "#151515"; c.fillRect(0, 0, W, H);
  for (let x = 0; x < W; x += 32) for (const [y, o] of [[14, 0], [52, 16], [90, 0]]) { c.fillStyle = "#2b2b2b"; c.fillRect(x + o, y, 18, 26); c.fillStyle = "#3a3a3a"; c.fillRect(x + o, y, 18, 4); }
}, true);
const ribTex = canvasTex(512, 64, (c, W, H) => { c.fillStyle = "#171717"; c.fillRect(0, 0, W, H); c.fillStyle = "#2d2d2d"; for (let y = 6; y < H; y += 14) c.fillRect(0, y, W, 5); }, true);
const sideTex = canvasTex(256, 256, (c, W) => {
  c.fillStyle = "#111"; c.fillRect(0, 0, W, W); c.fillStyle = "#1c1c1c"; c.beginPath(); c.arc(128, 128, 126, 0, 7); c.fill();
  c.fillStyle = "#cfcfcf"; c.font = "bold 22px 'Russo One', Impact, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
  for (const [an, t] of [[-Math.PI/2, "RC RUSH"], [Math.PI/2, "DIRT PRO"]]) { c.save(); c.translate(128, 128); c.rotate(an + Math.PI/2); c.fillText(t, 0, -104); c.restore(); }
});
const treadMat = new THREE.MeshStandardMaterial({ map: treadTex, bumpMap: treadTex, bumpScale: 2, roughness: 0.95 });
const ribMat = new THREE.MeshStandardMaterial({ map: ribTex, bumpMap: ribTex, bumpScale: 2, roughness: 0.9 });
const sideMat = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.9 });
const chassisMat = new THREE.MeshStandardMaterial({ color: 0x5b6470, roughness: 0.35, metalness: 0.85 });
const armMat = new THREE.MeshStandardMaterial({ color: 0x18191c, roughness: 0.55, metalness: 0.1 });
const springGeo = (() => { const pts = []; for (let i = 0; i <= 160; i++) { const t = i/160, an = t*Math.PI*2*8; pts.push(new THREE.Vector3(Math.cos(an)*0.12, t - 0.5, Math.sin(an)*0.12)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 220, 0.022, 5, false); })();
const shockBodyGeo = new THREE.CylinderGeometry(0.075, 0.075, 1, 10);
const RIM_COLORS = { sct: 0xd8d8d8, buggy: 0xffffff, truggy: 0x222222, monster: 0xc0c0c0, rally: 0xc9a227, stadium: 0x1d1d1d };
const SPRING_COLORS = { sct: 0xd4a017, buggy: 0x2a7fff, truggy: 0xe23b2e, monster: 0x9be22e, rally: 0xff7a1a, stadium: 0xb44cff };
function wheelGroup(spec, front, z) {
  const wr = front ? spec.wrF : spec.wrR, tw = front ? spec.twF : spec.twR;
  const ribbed = !spec.knobs || (front && spec.ribFront);
  const w = new THREE.Group();
  const tg = cgeo("tyre" + wr + tw, () => { const c = new THREE.CylinderGeometry(wr, wr, tw, 32, 1); c.rotateX(Math.PI/2); return c; });
  w.add(new THREE.Mesh(tg, [ribbed ? ribMat : treadMat, sideMat, sideMat]));
  // rounded tyre shoulders
  const sh = cgeo("sh" + wr + tw, () => new THREE.TorusGeometry(wr - 0.06, 0.07, 6, 32));
  for (const zz of [-tw/2, tw/2]) { const s = new THREE.Mesh(sh, armMat); s.position.z = zz; w.add(s); }
  if (!ribbed) {
    const n = Math.round(wr*18), kg = cgeo("kn" + tw, () => new THREE.BoxGeometry(0.16, 0.1, tw*0.28));
    const kn = new THREE.InstancedMesh(kg, treadMat, n*2);
    for (let k = 0; k < n*2; k++) { const an = (k >> 1)/n*Math.PI*2 + (k & 1)*Math.PI/n, zz = (k & 1 ? 1 : -1)*tw*0.24;
      dummy.position.set(Math.cos(an)*(wr + 0.03), Math.sin(an)*(wr + 0.03), zz); dummy.rotation.set(0, 0, an); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); kn.setMatrixAt(k, dummy.matrix); }
    w.add(kn);
  }
  // dish wheel with spokes and a hex nut
  const rimMat2 = cgeo("rimMat" + spec.id, () => new THREE.MeshStandardMaterial({ color: RIM_COLORS[spec.id] || 0xdddddd, roughness: 0.3, metalness: 0.7 }));
  const face = z > 0 ? 1 : -1;
  const dish = new THREE.Mesh(cgeo("dish" + wr, () => { const pts = [new THREE.Vector2(0.0, 0), new THREE.Vector2(wr*0.6, 0), new THREE.Vector2(wr*0.64, 0.05), new THREE.Vector2(wr*0.6, 0.09), new THREE.Vector2(wr*0.15, 0.02)];
    const l = new THREE.LatheGeometry(pts, 24); l.rotateX(Math.PI/2); return l; }), rimMat2);
  dish.position.z = face*(tw/2 - 0.04); if (face < 0) dish.rotation.y = Math.PI; w.add(dish);
  for (let k = 0; k < 6; k++) { const sp = new THREE.Mesh(cgeo("spk" + wr, () => new THREE.BoxGeometry(0.09, wr*0.46, 0.06)), rimMat2); const an = k/6*Math.PI*2;
    sp.position.set(Math.cos(an)*wr*0.3, Math.sin(an)*wr*0.3, face*(tw/2 + 0.03)); sp.rotation.z = an + Math.PI/2; w.add(sp); }
  const nut = new THREE.Mesh(cgeo("nut", () => { const c = new THREE.CylinderGeometry(0.1, 0.1, 0.1, 6); c.rotateX(Math.PI/2); return c; }), alloyMat); nut.position.z = face*(tw/2 + 0.08); w.add(nut);
  w.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return { w, wr, tw };
}
function buildCar(color, label, spec) {
  const g = new THREE.Group(); g.rotation.order = "YZX";
  const num = 1 + Math.floor(Math.random()*99);
  const shellG = cgeo("shellL" + spec.id, () => shellGeom(spec.shell, spec.depth, true));
  const liv = liveryTex(color, num, shellG.userData.aspect || 3.5, spec.id);
  const paint = LOW ? new THREE.MeshStandardMaterial({ map: liv, roughness: 0.28, metalness: 0.08 })
                    : new THREE.MeshPhysicalMaterial({ map: liv, roughness: 0.32, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.06 });
  const plain = new THREE.MeshStandardMaterial({ color: new THREE.Color(color), roughness: 0.3, metalness: 0.1 });
  const len = spec.wx[0] - spec.wx[1];
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(len + 2.6, spec.wz[0]*2 + 1.4), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI/2; scene.add(blob);
  const body = new THREE.Group(); g.add(body);
  const cy = spec.chassisY ?? Math.min(spec.wrF, spec.wrR)*0.75;
  // aluminium chassis plate, skid plate, bumper, battery & motor
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(len + 0.7, 0.12, 1.05), chassisMat); chassis.position.y = cy; body.add(chassis);
  const skid = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.9), armMat); skid.position.set(spec.wx[0] + 0.55, cy + 0.12, 0); skid.rotation.z = 0.5; body.add(skid);
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 1.35), armMat); bumper.position.set(spec.wx[0] + 0.85, cy + 0.15, 0); body.add(bumper);
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.55, 12), new THREE.MeshStandardMaterial({ color: 0x2255cc, roughness: 0.3, metalness: 0.8 })); motor.rotation.x = Math.PI/2; motor.position.set(spec.wx[1] + 0.55, cy + 0.25, 0.2); body.add(motor);
  // body shell with livery, tinted windows
  const shell = new THREE.Mesh(shellG, paint); shell.position.y = spec.y; body.add(shell);
  if (spec.win) { const win = new THREE.Mesh(cgeo("winS" + spec.id, () => shellGeom(spec.win, spec.depth + 0.26, false, true)), glassMat); win.position.y = spec.y + 0.01; body.add(win); }
  // body clips on posts
  for (const x of [spec.wx[0]*0.7, spec.wx[1]*0.7]) { const clip = new THREE.Mesh(cgeo("clip", () => new THREE.TorusGeometry(0.07, 0.02, 4, 8)), alloyMat); const top = Math.max(...spec.shell.map(p => p[1]));
    clip.position.set(x, spec.y + top*0.62 + 0.12, 0); clip.rotation.y = Math.PI/2; body.add(clip); }
  if (spec.lights) { const lm = new THREE.MeshBasicMaterial({ color: 0xfff6d0 }); const fx = Math.max(...spec.shell.map(p => p[0]));
    for (const sd of [-1, 1]) { const l = new THREE.Mesh(cgeo("hl", () => new THREE.CylinderGeometry(0.12, 0.12, 0.05, 12)), lm); l.rotation.z = Math.PI/2; l.position.set(fx + 0.12, spec.y + 0.3, sd*spec.depth*0.32); body.add(l); }
    const tl = new THREE.MeshBasicMaterial({ color: 0xc81616 }); const rx = Math.min(...spec.shell.map(p => p[0]));
    for (const sd of [-1, 1]) { const l = new THREE.Mesh(cgeo("tl", () => new THREE.BoxGeometry(0.04, 0.12, 0.3)), tl); l.position.set(rx - 0.12, spec.y + 0.5, sd*spec.depth*0.36); body.add(l); } }
  if (spec.mirrors) for (const sd of [-1, 1]) { const m = new THREE.Mesh(cgeo("mir", () => new THREE.BoxGeometry(0.16, 0.12, 0.2)), plain); m.position.set(0.25, spec.y + 0.86, sd*(spec.depth/2 + 0.22)); body.add(m); }
  if (spec.wing) {
    const wg = spec.wing;
    for (const sd of [-0.45, 0.45]) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.06, wg.posts + 0.2, 0.06), armMat); st.position.set(wg.x + 0.12, wg.y - wg.posts/2, sd); body.add(st); }
    const foil = new THREE.Shape(); foil.moveTo(-wg.len/2, 0); foil.quadraticCurveTo(0, 0.14, wg.len/2, 0.05); foil.lineTo(wg.len/2, 0.01); foil.quadraticCurveTo(0, 0.08, -wg.len/2, -0.03); foil.closePath();
    const wingG = new THREE.ExtrudeGeometry(foil, { depth: wg.w, bevelEnabled: false }); wingG.translate(0, 0, -wg.w/2);
    const wing = new THREE.Mesh(wingG, plain); wing.position.set(wg.x, wg.y, 0); wing.rotation.z = 0.1; body.add(wing);
    for (const sd of [-1, 1]) { const ep = new THREE.Mesh(new THREE.BoxGeometry(wg.len*1.05, 0.42, 0.035), armMat); ep.position.set(wg.x, wg.y + 0.1, sd*wg.w/2); body.add(ep); }
  }
  if (spec.lightbar) {
    const lb = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.18, 1.6), armMat); lb.position.set(0, spec.y + 1.45, 0); body.add(lb);
    for (let k = -2; k <= 2; k++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.22), new THREE.MeshBasicMaterial({ color: 0xfff3c2 })); l.position.set(0.14, spec.y + 1.45, k*0.32); body.add(l); }
    for (const sd of [-1, 1]) { const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 6), chassisMat); bar.position.set(-0.4, spec.y + 1.0, sd*0.85); bar.rotation.z = 0.4; body.add(bar); }
  }
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.6, 4), armMat); ant.position.set(-0.9, cy + 1.0, 0.42); ant.rotation.z = 0.2; body.add(ant);
  const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff3b1f })); antTip.position.set(-1.06, cy + 1.78, 0.42); body.add(antTip);
  body.traverse(o => { if (o.isMesh) o.castShadow = true; });
  // wheels, suspension arms and coil-over shocks
  const springMat = new THREE.MeshStandardMaterial({ color: SPRING_COLORS[spec.id] || 0xd4a017, roughness: 0.3, metalness: 0.6 });
  const wheels = [];
  for (const [x, z, front] of [[spec.wx[0], spec.wz[0], 1], [spec.wx[0], -spec.wz[0], 1], [spec.wx[1], spec.wz[1], 0], [spec.wx[1], -spec.wz[1], 0]]) {
    const { w, wr } = wheelGroup(spec, front, z);
    const pivot = new THREE.Group(); pivot.position.set(x, wr, z); pivot.add(w); g.add(pivot);
    const shock = new THREE.Group();
    const sb = new THREE.Mesh(shockBodyGeo, alloyMat); sb.scale.set(1, 0.7, 1); sb.position.y = 0.12; shock.add(sb);
    shock.add(new THREE.Mesh(springGeo, springMat)); shock.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.add(shock);
    const arm = new THREE.Mesh(cgeo("arm", () => new THREE.BoxGeometry(0.22, 1, 0.08)), armMat); arm.castShadow = true; g.add(arm);
    wheels.push({ pivot, w, front, x, z, shock, arm, wr });
  }
  if (label) {
    const lt = canvasTex(256, 64, (c, W2) => {
      c.font = "34px 'Russo One', sans-serif"; const tw = Math.min(240, c.measureText(label).width + 26);
      c.fillStyle = "rgba(20,22,28,.78)"; c.fillRect((W2-tw)/2, 6, tw, 50);
      c.fillStyle = "#fff"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(label, W2/2, 33);
    });
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: lt, depthTest: false, transparent: true, fog: false })); sp.scale.set(6, 1.5, 1); sp.position.y = spec.y + 3.6; sp.renderOrder = 10; g.add(sp);
  }
  scene.add(g);
  return { g, body, blob, wheels, cy, rearSteer: spec.rearSteer || 0, shockH: spec.shockH ?? 0.95, spin: 0, sus: 0, susV: 0, pitchA: 0, roll: 0, lastZ: null, lastVz: 0, lastAir: false, lastSpeed: 0,
    dispose() { scene.remove(g); scene.remove(blob); liv.dispose(); paint.dispose(); } };
}
const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3();
// x,y in world px; z = height (units); pitch = slope angle; air = airborne
function poseCar(m, x, y, z, a, pitch, steer, speed, air, gh, dt, tumble) {
  if (m.lastZ == null) m.lastZ = z;
  const vz = dt > 0 ? (z - m.lastZ)/dt : 0; m.lastZ = z;
  if (m.lastAir && !air) m.susV -= Math.min(5, Math.max(0, -m.lastVz)*0.28);        // landing squish
  m.lastAir = air; m.lastVz = vz;
  const susRest = air ? 0.22 : 0;                                                     // suspension droops in the air
  m.susV += (-(m.sus - susRest)*(m.k || 170) - m.susV*11)*dt; m.sus += m.susV*dt;
  m.sus = Math.max(-0.38, Math.min(0.3, m.sus));
  const acc = dt > 0 ? (speed - m.lastSpeed)/dt : 0; m.lastSpeed = speed;
  const accL = m.accLong != null ? m.accLong : acc;
  m.pitchA += (Math.max(-0.09, Math.min(0.09, accL*0.00009)) - m.pitchA)*Math.min(1, dt*8);   // squat on gas, dive on brakes
  const sp = Math.min(1, Math.abs(speed)/400);
  const rollWant = air ? 0 : (m.accLat != null ? Math.max(-0.14, Math.min(0.14, -m.accLat*0.00011)) : -steer*sp*0.09);
  m.roll += (rollWant - m.roll)*Math.min(1, dt*8);                                     // body roll in corners
  const tb = tumble || 0;
  m.g.position.set(x*S, z + Math.abs(Math.sin(tb))*1.1, y*S);
  m.g.rotation.set(tb, -a, pitch + Math.sin(tb*0.5)*0.3);
  m.body.position.y = m.sus + Math.sin(performance.now()*0.035 + x)*0.025*sp*(air ? 0 : 1);
  m.body.rotation.set(m.roll, 0, m.pitchA);
  const wrM = m.wheels[2].wr || WR;
  m.spin -= (air ? speed*0.6 : speed)*S/wrM*dt;
  for (const w of m.wheels) {
    w.w.rotation.z = m.spin; w.pivot.rotation.y = w.front ? -steer*0.48 : steer*0.48*(m.rearSteer || 0);
    const wr = w.wr || WR; w.pivot.position.y = wr; if (w.front && w.wr) w.w.rotation.z = m.spin*wrM/wr;
    // shock absorber from chassis to hub
    tmpV.set(w.x*0.86, wr + (m.shockH ?? 0.95) + m.sus, w.z*0.55); tmpV2.set(w.x, wr, w.z*0.82);
    w.shock.position.copy(tmpV).add(tmpV2).multiplyScalar(0.5);
    const len = tmpV.distanceTo(tmpV2); w.shock.scale.set(1, len, 1);
    w.shock.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, tmpV.sub(tmpV2).normalize());
    if (w.arm) {
      tmpV.set(w.x, (m.cy ?? 0.6) + m.sus, Math.sign(w.z)*0.45); tmpV2.set(w.x, wr, w.z*0.8);
      w.arm.position.copy(tmpV).add(tmpV2).multiplyScalar(0.5); w.arm.scale.set(1, tmpV.distanceTo(tmpV2), 1);
      w.arm.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, tmpV.sub(tmpV2).normalize());
    }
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
addEventListener("keydown", e => { if (document.activeElement && document.activeElement.tagName === "INPUT") return;
  if (e.code === "KeyR" && state !== "menu" && state !== "countdown" && !e.repeat) { resetToTrack(me); return; }
  if (e.code === "KeyC" && !e.repeat) { cycleCam(); return; }
  const k = KMAP[e.code]; if (k) { key[k] = true; e.preventDefault(); } initAudio(); });
addEventListener("keyup", e => { const k = KMAP[e.code]; if (k) key[k] = false; });
addEventListener("blur", () => { for (const k in key) key[k] = false; });
[["tL","left"],["tR","right"],["tG","up"],["tB","down"],["tD","drift"]].forEach(([id, k]) => {
  const el = $(id);
  const on = e => { e.preventDefault(); key[k] = true; el.classList.add("on"); initAudio(); };
  const offf = e => { e.preventDefault(); key[k] = false; el.classList.remove("on"); };
  el.addEventListener("pointerdown", on); el.addEventListener("pointerup", offf); el.addEventListener("pointercancel", offf); el.addEventListener("pointerleave", offf);
});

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
  Object.assign(me, { x:g.x, y:g.y, z:0, vz:0, a:g.a, vx:0, vy:0, steer:0, idx:g.i, nextCp:1, laps:0, finished:false, time:0, air:false, airT:0, gh:0, lastGh:0, pitch:0, pitchV:0, crash:0, tumble:0, yr:0, thr:0, ax:0 });
  ghostRec = []; ghostRecT = 0;
}

// loose dirt: grip shifts with weight transfer, real-scale gravity, mid-air pitch control, landings that matter
const PH = { maxF: 700 };
// 1/10 scale 4WD short-course truck. Units: world px (≈1 cm), seconds.
const TIRE_BASE = { a: 16, b: 14, h: 5, I: 210, g: 1500, mu: 1.0, muOff: 0.72, B: 7.5, C: 1.45, maxDelta: 0.5, drive: 1450, brake: 1900, vMax: 760, vRev: 220 };
let TIRE = { ...TIRE_BASE };
const SETUP_DEF = { grip: 0.5, steer: 0.5, susp: 0.5, gear: 0.5, bal: 0.5 };
let setup = (() => { try { return { ...SETUP_DEF, ...JSON.parse(localStorage.getItem("rc_setup") || "{}") }; } catch { return { ...SETUP_DEF }; } })();
function applyCarPhysics() {
  const t = { ...TIRE_BASE, ...carById(me.car).phys };
  t.mu *= 0.9 + 0.2*setup.grip; t.muOff *= 0.9 + 0.2*setup.grip;           // softer tire compound = more grip
  t.maxDelta = 0.38 + 0.24*setup.steer;                                       // steering throw
  t.h *= 0.75 + 0.5*setup.susp;                                               // soft springs = more weight transfer
  t.vMax *= 0.88 + 0.24*setup.gear; t.drive *= 1.12 - 0.24*setup.gear;       // gearing: punch vs top speed
  const sh = (setup.bal - 0.5)*4; t.a += sh; t.b -= sh;                       // battery position: front or rear weight
  TIRE = t;
}
const AIR_PITCH = { throttle: 2.0, brake: -3.6, maxRate: 4.0 };   // rad/s² from spinning the wheels in the air
let shake = 0;
function physics(c, inp, dt, locked) {
  if (c.crash > 0) {                       // tumbling after a bad landing
    c.crash -= dt; c.vx *= Math.exp(-2.5*dt); c.vy *= Math.exp(-2.5*dt);
    c.x += c.vx*dt; c.y += c.vy*dt; c.tumble += dt*9;
    if (c.crash <= 0) { c.tumble = 0; resetToTrack(c); }
    return;
  }
  // ---- sim-style 4WD tire model (bicycle model, slip angles, weight transfer, friction circle) ----
  let fx = Math.cos(c.a), fy = Math.sin(c.a);
  let fwd = c.vx*fx + c.vy*fy, lat = -c.vx*fy + c.vy*fx;
  const n = nearest(c.x, c.y, c.idx); c.idx = n.i;
  c.off = n.d > TW/2 - 6;
  const air = c.air;
  const gas = !locked && inp.up, brk = !locked && inp.down;
  // trigger and servo are not instant, like a real radio
  const thrWant = locked ? 0 : (gas ? 1 : 0) - (brk ? 1 : 0);
  c.thr = (c.thr || 0) + Math.max(-dt*9, Math.min(dt*9, thrWant - (c.thr || 0)));
  const s = locked ? 0 : (inp.left ? -1 : 0) + (inp.right ? 1 : 0);
  const v = Math.abs(fwd);
  const maxSteer = 1 - Math.min(0.6, v/TIRE.vMax*0.7);                       // steering dual-rate at speed
  let steerWant = s*maxSteer;
  if (!air && v > 60) { const arNow = Math.atan2(lat - TIRE.b*c.yr, Math.max(v, 110)); steerWant += Math.max(-0.5, Math.min(0.5, -arNow*0.6)); }   // light countersteer help
  c.steer += Math.max(-dt*7, Math.min(dt*7, steerWant - c.steer));          // servo speed
  c.yr = c.yr || 0;
  const mu = (c.off ? TIRE.muOff : TIRE.mu) * (THEMES[TRACK.theme].mu || 1);
  let ax = 0;
  if (!air) {
    // motor: torque falls off toward top speed; brake; reverse after stopping
    let Fx = 0;
    if (c.thr > 0) Fx = c.thr*TIRE.drive*Math.max(0, 1 - Math.max(0, fwd)/(c.off ? TIRE.vMax*0.55 : TIRE.vMax));
    else if (c.thr < 0) Fx = fwd > 20 ? c.thr*TIRE.brake : (fwd > -TIRE.vRev ? c.thr*TIRE.drive*0.5 : 0);
    Fx -= fwd*(c.off ? 1.6 : 0.35) + Math.sign(fwd)*Math.min(Math.abs(fwd)*4, c.off ? 90 : 30);   // rolling + drag
    // weight transfer from the last step's acceleration
    const L = TIRE.a + TIRE.b, tr = (c.ax || 0)*TIRE.h/L;
    const Wf = Math.max(0.15, TIRE.b/L - tr/TIRE.g), Wr = Math.max(0.15, TIRE.a/L + tr/TIRE.g);
    c.dsm = (c.dsm ?? 1) + ((inp.drift && !locked ? 0.7 : 1) - (c.dsm ?? 1))*Math.min(1, dt*6);
    const Df = mu*TIRE.g*Wf, Dr = mu*TIRE.g*Wr*c.dsm;
    const vs = Math.max(v, 110), delta = c.steer*TIRE.maxDelta;
    const af = Math.atan2(lat + TIRE.a*c.yr, vs) - delta*Math.sign(fwd || 1);
    const ar = Math.atan2(lat - TIRE.b*c.yr, vs) + (TIRE.rearSteer || 0)*delta*Math.sign(fwd || 1);   // 4-wheel steer: rear wheels turn the other way
    const pacF = (al) => 0.88*Math.sin(1.45*Math.atan(7*al)), pacR = (al) => Math.sin(1.25*Math.atan(10*al));
    let Ff = -Df*pacF(af), Fr = -Dr*pacR(ar);
    // friction circle: drive/brake force eats into side grip (power oversteer, brake-turn)
    const Fxr = Fx*0.55, Fxf = Fx*0.45;
    const lim = (Fl, Fl2, D) => { const cap = D, tot = Math.hypot(Fl, Fl2); return tot > cap ? cap/tot : 1; };
    const kr = lim(Fr, Fxr, Dr), kf = lim(Ff, Fxf, Df);
    Fr *= kr; Ff *= kf;
    const FxEff = Fxr*kr + Fxf*kf;
    const cd = Math.cos(delta);
    ax = FxEff - Ff*Math.sin(delta) + lat*c.yr;
    const ay = Ff*cd + Fr - fwd*c.yr;
    let yAcc = (TIRE.a*Ff*cd - TIRE.b*Fr)/TIRE.I;
    const yrMax = mu*TIRE.g*1.3/vs;
    if (Math.abs(c.yr) > yrMax) yAcc -= (Math.abs(c.yr) - yrMax)*Math.sign(c.yr)*250;
    const beta = Math.atan2(lat, Math.max(v, 60));
    if (Math.abs(beta) > 0.45) yAcc += (Math.abs(beta) - 0.45)*Math.sign(beta)*300;   // keeps slides catchable
    fwd += ax*dt; lat += ay*dt; c.yr += yAcc*dt;
    if (v < 25 && !gas && !brk) { fwd *= Math.exp(-6*dt); }
    c.yr *= Math.exp(-0.8*dt);
    c.slipR = ar; c.slipF = af; c.ay = ay;
  } else {
    fwd *= Math.exp(-0.04*dt); c.yr *= Math.exp(-1.5*dt);
    c.yr += c.steer*0.4*dt;                                                      // a little gyro yaw from steering in the air
  }
  c.ax = c.ax == null ? ax : c.ax + (ax - c.ax)*Math.min(1, dt*12);
  if (fwd < -TIRE.vRev) fwd = -TIRE.vRev;
  const drifting = !air && Math.abs(c.slipR || 0) > 0.16 && v > 120;
  c.a += c.yr*dt;
  fx = Math.cos(c.a); fy = Math.sin(c.a);
  c.vx = fwd*fx - lat*fy; c.vy = fwd*fy + lat*fx;
  c.x += c.vx*dt; c.y += c.vy*dt;
  if (c.x < 25) { c.x = 25; c.vx = Math.abs(c.vx)*.3; } if (c.x > WORLD.w-25) { c.x = WORLD.w-25; c.vx = -Math.abs(c.vx)*.3; }
  if (c.y < 25) { c.y = 25; c.vy = Math.abs(c.vy)*.3; } if (c.y > WORLD.h-25) { c.y = WORLD.h-25; c.vy = -Math.abs(c.vy)*.3; }
  // vertical: the ground pushes you up ramps; past the lip you fly
  const n2 = nearest(c.x, c.y, c.idx);
  const gh = groundAt(c.x, c.y, n2.i, n2.d);
  const step = gh - c.lastGh; c.lastGh = gh; c.gh = gh;
  // the ground can only push as fast as a ramp face allows; a sudden step (hitting a jump from the side) is climbed, not a launch
  const gvel = Math.abs(step) > 0.5 ? 0 : Math.max(-30, Math.min(30, dt > 0 ? step/dt : 0));
  c.vz -= G*dt; c.vz = Math.max(-60, Math.min(30, c.vz)); c.z += c.vz*dt;
  const sNow = sOf(c.x, c.y, n2.i), dir = Math.cos(angDiff(c.a, T[n2.i].a));
  const slopeAng = n2.d <= TW/2 ? Math.atan((trackH(sNow + 6*dir) - trackH(sNow - 6*dir))/(12*S)) : 0;
  if (c.z <= gh) {
    if (c.air) landed(c, gvel - c.vz, Math.abs(c.pitch - slopeAng));
    c.z = gh; c.vz = Math.max(gvel, -2); c.air = false; c.pitchV = 0;
    c.pitch += (slopeAng - c.pitch)*Math.min(1, dt*14);
  } else if (c.z > gh + 0.06) {
    if (!c.air) { c.airT = 0; c.pitchV = gas ? 0 : -0.9; }               // lifting off the gas at the lip noses you down
    c.air = true; c.airT += dt;
    // real RC trick: throttle in the air lifts the nose, brake drops it
    if (gas) c.pitchV += AIR_PITCH.throttle*dt;
    if (brk) c.pitchV += AIR_PITCH.brake*dt;
    c.pitchV = Math.max(-AIR_PITCH.maxRate, Math.min(AIR_PITCH.maxRate, c.pitchV));
    c.pitch += c.pitchV*dt; c.pitch = Math.max(-1.4, Math.min(1.4, c.pitch));
  }
  if (c.z > 40 || !isFinite(c.z)) resetToTrack(c);                          // safety net
  c.speed = fwd; c.lat = lat; c.drifting = drifting;
}
function landed(c, impact, angErr) {
  if (c !== me) return;
  const racing = state === "race" || state === "free";
  if (angErr > 1.1 && c.airT > 0.25) {                                       // landed on the nose or the back: crash
    c.crash = 1.3; c.tumble = 0; thud(20); shake = 0.7; landingDust(c.x, c.y, c.gh, c.vx, c.vy, 12);
    if (racing) flash("CRASH!", 900); return;
  }
  if (impact > 6) { thud(impact); landingDust(c.x, c.y, c.gh, c.vx, c.vy, Math.min(10, Math.round(impact/2))); shake = Math.min(0.6, impact*0.03); }
  if (angErr > 0.55) { c.vx *= 0.6; c.vy *= 0.6; if (racing) flash("ROUGH LANDING", 700); }
  else if (angErr < 0.22 && c.airT > 0.35) { if (racing) flash(c.airT > 0.8 ? "BIG AIR – CLEAN!" : "CLEAN LANDING", 700); }
  else if (impact > 16) { c.vx *= 0.9; c.vy *= 0.9; }
}
function resetToTrack(c) {
  const n = nearest(c.x, c.y, -1), i = (n.i - 3 + N) % N, t = T[i];
  Object.assign(c, { x: t.x, y: t.y, a: t.a, vx: 0, vy: 0, z: trackH(Ls[i]), vz: 0, lastGh: trackH(Ls[i]), idx: i, air: false, pitch: 0, pitchV: 0, crash: 0, tumble: 0, yr: 0, thr: 0, ax: 0 });
  c.mx = null;
}
function collideOthers() {
  for (const o of others.values()) {
    if (o.dx == null) continue;
    if (!o.bot && (o.ph === 1) !== (myPhase() === 1)) continue;   // racers and people just driving around don't bump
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
    const delta = best ? lapT - best : 0;
    if (!best || lapT < best) { best = lapT; localStorage.setItem("rc_best_" + TRACK.id, String(best)); saveGhost(); flash("BEST LAP " + fmt(lapT), 1200); submitLap(lapT); }
    else flash("LAP " + fmt(lapT) + "  +" + delta.toFixed(2), 1100);
    ghostRec = []; ghostRecT = 0;
    if (me.laps >= LAPS) finishRace(); else { beep(880, .12); if (me.laps === LAPS-1) flash("FINAL LAP", 1000); }
  }
}
function getSb() { return sb || (sb = window.supabase.createClient(SB_URL, SB_KEY, { realtime: { params: { eventsPerSecond: 30 } }, auth: { persistSession: false } })); }
function submitLap(t) {
  const ms = Math.round(t*1000); if (ms < 8000 || !me.name) return;
  try { getSb().from("rc_laps").insert({ track: TRACK.id, car: me.car, name: me.name.slice(0, 12), ms }).then(() => {}, () => {}); } catch {}
}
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
function progressScore(laps, idx, nextCp) {
  let p = idx; if (nextCp === 1 && idx > N*0.75) p = idx - N;
  return laps*N + p;
}

// ---------- camera / render ----------
let camH = 0, camInit = false, camY = 5;
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), camWant = new THREE.Vector3();
function render(dt) {
  if (!myMesh) myMesh = makeCar(me.color, null, me.car);
  myMesh.k = 110 + 130*(1 - setup.susp);
  myMesh.accLat = me.air ? 0 : (me.ay || 0); myMesh.accLong = me.air ? 0 : (me.ax || 0);
  poseCar(myMesh, me.x, me.y, me.z, me.a, me.pitch, me.steer, me.speed || 0, me.air || me.crash > 0, me.gh, dt, me.tumble);
  poseGhost(dt);
  for (const [id, o] of others) {
    let m = carMeshes.get(id);
    if (o.dx == null) { if (m) { m.dispose(); carMeshes.delete(id); } continue; }
    if (!m || m.color !== o.color || m.name !== o.name || m.car !== (o.car || "sct")) { if (m) m.dispose(); m = makeCar(o.color, o.name, o.car); m.color = o.color; m.name = o.name; m.car = o.car || "sct"; carMeshes.set(id, m); }
    const n = nearest(o.dx, o.dy, o.idx ?? -1); o.idx = n.i;
    const gh = groundAt(o.dx, o.dy, n.i, n.d);
    const z = Math.max(gh, o.dz || 0), air = z > gh + 0.12;
    const spd = (o.vx||0)*Math.cos(o.da) + (o.vy||0)*Math.sin(o.da);
    const sNow = sOf(o.dx, o.dy, n.i), slope = n.d <= TW/2 ? (trackH(sNow + 6) - trackH(sNow - 6))/(12*S) : 0;
    o.pitchV = (o.pitchV || 0) + ((air ? (o.dp || 0) : Math.atan(slope*Math.cos(angDiff(o.da, T[n.i].a)))) - (o.pitchV || 0))*Math.min(1, dt*8);
    poseCar(m, o.dx, o.dy, z, o.da, o.pitchV, o.steer || 0, spd, air, gh, dt, o.k || 0);
    if (!air) { carDust(o.dx, o.dy, gh, o.da, o.vx||0, o.vy||0, 0, n.d <= TW/2, false); trackMarks(o, o.dx, o.dy, o.da, gh, n.d <= TW/2); }
  }
  for (const [id, m] of carMeshes) if (!others.has(id)) { m.dispose(); carMeshes.delete(id); }
  if (state !== "menu" && !me.air) { carDust(me.x, me.y, me.gh, me.a, me.vx, me.vy, me.lat, !me.off, me.drifting); trackMarks(me, me.x, me.y, me.a, me.gh, !me.off && Math.hypot(me.vx, me.vy) > 30); }
  updateDust(dt);
  // cameras: chase, driver's stand (like a real RC driver watching from the rostrum), bumper
  if (!camInit) { camH = me.a; camInit = true; }
  camH += angDiff(me.a, camH)*Math.min(1, dt*3.0);
  const sp = Math.min(1, Math.hypot(me.vx, me.vy)/PH.maxF);
  const tx = me.x*S, tz = me.y*S, ch = Math.cos(camH), sh = Math.sin(camH);
  let wantFov = (W < H ? 76 : 60) + sp*7;
  if (camMode === 1) {
    const st = standPos();
    camera.position.set(st.x, st.y, st.z);
    camLook.set(tx, me.z + 0.8, tz); camera.lookAt(camLook);
    const d = camera.position.distanceTo(camLook);
    wantFov = Math.max(14, Math.min(55, 2*Math.atan(16/d)*180/Math.PI)) * (W < H ? 1.25 : 1);
    camPos.set(0, 0, 0);
  } else if (camMode === 2) {
    const fx = Math.cos(me.a), fy = Math.sin(me.a);
    camera.position.set(tx + fx*1.2, me.z + 1.55 + myMesh.sus, tz + fy*1.2);
    camLook.set(tx + fx*14, me.z + 1.3 + Math.tan(me.pitch)*12, tz + fy*14); camera.lookAt(camLook);
    wantFov = (W < H ? 85 : 72) + sp*8;
    camPos.set(0, 0, 0);
  } else {
    // free camera: drag to swing around the car, scroll / pinch to zoom
    if (!orbit.drag && Math.abs(orbit.yaw) > 0.001 && orbit.idle > 2.5) orbit.yaw *= Math.exp(-dt*1.5);   // slowly swings back behind you
    orbit.idle += dt;
    const dist = (10.5 + sp*3)*orbit.zoom, ang = camH + orbit.yaw;
    const ca = Math.cos(ang), sa = Math.sin(ang), flat = Math.cos(orbit.pitch), up = Math.sin(orbit.pitch);
    const high = 1.2 + dist*up + sp*1.0;
    camY += ((me.air ? Math.max(me.gh, me.z*0.6) : me.z) + high - camY)*Math.min(1, dt*(me.air ? 2.5 : 6));
    camWant.set(tx - ca*dist*flat, camY, tz - sa*dist*flat);
    if (camPos.lengthSq() === 0) camPos.copy(camWant);
    camPos.lerp(camWant, Math.min(1, dt*(orbit.drag ? 20 : 7)));
    camera.position.copy(camPos);
    const lookAhead = 5*Math.max(0, Math.cos(orbit.yaw));
    camLook.set(tx + ch*lookAhead, me.z + 1.4, tz + sh*lookAhead);
    camera.lookAt(camLook);
  }
  if (shake > 0) { camera.position.x += (Math.random()-.5)*shake; camera.position.y += (Math.random()-.5)*shake; shake = Math.max(0, shake - dt*1.8); }
  if (Math.abs(camera.fov - wantFov) > 0.05) { camera.fov += (wantFov - camera.fov)*Math.min(1, dt*(camMode === 1 ? 6 : 3)); camera.updateProjectionMatrix(); }
  // the sun's shadow box follows the player
  sunL.target.position.set(tx, 0, tz); sunL.position.copy(SUN_DIR).multiplyScalar(140).add(sunL.target.position);
  if (sky) sky.position.copy(camera.position);
  updateSnow(dt);
  renderer.render(scene, camera);
  drawMinimap();
}

// ---------- ghost of your best lap ----------
let ghostRec = [], ghostRecT = 0, ghostMesh = null, ghost = null;
function ghostData() { try { return JSON.parse(localStorage.getItem("rc_ghost_" + TRACK.id) || "null"); } catch { return null; } }
function recordGhost(dt) {
  if (state !== "race" || me.finished) return;
  ghostRecT += dt;
  if (ghostRecT >= 0.1) { ghostRecT -= 0.1; ghostRec.push(Math.round(me.x), Math.round(me.y), Math.round(me.z*10), Math.round(me.a*100), Math.round(me.pitch*100)); }
}
function saveGhost() { if (ghostRec.length > 20) { ghost = ghostRec.slice(); try { localStorage.setItem("rc_ghost_" + TRACK.id, JSON.stringify(ghost)); } catch {} } }
function poseGhost(dt) {
  const showIt = ghost && state === "race" && !me.finished;
  if (!showIt) { if (ghostMesh) ghostMesh.g.visible = ghostMesh.blob.visible = false; return; }
  if (!ghostMesh) {
    ghostMesh = makeCar("#9fd8ff", null, me.car);
    const ghostMat = new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.3, depthWrite: false });
    ghostMesh.g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.material = ghostMat; } });
  }
  const t = (performance.now() - lapStart)/1000, k = t/0.1, i = Math.floor(k), f = k - i, L = ghost.length/5;
  if (i < 0 || i >= L - 1) { ghostMesh.g.visible = ghostMesh.blob.visible = false; return; }
  ghostMesh.g.visible = true; ghostMesh.blob.visible = false;
  const g = (j, o) => ghost[j*5 + o];
  const x = g(i,0) + (g(i+1,0) - g(i,0))*f, y = g(i,1) + (g(i+1,1) - g(i,1))*f, z = (g(i,2) + (g(i+1,2) - g(i,2))*f)/10;
  const a = g(i,3)/100 + angDiff(g(i+1,3)/100, g(i,3)/100)*f, p = (g(i,4) + (g(i+1,4) - g(i,4))*f)/100;
  poseCar(ghostMesh, x, y, z, a, p, 0, 400, false, z, dt, 0);
}
// ---------- camera modes ----------
let camMode = 0;
const orbit = { yaw: 0, pitch: 0.29, zoom: 1, drag: false, idle: 99 };
(() => {
  const ptrs = new Map(); let pinch0 = 0, zoom0 = 1;
  const resetOrbit = () => { orbit.yaw = 0; orbit.pitch = 0.29; orbit.zoom = 1; };
  cv.addEventListener("pointerdown", e => { ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); cv.setPointerCapture(e.pointerId); orbit.drag = true; orbit.idle = 0;
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); zoom0 = orbit.zoom; } });
  cv.addEventListener("pointermove", e => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    if (ptrs.size === 1) {
      orbit.yaw -= (e.clientX - p.x)*0.008; orbit.pitch = Math.max(0.05, Math.min(1.25, orbit.pitch + (e.clientY - p.y)*0.006));
    }
    p.x = e.clientX; p.y = e.clientY; orbit.idle = 0;
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch0 > 0) orbit.zoom = Math.max(0.45, Math.min(2.6, zoom0*pinch0/d)); }
  });
  const up = e => { ptrs.delete(e.pointerId); if (!ptrs.size) orbit.drag = false; };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  cv.addEventListener("wheel", e => { e.preventDefault(); orbit.zoom = Math.max(0.45, Math.min(2.6, orbit.zoom*Math.exp(e.deltaY*0.0012))); orbit.idle = 0; }, { passive: false });
  cv.addEventListener("dblclick", resetOrbit);
  let lastTap = 0; cv.addEventListener("pointerup", () => { const n = performance.now(); if (n - lastTap < 300) resetOrbit(); lastTap = n; });
  cv.style.touchAction = "none";
})();
const CAM_NAMES = ["CHASE CAM", "DRIVER STAND", "BUMPER CAM"];
function cycleCam() { camMode = (camMode + 1) % 3; if (state !== "menu") flash(CAM_NAMES[camMode], 700); }
function standPos() {
  // a raised driver stand beside the start straight, like at a real RC track
  const t = T[(N - 30) % N], d = TW/2 + 120;
  return { x: (t.x - Math.sin(t.a)*d)*S, y: 16, z: (t.y + Math.cos(t.a)*d)*S };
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
// ---------- bots ----------
// A bot follows the racing line, brakes for corners based on how sharp they are, and flies the same jumps you do.
const BOT_LEVELS = {
  easy:   { label: "Easy",   speed: 0.70, grip: 0.72, accel: 0.70, wobble: 26, mistakes: 0.06 },
  medium: { label: "Medium", speed: 0.85, grip: 0.86, accel: 0.85, wobble: 14, mistakes: 0.025 },
  hard:   { label: "Hard",   speed: 0.98, grip: 1.00, accel: 1.00, wobble: 5,  mistakes: 0.0 },
};
const BOT_NAMES = { easy: ["Rookie Rex", "Pebbles", "Slowpoke"], medium: ["Dusty", "Rally Ray", "Mudflap"], hard: ["Blaze", "Apex", "Nitro Nia"] };
const BOT_COLORS = ["#2b7bff", "#ffd21f", "#2fbf4a", "#a24bff", "#ff5fa2", "#ff8a1f"];
let botLevel = null;
function makeBots(level) {
  for (const id of [...others.keys()]) if (others.get(id).bot) others.delete(id);
  botLevel = level;
  const cars = CARS.map(c => c.id).filter(id => id !== "monster");
  BOT_NAMES[level].forEach((name, k) => {
    const color = BOT_COLORS.filter(c => c !== me.color)[k];
    others.set("bot" + k, { bot: true, lvl: BOT_LEVELS[level], pace: [1.0, 0.965, 0.93][k], name, color, car: cars[(k*2 + level.length) % cars.length], x: null });
  });
}
function initBot(o, slot) {
  const g = gridSpot(slot), t = T[g.i];
  o.s = sOf(g.x, g.y, g.i); if (o.s > LEN/2) o.s -= LEN;   // behind the line: lap 1 starts when it crosses
  o.lane = -Math.sin(t.a)*(g.x - t.x) + Math.cos(t.a)*(g.y - t.y);
  o.laneWant = o.lane; o.v = 0; o.dz = 0; o.vz = 0; o.lastGh = 0; o.dp = 0; o.idx = g.i; o.laps = 0; o.fin = false; o.time = 0; o.prog = -1e9;
  o.dx = g.x; o.dy = g.y; o.da = g.a; o.vx = 0; o.vy = 0; o.steer = 0; o.slow = 0; o.mx = null;
}
function trackAt(s) {   // position and heading on the centre line at distance s
  s = ((s % LEN) + LEN) % LEN;
  let lo = 0, hi = N; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (Ls[mid] <= s) lo = mid; else hi = mid; }
  const a = T[lo], b = T[(lo + 1) % N], f = (s - Ls[lo])/Math.max(1e-6, Ls[lo + 1] - Ls[lo]);
  return { x: a.x + (b.x - a.x)*f, y: a.y + (b.y - a.y)*f, a: a.a + angDiff(b.a, a.a)*f, i: lo };
}
function updateBots(dt) {
  if (!botLevel) return;
  const racing = state === "race";
  for (const o of others.values()) {
    if (!o.bot || o.s == null) continue;
    const L = o.lvl;
    if (racing || state === "free") {
      // look ahead: how sharp is the road coming up?
      let sharp = 0;
      for (const ahead of [60, 140, 240, 360]) {
        const p0 = trackAt(o.s + ahead), p1 = trackAt(o.s + ahead + 80);
        const k = Math.abs(angDiff(p1.a, p0.a))/80;
        const vk = Math.sqrt(1250*L.grip*o.pace/Math.max(k, 1e-4));
        sharp = Math.max(sharp, (o.v - vk)/(ahead + 40));
      }
      const top = 740*L.speed*o.pace*(o.fin ? 0.6 : 1);
      let want = top;
      if (sharp > 0) want = Math.max(150, o.v - sharp*400);
      if (o.slow > 0) { o.slow -= dt; want *= 0.45; }
      else if (L.mistakes && Math.random() < L.mistakes*dt) o.slow = 0.6 + Math.random()*0.8;   // easy bots make mistakes
      const air = o.dz > o.gh + 0.08;
      if (!air) o.v += Math.max(-1500*dt, Math.min(900*L.accel*dt*(1 - o.v/900), want - o.v));
      o.v = Math.max(0, o.v);
      // drift between racing lines, keep away from other cars
      if (Math.random() < dt*0.4) o.laneWant = (Math.random() - 0.5)*TW*0.5;
      for (const q of [me, ...others.values()]) {
        if (q === o || q.dx == null && q !== me) continue;
        const qx = q === me ? me.x : q.dx, qy = q === me ? me.y : q.dy, d = Math.hypot(qx - o.dx, qy - o.dy);
        if (d < 70) { const t = T[o.idx], latQ = -Math.sin(t.a)*(qx - t.x) + Math.cos(t.a)*(qy - t.y); o.laneWant = latQ > o.lane ? Math.max(-TW*0.4, latQ - 60) : Math.min(TW*0.4, latQ + 60); }
      }
      const wob = Math.sin(performance.now()*0.0013 + o.idx*0.1)*L.wobble;
      o.lane += (o.laneWant + wob - o.lane)*Math.min(1, dt*1.5);
      const prevS = o.s; o.s += o.v*dt;
      if (racing && !o.fin && Math.floor(o.s/LEN) > Math.floor(prevS/LEN)) {
        o.laps = Math.max(0, Math.floor(o.s/LEN));
        if (Math.floor(o.s/LEN) >= LAPS) { o.fin = true; o.time = (performance.now() - raceStart)/1000; if (me.finished) showResults(); }
      }
    }
    const p = trackAt(o.s), nx = -Math.sin(p.a), ny = Math.cos(p.a);
    const x = p.x + nx*o.lane, y = p.y + ny*o.lane;
    const headA = p.a + Math.atan2((o.laneWant - o.lane)*1.5, 200);
    o.steer = Math.max(-1, Math.min(1, angDiff(headA, o.da)*4));
    o.vx = (x - o.dx)/Math.max(dt, 1e-3); o.vy = (y - o.dy)/Math.max(dt, 1e-3);
    o.dx = x; o.dy = y; o.da = headA; o.idx = p.i;
    // same jumps as you: the ground throws the bot into the air
    const gh = trackH(((o.s % LEN) + LEN) % LEN); o.gh = gh;
    const gv = Math.max(-30, Math.min(30, (gh - o.lastGh)/Math.max(dt, 1e-3))); o.lastGh = gh;
    o.vz -= G*dt; o.dz += o.vz*dt;
    if (o.dz <= gh) { o.dz = gh; o.vz = Math.max(gv, -2); o.dp += (0 - o.dp)*Math.min(1, dt*10); }
    else o.dp += (Math.atan2(o.vz, Math.max(8, o.v*S))*0.6 - o.dp)*Math.min(1, dt*3);
    o.prog = Math.floor(o.s/LEN)*N + o.idx;
  }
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
if (/[?&]debug/.test(location.search)) window.__rc = { me, key, setTrack, get FEAT() { return FEAT; }, get T() { return T; }, get N() { return N; }, get track() { return TRACK.id; }, others, get LEN() { return LEN; } };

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
})();
