"use strict";
// Car models (sculpted in code, cached and shared) and how they are posed.
// Local car space: +x forward, +y up, +z the car's right side. Tyres touch y = 0.
const CARS = [
  { id: "sct", name: "Short Course", emoji: "🛻", desc: "All-rounder", wrF: 0.78, wrR: 0.78, twF: 0.66, twR: 0.66, wx: [1.45, -1.4], wz: [1.08, 1.12], drop: 0.24, labelY: 3.7, phys: {} },
  { id: "buggy", name: "Buggy", emoji: "🏎️", desc: "Light & nimble", wrF: 0.6, wrR: 0.74, twF: 0.42, twR: 0.7, wx: [1.55, -1.45], wz: [1.12, 1.15], shockH: 0.68, labelY: 3.1, phys: { mu: 1.08, drive: 1600, vMax: 790, I: 180, h: 4 } },
  { id: "truggy", name: "Truggy", emoji: "🚙", desc: "Big & stable", wrF: 0.92, wrR: 0.92, twF: 0.74, twR: 0.74, wx: [1.75, -1.75], wz: [1.32, 1.32], shockH: 0.78, labelY: 3.6, phys: { mu: 1.02, drive: 1550, vMax: 770, I: 240, h: 5.5, a: 18, b: 16 } },
  { id: "monster", name: "Monster Truck", emoji: "🚚", desc: "Huge wheels, tips in turns", wrF: 1.3, wrR: 1.3, twF: 1.0, twR: 1.0, wx: [1.55, -1.55], wz: [1.45, 1.45], chassisY: 1.4, shockH: 1.25, rearSteer: 0.6, visSteer: 0.4, drop: 0.24, labelY: 4.8, phys: { mu: 0.98, drive: 1350, vMax: 640, I: 240, h: 6, a: 15, b: 17, rearSteer: 0.6 } },
  { id: "rally", name: "Rally Car", emoji: "🚗", desc: "Fast & grippy, hates grass", wrF: 0.58, wrR: 0.58, twF: 0.5, twR: 0.5, wx: [1.4, -1.35], wz: [0.98, 0.98], shockH: 0.62, visSteer: 0.42, drop: 0.2, labelY: 3.3, phys: { mu: 1.0, muOff: 0.55, drive: 1500, vMax: 820, I: 200, h: 4 } },
  { id: "stadium", name: "Stadium Truck", emoji: "🏁", desc: "Wide & planted", wrF: 0.8, wrR: 0.8, twF: 0.78, twR: 0.78, wx: [1.5, -1.5], wz: [1.25, 1.25], shockH: 0.76, labelY: 3.4, phys: { mu: 1.03, drive: 1500, vMax: 770, I: 200, h: 5 } },
];
const carById = (id) => CARS.find(c => c.id === id) || CARS[0];

const CarKit = (() => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a)*t, cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const FONT = "'Russo One', Impact, 'Arial Black', sans-serif";
  // smooth curve through points that never overshoots (monotone cubic)
  function sp(pts) {
    const p = pts.slice().sort((a, b) => a[0] - b[0]), n = p.length, d = [], m = [];
    for (let i = 0; i < n - 1; i++) d.push((p[i+1][1] - p[i][1])/(p[i+1][0] - p[i][0]));
    m.push(d[0]); for (let i = 1; i < n - 1; i++) m.push(d[i-1]*d[i] <= 0 ? 0 : 2*d[i-1]*d[i]/(d[i-1] + d[i])); m.push(d[n-2]);
    return x => {
      if (x <= p[0][0]) return p[0][1]; if (x >= p[n-1][0]) return p[n-1][1];
      let i = 0; while (x > p[i+1][0]) i++;
      const h = p[i+1][0] - p[i][0], t = (x - p[i][0])/h, t2 = t*t, t3 = t2*t;
      return (2*t3 - 3*t2 + 1)*p[i][1] + (t3 - 2*t2 + t)*h*m[i] + (3*t2 - 2*t3)*p[i+1][1] + (t3 - t2)*h*m[i+1];
    };
  }

  // ---------- shared detail texture: sidewall lettering, carbon, mesh grille, stickers ----------
  const AT = 1024, RECT = { white: [0, 790, 1024, 234], side: [0, 0, 512, 512], carbon: [520, 8, 240, 240], mesh: [776, 8, 240, 240], tread: [520, 264, 240, 240], rim: [776, 264, 240, 240], batt: [8, 520, 496, 120], motor: [520, 520, 240, 112], plate: [776, 520, 240, 112], lens: [520, 648, 112, 112], vent: [648, 648, 112, 112], coil: [900, 656, 112, 112] };
  const uvr = (k, pad = 2) => { const r = RECT[k]; return [(r[0] + pad)/AT, 1 - (r[1] + r[3] - pad)/AT, (r[0] + r[2] - pad)/AT, 1 - (r[1] + pad)/AT]; };
  const atlas = canvasTex(AT, AT, (c) => {
    const box = (k, fn) => { const r = RECT[k]; c.save(); c.translate(r[0], r[1]); c.beginPath(); c.rect(-4, -4, r[2] + 8, r[3] + 8); c.clip(); fn(r[2], r[3]); c.restore(); };
    c.fillStyle = "#1c1b1a"; c.fillRect(0, 0, AT, 780); c.fillStyle = "#fff"; c.fillRect(0, 780, AT, 244);
    box("side", w => {
      const r = w/2; c.fillStyle = "#1b1a19"; c.fillRect(0, 0, w, w); c.translate(r, r);
      for (let i = 0; i < 180; i++) { c.save(); c.rotate(i/180*Math.PI*2); c.fillStyle = "rgba(255,255,255,.055)"; c.fillRect(r*0.9, -1.4, r*0.1, 2.8); c.restore(); }
      for (const q of [0.655, 0.69, 0.885]) { c.strokeStyle = "rgba(255,255,255,.14)"; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r*q, 0, 7); c.stroke(); }
      const ring = (txt, mid, size, col) => { c.font = `${size}px ${FONT}`; c.fillStyle = col; c.textAlign = "center"; c.textBaseline = "middle"; const rad = r*0.785, tot = c.measureText(txt).width; let a = mid - tot/rad/2;
        for (const ch of txt) { const wd = c.measureText(ch).width; a += wd/rad/2; c.save(); c.rotate(a); c.translate(0, -rad); c.fillText(ch, 0, 0); c.restore(); a += wd/rad/2; } };
      ring("DIRTKING", 0, 40, "#e9e6df"); ring("DIRTKING", Math.PI, 40, "#e9e6df"); ring("CLAWTRAC 2.2", Math.PI/2, 22, "#a8a49c"); ring("CLAWTRAC 2.2", -Math.PI/2, 22, "#a8a49c");
      const g = c.createRadialGradient(0, 0, r*0.6, 0, 0, r); g.addColorStop(0, "rgba(125,92,62,0)"); g.addColorStop(0.75, "rgba(125,92,62,.10)"); g.addColorStop(1, "rgba(125,92,62,.42)"); c.fillStyle = g; c.fillRect(-r, -r, w, w);
    });
    box("carbon", w => { c.fillStyle = "#17181a"; c.fillRect(0, 0, w, w); for (let y = 0; y < w; y += 10) for (let x = 0; x < w; x += 10) { const k = ((x + y)/10) % 4 < 2; c.fillStyle = k ? "#33363a" : "#1b1c1f"; c.fillRect(x, y, 9, 9); } });
    box("mesh", w => { c.fillStyle = "#070809"; c.fillRect(0, 0, w, w); c.strokeStyle = "#4a4e54"; c.lineWidth = 4; for (let j = -1; j < 11; j++) for (let i = -1; i < 9; i++) { const x = i*30 + (j & 1)*15, y = j*26; c.beginPath(); for (let k = 0; k < 7; k++) { const a = k*Math.PI/3 + Math.PI/6; c.lineTo(x + Math.cos(a)*16, y + Math.sin(a)*16); } c.stroke(); } });
    box("tread", w => { c.fillStyle = "#1a1816"; c.fillRect(0, 0, w, w); c.fillStyle = "#4a4139"; for (const [x, y, a, b] of [[24, 14, 50, 60], [24, 134, 50, 60], [90, 70, 60, 56], [90, 190, 60, 50], [166, 14, 50, 60], [166, 134, 50, 60], [0, 74, 16, 50], [0, 194, 16, 46], [224, 74, 16, 50], [224, 194, 16, 46]]) c.fillRect(x, y, a, b); });
    box("rim", w => { const r = w/2; c.fillStyle = "#101113"; c.fillRect(0, 0, w, w); c.translate(r, r); c.strokeStyle = "#fff"; c.lineWidth = 18; c.beginPath(); c.arc(0, 0, r - 10, 0, 7); c.stroke(); c.lineWidth = 20; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(i*Math.PI/3)*r*0.9, Math.sin(i*Math.PI/3)*r*0.9); c.stroke(); } c.fillStyle = "#fff"; c.beginPath(); c.arc(0, 0, r*0.24, 0, 7); c.fill(); c.fillStyle = "#333"; c.beginPath(); c.arc(0, 0, r*0.11, 0, 7); c.fill(); });
    box("batt", (w, h) => { const g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, "#0d2f66"); g.addColorStop(1, "#1a75d8"); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = "#ffd21f"; c.fillRect(0, h - 22, w, 8); c.fillStyle = "#fff"; c.font = `56px ${FONT}`; c.textBaseline = "middle"; c.fillText("OHMZILLA", 18, 46); c.font = `26px ${FONT}`; c.fillText("7600 mAh", 344, 34); c.fillText("2S  120C", 344, 64); });
    box("motor", (w, h) => { c.fillStyle = "#c4161c"; c.fillRect(0, 0, w, h); c.fillStyle = "#111"; c.fillRect(0, h*0.62, w, h*0.38); c.fillStyle = "#fff"; c.font = `40px ${FONT}`; c.textAlign = "center"; c.fillText("TORQ 13.5", w/2, h*0.46); });
    box("plate", (w, h) => { c.fillStyle = "#f2f2ee"; c.fillRect(0, 0, w, h); c.strokeStyle = "#15171b"; c.lineWidth = 8; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = "#15171b"; c.font = `58px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("RUSH", w/2, h/2 + 4); });
    box("lens", w => { const g = c.createRadialGradient(w/2, w/2, 4, w/2, w/2, w/2); g.addColorStop(0, "#fff"); g.addColorStop(.35, "#fffbe8"); g.addColorStop(.6, "#b9c0c6"); g.addColorStop(.8, "#f4f6f8"); g.addColorStop(1, "#767d85"); c.fillStyle = g; c.fillRect(0, 0, w, w); });
    box("vent", w => { c.fillStyle = "#050505"; c.fillRect(0, 0, w, w); c.fillStyle = "#3d4046"; for (let y = 6; y < w; y += 22) c.fillRect(0, y, w, 8); });
    box("coil", (w) => { c.fillStyle = "#222"; c.fillRect(0, 0, w, w); c.fillStyle = "#fff"; for (let y = 0; y < w; y += 16) c.fillRect(0, y, w, 9); });
  });

  // ---------- geometry collector: every part is merged into one buffer with its own colour, roughness, metalness and glow ----------
  const tc = new THREE.Color(), tv = V(0, 0, 0), WHITE = (() => { const u = uvr("white", 20); return [(u[0]+u[2])/2, (u[1]+u[3])/2]; })();
  const MAT = {  // [roughness, metalness, glow]
    satin: [0.55, 0.0, 0], rubber: [0.92, 0, 0], alu: [0.3, 0.85, 0], ano: [0.28, 0.75, 0], chrome: [0.12, 0.95, 0], glass: [0.05, 0.55, 0], gloss: [0.2, 0.05, 0], steel: [0.35, 0.8, 0], carbon: [0.35, 0.15, 0], lamp: [0.15, 0.1, LOW ? 0.7 : 1.7], lens: [0.08, 0.1, 0.35],
  };
  class Soup {
    constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.r = []; this.i = []; }
    add(g, o = {}) {
      if (!g) return this;
      const base = this.p.length/3, P = g.attributes.position, Nn = g.attributes.normal, Uv = g.attributes.uv, m = o.m, nm = m && new THREE.Matrix3().getNormalMatrix(m);
      tc.set(o.c ?? 0xffffff); const cr = tc.r, cg = tc.g, cb = tc.b, rm = MAT[o.k || "satin"], uv = o.uv && uvr(o.uv, 5), met = LOW ? rm[1]*0.6 : rm[1];
      for (let i = 0; i < P.count; i++) {
        tv.fromBufferAttribute(P, i); if (m) tv.applyMatrix4(m); this.p.push(tv.x, tv.y, tv.z);
        tv.fromBufferAttribute(Nn, i); if (m) tv.applyMatrix3(nm).normalize(); this.n.push(tv.x, tv.y, tv.z);
        if (o.rawUv) this.u.push(Uv.getX(i), Uv.getY(i)); else if (uv) this.u.push(lerp(uv[0], uv[2], cl(Uv.getX(i))), lerp(uv[1], uv[3], cl(Uv.getY(i)))); else this.u.push(WHITE[0], WHITE[1]);
        this.c.push(cr, cg, cb); this.r.push(rm[0], met, rm[2]);
      }
      const flip = m && m.determinant() < 0, id = g.index, cnt = id ? id.count : P.count;
      for (let k = 0; k < cnt; k += 3) { const a = base + (id ? id.getX(k) : k), b = base + (id ? id.getX(k+1) : k+1), c = base + (id ? id.getX(k+2) : k+2); if (flip) this.i.push(a, c, b); else this.i.push(a, b, c); }
      if (o.mir) this.add(g, { ...o, mir: false, m: new THREE.Matrix4().makeScale(1, 1, -1).multiply(m || new THREE.Matrix4()) });
      return this;
    }
    // dust settles on the lower parts
    dusty(y0, y1, amt) { const d = new THREE.Color("#8a6a4a"); for (let i = 0; i < this.p.length; i += 3) { const k = (1 - sstep(y0, y1, this.p[i+1]))*amt*(0.6 + 0.8*hash2(i, 7)); if (this.r[i+2] > 0) continue; this.c[i] = lerp(this.c[i], d.r, k); this.c[i+1] = lerp(this.c[i+1], d.g, k); this.c[i+2] = lerp(this.c[i+2], d.b, k); this.r[i] = lerp(this.r[i], 0.9, k); this.r[i+1] *= 1 - k; } return this; }
    geo() {
      const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n);
      g.setAttribute("position", F(this.p, 3)); g.setAttribute("normal", F(this.n, 3)); g.setAttribute("uv", F(this.u, 2));
      if (this.c.length) { g.setAttribute("color", F(this.c, 3)); g.setAttribute("rme", F(this.r, 3)); }
      g.setIndex(this.i); g.cut = this.cut; g.computeBoundingSphere(); return g;
    }
  }
  const T = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(s, s, s));
  // box with softened edges; fn(v) can reshape it (taper, rake...)
  function cbox(w, h, d, ch = 0.03, fn, D = 1) {
    if (D === 0) { const g = new THREE.BoxGeometry(w, h, d); if (fn) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { tv.fromBufferAttribute(p, i); fn(tv); p.setXYZ(i, tv.x, tv.y, tv.z); } g.computeVertexNormals(); } return g; }
    ch = Math.min(ch, w*0.45, h*0.45, d*0.45);
    const P = [], U2 = [], I = [], hs = [w/2, h/2, d/2], id = (sx, sy, sz, ax) => ((sx > 0 ? 1 : 0) + (sy > 0 ? 2 : 0) + (sz > 0 ? 4 : 0))*3 + ax;
    for (let k = 0; k < 8; k++) for (let ax = 0; ax < 3; ax++) { const s = [k & 1 ? 1 : -1, k & 2 ? 1 : -1, k & 4 ? 1 : -1], v = s.map((q, a) => q*(a === ax ? hs[a] : hs[a] - ch)); P.push(v);
      U2.push(ax === 0 ? 0.5 + v[2]/d : 0.5 + v[0]/w, ax === 1 ? 0.5 + v[2]/d : 0.5 + v[1]/h); }
    const a = V(0,0,0), b = V(0,0,0), c = V(0,0,0);
    const tri = (i, j, k) => { a.fromArray(P[i]); b.fromArray(P[j]).sub(a); c.fromArray(P[k]).sub(a); const nn = b.cross(c); if (nn.dot(a) < 0) I.push(i, k, j); else I.push(i, j, k); };
    for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) { const q = [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u, v]) => { const e = [0,0,0]; e[ax] = s; e[(ax+1)%3] = u; e[(ax+2)%3] = v; return id(e[0], e[1], e[2], ax); }); tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]);
      for (const v of [-1, 1]) if (s) { const b1 = (ax+1)%3, c1 = (ax+2)%3, e = [0,0,0]; e[ax] = s; e[b1] = v; e[c1] = -1; const e2 = e.slice(); e2[c1] = 1; const q2 = [id(...e, ax), id(...e2, ax), id(...e2, b1), id(...e, b1)]; tri(q2[0], q2[1], q2[2]); tri(q2[0], q2[2], q2[3]); } }
    for (let k = 0; k < 8; k++) tri(k*3, k*3 + 1, k*3 + 2);
    const g = new THREE.BufferGeometry(), out = []; for (const v of P) { tv.fromArray(v); if (fn) fn(tv); out.push(tv.x, tv.y, tv.z); }
    g.setAttribute("position", new THREE.Float32BufferAttribute(out, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U2, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  function cyl(p, q, r, seg = 10, r2 = r, open = false) {
    const a = V(...p), b = V(...q), g = new THREE.CylinderGeometry(r2, r, a.distanceTo(b), seg, 1, open);
    g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()), V(1, 1, 1))); return g;
  }
  const tube = (pts, r, seg, n) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, "centripetal"), n, r, seg);
  function plate(pts, depth, bev = 0.015, D = 1) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: D > 0, bevelSize: bev, bevelThickness: bev, bevelSegments: 1 }); g.translate(0, 0, -depth/2); return g; }

  // ---------- body shells: a side surface and a top surface joined by a rounded shoulder, with wheel arches cut out ----------
  function grid(S0, ni, nj, fn, flip) {
    const base = S0.p.length/3;
    for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) { const v = fn(i, j); S0.p.push(v[0], v[1], v[2]); S0.u.push(v[3] ?? WHITE[0], v[4] ?? WHITE[1]); S0.n.push(0, 0, 0); }
    const st = S0.i.length;
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) { const a = base + i*(nj+1) + j, b = a + nj + 1; if (flip) S0.i.push(a, b+1, b, a, a+1, b+1); else S0.i.push(a, b, b+1, a, b+1, a+1); }
    const P = S0.p, N2 = S0.n;
    for (let k = st; k < S0.i.length; k += 3) { const [a, b, c] = [S0.i[k]*3, S0.i[k+1]*3, S0.i[k+2]*3];
      const ux = P[b]-P[a], uy = P[b+1]-P[a+1], uz = P[b+2]-P[a+2], vx = P[c]-P[a], vy = P[c+1]-P[a+1], vz = P[c+2]-P[a+2], x = uy*vz-uz*vy, y = uz*vx-ux*vz, z = ux*vy-uy*vx;
      for (const q of [a, b, c]) { N2[q] += x; N2[q+1] += y; N2[q+2] += z; } }
  }
  function weld(S0, ang) {     // smooth across patch seams, keep hard creases
    const map = new Map(), P = S0.p, N2 = S0.n, out = new Float32Array(N2.length), cs = Math.cos(ang);
    const L = []; for (let i = 0; i < N2.length; i += 3) { L.push(Math.hypot(N2[i], N2[i+1], N2[i+2]) || 1e-9); const k = Math.round(P[i]*500) + "," + Math.round(P[i+1]*500) + "," + Math.round(P[i+2]*500); if (!map.has(k)) map.set(k, []); map.get(k).push(i); }
    for (const a of map.values()) for (const i of a) { let x = 0, y = 0, z = 0; for (const j of a) { const d = (N2[i]*N2[j] + N2[i+1]*N2[j+1] + N2[i+2]*N2[j+2])/(L[i/3]*L[j/3]); if (d >= cs || i === j) { x += N2[j]; y += N2[j+1]; z += N2[j+2]; } } const l = Math.hypot(x, y, z) || 1; out[i] = x/l; out[i+1] = y/l; out[i+2] = z/l; }
    S0.n = Array.from(out);
  }
  // paint sheet layout (fractions of height): top view, right side, left side, wing
  const RG = { T: [0, 0.42], R: [0.42, 0.665], L: [0.665, 0.91], W: [0.91, 1] };
  const uTop = (A, x, z) => [(x - A.x0)/(A.x1 - A.x0), 1 - lerp(RG.T[0], RG.T[1], cl((z + A.zm)/(2*A.zm), 0.004, 0.996))];
  const uSide = (A, x, y, right) => { const r = right ? RG.R : RG.L; return [(x - A.x0)/(A.x1 - A.x0), 1 - lerp(r[0], r[1], cl((A.y1 - y)/(A.y1 - A.y0), 0.005, 0.995))]; };
  function sideZ(d, x, y, w) {
    let z = w;
    if (d.tum != null) { const h = y - d.base; z -= d.tum*h + (d.tumC || 0)*h*h; }
    else { const m = d.mid; if (y < m) z -= (d.tl ?? 0.08)*((m - y)/0.8)**2; else z -= (d.tt ?? 0.06)*((y - m)/0.6)**2; if (d.crease) z += d.crease*(1 - sstep(0, 0.16, Math.abs(y - (d.creaseY ?? m)))); }
    for (const a of d.arches || []) { const e = Math.hypot((x - a.x)/a.rx, (y - a.y)/a.ry); z += a.fl*(1 - sstep(1.0, 1 + (a.fw ?? 0.32), e)); }
    return z;
  }
  function roundPoly(pts, rad, segs, sub) {
    const out = [[...pts[0]]];
    for (let i = 1; i < pts.length; i++) {
      const a = out[out.length-1], b = pts[i], c = pts[i+1];
      let end = b, arc = [];
      if (c) { const l1 = Math.hypot(b[0]-a[0], b[1]-a[1]), l2 = Math.hypot(c[0]-b[0], c[1]-b[1]), r = Math.min(rad, l1*0.45, l2*0.45), p = [b[0] + (a[0]-b[0])/l1*r, b[1] + (a[1]-b[1])/l1*r], q = [b[0] + (c[0]-b[0])/l2*r, b[1] + (c[1]-b[1])/l2*r]; end = p;
        for (let k = 1; k <= segs; k++) { const t = k/segs; arc.push([(1-t)*(1-t)*p[0] + 2*t*(1-t)*b[0] + t*t*q[0], (1-t)*(1-t)*p[1] + 2*t*(1-t)*b[1] + t*t*q[1]]); } }
      for (let k = 1; k <= sub; k++) out.push([lerp(a[0], end[0], k/sub), lerp(a[1], end[1], k/sub)]);
      out.push(...arc);
    }
    return out;
  }
  function loft(paint, trim, A, d, D) {
    const nS = [3, 5, 8][D], nR = [1, 2, 4][D], nT = d.nT ? d.nT[D] : [2, 4, 7][D], st = [], fe = d.front, re = d.rear;
    if (d.prof) for (const [x, y] of roundPoly(d.prof, d.pr ?? 0.14, [1, 2, 4][D], [1, 2, 4][D])) st.push({ x, ys: y, yc: y + (d.crown || 0), w: d.w(x), b: Math.min(d.base, y - 0.005) });
    else {
      const xs = new Set(), n = [12, 15, 24][D]; for (let i = 0; i <= n; i++) xs.add(lerp(d.xR + re.rx, d.xF - fe.rx, i/n));
      const ne = [2, 3, 6][D]; for (let i = 1; i <= ne; i++) { const s = Math.sin(i/ne*Math.PI/2); xs.add(d.xF - fe.rx + fe.rx*s); xs.add(d.xR + re.rx - re.rx*s); }
      for (const a of d.arches || []) { const na = [6, 10, 15][D]; for (let i = 0; i <= na; i++) xs.add(a.x + a.rx*Math.cos(i/na*Math.PI)*0.9995); }
      for (const x of d.cuts || []) { xs.add(x - 0.012); xs.add(x + 0.012); }
      let l = [...xs].filter(x => x >= d.xR && x <= d.xF).sort((a, b) => a - b); const keep = new Set((d.cuts || []).flatMap(x => [x - 0.012, x + 0.012]));
      l = l.filter((x, i) => i === 0 || i === l.length - 1 || keep.has(x) || (x - l[i-1] > (D === 2 ? 0.018 : 0.05) && ![...keep].some(k => Math.abs(k - x) < 0.02)));
      for (const x of l) {
        const kf = 1 - Math.sqrt(1 - cl((x - d.xF + fe.rx)/fe.rx)**2), kr = 1 - Math.sqrt(1 - cl((d.xR + re.rx - x)/re.rx)**2);
        const ys = d.ys(x) - kf*fe.ry - kr*re.ry; let b = d.b(x) + kf*(fe.rb || 0) + kr*(re.rb || 0);
        for (const a of d.arches || []) { const e = (x - a.x)/a.rx; if (Math.abs(e) < 1) b = Math.max(b, a.y + a.ry*Math.sqrt(1 - e*e)); }
        st.push({ x, ys, yc: d.yc(x) - kf*fe.ry - kr*re.ry, w: d.w(x) - kf*fe.rw - kr*re.rw, b: Math.min(b, ys - 0.03) });
      }
    }
    if (d.prof) st.reverse(); // always tail to nose
    const mid = nS + Math.ceil(nR/2), rows = nS + nR + nT, tz = d.topZ || [];
    const pt = (s, j) => {
      const h = s.ys - s.b, r = Math.min(d.r ?? 0.12, h*0.6), y0 = s.ys - r; let y, z;
      if (j <= nS) { y = lerp(s.b, y0, (j/nS)**(d.arches ? 1.35 : 1)); z = sideZ(d, s.x, y, s.w); }
      else { const z0 = sideZ(d, s.x, y0, s.w);
        if (j <= nS + nR) { const f = (j - nS)/nR*Math.PI/2; y = y0 + r*Math.sin(f); z = z0 - r*(1 - Math.cos(f)); }
        else { const k = j - nS - nR, zE = z0 - r; if (k <= tz.length) z = Math.min(tz[k-1], zE*(1 - k*0.02)); else { const zs = tz.length ? Math.min(tz[tz.length-1], zE*(1 - tz.length*0.02)) : zE; z = zs*(1 - (k - tz.length)/(nT - tz.length)); }
          const f = z/zE; y = lerp(s.yc, s.ys, d.q ? d.q(f) : f*f) + (d.bump ? d.bump(s.x, z) : 0); } }
      const bx = d.bow && zc(s) > 0.02 ? d.bow(s.x)*(1 - (z/Math.max(0.1, s.w))**2) : 0;
      return [s.x + bx, y, z];
    };
    const zc = s => s.ys - s.b, n = st.length - 1;
    for (const sd of [1, -1]) grid(paint, n, mid, (i, j) => { const v = pt(st[i], j); return [v[0], v[1], v[2]*sd, ...uSide(A, v[0], v[1], sd > 0)]; }, sd < 0);
    const m2 = rows - mid; grid(paint, n, m2*2, (i, j) => { const o = j <= m2, v = pt(st[i], o ? mid + j : rows - (j - m2)); const z = o ? v[2] : -v[2]; return [v[0], v[1], z, ...uTop(A, v[0], z)]; });
    if (!d.prof) for (const [s, f] of [[st[n], 1], [st[0], -1]]) { const nz = D ? 6 : 2; const top = s.ys;
      grid(paint, rows, nz, (j, k) => { const v = pt(s, j), z = v[2]*(1 - 2*k/nz); return [v[0] + f*(d.capB ?? 0.05)*(1 - (z/s.w)**2), v[1], z, ...uTop(A, v[0] + f*(top - v[1] + 0.02), z)]; }, f > 0); }
    // folded lip along the bottom edge and arches gives the shell thickness
    if (D > 0 && !d.prof) { const lip = new Soup(); for (const sd of [1, -1]) { grid(lip, n, 1, (i, j) => { const v = pt(st[i], 0); return [v[0], v[1] - (j ? 0 : 0.012), (v[2] + (j ? 0.012 : -0.09))*sd]; }, sd < 0); grid(lip, n, 1, (i, j) => { const v = pt(st[i], 0); return [v[0], v[1] + (j ? 0.028 : -0.0), (v[2] + 0.014)*sd]; }, sd < 0); }
      weld(lip, 0.5); trim.add(lip.geo0(), { c: 0x141518, k: "satin" }); }
    d.pt = pt;
  }
  Soup.prototype.geo0 = function () { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); return g; };
  // rounded window patch on the cabin side: corners given at the bottom and top edge
  function winSide(trim, d, yl, yh, xl0, xr0, xl1, xr1, D, k = "glass", c = 0x26323c) {
    const go = (grow, off, col, kk) => { const S1 = new Soup(), m = D ? 8 : 3, h = yh - yl + grow*2, rc = Math.min(0.09, h*0.3);
      for (const sd of [1, -1]) grid(S1, D ? 6 : 2, m, (i, j) => { const f = j/m, y = yl - grow + h*f, dy = Math.min(y - (yl - grow), yh + grow - y), ins = D ? rc - Math.sqrt(Math.max(0, rc*rc - Math.max(0, rc - dy)**2)) : 0; const a = lerp(xl0, xl1, f) - grow + ins, b = lerp(xr0, xr1, f) + grow - ins, x = lerp(a, b, i/(D ? 6 : 2)); return [x, y, (sideZ(d, x, y, d.w(x)) + off)*sd]; }, sd < 0);
      weld(S1, 0.8); trim.add(S1.geo0(), { c: col, k: kk }); };
    if (D) go(0.035, 0.008, 0x0a0b0d, "satin"); go(0, 0.017, c, k);
  }
  // window on the windshield / rear glass: between two profile points
  function winTop(trim, d, a, b, fa, fb, sa, sb, D, k = "glass", c = 0x26323c) {
    const go = (grow, off, col, kk) => { const S1 = new Soup(), m = D ? 8 : 3, nz = D ? 8 : 2, L = Math.hypot(b[0]-a[0], b[1]-a[1]), nx = -(b[1]-a[1])/L*Math.sign(a[0]-b[0] || 1), ny = Math.abs(b[0]-a[0])/L, g = grow/L; const nnx = (a[1]-b[1])*(a[0] > b[0] ? -1 : 1)/L;
      grid(S1, m, nz, (i, j) => { const t = i/m, f = lerp(fa - g, fb + g, t), dl = Math.min(t, 1 - t)*(fb - fa + 2*g)*L, rc = 0.09, ins = D ? rc - Math.sqrt(Math.max(0, rc*rc - Math.max(0, rc - dl)**2)) : 0; const x = lerp(a[0], b[0], f), y = lerp(a[1], b[1], f), w = d.w(x);
        const zE = sideZ(d, x, y - 0.05, w) - (d.r ?? 0.12), z = ((zE*lerp(sa, sb, t) + grow - ins))*(1 - 2*j/nz), q = z/zE, bx = d.bow ? d.bow(x)*(1 - (z/w)**2) : 0; return [x + bx + nnx*off, y + (d.crown || 0)*(1 - q*q) + ny*off, z]; }, a[0] > b[0]);
      weld(S1, 0.8); trim.add(S1.geo0(), { c: col, k: kk }); };
    if (D) go(0.035, 0.012, 0x0a0b0d, "satin"); go(0, 0.024, c, k);
  }
  // a painted extra piece (mirror, scoop, pod): each triangle takes its paint from the matching view
  function addPaint(paint, A, g, m, mir) {
    g = g.index ? g.toNonIndexed() : g; const P = g.attributes.position, N2 = g.attributes.normal;
    for (const s of mir ? [1, -1] : [1]) for (let k = 0; k < P.count; k += 3) {
      const q = [], nn = []; for (let i = 0; i < 3; i++) { tv.fromBufferAttribute(P, k + i); if (m) tv.applyMatrix4(m); q.push([tv.x, tv.y, tv.z*s]); tv.fromBufferAttribute(N2, k + i); if (m) tv.transformDirection(m); nn.push([tv.x, tv.y, tv.z*s]); }
      if (s < 0) { q.reverse(); nn.reverse(); }
      const az = Math.abs(nn[0][2] + nn[1][2] + nn[2][2])/3, base = paint.p.length/3, side = az > 0.6, zz = q[0][2];
      for (let i = 0; i < 3; i++) { paint.p.push(...q[i]); paint.n.push(...nn[i]); paint.u.push(...(side ? uSide(A, q[i][0], q[i][1], zz > 0) : uTop(A, q[i][0], q[i][2]))); }
      paint.i.push(base, base + 1, base + 2);
    }
  }
  // race wing: curved foil with a kicked-up trailing edge, painted end plates and struts
  function wing(late, trim, A, w, D) {
    const nz = D ? 10 : 2, nc = [2, 5, 9][D], y = (t, z) => w.y + 0.10*Math.sin(t*Math.PI)*w.len + (t > 0.72 ? (t - 0.72)**2*w.len*2.4 : 0) + 0.05*(1 - (z/(w.w/2))**2), x = t => w.x + w.len/2 - w.len*t;
    const uv = (t, z) => [0.01 + (z/w.w + 0.5)*0.74, 1 - lerp(RG.W[0] + 0.003, RG.W[1] - 0.003, t)];
    grid(late, nc, nz, (i, j) => { const t = i/nc, z = w.w*(j/nz - 0.5); return [x(t), y(t, z) + 0.03*Math.sin(Math.min(1, t*3)*Math.PI/2)*(1 - t*0.6), z, ...uv(t, z)]; });
    grid(late, nc, nz, (i, j) => { const t = i/nc, z = w.w*(j/nz - 0.5); return [x(t), y(t, z) - 0.02*(1 - t*0.6), z, 0.005, 1 - lerp(RG.W[0], RG.W[1], 0.5)]; }, true);
    const L = w.len, e = plate([[-L*0.62, -0.08], [-L*0.66, 0.26], [-L*0.5, 0.34], [L*0.3, 0.2], [L*0.56, 0.04], [L*0.5, -0.12], [L*0.1, -0.2], [-L*0.3, -0.2]], 0.03, 0.008, D);
    const u = e.attributes.uv, p = e.attributes.position; for (let i = 0; i < p.count; i++) u.setXY(i, 0.77 + 0.22*cl(p.getX(i)/(L*1.36) + 0.5), 1 - lerp(RG.W[1] - 0.004, RG.W[0] + 0.004, cl((p.getY(i) + 0.22)/0.58)));
    const E = new Soup(); E.add(e, { rawUv: true, m: T(w.x, w.y + 0.02, w.w/2) }); const e2 = e.clone(), u2 = e2.attributes.uv; for (let i = 0; i < u2.count; i++) u2.setX(i, 0.77 + 0.99 - u2.getX(i)); E.add(e2, { rawUv: true, m: T(w.x, w.y + 0.02, -w.w/2) }); late.extra = E;
    for (const s of w.post || [0.32]) { trim.add(plate([[-0.14, 0], [0.12, 0], [0.02, w.h], [-0.2, w.h]], 0.04, 0.01, D), { m: T(w.x + (w.px ?? 0.2), w.y - w.h + 0.03, s), c: 0x17181b, k: "satin", mir: true }); if (D) trim.add(cyl([w.x + 0.02, w.y + 0.1, s], [w.x + 0.02, w.y + 0.16, s], 0.05, 8), { c: 0xd3d7dc, k: "alu", mir: true }); }
  }

  // ---------- running gear ----------
  const ANO = { sct: 0x1f6fe8, buggy: 0x7d3cf0, truggy: 0xe23b2e, monster: 0x57c61c, rally: 0xd79a1e, stadium: 0xff7a1a };
  function lamp(tr, x, y, z, r, D, ry = 0, mir = true, pod) {
    const m = T(x, y, z, 0, -ry, 0);
    if (pod) tr.add(cyl([-0.16, 0, 0], [0.02, 0, 0], r*0.8, D ? 14 : 8, r*1.12), { m, c: 0x1a1b1e, k: "satin", mir });
    else if (D) tr.add(new THREE.TorusGeometry(r*1.06, r*0.13, 5, 18).rotateY(Math.PI/2), { m, c: 0xb9bec4, k: "chrome", mir });
    tr.add(new THREE.CircleGeometry(r, D ? 16 : 8).rotateY(Math.PI/2).translate(0.026, 0, 0), { m, c: 0xfff6e0, k: "lamp", uv: "lens", mir });
  }
  function chassis(k) { k.tr.cut = k.tr.i.length;      // everything after this is chassis: the garage lifts the body off
    const { tr, D, s } = k, f = s.wx[0], r = s.wx[1], cy = s.chassisY ?? Math.min(s.wrF, s.wrR)*0.75, ano = ANO[s.id], hw = k.chW || 0.56, c0 = D === 0;
    k.cy = cy;
    const pl = [[r - 0.5, -0.28], [r - 0.1, -0.34], [r + 0.75, -hw], [f - 0.95, -hw], [f - 0.3, -0.34], [f + 0.5, -0.24], [f + 0.5, 0.24], [f - 0.3, 0.34], [f - 0.95, hw], [r + 0.75, hw], [r - 0.1, 0.34], [r - 0.5, 0.28]];
    tr.add(plate(pl, 0.05, 0.015, D), { m: T(0, cy - 0.06, 0, -Math.PI/2), c: 0x8d99a6, k: "alu" });
    if (!c0) tr.add(plate(pl.map(p => [p[0]*0.93, p[1]*0.86]), 0.03, 0.01, 0), { m: T(0, cy + 0.0, 0, -Math.PI/2), c: 0x1b1c1f, k: "satin" });
    // battery, motor, speed control, gearboxes
    tr.add(cbox(1.35, 0.3, 0.44, 0.04, null, D), { m: T(0.12, cy + 0.2, -0.27), c: 0xffffff, k: "gloss", uv: "batt" });
    const mx = r + 0.72, mg = cyl([mx, cy + 0.26, 0.06], [mx, cy + 0.26, 0.56], 0.21, c0 ? 8 : 18); tr.add(mg, { c: 0xffffff, k: "ano", uv: "motor" });
    if (D) { for (let i = 0; i < (D === 2 ? 6 : 3); i++) tr.add(cyl([mx, cy + 0.26, 0.14 + i*(D === 2 ? 0.06 : 0.12)], [mx, cy + 0.26, 0.165 + i*(D === 2 ? 0.06 : 0.12)], 0.245, 16), { c: ano, k: "ano" });
      tr.add(cbox(0.42, 0.24, 0.4, 0.04), { m: T(0.62, cy + 0.17, 0.27), c: 0x202226, k: "satin" }); tr.add(cbox(0.34, 0.05, 0.3, 0.02), { m: T(0.62, cy + 0.31, 0.27), c: ano, k: "ano" });
      tr.add(tube([[0.5, cy + 0.3, 0.3], [0.1, cy + 0.5, 0.34], [mx + 0.25, cy + 0.42, 0.36], [mx, cy + 0.28, 0.56]], 0.026, 5, 14), { c: 0xd01c1c, k: "satin" });
      tr.add(tube([[0.5, cy + 0.3, 0.2], [0.1, cy + 0.46, 0.16], [mx + 0.3, cy + 0.44, 0.2], [mx, cy + 0.3, 0.58]], 0.026, 5, 14), { c: 0x1c4fd0, k: "satin" });
      for (const x of [f, r]) { tr.add(cyl([x, s.wrR*0.98 + (cy > 1 ? -0.0 : 0), -0.3], [x, s.wrR*0.98, 0.3], 0.13, 12), { c: 0x2a2c30, k: "satin" }); tr.add(cbox(0.1, 0.1, 0.7, 0.02), { m: T(x, cy + 0.06, 0), c: ano, k: "ano" }); } }
    for (const x of [f, r]) tr.add(cbox(0.55, Math.max(0.36, s.wrR*0.5), 0.46, 0.06, null, D), { m: T(x, cy + 0.22, 0), c: 0x1a1b1e, k: "satin" });
    // carbon shock towers
    const th = s.wrR + (s.shockH ?? 0.95) - cy + 0.06; for (const [x, dir] of [[f, -1], [r, 1]]) { const w = Math.min(k.twW || 0.6, s.wz[0]*0.56);
      tr.add(plate([[-0.22, 0], [0.22, 0], [0.3, th*0.5], [w, th*0.86], [w, th], [w*0.55, th], [0.12, th*0.74], [-0.12, th*0.74], [-w*0.55, th], [-w, th], [-w, th*0.86], [-0.3, th*0.5]], 0.05, 0.01, D), { m: T(x + dir*0.2, cy, 0, 0, Math.PI/2), c: 0xffffff, k: "carbon", uv: "carbon" }); }
    // bumper and skid plate
    const bx = k.bump ?? f + 0.9; if (bx) {
      tr.add(cbox(0.2, 0.26, k.bumpW || 1.2, 0.07, v => { v.x -= (v.z/((k.bumpW || 1.2)/2))**2*0.22; }, D), { m: T(bx, cy + 0.13 + (k.bumpY || 0), 0), c: 0x191a1d, k: "satin" });
      tr.add(cbox(bx - f - 0.05, 0.05, 0.62, 0.02, v => { v.y += Math.max(0, v.x)*(k.bumpY ? -0.05 : 0.25); }, D), { m: T((bx + f)/2 + 0.05, cy - 0.02, 0), c: 0x232428, k: "satin" });
    }
  }
  const RIMS = { sct: { n: 6, twin: 1, c: 0x23262b, ring: 0xd9dde2, k: "gloss" }, buggy: { n: 0, c: 0xf6f6f2, ring: 0xf6f6f2, k: "gloss" }, truggy: { n: 0, c: 0xffcf1a, ring: 0x1d1f23, k: "gloss" }, monster: { n: 5, c: 0xdfe3e8, ring: 0x57c61c, k: "chrome", fat: 1 }, rally: { n: 5, twin: 1, c: 0xd2a23a, ring: 0xd2a23a, k: "ano", thin: 1 }, stadium: { n: 5, c: 0xe9ecef, ring: 0xff7a1a, k: "chrome" } };
  function wheelGeo(s, front, D) {
    const S0 = new Soup(), R = front ? s.wrF : s.wrR, w = front ? s.twF : s.twR, rim = RIMS[s.id], rib = s.id === "buggy" && front, road = s.id === "rally", kh = road ? 0.03 : rib ? 0.035 : R*0.075, rb = R - kh, br = R*(road ? 0.7 : 0.62);
    const seg = [18, 22, 28][D], half = [[br, 0.36], [br + 0.015, 0.45], [R*0.75, 0.5], [R*0.87, 0.495], [rb*0.965, 0.45], [rb, 0.37], [rb*1.004, 0.15]], pr = D ? half : [half[0], half[2], half[4], half[5]];
    const pts = [...pr.map(p => new THREE.Vector2(p[0], p[1]*w)), ...pr.slice().reverse().map(p => new THREE.Vector2(p[0], -p[1]*w))].reverse();
    const ty = new THREE.LatheGeometry(pts, seg); ty.rotateX(Math.PI/2); const pp = ty.attributes.position, uu = ty.attributes.uv, ur = uvr("side");
    for (let i = 0; i < pp.count; i++) uu.setXY(i, lerp(ur[0], ur[2], 0.5 + pp.getX(i)/R*0.495), lerp(ur[1], ur[3], 0.5 + pp.getY(i)/R*0.495));
    // make sure faces look outwards
    { const n0 = ty.attributes.normal; let sm = 0; for (let i = 0; i < pp.count; i++) sm += (pp.getX(i)*n0.getX(i) + pp.getY(i)*n0.getY(i)); if (sm < 0) { const id = ty.index.array; for (let i = 0; i < id.length; i += 3) { const t = id[i]; id[i] = id[i+1]; id[i+1] = t; } ty.computeVertexNormals(); } }
    S0.add(ty, { rawUv: true, k: "rubber", c: 0xffffff });
    // tread blocks
    const block = (lx, h, lz, tp) => { const g = new THREE.BoxGeometry(lx, h, lz), p = g.attributes.position; for (let i = 0; i < p.count; i++) { if (p.getY(i) > 0) p.setXYZ(i, p.getX(i)*tp, p.getY(i), p.getZ(i)*tp); } g.computeVertexNormals(); g.setIndex([...g.index.array].filter((_, i) => i < 18 || i >= 24)); return g; };
    const put = (g, an, r, z, tilt, tw, c) => S0.add(g, { m: new THREE.Matrix4().makeRotationZ(-an).multiply(T(0, r, z, tilt, tw)), k: "rubber", c });
    if (D) {
      const n = Math.round((road ? 34 : rib ? 30 : 17)*(D === 2 ? 1 : 0.7)*(R > 1 ? 1.25 : 1)), pitch = Math.PI*2*R/n, C1 = 0x2f2b27, C2 = 0x35302a;
      if (rib) { for (const z of [-0.32, -0.11, 0.11, 0.32]) { const g = new THREE.CylinderGeometry(R, R, w*0.12, seg, 1, false); g.rotateX(Math.PI/2); S0.add(g, { m: T(0, 0, z*w), k: "rubber", c: C1 }); } }
      else { const ctr = block(pitch*(road ? 0.72 : 0.5), kh*2, w*(road ? 0.2 : 0.21), 0.8), sh = block(pitch*(road ? 0.7 : 0.55), kh*2, w*0.17, 0.78);
        for (let i = 0; i < n; i++) { const a = i/n*Math.PI*2, h = Math.PI/n;
          put(ctr, a, rb, w*0.13, 0, road ? 0 : 0.25, C2); put(ctr, a + h, rb, -w*0.13, 0, road ? 0 : -0.25, C2);
          put(sh, a + h*0.9, rb - 0.004, w*0.385, 0.2, 0, C1); put(sh, a + h*0.1, rb - 0.004, -w*0.385, -0.2, 0, C1);
          if (D === 2 && !road) { const lug = block(pitch*0.42, kh*1.3, w*0.1, 0.8); put(lug, a + h*0.9, rb*0.94, w*0.475, 1.15, 0, C1); } } }
    } else { const g = new THREE.CylinderGeometry(R, R, w*0.8, seg, 1, true); g.rotateX(Math.PI/2); const id = g.toNonIndexed(), u = id.attributes.uv, q = id.attributes.position; for (let i = 0; i < u.count; i++) { const t3 = Math.floor(i/6); u.setXY(i, cl(q.getZ(i)/(w*0.8) + 0.5), cl(u.getX(i)*seg - t3)); } S0.add(id, { k: "rubber", uv: "tread" }); }
    // rim: barrel, beadlock ring with bolts, spokes or dish, hex nut
    const zo = w*0.44, L2 = (a, sg = seg) => { const g = new THREE.LatheGeometry(a.map(p => new THREE.Vector2(p[0], p[1])), sg); g.rotateX(Math.PI/2); return g; };
    if (D === 0) { const cg = new THREE.CircleGeometry(br*1.03, seg); S0.add(cg, { m: T(0, 0, zo*0.9), uv: rim.n ? "rim" : null, c: rim.c, k: rim.k }); S0.add(new THREE.CircleGeometry(br, 10), { m: T(0, 0, -zo*0.8, 0, Math.PI), c: 0x17181a }); if (!rim.n) S0.add(cyl([0, 0, zo*0.9], [0, 0, zo*0.9 + 0.08], 0.1, 6), { c: ANO[s.id], k: "ano" }); return S0.dusty(-9, -8, 0).geo(); }
    // profile direction: outer lip to centre gives faces towards +z
    const ringP = [[br*0.86, zo - 0.02], [br*0.88, zo + 0.045], [br*1.03, zo + 0.045], [br*1.05, zo - 0.01]], fix = g => { const n0 = g.attributes.normal; let z = 0; for (let i = 0; i < n0.count; i++) z += n0.getZ(i); if (z < 0) { const id = g.index.array; for (let i = 0; i < id.length; i += 3) { const t = id[i]; id[i] = id[i+1]; id[i+1] = t; } g.computeVertexNormals(); } return g; };
    S0.add(fix(L2(ringP)), { c: rim.ring, k: rim.k === "gloss" ? "alu" : "ano" });
    if (!road) for (let i = 0; i < (D === 2 ? 10 : 5); i++) { const a = i/(D === 2 ? 10 : 5)*Math.PI*2; S0.add(cyl([Math.cos(a)*br*0.955, Math.sin(a)*br*0.955, zo + 0.03], [Math.cos(a)*br*0.955, Math.sin(a)*br*0.955, zo + 0.075], R*0.034, 6), { c: 0x3a3d42, k: "steel" }); }
    if (rim.n) {
      S0.add(fix(L2([[0.001, w*0.12], [br*0.5, w*0.12], [br*0.8, w*0.16], [br*0.87, zo]])), { c: 0x14161a, k: "satin" });
      const cnt = rim.n*(rim.twin ? 2 : 1); for (let i = 0; i < cnt; i++) { const a = (rim.twin ? (Math.floor(i/2) + (i & 1 ? 0.17 : -0.17)) : i)/rim.n*Math.PI*2, wd = R*(rim.fat ? 0.22 : rim.thin ? 0.055 : rim.twin ? 0.075 : 0.15), ln = br*0.8;
        S0.add(cbox(ln, wd, w*0.12, 0.02, v => { const t = v.x/ln + 0.5; v.z += lerp(-w*0.06, 0, t*t); if (!rim.thin) v.y *= lerp(1.25, 0.8, t); }, D), { m: new THREE.Matrix4().makeRotationZ(a).multiply(T(br*0.08 + ln/2, 0, zo - w*0.07)), c: rim.c, k: rim.k }); }
      S0.add(cyl([0, 0, w*0.1], [0, 0, zo - w*0.03], br*0.24, 14, br*0.2), { c: rim.c, k: rim.k });
    } else {
      S0.add(fix(L2([[0.001, zo - w*0.1], [br*0.22, zo - w*0.1], [br*0.3, zo - w*0.02], [br*0.62, zo + 0.02], [br*0.8, zo - w*0.04], [br*0.87, zo]])), { c: rim.c, k: rim.k });
      for (let i = 0; i < 5; i++) { const a = i/5*Math.PI*2; S0.add(cyl([Math.cos(a)*br*0.46, Math.sin(a)*br*0.46, zo - 0.03], [Math.cos(a)*br*0.46, Math.sin(a)*br*0.46, zo + 0.022], br*0.075, 8), { c: 0x101113, k: "satin" }); }
    }
    S0.add(cyl([0, 0, zo - w*0.1], [0, 0, zo + 0.03], br*0.15, 6), { c: ANO[s.id], k: "ano" }); S0.add(cyl([0, 0, zo], [0, 0, zo + 0.07], br*0.06, 8), { c: 0xcfd4d9, k: "steel" });
    S0.add(new THREE.CircleGeometry(br, seg/2), { m: T(0, 0, -w*0.2, 0, Math.PI), c: 0x1b1c1f }); S0.add(cyl([0, 0, -w*0.42], [0, 0, -w*0.15], br*0.4, 12), { c: 0x8b9097, k: "steel" });
    return S0.geo();
  }
  // suspension pieces: unit length along y (+y end sits on the chassis), stretched into place every frame
  function armGeo(s, D) { const S0 = new Soup(), big = s.wrR > 1 ? 1.35 : 1;
    for (const sd of [-1, 1]) S0.add(cbox(0.1*big, 1, 0.09*big, 0.02, v => { const t = v.y + 0.5; v.x += sd*lerp(0.05, 0.27, t)*big; }, D), { c: 0x1b1c1f, k: "satin" });
    if (D) { S0.add(cbox(0.36*big, 0.08, 0.07*big, 0.02), { m: T(0, 0.12, 0), c: 0x1b1c1f }); S0.add(cbox(0.24*big, 0.16, 0.2*big, 0.03), { m: T(0, -0.46, 0), c: ANO[s.id], k: "ano" }); S0.add(cyl([-0.36*big, 0.47, 0], [0.36*big, 0.47, 0], 0.028*big, 6), { c: 0xd6dadf, k: "steel" }); }
    return S0.geo(); }
  function shockGeo(s, D) { const S0 = new Soup(), b = s.wrR > 1 ? 1.45 : 1, spc = { sct: 0xf2c418, buggy: 0x2a7fff, truggy: 0xe23b2e, monster: 0x8be02a, rally: 0xff7a1a, stadium: 0xf3f3f3 }[s.id];
    if (D === 0) { const g = new THREE.CylinderGeometry(0.12*b, 0.12*b, 0.85, 6, 1, true); return S0.add(g, { c: spc, uv: "coil", k: "gloss" }).geo(); }
    S0.add(cyl([0, 0.0, 0], [0, 0.42, 0], 0.075*b, 10), { c: 0xc8ced5, k: "alu" }); S0.add(cyl([0, 0.4, 0], [0, 0.5, 0], 0.1*b, 10), { c: ANO[s.id], k: "ano" }); S0.add(cyl([0, 0.27, 0], [0, 0.31, 0], 0.125*b, 12), { c: ANO[s.id], k: "ano" });
    S0.add(cyl([0, -0.5, 0], [0, 0.02, 0], 0.028*b, 6), { c: 0xe6eaee, k: "chrome" }); S0.add(cyl([0, -0.44, 0], [0, -0.38, 0], 0.125*b, 12), { c: 0x1b1c1f });
    const tn = 6, sg = D === 2 ? 9 : 6, p = []; for (let i = 0; i <= tn*sg; i++) { const a = i/sg*Math.PI*2; p.push(V(Math.cos(a)*0.118*b, lerp(-0.37, 0.27, i/(tn*sg)), Math.sin(a)*0.118*b)); }
    S0.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), tn*sg, 0.021*b, D === 2 ? 4 : 3), { c: spc, k: "gloss" }); return S0.geo(); }
  function rodGeo() { const S0 = new Soup(); S0.add(cyl([0, -0.5, 0], [0, 0.5, 0], 0.03, 6), { c: 0xcdd3d9, k: "steel" }); for (const y of [-0.45, 0.45]) S0.add(cyl([0, y - 0.05, 0], [0, y + 0.05, 0], 0.055, 6), { c: 0x1b1c1f }); return S0.geo(); }

  // ---------- the six cars ----------
  const BUILD = {
    sct(k) {
      const { D, tr, pa, A } = k; k.bump = 2.5; k.bumpW = 2.2;
      const bed = (x, z) => x < -1.42 && x > -2.4 && Math.abs(z) < 1.05 ? -0.36 : 0;
      const d = { xF: 2.62, xR: -2.55, mid: 1.3, tl: 0.1, tt: 0.05, r: 0.13, crease: 0.03, creaseY: 1.5, w: sp([[-2.55, 1.36], [-1.4, 1.46], [-0.5, 1.4], [0.4, 1.4], [1.45, 1.46], [2.1, 1.4], [2.62, 1.22]]),
        ys: sp([[-2.55, 1.98], [-1.4, 2.02], [-0.5, 1.9], [0.5, 1.88], [1.4, 1.99], [2.0, 1.86], [2.62, 1.56]]), yc: sp([[-2.55, 1.96], [-1.2, 1.95], [0.7, 1.86], [1.5, 1.78], [2.1, 1.66], [2.62, 1.46]]), b: sp([[-2.55, 1.15], [-2.35, 1.05], [-0.5, 0.74], [0.5, 0.74], [2.4, 0.86], [2.62, 0.95]]),
        arches: [{ x: 1.45, y: 0.8, rx: 1.0, ry: 0.86, fl: 0.09 }, { x: -1.4, y: 0.8, rx: 1.0, ry: 0.86, fl: 0.09 }], front: { rx: 0.3, ry: 0.2, rw: 0.3, rb: 0.06 }, rear: { rx: 0.14, ry: 0.08, rw: 0.12, rb: 0.04 }, q: f => sstep(0.42, 0.86, f), cuts: [-1.42, -2.4], topZ: [1.065, 1.035], nT: [4, 6, 10],
        bump: (x, z) => bed(x, z) + 0.05*sstep(0.55, 0.45, Math.abs(z))*sstep(0.7, 0.9, x)*sstep(2.35, 2.0, x) };
      loft(pa, tr, A, d, D);
      const P = [[1.0, 1.84], [0.12, 2.52], [-0.92, 2.55], [-1.3, 1.9]], cab = { prof: P, base: 1.84, w: sp([[-1.3, 1.2], [0, 1.25], [1.0, 1.14]]), tum: 0.3, tumC: 0.05, r: 0.1, crown: 0.045, pr: 0.16, bow: sp([[-1.3, -0.06], [-0.9, 0], [0.1, 0], [0.6, 0.12], [1.0, 0.16]]) };
      loft(pa, tr, A, cab, D);
      winTop(tr, cab, P[0], P[1], 0.12, 0.88, 0.93, 0.93, D); winTop(tr, cab, P[2], P[3], 0.2, 0.75, 0.8, 0.8, D);
      winSide(tr, cab, 1.98, 2.36, -0.32, 0.6, -0.32, 0.1, D); if (D) winSide(tr, cab, 1.98, 2.36, -1.0, -0.46, -0.82, -0.46, D);
      // sail panels from cab to bed, spare wheel, ribs, roll bar
      addPaint(pa, A, cbox(1.0, 0.42, 0.09, 0.03, v => { if (v.y > 0) { v.x = lerp(-0.5, 0.5, (v.x + 0.5)); v.y = lerp(-0.19, 0.21, sstep(-0.5, 0.5, v.x)); v.z -= 0.08*sstep(-0.5, 0.5, v.x); } }, D), T(-1.62, 2.16, 1.14), true);
      tr.add(cbox(0.98, 0.03, 2.05, 0.01, null, 0), { m: T(-1.91, 1.62, 0), c: 0x17181b }); if (D) { for (let z = -0.8; z <= 0.8; z += 0.2) tr.add(cbox(0.92, 0.03, 0.07, 0.01), { m: T(-1.91, 1.645, z), c: 0x26282c }); }
      const sw = wheelGeo(carById("sct"), true, 0); tr.add(sw, { m: T(-1.88, 1.86, 0, -Math.PI/2 + 0.12, 0, 0.0, 0.62), rawUv: true, c: 0x777777, k: "rubber" });
      if (D) tr.add(cbox(0.1, 0.03, 1.5, 0.01), { m: T(-1.88, 2.08, 0), c: ANO.sct, k: "ano" });
      tr.add(tube([[-1.48, 1.7, 0.98], [-1.42, 2.3, 0.95], [-1.4, 2.62, 0.8], [-1.4, 2.66, 0], [-1.4, 2.62, -0.8], [-1.42, 2.3, -0.95], [-1.48, 1.7, -0.98]], 0.045, D ? 7 : 4, D ? 26 : 8), { c: 0x1a1b1e });
      if (D) for (const z of [0.7]) tr.add(tube([[-1.4, 2.58, z], [-1.9, 2.2, z + 0.12], [-2.34, 1.75, z + 0.2]], 0.038, 6, 8), { c: 0x1a1b1e, mir: true });
      // nose: grille, headlights, splitter, hood vents
      tr.add(cbox(0.08, 0.26, 1.25, 0.03, v => { v.x -= v.y*0.15; }, D), { m: T(2.63, 1.16, 0), c: 0xffffff, uv: "mesh", k: "gloss" });
      tr.add(cbox(0.1, 0.2, 0.44, 0.04, v => { v.x -= Math.max(0, v.z)*0.32; }, D), { m: T(2.62, 1.17, 0.86), c: 0x0c0d0f, k: "gloss", mir: true }); lamp(tr, 2.665, 1.175, 0.77, 0.082, D, 0.0); lamp(tr, 2.625, 1.175, 0.97, 0.07, D, 0.3);
      if (D) { tr.add(cbox(0.42, 0.02, 0.36, 0.008, v => { v.z += v.x*0.12; }), { m: T(1.35, 1.862, 0.34, 0, 0, -0.17), c: 0x55585e, uv: "vent", k: "satin", mir: true }); tr.add(cbox(0.03, 0.18, 0.62, 0.01), { m: T(-2.63, 1.24, 0), c: 0xffffff, uv: "plate", k: "gloss" }); tr.add(cbox(0.18, 0.12, 0.22, 0.04), { m: T(0.52, 2.06, 1.4), c: 0x141518, k: "gloss", mir: true }); tr.add(cbox(0.12, 0.05, 0.2, 0.015), { m: T(0.56, 2.03, 1.27), c: 0x141518, mir: true }); }
      tr.add(cbox(0.16, 0.2, 2.2, 0.05, null, D), { m: T(-2.52, 0.98, 0), c: 0x191a1d }); if (D) for (const z of [0.62]) tr.add(cbox(0.05, 0.42, 0.62, 0.02, v => { v.x -= (0.2 - v.y)*0.15; }), { m: T(-2.42, 0.72, z + 0.25), c: 0x141414, k: "rubber", mir: true });
      k.tail.add(cbox(0.05, 0.34, 0.14, 0.02, null, D), { m: T(-2.55, 1.68, 1.13), mir: true, c: 0xffffff });
    },
    rally(k) {
      const { D, tr, pa, A } = k; k.bump = 0; k.twW = 0.5;
      const d = { xF: 2.32, xR: -2.2, mid: 0.95, tl: 0.05, tt: 0.05, r: 0.1, crease: 0.028, creaseY: 1.1, w: sp([[-2.2, 1.02], [-1.35, 1.16], [0, 1.15], [1.4, 1.16], [2.0, 1.08], [2.32, 0.92]]),
        ys: sp([[-2.2, 1.42], [-1.35, 1.46], [0, 1.42], [1.3, 1.42], [1.9, 1.26], [2.32, 1.02]]), yc: sp([[-2.2, 1.44], [0.6, 1.44], [1.3, 1.38], [1.9, 1.22], [2.32, 0.98]]), b: sp([[-2.2, 0.5], [-1.9, 0.42], [0, 0.34], [1.9, 0.36], [2.32, 0.4]]),
        arches: [{ x: 1.4, y: 0.6, rx: 0.77, ry: 0.68, fl: 0.11, fw: 0.24 }, { x: -1.35, y: 0.6, rx: 0.75, ry: 0.68, fl: 0.11, fw: 0.24 }], front: { rx: 0.34, ry: 0.2, rw: 0.3, rb: 0.02 }, rear: { rx: 0.24, ry: 0.1, rw: 0.18, rb: 0.05 }, capB: 0.09, q: f => sstep(0.5, 0.95, f), nT: [3, 5, 8],
        bump: (x, z) => 0.045*sstep(0.62, 0.45, Math.abs(z))*sstep(0.75, 1.05, x)*sstep(2.05, 1.6, x) };
      loft(pa, tr, A, d, D);
      const P = [[1.02, 1.42], [0.12, 2.02], [-1.12, 2.06], [-1.98, 1.46]], cab = { prof: P, base: 1.4, w: sp([[-1.98, 0.98], [-1, 1.05], [0.1, 1.07], [1.02, 1.0]]), tum: 0.3, tumC: 0.08, r: 0.1, crown: 0.04, pr: 0.2, bow: sp([[-1.98, -0.1], [-1.3, -0.03], [-0.9, 0], [0.1, 0], [0.6, 0.1], [1.02, 0.16]]) };
      loft(pa, tr, A, cab, D);
      winTop(tr, cab, P[0], P[1], 0.1, 0.88, 0.94, 0.94, D); winTop(tr, cab, P[2], P[3], 0.2, 0.86, 0.9, 0.9, D);
      winSide(tr, cab, 1.52, 1.9, -0.42, 0.72, -0.42, 0.18, D); winSide(tr, cab, 1.52, 1.9, -1.5, -0.55, -1.14, -0.55, D);
      wing(k.wing, tr, A, { x: -1.98, y: 2.16, len: 0.56, w: 1.9, h: 0.55, post: [0.5], px: 0.28 }, D);
      // mirrors, roof scoop, hood vents, lamp pod, splitter, diffuser, mud flaps, exhaust
      addPaint(pa, A, cbox(0.2, 0.15, 0.24, 0.05, null, D), T(0.66, 1.62, 1.2), true); tr.add(cbox(0.08, 0.05, 0.2, 0.015, null, D), { m: T(0.68, 1.56, 1.06), c: 0x141518, mir: true });
      addPaint(pa, A, cbox(0.42, 0.13, 0.42, 0.04, v => { if (v.x < 0) { v.y = Math.min(v.y, -0.045); v.z *= 0.8; } }, D), T(-0.32, 2.12, 0)); tr.add(cbox(0.02, 0.09, 0.34, 0.008, null, 0), { m: T(-0.108, 2.125, 0), c: 0x050505 });
      if (D) { tr.add(cbox(0.3, 0.02, 0.3, 0.008), { m: T(1.35, 1.415, 0.36, 0, 0, -0.16), c: 0x55585e, uv: "vent", mir: true }); }
      tr.add(cbox(0.12, 0.2, 1.3, 0.04, v => { v.x -= v.z*v.z*0.25; }, D), { m: T(2.12, 1.3, 0), c: 0x17181b }); for (const z of [0.18, 0.5]) lamp(tr, 2.19 - z*z*0.25, 1.33, z, 0.135, D, z*0.2, true, true);
      tr.add(cbox(0.1, 0.24, 1.0, 0.03, null, D), { m: T(2.37, 0.62, 0), c: 0xffffff, uv: "mesh", k: "gloss" }); tr.add(cbox(0.24, 0.15, 0.42, 0.05, v => { v.x -= v.z*0.75; }, D), { m: T(2.18, 0.98, 0.76), c: 0xe8f0f6, k: "lens", uv: "lens", mir: true });
      tr.add(cbox(0.42, 0.045, 2.1, 0.02, v => { v.x -= v.z*v.z*0.22*(v.x > 0 ? 1 : 0); }, D), { m: T(2.28, 0.37, 0), c: 0xffffff, uv: "carbon", k: "carbon" });
      tr.add(cbox(0.36, 0.2, 1.5, 0.04, v => { if (v.x < 0) v.y += 0.06; }, D), { m: T(-2.1, 0.48, 0), c: 0x17181b }); if (D) { for (const z of [-0.45, -0.15, 0.15, 0.45]) tr.add(cbox(0.3, 0.18, 0.03, 0.01), { m: T(-2.22, 0.46, z), c: 0x222428 }); tr.add(cyl([-2.36, 0.55, 0.62], [-2.05, 0.55, 0.62], 0.075, 12, 0.075, true), { c: 0xc9ced3, k: "chrome" }); }
      for (const x of [1.4 - 0.82, -1.35 - 0.8]) tr.add(cbox(0.03, 0.4, 0.42, 0.01, null, 0), { m: T(x, 0.36, 0.98, 0, 0, -0.1), c: 0xb51f1f, k: "satin", mir: true });
      tr.add(cbox(1.5, 0.12, 0.1, 0.03, null, D), { m: T(0.03, 0.36, 1.12), c: 0x17181b, mir: true });
      k.tail.add(cbox(0.1, 0.18, 0.44, 0.04, v => { v.x += Math.max(0, v.z)*0.45; }, D), { m: T(-2.23, 1.2, 0.74), mir: true });
      if (D) tr.add(cbox(0.03, 0.17, 0.5, 0.01), { m: T(-2.31, 0.92, 0), c: 0xffffff, uv: "plate", k: "gloss" });
    },
    monster(k) {
      const { D, tr, pa, A } = k; k.bump = 0; k.chW = 0.5; k.twW = 0.7;
      const d = { xF: 2.5, xR: -2.45, mid: 2.6, tl: 0.03, tt: 0.05, r: 0.12, crease: 0.035, creaseY: 2.62, w: sp([[-2.45, 1.1], [-1.5, 1.16], [0, 1.15], [1.5, 1.16], [2.2, 1.12], [2.5, 1.02]]),
        ys: sp([[-2.45, 3.02], [-0.8, 3.0], [0.7, 3.0], [1.6, 2.98], [2.2, 2.88], [2.5, 2.76]]), yc: sp([[-2.45, 3.02], [0.7, 3.04], [1.6, 3.0], [2.2, 2.9], [2.5, 2.78]]), b: sp([[-2.45, 2.28], [-2.3, 2.2], [0, 2.08], [2.3, 2.14], [2.5, 2.2]]),
        arches: [{ x: 1.55, y: 1.55, rx: 1.16, ry: 1.18, fl: 0.13, fw: 0.16 }, { x: -1.55, y: 1.55, rx: 1.16, ry: 1.18, fl: 0.13, fw: 0.16 }], front: { rx: 0.18, ry: 0.1, rw: 0.14, rb: 0.03 }, rear: { rx: 0.1, ry: 0.05, rw: 0.06, rb: 0.03 }, q: f => sstep(0.5, 0.95, f), cuts: [-0.95, -2.34], topZ: [0.945, 0.915], nT: [4, 6, 9],
        bump: (x, z) => x < -0.95 && x > -2.34 && Math.abs(z) < 0.93 ? -0.4 : 0.07*sstep(0.72, 0.6, Math.abs(z))*sstep(0.8, 0.95, x)*sstep(2.42, 2.15, x) };
      loft(pa, tr, A, d, D);
      const P = [[0.92, 3.0], [0.36, 3.64], [-0.66, 3.67], [-0.88, 3.0]], cab = { prof: P, base: 2.98, w: sp([[-0.9, 1.04], [0.92, 1.03]]), tum: 0.22, tumC: 0.06, r: 0.1, crown: 0.04, pr: 0.14, bow: sp([[-0.9, -0.03], [-0.6, 0], [0.35, 0], [0.92, 0.1]]) };
      loft(pa, tr, A, cab, D);
      winTop(tr, cab, P[0], P[1], 0.12, 0.88, 0.95, 0.95, D); winTop(tr, cab, P[2], P[3], 0.18, 0.72, 0.9, 0.9, D); winSide(tr, cab, 3.1, 3.5, -0.62, 0.7, -0.52, 0.4, D);
      tr.add(cbox(1.36, 0.03, 1.8, 0.01, null, 0), { m: T(-1.64, 2.64, 0), c: 0x17181b }); if (D) for (let z = -0.7; z <= 0.71; z += 0.2) tr.add(cbox(1.3, 0.03, 0.07, 0.01), { m: T(-1.64, 2.665, z), c: 0x292b30 });
      // bed roll bar with lamps, roof light bar, blower through the hood, exhaust stacks
      for (const x of [-1.12, -1.32]) tr.add(tube([[x, 2.66, 0.85], [x, 3.5, 0.8], [x, 3.78, 0.6], [x, 3.8, 0], [x, 3.78, -0.6], [x, 3.5, -0.8], [x, 2.66, -0.85]], 0.05, D ? 8 : 4, D ? 24 : 8), { c: 0xd5dae0, k: "chrome" });
      if (D) tr.add(tube([[-1.32, 3.6, 0.76], [-1.8, 3.2, 0.8], [-2.26, 2.68, 0.82]], 0.045, 7, 8), { c: 0xd5dae0, k: "chrome", mir: true });
      for (const z of [0.18, 0.52]) lamp(tr, -1.02, 3.92, z, 0.115, D, 0, true, true);
      if (D) { tr.add(cbox(0.7, 0.2, 0.5, 0.04), { m: T(1.55, 3.12, 0), c: 0xb9bfc6, k: "alu" }); for (let i = 0; i < 5; i++) tr.add(cbox(0.03, 0.22, 0.52, 0.01), { m: T(1.3 + i*0.12, 3.13, 0), c: 0x8d949c, k: "alu" }); tr.add(cyl([1.95, 3.13, 0], [2.02, 3.13, 0], 0.13, 14), { c: 0x202226, k: "steel" }); }
      tr.add(cbox(0.5, 0.2, 0.56, 0.05, v => { if (v.x < 0) v.y *= 0.55; }, D), { m: T(1.52, 3.3, 0), c: ANO.monster, k: "ano" }); tr.add(cbox(0.02, 0.13, 0.46, 0.005, null, 0), { m: T(1.772, 3.3, 0), c: 0x050505 });
      // face: grille, twin round lamps, push bar
      tr.add(cbox(0.06, 0.34, 1.2, 0.03, null, D), { m: T(2.57, 2.5, 0), c: 0xffffff, uv: "mesh", k: "gloss" }); if (D) { tr.add(cbox(0.05, 0.05, 1.96, 0.02, v => { v.x -= v.z*v.z*0.06; }), { m: T(2.61, 2.69, 0), c: 0xd5dae0, k: "chrome" }); tr.add(cbox(0.05, 0.05, 1.96, 0.02, v => { v.x -= v.z*v.z*0.06; }), { m: T(2.61, 2.31, 0), c: 0xd5dae0, k: "chrome" }); }
      tr.add(cbox(0.06, 0.3, 0.36, 0.04, null, D), { m: T(2.53, 2.5, 0.8), c: 0x101113, k: "gloss", mir: true }); lamp(tr, 2.555, 2.5, 0.8, 0.125, D, 0.0);
      tr.add(tube([[2.3, 2.12, 0.82], [2.66, 2.14, 0.7], [2.72, 2.15, 0], [2.66, 2.14, -0.7], [2.3, 2.12, -0.82]], 0.075, D ? 8 : 4, D ? 18 : 6), { c: 0xd5dae0, k: "chrome" }); tr.add(tube([[-2.3, 2.16, 0.86], [-2.6, 2.17, 0.7], [-2.64, 2.18, 0], [-2.6, 2.17, -0.7], [-2.3, 2.16, -0.86]], 0.07, D ? 8 : 4, D ? 16 : 6), { c: 0xd5dae0, k: "chrome" });
      if (D) tr.add(cbox(0.16, 0.24, 0.12, 0.04), { m: T(0.62, 3.2, 1.2), c: 0xd5dae0, k: "chrome", mir: true });
      // tube frame, axles, body posts, links
      const cy = 1.4; for (const z of [0.5]) { tr.add(tube([[2.1, cy + 0.35, z*0.8], [0.9, cy - 0.05, z], [-0.9, cy - 0.05, z], [-2.1, cy + 0.35, z*0.8]], 0.065, D ? 8 : 4, D ? 20 : 6), { c: ANO.monster, k: "gloss", mir: true }); tr.add(tube([[2.1, cy + 0.4, z*0.8], [1.0, cy + 0.62, z], [-1.0, cy + 0.62, z], [-2.1, cy + 0.4, z*0.8]], 0.055, D ? 8 : 4, D ? 20 : 6), { c: ANO.monster, k: "gloss", mir: true });
        if (D) for (const [a, b] of [[-0.95, -0.3], [-0.3, 0.35], [0.35, 1.0]]) tr.add(cyl([a, cy - 0.04, z], [b, cy + 0.62, z], 0.042, 6), { c: ANO.monster, k: "gloss", mir: true }); }
      for (const x of [1.0, -1.0]) tr.add(cyl([x, cy + 0.5, 0.5], [x, 2.7, 0.62], 0.045, 6), { c: 0xb9bfc6, k: "alu", mir: true });
      k.tail.add(cbox(0.05, 0.34, 0.16, 0.03, null, D), { m: T(-2.46, 2.66, 0.94), mir: true });
      if (D) tr.add(cbox(0.03, 0.16, 0.5, 0.01), { m: T(-2.66, 2.36, 0), c: 0xffffff, uv: "plate", k: "gloss" });
    },
    stadium(k) {
      const { D, tr, pa, A } = k; k.bump = 2.5; k.bumpW = 1.15; k.twW = 0.62;
      const d = { xF: 2.36, xR: -2.3, mid: 1.0, tl: 0.1, tt: 0.05, r: 0.1, crease: 0.025, creaseY: 1.15, w: sp([[-2.3, 0.74], [-1.5, 0.82], [-0.5, 0.92], [0.3, 0.9], [0.9, 0.66], [1.4, 0.5], [2.36, 0.4]]),
        ys: sp([[-2.3, 1.62], [-1.0, 1.56], [0.4, 1.44], [1.4, 1.18], [2.36, 0.86]]), yc: sp([[-2.3, 1.6], [-1, 1.56], [0.4, 1.5], [1.4, 1.25], [2.36, 0.9]]), b: sp([[-2.3, 0.95], [-1.6, 0.78], [0, 0.56], [1.2, 0.56], [2.36, 0.62]]),
        front: { rx: 0.22, ry: 0.12, rw: 0.14, rb: 0.03 }, rear: { rx: 0.08, ry: 0.04, rw: 0.05 }, q: f => sstep(0.5, 1, f), cuts: [-1.16, -2.18], topZ: [0.655, 0.625], nT: [4, 6, 9], bump: (x, z) => x < -1.16 && x > -2.18 && Math.abs(z) < 0.64 ? -0.3 : 0 };
      loft(pa, tr, A, d, D);
      const P = [[0.86, 1.42], [0.1, 2.04], [-0.74, 2.07], [-1.08, 1.52]], cab = { prof: P, base: 1.42, w: sp([[-1.08, 0.8], [0, 0.84], [0.86, 0.68]]), tum: 0.24, tumC: 0.06, r: 0.1, crown: 0.045, pr: 0.16, bow: sp([[-1.08, -0.05], [-0.7, 0], [0.1, 0], [0.86, 0.14]]) };
      loft(pa, tr, A, cab, D); winTop(tr, cab, P[0], P[1], 0.14, 0.88, 0.92, 0.92, D); winTop(tr, cab, P[2], P[3], 0.2, 0.74, 0.86, 0.86, D); winSide(tr, cab, 1.56, 1.9, -0.78, 0.5, -0.66, 0.14, D);
      tr.add(cbox(1.0, 0.03, 1.26, 0.01, null, 0), { m: T(-1.67, 1.31, 0), c: 0x17181b }); if (D) for (let z = -0.48; z <= 0.49; z += 0.16) tr.add(cbox(0.96, 0.03, 0.06, 0.01), { m: T(-1.67, 1.335, z), c: 0x292b30 });
      tr.add(tube([[-1.22, 1.35, 0.6], [-1.2, 2.0, 0.58], [-1.2, 2.18, 0.42], [-1.2, 2.2, 0], [-1.2, 2.18, -0.42], [-1.2, 2.0, -0.58], [-1.22, 1.35, -0.6]], 0.04, D ? 7 : 4, D ? 22 : 8), { c: 0x1a1b1e }); if (D) tr.add(tube([[-1.2, 2.08, 0.5], [-1.7, 1.75, 0.54], [-2.1, 1.38, 0.56]], 0.035, 6, 8), { c: 0x1a1b1e, mir: true });
      wing(k.wing, tr, A, { x: -2.3, y: 2.22, len: 0.74, w: 1.95, h: 0.78, post: [0.34], px: 0.24 }, D);
      // side nerf bars, hood scoop, lights
      tr.add(tube([[0.78, 0.62, 0.55], [0.6, 0.62, 1.1], [0.35, 0.62, 1.26], [-0.32, 0.62, 1.26], [-0.55, 0.62, 1.1], [-0.72, 0.62, 0.6]], 0.05, D ? 8 : 4, D ? 22 : 8), { c: 0x1d1f23, mir: true }); if (D) { tr.add(cbox(0.82, 0.03, 0.46, 0.01), { m: T(0.02, 0.6, 1.02), c: 0xffffff, uv: "mesh", mir: true }); }
      addPaint(pa, A, cbox(0.52, 0.16, 0.44, 0.05, v => { if (v.x < 0) v.y = Math.min(v.y, -0.02); }, D), T(1.12, 1.4, 0, 0, 0, -0.2)); tr.add(cbox(0.02, 0.1, 0.34, 0.006, null, 0), { m: T(1.375, 1.36, 0, 0, 0, -0.2), c: 0x050505 });
      tr.add(cbox(0.05, 0.15, 0.36, 0.02, null, D), { m: T(2.37, 0.74, 0), c: 0xffffff, uv: "mesh", k: "gloss" }); lamp(tr, 2.33, 0.78, 0.29, 0.068, D, 0.15);
      k.tail.add(cbox(0.04, 0.24, 0.12, 0.02, null, D), { m: T(-2.31, 1.36, 0.62), mir: true }); if (D) tr.add(cbox(0.03, 0.16, 0.46, 0.01), { m: T(-2.37, 1.16, 0), c: 0xffffff, uv: "plate", k: "gloss" });
    },
    open(k, g) {     // buggy and truggy: cab-forward, exposed wheels
      const { D, tr, pa, A, s } = k, X = g.X, Y = g.Y, Z = g.Z, X2 = a => a.map(p => [p[0]*X, p[1]]), y = v => g.y0 + (v - 0.42)*Y, YS = a => a.map(p => [p[0]*X, y(p[1])]), WS = a => a.map(p => [p[0]*X, p[1]*Z]);
      k.bump = s.wx[0] + 0.86; k.bumpY = -0.12; k.bumpW = 0.95*Z; k.twW = 0.55*Z;
      const d = { xF: 2.12*X, xR: -1.86*X, mid: y(0.72), tl: 0.12, tt: 0.05, r: 0.1, w: sp(WS([[-1.86, 0.3], [-1.3, 0.38], [-0.6, 0.52], [0.2, 0.56], [0.85, 0.46], [1.4, 0.33], [2.12, 0.24]])),
        ys: sp(YS([[-1.86, 0.98], [-1.1, 1.08], [-0.2, 1.06], [0.6, 0.98], [1.4, 0.84], [2.12, 0.6]])), yc: sp(YS([[-1.86, 1.02], [-1.1, 1.12], [-0.2, 1.1], [0.6, 1.04], [1.4, 0.92], [2.12, 0.66]])), b: sp(YS([[-1.86, 0.62], [-1.2, 0.5], [-0.4, 0.42], [1.2, 0.42], [2.12, 0.46]])),
        front: { rx: 0.2, ry: 0.08, rw: 0.1, rb: 0.04 }, rear: { rx: 0.08, ry: 0.03, rw: 0.04 }, q: f => sstep(0.3, 1, f), nT: [2, 4, 7] };
      loft(pa, tr, A, d, D);
      const P = g.prof.map(p => [p[0]*X, y(p[1])]), cab = { prof: P, base: y(0.96), w: sp(WS(g.cw)), tum: 0.34, tumC: 0.1, r: 0.09, crown: 0.05, pr: 0.16, bow: sp([[-1.8*X, 0], [0.2*X, 0], [1.2*X, 0.14]]) };
      loft(pa, tr, A, cab, D); winTop(tr, cab, P[0], P[1], 0.16, 0.86, 0.9, 0.88, D);
      winSide(tr, cab, y(1.1), y(g.wy), g.sw[0]*X, g.sw[1]*X, g.sw[2]*X, g.sw[3]*X, D);
      // side pods with intakes
      const pod = cbox(1.5*X, 0.42*Y, 0.52*Z, 0.07, v => { const t = v.x/(1.5*X) + 0.5; if (v.y > 0) { v.y *= lerp(1.15, 0.5, sstep(0.25, 1, t)); v.z -= 0.05*Z; } v.z *= lerp(0.72, 1, sstep(-0.1, 0.35, t))*lerp(1, 0.72, sstep(0.6, 1, t)); }, D); addPaint(pa, A, pod, T(0.08*X, y(0.66), 0.74*Z), true);
      if (D) { tr.add(cbox(0.36*X, 0.02, 0.26*Z, 0.006), { m: T(-0.3*X, y(0.9), 0.74*Z), c: 0x55585e, uv: "vent", mir: true }); tr.add(cbox(1.56*X, 0.06, 0.12, 0.02), { m: T(0.08*X, y(0.45), 0.97*Z), c: 0x1a1b1e, mir: true });
        for (const x of [-0.75, -0.95, -1.15]) tr.add(cbox(0.1*X, 0.02, 0.2*Z, 0.006), { m: T(x*X, y(g.lou(x)) + 0.05, 0, 0, 0, 0.26), c: 0x090a0b }); }
      // shark fin, nose lights
      if (g.fin) addPaint(pa, A, plate([[-0.55*X, 0], [0.35*X, 0.0], [0.1*X, 0.1], [-0.42*X, 0.34*Y], [-0.6*X, 0.34*Y]], 0.03, 0.01, D), T(-1.15*X, y(1.2), 0));
      tr.add(cbox(0.1, 0.09*Y, 0.32*Z, 0.03, null, D), { m: T(2.13*X, y(0.55), 0), c: 0x0b0c0e, k: "gloss" }); lamp(tr, 2.16*X, y(0.555), 0.09*Z, 0.045*Y, D);
      wing(k.wing, tr, A, { x: s.wx[1] - 0.55*X, y: g.wingY, len: 0.86*X, w: g.wingW, h: g.wingY - s.wrR*1.45, post: [0.26*Z], px: 0.3 }, D);
      if (D) { for (const z of [-0.12, 0.12]) tr.add(cyl([-1.7*X, y(0.95), z*Z], [s.wx[1] - 0.5*X, g.wingY - 0.1, z*Z], 0.03, 6), { c: 0xcdd3d9, k: "steel" }); }
      k.tail.add(cbox(0.05, 0.08*Y, 0.36*Z, 0.02, null, D), { m: T(-1.88*X, y(0.86), 0) });
    },
    buggy(k) { BUILD.open(k, { X: 1, Y: 1, Z: 1, y0: 0.46, prof: [[1.18, 0.95], [0.46, 1.5], [-0.22, 1.56], [-1.8, 1.04]], cw: [[-1.8, 0.24], [-0.9, 0.36], [-0.1, 0.47], [0.5, 0.46], [1.18, 0.36]], wy: 1.38, sw: [-0.52, 0.72, -0.2, 0.42], fin: true, wingY: 2.0, wingW: 1.9, lou: x => 1.42 + (x + 0.65)*0.33 }); },
    truggy(k) { BUILD.open(k, { X: 1.17, Y: 1.22, Z: 1.12, y0: 0.62, prof: [[1.3, 0.92], [0.62, 1.54], [-0.42, 1.6], [-0.95, 1.2], [-1.8, 1.04]], cw: [[-1.8, 0.28], [-0.95, 0.44], [-0.1, 0.52], [0.6, 0.5], [1.3, 0.38]], wy: 1.42, sw: [-0.66, 0.82, -0.42, 0.52], fin: false, wingY: 2.42, wingW: 2.3, lou: x => 1.16 + (x + 0.95)*0.18 }); },
  };
  // paint sheet extents and where the graphics go
  const LAY = {
    sct: { x0: -3.6, x1: 3.5, zm: 1.62, y0: 0.7, y1: 2.65, yref: 1.95, zE: 1.35, style: "slash", num: [-0.1, 1.42, 0.62], roof: [-0.42, 0.95], hood: [1.86, 0.2, "GRIZZLY GRIP"], tail: [-2.95, 0.3], sides: [[-1.95, 1.8, 0.17, "TORQ"], [2.0, 1.42, 0.13, "OHMZILLA"], [0.9, 1.25, 0.0, ""]], doors: [-0.72, 0.62, 0.8], arches: [[1.45, 0.8, 1.0, 0.86], [-1.4, 0.8, 1.0, 0.86]], hoodL: [0.98, 2.35, 0.95] },
    rally: { x0: -3.1, x1: 3.2, zm: 1.36, y0: 0.3, y1: 2.15, yref: 1.45, zE: 1.05, style: "rally", num: [0.02, 0.95, 0.6], roof: [-0.78, 0.6], hood: [1.42, 0, ""], tail: [-2.6, 0], sides: [[-1.8, 1.32, 0.12, "VOLTIK"], [0.02, 0.5, 0.12, "GRIZZLY GRIP"], [1.42, 1.33, 0.09, "TORQ"]], doors: [-0.5, 0.78, 0.45], arches: [[1.4, 0.6, 0.77, 0.68], [-1.35, 0.6, 0.75, 0.68]], hoodL: [1.0, 2.05, 0.92] },
    monster: { x0: -3.3, x1: 3.2, zm: 1.36, y0: 2.0, y1: 3.75, yref: 3.0, zE: 1.0, style: "flame", num: [-0.02, 2.56, 0.6], roof: [-0.15, 0.62], hood: [2.05, 0.22, "MUDZILLA"], tail: [-2.8, 0.3, "MUDZILLA"], sides: [[-1.7, 2.86, 0.14, "TORQ"], [1.6, 2.86, 0.13, "OHMZILLA"]], doors: [-0.6, 0.66, 2.12], arches: [[1.55, 1.55, 1.16, 1.18], [-1.55, 1.55, 1.16, 1.18]], hoodL: [0.96, 2.4, 0.85] },
    stadium: { x0: -3.0, x1: 2.8, zm: 1.08, y0: 0.5, y1: 2.15, yref: 1.5, zE: 0.8, style: "bolt", num: [-0.12, 1.08, 0.5], roof: [-0.33, 0.6], hood: [0.92, 0.0, ""], tail: [-2.62, 0.2], sides: [[-1.6, 1.32, 0.2, "VOLTIK"], [1.25, 0.9, 0.12, "TORQ"]], doors: [-0.62, 0.42, 0.62], hoodL: [0.88, 2.2, 0.36] },
    buggy: { x0: -2.4, x1: 2.6, zm: 1.05, y0: 0.44, y1: 1.72, yref: 1.05, zE: 0.5, style: "shard", num: [0.15, 0.72, 0.32], roof: [0.1, 0.42], hood: [1.5, 0, ""], tail: [-1.05, 0.0], sides: [[-0.95, 1.2, 0.13, "VOLTIK"], [1.25, 0.72, 0.1, "APEX"]] },
    truggy: { x0: -2.9, x1: 3.1, zm: 1.2, y0: 0.56, y1: 2.15, yref: 1.4, zE: 0.6, style: "shard2", num: [0.15, 0.98, 0.38], roof: [0.12, 0.52], hood: [1.8, 0, ""], tail: [-1.3, 0.0], sides: [[-1.45, 1.1, 0.14, "TORQ"], [1.5, 0.95, 0.12, "APEX"]] },
  };

  const WINGTXT = { sct: "RC RUSH", buggy: "VOLTIK", truggy: "OHMZILLA", rally: "APEX FUEL", monster: "MUDZILLA", stadium: "GRIZZLY GRIP" };
  // ---------- livery ----------
  function drawLivery(c, W, H, id, color, num) {
    const A = LAY[id], hsl = new THREE.Color(color).getHSL({}, THREE.SRGBColorSpace), white = hsl.s < 0.15, light = white || (hsl.h > 0.1 && hsl.h < 0.2 && hsl.l > 0.45);
    const base = color, shade = (l, s = 1) => "#" + new THREE.Color().setHSL(hsl.h, cl(hsl.s*s), cl(hsl.l*l), THREE.SRGBColorSpace).getHexString(), dark = "#15171c", deep = white ? "#b9bec6" : shade(0.62);
    const sec = light ? dark : "#f7f7f4", acc = white ? "#e02d1b" : light ? "#e8381f" : hsl.h > 0.5 && hsl.h < 0.7 ? "#ff8a1f" : hsl.h > 0.3 && hsl.h < 0.5 ? "#f5e11c" : hsl.h > 0.7 && hsl.h < 0.85 ? "#33e0c8" : hsl.h > 0.85 ? "#35256b" : "#15171c";
    let sd = num*7919 + 13; const rr = () => (sd = (sd*16807) % 2147483647)/2147483647;
    const reg = (n, fn) => { const r = RG[n], y = r[0]*H, h = (r[1] - r[0])*H; c.save(); c.beginPath(); c.rect(0, y, W, h); c.clip();
      if (n === "W") { c.translate(0, y); fn(h); } else { const sx = W/(A.x1 - A.x0); if (n === "T") { c.translate(-A.x0*sx, y + h/2); c.scale(sx, h/(2*A.zm)); } else { const sy = h/(A.y1 - A.y0); c.translate(-A.x0*sx, y + A.y1*sy); c.scale(sx, sy); } fn(n === "T", n === "L" ? -1 : 1); } c.restore(); };
    const poly = (p, col) => { c.fillStyle = col; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.fill(); };
    // a stripe that wraps over the car: slanted on the sides, an arrow on top
    const band = (top, xa, xb, kS, kT, col) => { if (top) { const f = z => kT*(1 - Math.abs(z)/A.zE), m = A.zm; poly([[xa + f(m), -m], [xa + kT, 0], [xa + f(m), m], [xb + f(m), m], [xb + kT, 0], [xb + f(m), -m]], col); } else { const g = y => kS*(A.yref - y); poly([[xa + g(A.y1), -A.y1], [xb + g(A.y1), -A.y1], [xb + g(A.y0), -A.y0], [xa + g(A.y0), -A.y0]], col); } };
    const text = (x, y, h, s, fill, o = {}) => { c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale((o.flip || 1)*h/100, h/100); if (o.sk) c.transform(1, 0, -0.18, 1, 0, 0); c.font = `100px ${FONT}`; c.textAlign = o.al || "center"; c.textBaseline = "middle"; if (o.st) { c.lineJoin = "round"; c.lineWidth = o.lw || 16; c.strokeStyle = o.st; c.strokeText(s, 0, 4); } c.fillStyle = fill; c.fillText(s, 0, 4); c.restore(); };
    const patch = (x, y, h, s, bg, fg, flip) => { c.save(); c.translate(x, y); c.scale(flip*h/100, h/100); c.font = `80px ${FONT}`; const w = c.measureText(s).width + 50; c.fillStyle = bg; c.beginPath(); c.roundRect(-w/2, -56, w, 112, 18); c.fill(); c.fillStyle = fg; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(s, 0, 4); c.restore(); };
    const line = (p, a = 0.75, w = 0.018) => { for (const [o, col] of [[w*0.9, `rgba(255,255,255,${a*0.3})`], [0, `rgba(8,9,12,${a})`]]) { c.strokeStyle = col; c.lineWidth = w; c.lineJoin = "round"; c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0] - o, q[1] + o) : c.moveTo(q[0] - o, q[1] + o)); c.stroke(); } };
    const flame = (top, y, dir, len, amp, col, x0, n) => { c.fillStyle = col; c.beginPath(); c.moveTo(x0, y - dir*3); c.lineTo(x0, y); let yy = y; for (let i = 0; i < n; i++) { const L = len*(0.65 + 0.5*Math.abs(Math.sin(i*2.4 + 1))), st = amp/n; c.bezierCurveTo(x0 - L*0.35, yy, x0 - L*0.55, yy + dir*st*0.1, x0 - L, yy + dir*st*0.55); c.bezierCurveTo(x0 - L*0.6, yy + dir*st*0.7, x0 - L*0.4, yy + dir*st*0.75, x0 - L*0.32, yy + dir*st); yy += dir*st; } c.lineTo(x0, yy); c.closePath(); c.fill(); };
    const design = (top, flip) => {
      c.fillStyle = base; c.fillRect(-9, -9, 18, 18);
      const s = A.style;
      if (s === "slash") { band(top, -2.3, -1.5, -0.55, 0.55, dark); band(top, -1.5, -1.3, -0.55, 0.55, sec); band(top, -1.16, -1.08, -0.55, 0.55, sec); band(top, -0.98, -0.95, -0.55, 0.55, sec); band(top, 1.95, 2.1, -0.55, 0.55, sec); band(top, 2.1, 9, -0.55, 0.55, deep); }
      else if (s === "rally") { band(top, -9, -0.95, 0.9, -0.7, sec); band(top, -0.95, -0.72, 0.9, -0.7, acc); band(top, -0.62, -0.52, 0.9, -0.7, dark); band(top, 1.9, 9, 0.9, -0.5, sec); band(top, 1.76, 1.84, 0.9, -0.5, acc); if (top) { poly([[-9, -0.06], [9, -0.06], [9, 0.06], [-9, 0.06]], acc); } }
      else if (s === "flame") { const F = [["#ffcf1f", 1.25, 1], ["#ff7a12", 1.0, 0.86], ["#d0200c", 0.72, 0.7]]; if (light && !white) F[0][0] = "#ff7a12", F[1][0] = "#e02d1b", F[2][0] = "#8f120c"; if (!light && hsl.h < 0.1) { F[0][0] = "#ffb01f"; F[1][0] = "#ffe27a"; F[2][0] = dark; }
        for (const [col, L, a] of F) if (top) { flame(top, 0, 1, 2.1*L, 1.25*a, col, 2.75, 4); flame(top, 0, -1, 2.1*L, 1.25*a, col, 2.75, 4); c.fillStyle = col; c.fillRect(2.6, -9, 9, 18); } else { flame(top, -3.02 + (1 - a)*0.25, 1, 2.6*L, 0.8*a, col, 2.75, 4); }
        }
      else if (s === "bolt") { band(top, -2.05, -1.05, 0.5, 0.4, dark); if (top) { poly([[2.9, -0.2], [0.6, -0.34], [0.9, -0.12], [-0.6, -0.3], [-0.6, 0.3], [0.9, 0.12], [0.6, 0.34], [2.9, 0.2]], sec); } else { poly([[2.6, -0.95], [0.7, -1.4], [0.95, -1.12], [-1.4, -1.5], [-0.4, -1.12], [-0.75, -0.98], [2.6, -0.62]], sec); poly([[2.6, -0.86], [0.95, -1.18], [1.15, -1.0], [-0.6, -1.26], [2.6, -0.76]], acc); } band(top, -1.05, -0.98, 0.5, 0.4, acc); }
      else { const k = s === "shard2" ? 1.18 : 1; band(top, -1.5*k, -0.75*k, 1.1, -0.8, dark); band(top, -0.75*k, -0.6*k, 1.1, -0.8, sec); band(top, -0.5*k, -0.44*k, 1.1, -0.8, sec);
        if (top) { poly([[2.6*k, -0.13], [0.2, -0.05], [0.2, 0.05], [2.6*k, 0.13]], sec); for (const q of [-1, 1]) { poly([[1.2*k, q*0.5], [0.9*k, q*1.2], [-0.2*k, q*1.2], [0.3*k, q*0.55]], sec); poly([[0.7*k, q*0.6], [0.55*k, q*1.2], [0.4*k, q*1.2], [0.5*k, q*0.6]], acc); } }
        else { const y = v => -(id === "truggy" ? 0.62 + (v - 0.42)*1.22 : 0.46 + v - 0.42); poly([[2.4*k, y(0.5)], [0.5*k, y(0.82)], [0.1*k, y(0.42)], [2.4*k, y(0.3)]], sec); poly([[2.4*k, y(0.62)], [0.75*k, y(0.98)], [0.62*k, y(0.9)]], acc); } }
    };
    const lh = (sec === dark || light) ? dark : "#ffffff", lo = lh === dark ? "#ffffff" : dark, plateNum = (x, y, h, o) => { c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(o.flip || 1, 1); const w = h*(num > 9 ? 1.55 : 1.15); c.fillStyle = dark; c.beginPath(); c.roundRect(-w/2 - 0.035, -h/2 - 0.035, w + 0.07, h + 0.07, h*0.2); c.fill(); c.fillStyle = "#fbfbf8"; c.beginPath(); c.roundRect(-w/2, -h/2, w, h, h*0.17); c.fill(); c.fillStyle = acc === "#15171c" ? base : acc; c.fillRect(-w/2 + 0.02, h*0.33, w - 0.04, h*0.08); c.restore(); text(x, y - (o.rot ? 0 : h*0.05), h*0.78, String(num), "#14161a", { rot: o.rot, flip: o.flip }); };
    reg("T", () => { design(true);
      const g = c.createLinearGradient(0, -A.zm, 0, A.zm); g.addColorStop(0, "rgba(0,0,0,.16)"); g.addColorStop(.3, "rgba(255,255,255,.05)"); g.addColorStop(.5, "rgba(255,255,255,.1)"); g.addColorStop(.7, "rgba(255,255,255,.05)"); g.addColorStop(1, "rgba(0,0,0,.16)"); c.fillStyle = g; c.fillRect(-9, -9, 18, 18);
      plateNum(A.roof[0], 0, A.roof[1], { rot: Math.PI/2 });
      if (A.hood[1]) text(A.hood[0], 0, A.hood[1], A.hood[2], lh, { rot: -Math.PI/2, st: lo });
      if (A.tail[1]) text(A.tail[0], 0, A.tail[1], A.tail[2] || "RC RUSH", light ? dark : "#ffffff", { rot: Math.PI/2, st: light ? "#ffffff" : dark });
      if (A.hoodL) { const [a, b, z] = A.hoodL; for (const q of [-1, 1]) line([[a, q*z*0.98], [b, q*z*0.86]]); line([[a, -z*0.98], [a, z*0.98]], 0.9, 0.022); line([[b, -z*0.86], [b + 0.05, 0], [b, z*0.86]]); }
      if (id === "sct" || id === "monster" || id === "stadium") { const x = id === "sct" ? -2.48 : id === "monster" ? -2.4 : -2.25; line([[x, -A.zE], [x, A.zE]]); const zz = A.zE*0.94; line([[x - 0.35, -zz], [x, -zz]]); }
      for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(120,88,58,${0.1 + rr()*0.25})`; const r = 0.004 + rr()*0.011; c.fillRect(A.x0 + rr()*(A.x1 - A.x0), (rr() - .5)*2*A.zm, r, r); }
    });
    for (const n of ["R", "L"]) reg(n, (t, flip) => { design(false, flip);
      const g = c.createLinearGradient(0, -A.y1, 0, -A.y0); g.addColorStop(0, "rgba(255,255,255,.08)"); g.addColorStop(.5, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.38)"); c.fillStyle = g; c.fillRect(-9, -9, 18, 18);
      if (A.doors) { const [a, b, y0] = A.doors, t1 = A.yref; line([[a, -t1], [a + 0.02, -(y0 + 0.12)], [a + 0.12, -y0], [b - 0.06, -y0], [b, -(y0 + 0.1)], [b, -t1]]); c.fillStyle = "rgba(10,11,14,.85)"; c.beginPath(); c.roundRect(a + 0.08, -(t1 - 0.12), 0.22, 0.055, 0.02); c.fill(); c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(a + 0.1, -(t1 - 0.12), 0.18, 0.012); }
      plateNum(A.num[0], -A.num[1], A.num[2], { flip });
      A.sides.forEach((q, i) => { if (q[2]) { if (i === 0) text(q[0], -q[1], q[2]*1.25, q[3], "#ffffff", { flip, st: dark, sk: 1 }); else patch(q[0], -q[1], q[2], q[3], i & 1 ? "#ffd21f" : "#fbfbf8", dark, flip); } });
      // arch edges, then trail dust thrown up over the lower body
      for (const a of A.arches || []) { c.strokeStyle = "rgba(10,11,14,.8)"; c.lineWidth = 0.05; c.beginPath(); c.ellipse(a[0], -a[1], a[2] + 0.02, a[3] + 0.02, 0, Math.PI, 0); c.stroke(); }
      const dg = c.createLinearGradient(0, -A.y0, 0, -(A.y0 + (A.yref - A.y0)*0.75)); dg.addColorStop(0, "rgba(128,94,62,.62)"); dg.addColorStop(0.45, "rgba(128,94,62,.22)"); dg.addColorStop(1, "rgba(128,94,62,0)"); c.fillStyle = dg; c.fillRect(-9, -9, 18, 18);
      for (let i = 0; i < 700; i++) { const f = rr()*rr(), r = 0.004 + rr()*rr()*0.016; c.fillStyle = `rgba(${105 + rr()*30|0},${74 + rr()*20|0},46,${0.25 + rr()*0.5})`; c.beginPath(); c.ellipse(A.x0 + rr()*(A.x1 - A.x0), -(A.y0 + f*(A.yref - A.y0)*1.1), r*1.5, r, 0.3, 0, 7); c.fill(); }
    });
    reg("W", h => { const w = W*0.76; c.fillStyle = base; c.fillRect(0, 0, W, h); c.fillStyle = dark; c.fillRect(0, h*0.8, w, h); c.fillStyle = sec; c.fillRect(0, h*0.74, w, h*0.06); for (const q of [0, 1]) { c.fillStyle = dark; c.beginPath(); c.moveTo(q ? w : 0, 0); c.lineTo(q ? w*0.86 : w*0.14, 0); c.lineTo(q ? w*0.92 : w*0.08, h); c.lineTo(q ? w : 0, h); c.fill(); }
      const t = WINGTXT[id]; c.save(); c.translate(w/2, h*0.4); const kx = (W*0.74/1.95)/(h/0.8); c.scale(h*0.0058*Math.min(1.25, kx), h*0.0058); c.font = `100px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.lineWidth = 14; c.strokeStyle = lo; c.lineJoin = "round"; c.strokeText(t, 0, 4); c.fillStyle = lh; c.fillText(t, 0, 4); c.restore();
      const x = W*0.76; c.fillStyle = dark; c.fillRect(x, 0, W, h); c.fillStyle = base; c.beginPath(); c.moveTo(x, 0); c.lineTo(W, 0); c.lineTo(W, h*0.3); c.lineTo(x, h*0.55); c.fill(); c.fillStyle = "#fff"; c.font = `${h*0.34}px ${FONT}`; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("TORQ", x + W*0.12, h*0.62); });
  }

  // ---------- caches ----------
  const cache = new Map(), memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
  let env = null;    // phones have no sky reflections, so cars bring a tiny studio sky of their own
  function phoneEnv() { if (env) return env; const t = canvasTex(256, 128, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#86b7ee"); g.addColorStop(.3, "#d8ebfb"); g.addColorStop(.47, "#ffffff"); g.addColorStop(.52, "#8f7b62"); g.addColorStop(1, "#4b3a28"); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; c.fillRect(30, 14, 50, 14); c.fillRect(150, 22, 60, 10); });
    t.mapping = THREE.EquirectangularReflectionMapping; const pg = new THREE.PMREMGenerator(renderer); env = pg.fromEquirectangular(t).texture; t.dispose(); return env; }
  const partMat = memo("partMat", () => { const m = new THREE.MeshStandardMaterial({ map: atlas, vertexColors: true });
    m.onBeforeCompile = sh => { sh.vertexShader = "attribute vec3 rme; varying vec3 vRme;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvRme = rme;");
      sh.fragmentShader = "varying vec3 vRme;\n" + sh.fragmentShader.replace("#include <roughnessmap_fragment>", "float roughnessFactor = vRme.x;").replace("#include <metalnessmap_fragment>", "float metalnessFactor = vRme.y;").replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += diffuseColor.rgb*vRme.z;"); };
    return m; });
  function model(s, D) {
    return memo("model" + s.id + D, () => {
      const k = { s, D, tr: new Soup(), pa: new Soup(), wing: new Soup(), tail: new Soup(), A: LAY[s.id] };
      BUILD[s.id](k);
      // painted extras already have their own normals: only weld the lofted part
      const P = k.pa; P.n.length && weldLoft(P);
      if (k.wing.p.length) { weld(k.wing, 0.9); const b = P.p.length/3; P.p.push(...k.wing.p); P.n.push(...k.wing.n); P.u.push(...k.wing.u); for (const i of k.wing.i) P.i.push(i + b); const E = k.wing.extra, b2 = P.p.length/3; P.p.push(...E.p); P.n.push(...E.n); P.u.push(...E.u); for (const i of E.i) P.i.push(i + b2); }
      chassis(k); k.tr.dusty(k.cy - 0.15, k.cy + 0.45, 0.16);
      return { paint: P.geo(), trim: k.tr.geo(), tail: k.tail.geo(), cy: k.cy };
    });
  }
  function weldLoft(P) { weld(P, 0.75); }
  function shadowBlob() { return memo("blob", () => canvasTex(128, 128, (c, w) => { const im = c.createImageData(w, w); for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const x = Math.abs(i/63.5 - 1), y = Math.abs(j/63.5 - 1), a = Math.pow(cl(1 - Math.pow(x, 3) - Math.pow(y, 3)), 1.3)*(1 - sstep(0.72, 1, Math.max(x, y))); im.data[(j*w + i)*4 + 3] = 215*a; } c.putImageData(im, 0, 0); })); }
  const numOf = s => { let h = 7; for (const ch of s) h = (h*31 + ch.charCodeAt(0)) % 9973; return 1 + h % 99; };

  function make(color, label, carId) {
    const s = carById(carId), D = Q === 0 ? 0 : Q === 2 && label == null ? 2 : 1, md = model(s, D), g = new THREE.Group(); g.rotation.order = "YZX";
    const num = numOf(label || (typeof me !== "undefined" && me.name) || "RUSH"), SZ = Q === 2 && label == null ? 2048 : Q === 0 && label != null ? 512 : 1024;
    let dead = false; const liv = canvasTex(SZ, SZ, (c, w, h) => drawLivery(c, w, h, s.id, color, num)); liv.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const redo = f => { if (document.fonts && !document.fonts.check("20px 'Russo One'")) document.fonts.load("20px 'Russo One'").then(() => { if (!dead) f(); }).catch(() => {}); };
    redo(() => { drawLivery(liv.image.getContext("2d"), SZ, SZ, s.id, color, num); liv.needsUpdate = true; });
    const pc = new THREE.Color(1, 1, 1), paint = Q === 2 ? new THREE.MeshPhysicalMaterial({ map: liv, color: pc, roughness: 0.5, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ map: liv, color: pc, roughness: 0.24, metalness: 0.08, side: THREE.DoubleSide });
    paint.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n{ float l = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = max(vec3(0.0), mix(vec3(l), diffuseColor.rgb, 1.28)); }\nif (!gl_FrontFacing) diffuseColor.rgb = vec3(0.012);"); }; paint.customProgramCacheKey = () => "rcpaint";
    if (Q === 0) { paint.envMap = partMat.envMap = phoneEnv(); paint.envMapIntensity = 0.9; }
    const tailMat = new THREE.MeshBasicMaterial({ color: 0x7a0d08 });
    const body = new THREE.Group(); g.add(body);
    const mesh = (geo, mat, par, sh = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = sh; m.receiveShadow = Q > 0; par.add(m); return m; };
    const M1 = mesh(md.paint, paint, body), M2 = mesh(md.trim, partMat, body), M3 = mesh(md.tail, tailMat, body, false);
    // antenna with a flag tip that whips
    const antG = memo("ant" + (D > 0), () => { const A2 = new Soup(); A2.add(cyl([0, 0, 0], [0, 1.25, 0], 0.017, 5, 0.01), { c: 0x141518 }); A2.add(new THREE.SphereGeometry(0.045, 8, 6), { m: T(0, 1.26, 0), c: 0xff5a1f, k: "gloss" }); A2.add(cyl([0, 0, 0], [0, 0.07, 0], 0.045, 8), { c: 0x141518 }); return A2.geo(); });
    const ant = mesh(antG, partMat, body, false), AP = { sct: [-1.0, 2.55, 0.72], rally: [-0.95, 2.08, 0.55], monster: [-0.5, 3.66, 0.7], stadium: [-0.62, 2.06, 0.48], buggy: [-0.75, 1.42, 0.2], truggy: [-1.25, 1.62, 0.26] }[s.id]; ant.position.set(...AP); ant.rotation.z = 0.25;
    const BS = new THREE.Sphere(V(0, 1, 0), 4.5), im = (geo, n, sh = true) => { const m = new THREE.InstancedMesh(geo, partMat, n); m.castShadow = sh; m.receiveShadow = Q > 0; m.boundingSphere = BS; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); g.add(m); return m; };
    const same = s.wrF === s.wrR && s.twF === s.twR && s.id !== "buggy", wg = (f, d = D) => memo("wheel" + s.id + (same ? "" : f) + d, () => wheelGeo(s, f, d)), ag = (d = D) => memo("arm" + s.id + d, () => armGeo(s, d)), kg = (d = D) => memo("shock" + s.id + d, () => shockGeo(s, d));
    const wmA = im(wg(true), same ? 4 : 2), wmB = same ? wmA : im(wg(false), 2);
    const arms = im(ag(), 4, D > 0), shocks = im(kg(), 4, D === 2), rods = D ? im(memo("rod", rodGeo), D === 2 ? 10 : 4, false) : null;
    const wheels = [[0, 1, 1], [0, -1, 1], [1, 1, 0], [1, -1, 0]].map(([e, sg, front], i) => ({ front, sg, x: s.wx[e], z: s.wz[e]*sg, wr: front ? s.wrF : s.wrR, tw: front ? s.twF : s.twR, mesh: front ? wmA : wmB, i: same ? i : i % 2 }));
    const len = s.wx[0] - s.wx[1], blob = new THREE.Mesh(memo("blobG", () => new THREE.PlaneGeometry(1, 1)), new THREE.MeshBasicMaterial({ map: shadowBlob(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    blob.rotation.x = -Math.PI/2; blob.renderOrder = 1; scene.add(blob);
    let lt = null, lm = null;
    if (label) {
      const pr = (c, w, h) => { c.clearRect(0, 0, w, h); c.font = `44px ${FONT}`; let t = label; while (c.measureText(t).width > 370) t = t.slice(0, -1); const tw = c.measureText(t).width + 92, x = (w - tw)/2; c.fillStyle = "rgba(13,16,22,.72)"; c.beginPath(); c.roundRect(x, 14, tw, 68, 34); c.fill(); c.fillStyle = color; c.beginPath(); c.arc(x + 36, 48, 13, 0, 7); c.fill(); c.strokeStyle = "rgba(255,255,255,.85)"; c.lineWidth = 3; c.stroke(); c.fillStyle = "#fff"; c.textBaseline = "middle"; c.textAlign = "left"; c.fillText(t, x + 62, 50); };
      lt = canvasTex(512, 96, pr); redo(() => { pr(lt.image.getContext("2d"), 512, 96); lt.needsUpdate = true; });
      lm = new THREE.SpriteMaterial({ map: lt, depthTest: false, transparent: true, fog: false, toneMapped: false }); const spr = new THREE.Sprite(lm); spr.scale.set(4.6, 0.8625, 1); spr.position.y = s.labelY; spr.renderOrder = 10; g.add(spr);
    }
    scene.add(g);
    // other racers switch to the light model when they are far away
    let far = false; const lod = d => { const f = d > (far ? 0.9 : 1)*(Q === 2 ? 48 : 24); if (f === far || D === 0 || label == null) return; far = f; const e = f ? 0 : D, k = model(s, e); M1.geometry = k.paint; M2.geometry = k.trim; M3.geometry = k.tail; wmA.geometry = wg(true, e); if (!same) wmB.geometry = wg(false, e); arms.geometry = ag(e); shocks.geometry = kg(e); if (rods) rods.visible = !f; };
    if (label != null && D > 0) { model(s, 0); wg(true, 0); wg(false, 0); ag(0); kg(0); }
    return { g, lod, lm, body, blob, wheels, cy: md.cy, rearSteer: s.rearSteer || 0, shockH: s.shockH ?? 0.95, spin: 0, sus: 0, susV: 0, pitchA: 0, roll: 0, lastZ: null, lastVz: 0, lastAir: false, lastSpeed: 0,
      spec: s, arms, shocks, rods, ant, tailMat, blobL: [len + 2.9, s.wz[0]*2 + 1.6], ax: 0, az: 0, avx: 0, avz: 0, brk: 0, rough: 0,
      dispose() { if (dead) return; dead = true; scene.remove(g); scene.remove(blob); blob.material.dispose(); liv.dispose(); paint.dispose(); tailMat.dispose(); if (lt) { lt.dispose(); lm.dispose(); } for (const m of [wmA, wmB, arms, shocks, rods]) if (m) m.dispose(); } };
  }
  return { make, model, wheelGeo, partMat, cache };
})();
function makeCar(color, label, carId) { return CarKit.make(color, label, carId); }

const poseTmp = (() => { const v = () => new THREE.Vector3(); return { a: v(), b: v(), c: v(), s: v(), q: new THREE.Quaternion(), q2: new THREE.Quaternion(), m: new THREE.Matrix4(), up: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) }; })();
// x,y in world px; z = height (units); pitch = slope angle; air = airborne
function poseCar(m, x, y, z, a, pitch, steer, speed, air, gh, dt, tumble) {
  const P = poseTmp, s = m.spec;
  if (m.lastZ == null) m.lastZ = z;
  const vz = dt > 0 ? (z - m.lastZ)/dt : 0; m.lastZ = z;
  if (m.lastAir && !air) { const hit = Math.min(5, Math.max(0, -m.lastVz)*0.28); m.susV -= hit; m.avx += hit*2.2; }        // landing squish
  m.lastAir = air; m.lastVz = vz;
  const susRest = air ? 0.22 : 0;                                                     // suspension droops in the air
  m.susV += (-(m.sus - susRest)*(m.k || 170) - m.susV*11)*dt; m.sus += m.susV*dt;
  m.sus = Math.max(-0.38, Math.min(0.3, m.sus));
  const acc = dt > 0 ? (speed - m.lastSpeed)/dt : 0; m.lastSpeed = speed; m.rough += (cl1(acc/1200) - m.rough)*Math.min(1, dt*6);
  const accL = m.accLong != null ? m.accLong : m.rough*1200, soft = s.wrR > 1 ? 1.7 : 1;
  m.pitchA += (Math.max(-0.085, Math.min(0.095, accL*0.0001*soft)) - m.pitchA)*Math.min(1, dt*8);   // squat on gas, dive on brakes
  const sp = Math.min(1, Math.abs(speed)/400);
  const rollWant = air ? 0 : (m.accLat != null ? Math.max(-0.13, Math.min(0.13, -m.accLat*0.00012*soft)) : -steer*sp*0.1);
  m.roll += (rollWant - m.roll)*Math.min(1, dt*8);                                     // body roll in corners
  const tb = tumble || 0, t = performance.now()*0.001, buzz = sp*(air ? 0 : 1);
  m.g.position.set(x*S, z + Math.abs(Math.sin(tb))*1.1, y*S);
  m.lod(camera.position.distanceTo(m.g.position));
  m.g.rotation.set(tb + (m.rollG || 0), -a, pitch + Math.sin(tb*0.5)*0.3);
  // a full shell may only sink until it would touch the tyres
  let by = m.sus < 0 ? m.sus*0.62 : m.sus, ro = m.roll + Math.sin(t*23 + x*0.1)*0.006*buzz, pa = m.pitchA + Math.sin(t*31 + y*0.1)*0.004*buzz;
  if (s.drop) { ro = Math.max(-0.075, Math.min(0.075, ro)); pa = Math.max(-0.05, Math.min(0.05, pa)); by = Math.max(by, -s.drop + Math.abs(ro)*s.wz[0]*0.9 + Math.abs(pa)*s.wx[0]*0.8); }
  m.body.position.y = by + Math.sin(t*35 + x)*0.012*buzz;
  m.body.rotation.set(ro, 0, pa); m.body.updateMatrix();
  // antenna: a light spring that lags behind the car
  m.avx += (-m.ax*150 - m.avx*5 - accL*0.02 + (Math.random() - .5)*60*buzz)*dt; m.avz += (-m.az*150 - m.avz*5 + (m.accLat || 0)*0.02 + (Math.random() - .5)*60*buzz)*dt;
  m.ax = Math.max(-0.7, Math.min(0.7, m.ax + m.avx*dt)); m.az = Math.max(-0.7, Math.min(0.7, m.az + m.avz*dt));
  m.ant.rotation.set(m.az, 0, 0.22 + sp*0.18 + m.ax);
  // tail lights
  const bw = m.brake != null ? +m.brake : (accL < -420 && speed > 30 ? 1 : 0); m.brk += (bw - m.brk)*Math.min(1, dt*18);
  if (LOW) m.tailMat.color.setRGB(0.35 + m.brk*0.65, 0.015 + m.brk*0.08, 0.01 + m.brk*0.04); else m.tailMat.color.setRGB(0.42 + m.brk*4.6, 0.012 + m.brk*0.2, 0.01 + m.brk*0.08);
  const wrM = m.wheels[2].wr; m.spin = (m.spin - (air ? speed*0.6 : speed)*S/wrM*dt) % (Math.PI*2000);
  const vis = s.visSteer || 0.48; let ri = 0;
  const stretch = (im, i, from, to, w) => { P.s.copy(from).sub(to); const l = P.s.length() || 1e-3; P.q.setFromUnitVectors(P.up, P.s.divideScalar(l)); P.c.copy(from).add(to).multiplyScalar(0.5); im.setMatrixAt(i, P.m.compose(P.c, P.q, P.s.set(w, l, w))); };
  m.wheels.forEach((w, i) => {
    const wr = w.wr, st = w.front ? -steer*vis : steer*vis*(m.rearSteer || 0), spin = m.spin*wrM/wr;
    P.q.setFromAxisAngle(P.up, st + (w.sg < 0 ? Math.PI : 0)); P.q2.setFromAxisAngle(P.z, spin*w.sg); P.q.multiply(P.q2);
    w.mesh.setMatrixAt(w.i, P.m.compose(P.a.set(w.x, wr, w.z), P.q, P.s.set(1, 1, 1))); w.st = st;
    const hub = Math.abs(w.z) - w.tw*0.36, dir = w.front ? -1 : 1;
    // lower arm, coil-over shock, driveshaft and links: chassis end moves with the body, hub end with the wheel
    P.a.set(w.x, m.cy + 0.02, w.sg*0.3).applyMatrix4(m.body.matrix); P.b.set(w.x, wr*0.78, w.sg*hub); stretch(m.arms, i, P.a, P.b, 1);
    P.a.set(w.x + dir*0.13, s.wrR + m.shockH, w.sg*Math.min(0.55, s.wz[0]*0.5)).applyMatrix4(m.body.matrix); P.b.set(w.x + dir*0.1, wr*0.86, w.sg*(hub - 0.12)); stretch(m.shocks, i, P.a, P.b, 1);
    if (m.rods) { P.a.set(w.x, wrM*0.98, w.sg*0.26).applyMatrix4(m.body.matrix); P.b.set(w.x, wr, w.sg*hub); stretch(m.rods, ri++, P.a, P.b, 1.15);
      if (m.rods.count > 4) { P.a.set(w.x - dir*0.12, wrM*1.3, w.sg*0.24).applyMatrix4(m.body.matrix); P.b.set(w.x - dir*0.06, wr*1.28, w.sg*(hub - 0.02)); stretch(m.rods, ri++, P.a, P.b, 0.8);
        if (w.front) { P.a.set(w.x - 0.3 - steer*0, wr*0.98, w.sg*0.2 + steer*0.1).applyMatrix4(m.body.matrix); P.b.set(w.x - 0.24*Math.cos(st), wr*1.02, w.sg*hub + Math.sin(st)*0.24); stretch(m.rods, ri++, P.a, P.b, 0.8); } } }
  });
  for (const q of [m.wheels[0].mesh, m.wheels[2].mesh, m.arms, m.shocks, m.rods]) if (q) q.instanceMatrix.needsUpdate = true;
  // soft contact shadow on the ground, fades with height
  const hgt = Math.max(0, z - gh), k = 1 + hgt*0.12;
  m.blob.position.set(x*S, gh + 0.1, y*S); m.blob.rotation.set(-Math.PI/2, 0, -a);
  m.blob.material.opacity = Math.max(0, 0.9 - hgt*0.25); m.blob.scale.set(m.blobL[0]*k, m.blobL[1]*k, 1);
}
function cl1(v) { return Math.max(-1, Math.min(1, v)); }
