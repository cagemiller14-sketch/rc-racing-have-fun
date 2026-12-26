"use strict";
// Car models and how they are posed.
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
