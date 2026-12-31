"use strict";
// The garage: your car on a pit bench, plus the shop for cars, parts and looks. openGarage(carId, onBack) opens it, both are optional.
// The room is its own small scene. It is built when the garage opens, drawn instead of the track (see render() in render.js) and thrown away when it closes.

// ---------- the 3D room ----------
const Garage = (() => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), TOP = 0.22, LV = [0x8b9096, 0x2559b8, 0x6a38b0, 0xc48a22, 0xb3263e, 0x118a84];        // part colours for the six steps
  const mat4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));
  const M = { rubber: [0.9, 0, 0], satin: [0.55, 0, 0], gloss: [0.22, 0.05, 0], alu: [0.3, 0.85, 0], steel: [0.32, 0.8, 0], glow: [0.3, 0, LOW ? 0.9 : 3.2], led: [0.3, 0, LOW ? 0.9 : 1.6] };
  const HP = Math.PI/2;
  // merges coloured pieces into one mesh that uses the cars' own material
  class Bits {
    constructor() { this.p = []; this.n = []; this.c = []; this.r = []; this.i = []; }
    add(g, m, c, k = "satin") {
      const b = this.p.length/3, P = g.attributes.position, Nn = g.attributes.normal, nm = new THREE.Matrix3().getNormalMatrix(m), v = V(0, 0, 0), q = new THREE.Color(c), r = M[k];
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(Nn, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); this.c.push(q.r, q.g, q.b); this.r.push(r[0], LOW ? r[1]*0.6 : r[1], r[2]); }
      const id = g.index, n = id ? id.count : P.count; for (let i = 0; i < n; i++) this.i.push(b + (id ? id.getX(i) : i)); g.dispose(); return this;
    }
    box(w, h, d, x, y, z, c, k, rx, ry, rz) { return this.add(new THREE.BoxGeometry(w, h, d), mat4(x, y, z, rx, ry, rz), c, k); }
    cyl(r0, r1, h, x, y, z, c, k, rx, ry, rz, seg = 16) { return this.add(new THREE.CylinderGeometry(r1, r0, h, seg), mat4(x, y, z, rx, ry, rz), c, k); }
    // a box with soft edges, a gear with real teeth, a wire
    rbox(w, h, d, x, y, z, c, k, rx, ry, rz, r = 0.03) { if (LOW) return this.box(w, h, d, x, y, z, c, k, rx, ry, rz); r = Math.min(r, h*0.4, w*0.3, d*0.3); const a = w/2 - r, b = d/2 - r, q = new THREE.Shape(); q.moveTo(-a, -b); q.lineTo(a, -b); q.lineTo(a, b); q.lineTo(-a, b); q.closePath(); const g = new THREE.ExtrudeGeometry(q, { depth: h - r*2, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 2, curveSegments: 1 }); g.translate(0, 0, r - h/2); g.rotateX(-HP); return this.add(g, mat4(x, y, z, rx, ry, rz), c, k); }
    gear(r, n, w, holes, x, y, z, c, k) { const q = new THREE.Shape(), t = r*(n > 30 ? 0.07 : 0.16); for (let i = 0; i < n; i++) { const a = i/n*Math.PI*2, p = Math.PI*2/n; for (const [u, v] of [[0, r - t], [0.2, r], [0.48, r], [0.68, r - t]]) q[i || u ? "lineTo" : "moveTo"](Math.cos(a + u*p)*v, Math.sin(a + u*p)*v); } q.closePath(); for (let i = 0; i < holes; i++) { const a = i/holes*Math.PI*2, h = new THREE.Path(); h.absarc(Math.cos(a)*r*0.6, Math.sin(a)*r*0.6, r*0.17, 0, Math.PI*2, true); q.holes.push(h); } const g = new THREE.ExtrudeGeometry(q, { depth: w, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, -w/2); return this.add(g, mat4(x, y, z), c, k); }
    wire(p, r, c, k = "gloss") { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q => V(...q))), LOW ? 10 : 24, r, LOW ? 4 : 7), mat4(0, 0, 0), c, k); }
    screw(x, y, z, r = 0.03) { this.cyl(r, r, 0.02, x, y, z, 0xaab0b8, "steel", 0, 0, 0, 10); return this.cyl(r*0.5, r*0.5, 0.004, x, y + 0.011, z, 0x0c0d0f, "satin", 0, 0, 0, 6); }
    geo() {
      const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.Float32BufferAttribute(a, n), n = this.p.length/3, u = new Float32Array(n*2); for (let i = 0; i < n; i++) { u[i*2] = 0.5; u[i*2 + 1] = 0.114; }      // the white spot of the cars' picture
      g.setAttribute("position", F(this.p, 3)); g.setAttribute("normal", F(this.n, 3)); g.setAttribute("uv", F(u, 2)); g.setAttribute("color", F(this.c, 3)); g.setAttribute("rme", F(this.r, 3)); g.setIndex(this.i); g.computeBoundingSphere(); return g;
    }
  }

  // ---------- the parts, one model for each level ----------
  function fan(b, x, y, z, w, c) { b.rbox(w, 0.075, w, x, y, z, 0x101114, "satin", 0, 0, 0, 0.02); b.cyl(w*0.43, w*0.43, 0.006, x, y + 0.037, z, 0x050607, "satin", 0, 0, 0, 24); for (let i = 0; i < 7; i++) { const a = i/7*Math.PI*2; b.box(w*0.29, 0.007, w*0.13, x + Math.cos(a)*w*0.25, y + 0.043, z + Math.sin(a)*w*0.25, 0x3f444b, "satin", 0.35, -a, 0); } b.cyl(w*0.13, w*0.13, 0.014, x, y + 0.045, z, c, "satin", 0, 0, 0, 16); for (const p of [-1, 1]) for (const q of [-1, 1]) b.cyl(0.014, 0.014, 0.01, x + p*w*0.42, y + 0.04, z + q*w*0.42, 0xaab0b8, "steel", 0, 0, 0, 8); }
  // stickers: name on the part, size, place, piece of the sticker picture (rows are the six levels)
  const STICK = {
    battery: lv => [[1.06, 0.5, 0, (lv > 1 ? 0.18 : 0.15) + 0.002, 0, -HP, 0, Math.PI, 0, 640], [1.06, 0.24, 0, 0.01, -0.262, 0, Math.PI, 0, 0, 640]],
    servo: () => [[0.36, 0.13, 0, 0.005, 0.1265, 0, 0, 0, 640, 832], [0.36, 0.13, 0, 0.005, -0.1265, 0, Math.PI, 0, 640, 832]],
    esc: () => [[0.36, 0.09, 0, -0.01, 0.2015, 0, 0, 0, 832, 1024]],
    charger: () => [[0.72, 0.36, -0.02, 0.4215, -0.08, -HP, 0, 0, 1024, 1280]],
    motor: () => [[0.3, 0.13, 0, 0, 0, 0, 0, 0, 1280, 1536]],
  };
  function stickers() { return canvasTex(1536, 768, (c, w, h) => {
    const F = (s, t = "italic 900") => { c.font = `${t} ${s}px "Sofia Sans Extra Condensed","Arial Narrow",Impact,sans-serif`; }, bar = ["#6d7279", "#2559b8", "#6a38b0", "#c48a22", "#b3263e", "#118a84"], mah = [3000, 4200, 5000, 5600, 6400, 7200], cel = [2, 2, 3, 3, 4, 4];
    c.fillStyle = "#101216"; c.fillRect(0, 0, w, h); c.textBaseline = "middle";
    for (let i = 0; i < 6; i++) { const y = i*128, T = (t, x, yy, s, col, st) => { F(s, st); c.fillStyle = col; c.fillText(t, x, y + yy); };
      // battery
      c.fillStyle = "#e9eaec"; c.fillRect(0, y, 640, 128); c.fillStyle = bar[i]; c.beginPath(); c.moveTo(0, y); c.lineTo(236, y); c.lineTo(196, y + 128); c.lineTo(0, y + 128); c.fill(); c.fillStyle = "#15171b"; c.beginPath(); c.moveTo(244, y); c.lineTo(258, y); c.lineTo(218, y + 128); c.lineTo(204, y + 128); c.fill();
      T("RC RUSH", 14, 44, 56, "#fff"); T("LiPo RACE PACK", 16, 94, 30, "#fff", "800"); T(mah[i] + " mAh", 272, 42, 62, "#15171b"); T(cel[i] + "S  " + (cel[i]*3.7).toFixed(1) + "V  " + [30, 50, 65, 80, 100, 120][i] + "C", 252, 96, 40, bar[i], "900"); c.strokeStyle = "#c9201c"; c.lineWidth = 3; c.strokeRect(530, y + 14, 96, 100); T("! CAUTION", 538, 32, 22, "#c9201c", "900"); for (let q = 0; q < 6; q++) { c.fillStyle = "#6a6e75"; c.fillRect(538, y + 50 + q*10, 80 - (q*17 % 30), 4); }
      // servo, speed control
      c.fillStyle = "#15171b"; c.fillRect(640, y, 384, 128); T("RUSH", 652, 46, 62, "#fff"); T([6, 12, 18, 25, 32, 40][i] + "KG DIGITAL", 652, 98, 34, "#c9ced4", "800"); T([40, 60, 80, 100, 120, 160][i] + "A", 846, 46, 66, "#fff"); T("BRUSHLESS ESC", 846, 98, 30, "#c9ced4", "800");
      // charger screen, motor
      c.fillStyle = "#0b1a2c"; c.fillRect(1024, y, 256, 128); T("LiPo " + cel[i] + "S", 1036, 26, 32, "#bfe3ff", "800"); T("CHARGING", 1164, 26, 28, "#5fe08a", "800"); T((cel[i]*4.2).toFixed(2) + "V", 1036, 66, 48, "#fff", "800"); T([2, 4, 6, 8, 10, 12][i] + ".0A", 1172, 66, 48, "#fff", "800"); c.fillStyle = "#1d3a5a"; c.fillRect(1036, y + 98, 232, 16); c.fillStyle = "#5fe08a"; c.fillRect(1036, y + 98, 190, 16);
      c.fillStyle = "#1a1c20"; c.fillRect(1280, y, 256, 128); T("RUSH", 1292, 44, 60, "#fff"); T([21.5, 17.5, 13.5, 8.5, 6.5, 4.5][i] + "T BRUSHLESS", 1292, 96, 34, "#dfe3e8", "800"); c.fillStyle = bar[i]; c.fillRect(1280, y + 118, 256, 10); }
  }); }
  function partGeo(id, lv, wide) {
    const b = new Bits(), c = LV[lv];
    // sizes come from real 1/10 parts, one unit is about 80 mm: motor 36 x 50, battery 96 x 47 x 25, servo 40 x 20 x 38, speed control 38 x 32
    const blk = 0x15171a, stl = 0xc9ced4, brass = 0xc9a24a;
    if (id === "motor") {                                // brushless motor lying across the car, shaft towards the gears
      b.cyl(0.225, 0.225, 0.42, 0, 0, 0, lv ? 0x2b2e33 : 0x8d9299, lv ? "alu" : "steel", HP, 0, 0, 32); b.cyl(0.232, 0.232, 0.07, 0, 0, -0.2, lv ? c : 0x6d7279, "alu", HP, 0, 0, 32); b.cyl(0.21, 0.23, 0.1, 0, 0, 0.24, blk, "satin", HP, 0, 0, 32); b.cyl(0.232, 0.232, 0.025, 0, 0, 0.18, lv ? c : 0x6d7279, "alu", HP, 0, 0, 32);
      b.cyl(0.09, 0.09, 0.03, 0, 0, 0.295, 0x3a3e45, "alu", HP, 0, 0, 18); b.cyl(0.03, 0.03, 0.2, 0, 0, -0.32, stl, "steel", HP, 0, 0, 12);
      for (let i = 0; i < 3; i++) { b.rbox(0.07, 0.05, 0.12, -0.11 + i*0.11, 0.215, 0.25, brass, "steel", 0, 0, 0, 0.01); b.cyl(0.028, 0.028, 0.03, -0.11 + i*0.11, 0.25, 0.27, 0xd4d8dc, "steel", 0, 0, 0, 10); }
      for (let i = 0; i < 6; i++) { const a = i*Math.PI/3 + 0.3; b.box(0.02, 0.07, 0.012, Math.cos(a)*0.15, Math.sin(a)*0.15, 0.292, 0x050607, "satin", 0, 0, a); }
      if (lv > 1) { b.rbox(0.4, 0.05, 0.3, 0, 0.225, -0.01, 0x24272c, "alu"); for (let i = 0; i < 9; i++) b.box(0.014, 0.07 + (lv > 3 ? 0.03 : 0), 0.29, -0.18 + i*0.045, 0.28, -0.01, 0x33373d, "alu"); for (const x of [-1, 1]) b.box(0.03, 0.2, 0.26, x*0.215, 0.13, -0.01, 0x24272c, "alu", 0, 0, x*0.22); }
      if (lv > 3) fan(b, 0, 0.36, -0.01, 0.27, c);
    } else if (id === "battery") {                       // hard case pack, the sticker is laid over it
      const h = lv > 1 ? 0.33 : 0.3, y = (h - 0.3)/2; b.rbox(1.24, h, 0.52, 0, y, 0, lv ? 0x1b1d21 : 0x2d3036, "satin", 0, 0, 0, 0.035); for (const x of [-0.6, 0.6]) b.rbox(0.05, h + 0.012, 0.53, x, y, 0, 0x101114, "satin", 0, 0, 0, 0.02);
      for (const z of [-0.12, 0.12]) { b.cyl(0.045, 0.045, 0.012, 0.53, y + h/2, z, z < 0 ? 0xb01818 : 0x0a0b0c, "satin", 0, 0, 0, 14); b.cyl(0.026, 0.026, 0.05, 0.53, y + h/2 + 0.015, z, brass, "steel", 0, 0, 0, 12); }
    } else if (id === "gears") {                         // big spur gear on its shaft, small pinion on the motor
      b.gear(0.265, lv > 2 ? 60 : 48, 0.055, 6, 0, 0, 0, [0xdedbd2, 0x1d1f23, 0x24272c, 0x24272c, 0x1a1c20, 0x1a1c20][lv], lv ? "satin" : "gloss"); b.cyl(0.095, 0.095, 0.11, 0, 0, 0, lv ? c : 0x7d8288, "alu", HP, 0, 0, 20); b.cyl(0.032, 0.032, 0.34, 0, 0, 0, stl, "steel", HP, 0, 0, 12); for (let i = 0; i < 4; i++) { const a = i*HP + 0.6; b.cyl(0.016, 0.016, 0.125, Math.cos(a)*0.065, Math.sin(a)*0.065, 0, stl, "steel", HP, 0, 0, 8); }
      b.gear(0.095, 17, 0.09, 0, -0.35, 0, 0, lv > 2 ? 0x8f959d : brass, "steel"); b.cyl(0.055, 0.055, 0.12, -0.35, 0, 0.03, lv > 2 ? 0x8f959d : brass, "steel", HP, 0, 0, 14);
    } else if (id === "servo") {                         // steering servo: three-piece case, ears with screws, arm on top
      b.rbox(0.5, 0.12, 0.25, 0, -0.14, 0, blk, "satin"); b.rbox(0.5, 0.17, 0.25, 0, 0.005, 0, lv ? c : 0x33373d, lv ? "alu" : "satin", 0, 0, 0, 0.012); b.rbox(0.5, 0.11, 0.25, 0, 0.145, 0, blk, "satin"); b.rbox(0.68, 0.035, 0.24, 0, 0.085, 0, blk, "satin", 0, 0, 0, 0.01);
      for (const x of [-0.295, 0.295]) for (const z of [-0.07, 0.07]) b.screw(x, 0.11, z, 0.024); b.cyl(0.085, 0.085, 0.05, 0.13, 0.215, 0, blk, "satin", 0, 0, 0, 20); b.cyl(0.04, 0.04, 0.07, 0.13, 0.25, 0, brass, "steel", 0, 0, 0, 16);
      b.rbox(0.1, 0.035, 0.3, 0.13, 0.275, -0.1, lv > 1 ? c : 0xe4e4e0, lv > 1 ? "alu" : "satin", 0, 0, 0, 0.015); b.screw(0.13, 0.3, 0, 0.03); b.cyl(0.035, 0.035, 0.07, 0.13, 0.3, -0.21, stl, "steel", 0, 0, 0, 12);
    } else if (id === "charger") {                       // battery charger: stays on the bench, never in the car
      b.rbox(1.1, 0.42, 0.8, 0, 0.21, 0, lv ? 0x1b1e23 : 0x3a3f46, "satin", 0, 0, 0, 0.06); b.rbox(1.12, 0.05, 0.82, 0, 0.12, 0, lv ? c : 0x5d646d, lv ? "alu" : "satin", 0, 0, 0, 0.02); for (const x of [-0.42, 0.42]) for (const z of [-0.28, 0.28]) b.cyl(0.05, 0.05, 0.03, x, 0, z, 0x08090a, "rubber", 0, 0, 0, 12);
      for (let i = 0; i < 4; i++) b.cyl(0.045, 0.045, 0.03, -0.3 + i*0.2, 0.43, 0.27, i === 3 ? 0xb3263e : 0x4a4f57, "satin", 0, 0, 0, 14); for (let i = 0; i < 7; i++) b.box(0.012, 0.18, 0.02, -0.56, 0.24, -0.24 + i*0.08, 0x050607, "satin", 0, HP);
      for (const [z, q] of [[0.1, 0xb01818], [-0.06, 0x0a0b0c]]) { b.cyl(0.045, 0.045, 0.05, 0.57, 0.24, z, q, "satin", 0, 0, HP, 14); b.cyl(0.026, 0.026, 0.16, 0.64, 0.24, z, q, "satin", 0, 0, HP, 12); b.wire([[0.7, 0.24, z], [0.86, 0.2, z], [0.92, 0.05, z*0.8 + 0.06], [0.84, 0.03, 0.3 + z*0.5], [0.6, 0.03, 0.62 + z*0.3], [0.32, 0.035, 0.66 + z*0.35]], 0.024, q); } b.rbox(0.2, 0.09, 0.15, 0.24, 0.05, 0.67, 0xd9a91c, "satin", 0, 0, 0, 0.02);
    } else if (id === "shocks") {                        // one unit long along y, like the cars' own shocks
      const f = (lv > 2 ? 1.06 : 1)*(wide || 1);
      b.cyl(0.08*f, 0.08*f, 0.44, 0, 0.2, 0, lv > 2 ? 0x2b2e33 : lv ? 0xc8ced5 : 0x55595f, lv ? "alu" : "satin", 0, 0, 0, 20); b.cyl(0.095*f, 0.09*f, 0.09, 0, 0.43, 0, lv ? c : 0x2a2d31, lv ? "alu" : "satin", 0, 0, 0, 20); b.cyl(0.05*f, 0.05*f, 0.1, 0, 0.5, 0, 0x1b1c1f, "satin", HP, 0, 0, 12); b.cyl(0.13*f, 0.13*f, 0.035, 0, 0.27, 0, lv ? c : 0x2a2d31, lv ? "alu" : "satin", 0, 0, 0, 24);
      b.cyl(0.026*f, 0.026*f, 0.52, 0, -0.24, 0, 0xe6eaee, "steel", 0, 0, 0, 10); b.cyl(0.13*f, 0.12*f, 0.05, 0, -0.41, 0, 0x1b1c1f, "satin", 0, 0, 0, 20); b.cyl(0.05*f, 0.05*f, 0.1, 0, -0.48, 0, 0x1b1c1f, "satin", HP, 0, 0, 12);
      const p = [], n = 7, sg = LOW ? 8 : 14; for (let i = 0; i <= n*sg; i++) { const a = i/sg*Math.PI*2; p.push(V(Math.cos(a)*0.112*f, -0.375 + 0.63*i/(n*sg), Math.sin(a)*0.112*f)); }
      b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), n*sg, 0.017*f, Q ? 6 : 3), mat4(0, 0, 0), [0x3a3d42, 0xe9ebee, 0xe9ebee, 0x17191c, 0x17191c, 0x17191c][lv], "gloss"); if (lv > 2) { b.cyl(0.04*f, 0.04*f, 0.26, 0.13*f, 0.27, 0, 0x2b2e33, "alu", 0, 0, 0, 14); b.cyl(0.043*f, 0.043*f, 0.03, 0.13*f, 0.41, 0, c, "alu", 0, 0, 0, 14); }
    } else if (id === "brakes") {                        // drilled disc on the gear shaft with a clamp over it
      const r = 0.165 + Math.min(lv, 3)*0.01; b.cyl(r, r, 0.022, 0, 0, 0, lv > 2 ? 0x3a3d42 : 0xb9bfc6, "steel", HP, 0, 0, 36); b.cyl(r*0.45, r*0.45, 0.05, 0, 0, 0, lv ? c : 0x7d8288, "alu", HP, 0, 0, 20); if (lv) for (let i = 0; i < 24; i++) { const a = i*Math.PI/12, q = r*(i & 1 ? 0.84 : 0.66); b.cyl(0.009, 0.009, 0.026, Math.cos(a)*q, Math.sin(a)*q, 0, 0x08090a, "satin", HP, 0, 0, 8); }
      b.rbox(0.17, 0.09, 0.1, 0, r*0.94, 0, lv ? c : 0x55595f, lv ? "alu" : "satin", 0, 0, 0, 0.02); for (const x of [-0.05, 0.05]) b.cyl(0.016, 0.016, 0.115, x, r*0.96, 0, stl, "steel", HP, 0, 0, 8); for (const z of [-0.022, 0.022]) b.box(0.12, 0.06, 0.018, 0, r*0.78, z, 0x4a3a2a, "satin");
    } else if (id === "diff") {                          // gear diff: case with screws, ring gear, two outputs
      b.cyl(0.135, 0.135, 0.17, 0, 0, -0.02, lv ? 0x2b2e33 : 0x5d6269, lv ? "alu" : "satin", HP, 0, 0, 28); b.cyl(0.137, 0.137, 0.03, 0, 0, -0.07, lv ? c : 0x7d8288, "alu", HP, 0, 0, 28); b.gear(0.185, 38, 0.05, 0, 0, 0, 0.09, 0x9aa0a8, "steel"); b.cyl(0.045, 0.045, 0.46, 0, 0, 0, stl, "steel", HP, 0, 0, 14);
      for (const z of [-0.19, 0.19]) { b.cyl(0.075, 0.075, 0.05, 0, 0, z, 0xb9bfc6, "steel", HP, 0, 0, 20); b.cyl(0.055, 0.055, 0.06, 0, 0, z*1.22, 0x202226, "steel", HP, 0, 0, 16); } for (let i = 0; i < 4; i++) b.cyl(0.018, 0.018, 0.02, Math.cos(i*HP + 0.8)*0.1, Math.sin(i*HP + 0.8)*0.1, -0.112, stl, "steel", HP, 0, 0, 8);
    } else if (id === "esc") {                           // speed control: case, cooling fins, fan, wire posts
      b.rbox(0.48, 0.15, 0.4, 0, 0, 0, blk, "satin"); b.rbox(0.44, 0.03, 0.34, 0, 0.085, 0, lv ? 0x2b2e33 : 0x6d7279, "alu", 0, 0, 0, 0.01); for (let i = 0; i < 11; i++) b.box(0.013, 0.075, 0.33, -0.2 + i*0.04, 0.13, 0, lv ? 0x33373d : 0x8b9096, "alu"); if (lv) for (const z of [-0.19, 0.19]) b.rbox(0.46, 0.035, 0.02, 0, 0.075, z, c, "alu", 0, 0, 0, 0.008);
      if (lv > 1) fan(b, 0.03, 0.2, 0, 0.29, lv > 2 ? c : 0x3a3e44); for (let i = 0; i < 3; i++) b.cyl(0.03, 0.03, 0.05, -0.25, 0.02, -0.11 + i*0.11, brass, "steel", 0, 0, HP, 12); for (const z of [-0.07, 0.07]) b.cyl(0.034, 0.034, 0.05, 0.25, 0.02, z, brass, "steel", 0, 0, HP, 12);
    } else if (id === "shell") {                         // a spare hood: thinner and fancier with every step
      const t = 0.07 - lv*0.01, k2 = lv > 2 ? "gloss" : "satin"; for (let i = 0; i < 9; i++) { const a = (i - 4)*0.13; b.box(0.86, t, 0.118, 0, Math.cos(a)*0.9 - 0.9, Math.sin(a)*0.9, lv > 3 ? (i & 1 ? 0x24272c : 0x33363c) : lv ? c : 0x8b9096, k2, a, 0, 0); } for (const z of [-0.2, 0.2]) b.box(0.88, 0.012, 0.05, 0, 0.026 + t*0.3, z, lv ? 0xffffff : 0x55595f, "gloss"); if (lv > 1) for (let i = 0; i < 3; i++) b.box(0.05, 0.03, 0.24, 0.12 - i*0.12, 0.03 + t*0.3, 0, 0x0c0d0f, "satin"); if (lv > 3) b.box(0.88, 0.014, 0.12, 0, 0.026 + t*0.3, 0, c, "gloss");
    }
    return b.geo();
  }
  // what lies over the tyre: a coloured ring for the rubber, and the pattern for the ground. Radius 1, width 1.
  function treadGeo(type, lv) {
    const b = new Bits(), hoop = (r, w, z, c, k) => b.add(new THREE.CylinderGeometry(r, r, w, 40, 1, true), mat4(0, 0, z, HP), c, k), ring = (r, t, z, c) => b.add(new THREE.RingGeometry(r - t, r + t, 40), mat4(0, 0, z), c, "satin");
    if (lv) ring(0.64, 0.02, 0.512, [0, 0xffffff, 0xffd21f, 0xff3b2a, 0xb45cff, 0x19e3d2][lv]);
    if (type === "pins") { hoop(1.0, 0.98, 0, 0x17181a, "rubber"); for (let i = 0; i < 26; i++) for (let j = 0; j < 4; j++) { const a = (i + (j & 1)*0.5)/26*Math.PI*2; b.box(0.1, 0.09, 0.15, Math.cos(a)*1.03, Math.sin(a)*1.03, -0.36 + j*0.24, 0x232426, "rubber", 0, 0, a - HP); } }      // dirt pins on a road car
    if (type === "sand") for (let i = 0; i < 14; i++) { const a = i/14*Math.PI*2; b.box(0.09, 0.16, 0.92, Math.cos(a)*1.02, Math.sin(a)*1.02, 0, 0x4a4036, "rubber", 0, 0, a - HP); }
    if (type === "snow") for (let i = 0; i < 60; i++) { const a = i/60*Math.PI*2; b.cyl(0.018, 0.012, 0.09, Math.cos(a)*1.02, Math.sin(a)*1.02, [-0.36, 0.02, 0.3][i % 3], 0xf2f6fa, "steel", 0, 0, a - HP, 6); }
    if (type === "rain") { hoop(1.012, 0.98, 0, 0x16181b, "gloss"); for (const z of [-0.26, 0, 0.26]) hoop(1.02, 0.05, z, 0x2f8dff, "satin"); for (let i = 0; i < 24; i++) { const a = i/24*Math.PI*2; b.box(0.03, 0.02, 0.42, Math.cos(a)*1.013, Math.sin(a)*1.013, i & 1 ? 0.25 : -0.25, 0x050607, "rubber", 0, 0, a - HP); } }
    if (type === "road") { hoop(1.015, 0.98, 0, 0x1d1e20, "satin"); ring(0.99, 0.024, 0.49, 0x1d1e20); ring(0.94, 0.012, 0.512, 0xf2f2f2); }
    if (type === "drag") { hoop(1.024, 1.0, 0, 0x151619, "gloss"); ring(0.98, 0.028, 0.495, 0x151619); ring(0.94, 0.018, 0.514, 0xffd21f); }
    if (type === "drift") { hoop(1.012, 0.98, 0, 0x202226, "gloss"); ring(0.93, 0.018, 0.512, 0xff6a1f); }      // smooth slicks
    if (!b.p.length) ring(0.5, 0.0001, 0, 0);
    return b.geo();
  }

  function studio() {
    const t = canvasTex(1024, 512, (c, w, h) => { let g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, "#5a626e"); g.addColorStop(0.45, "#2c3037"); g.addColorStop(0.55, "#2a211b"); g.addColorStop(1, "#15110e"); c.fillStyle = g; c.fillRect(0, 0, w, h); c.filter = "blur(5px)"; c.fillStyle = "#fff"; for (const [x, y, a, b] of [[60, 60, 300, 34], [420, 50, 300, 30], [760, 66, 220, 34], [200, 175, 40, 60], [640, 160, 50, 70]]) c.fillRect(x, y, a, b); c.fillStyle = "#ff7a2f"; c.fillRect(470, 200, 90, 18); c.fillRect(960, 205, 60, 16); c.filter = "none"; });
    t.mapping = THREE.EquirectangularReflectionMapping; if (!pmrem) pmrem = new THREE.PMREMGenerator(renderer); const e = pmrem.fromEquirectangular(t); t.dispose(); return e;
  }
  // a loose part outside the garage (js/prize.js). `own` collects what has to be thrown away later
  function loose(id, lv, own) {
    const g = new THREE.Group(), add = (geo, mt) => { own.push(geo); const m = new THREE.Mesh(geo, mt); g.add(m); return m; }; add(partGeo(id, lv, 1), CarKit.partMat);
    if (STICK[id]) { const map = stickers(), mt = new THREE.MeshStandardMaterial({ map, roughness: 0.42 }); own.push(map, mt); for (const q of STICK[id](lv)) stick(id, add(labelGeo(id, lv, q), mt), q); } return g;
  }
  const labelGeo = (id, lv, [w, h, , , , , , , u0, u1]) => { const p = id === "motor" ? new THREE.CylinderGeometry(0.2262, 0.2262, 0.3, 20, 1, true, 0.35, 1.5) : new THREE.PlaneGeometry(w, h), u = p.attributes.uv; for (let i = 0; i < u.count; i++) { const a = id === "motor" ? 1 - u.getY(i) : u.getX(i), v = id === "motor" ? 1 - u.getX(i) : u.getY(i); u.setXY(i, (u0 + 2 + (u1 - u0 - 4)*a)/1536, 1 - (lv*128 + 2 + 124*(1 - v))/768); } return p; };
  const stick = (id, a, [, , x, y, z, rx, ry, rz]) => { if (id === "motor") a.rotation.set(HP, 0, 0); else { a.rotation.order = "YXZ"; a.rotation.set(rx, ry, rz); a.position.set(x, y, z); } a.castShadow = false; };

  // ---------- the room ----------
  let R = null;      // everything that exists only while the garage is open
  function build() {
    const sc = new THREE.Scene(), own = [], keep = o => { own.push(o); return o; }; sc.background = new THREE.Color(0x0b0c0f); sc.fog = new THREE.Fog(0x0b0c0f, 18, 46);
    const cam = new THREE.PerspectiveCamera(30, 1, 0.2, 80), hem = new THREE.HemisphereLight(0xdfe8f5, 0x6b4a33, LOW ? 1.5 : 0.75), key = new THREE.DirectionalLight(0xfff0dc, LOW ? 2.6 : 2.9);
    key.position.set(3.5, 11, 6.5); key.castShadow = true; key.shadow.mapSize.set(LOW ? 512 : 1024, LOW ? 512 : 1024); Object.assign(key.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 2, far: 26 }); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.03; sc.add(hem, key, key.target);
    let env = null;
    if (!LOW) {                                            // soft light boxes for the paint to mirror
      env = studio(); sc.environment = env.texture; keep(env);
    }
    const tex = (w, h, f) => keep(canvasTex(w, h, f)), mesh = (geo, mt, sh, rc) => { const m = new THREE.Mesh(keep(geo), mt); m.castShadow = !!sh; m.receiveShadow = !!rc; sc.add(m); return m; };
    const std = (map, rough, o) => keep(new THREE.MeshStandardMaterial({ map, roughness: rough, ...o }));
    // bench: wood with a rubber pit mat
    const bench = tex(1024, 1024, (c, w) => {
      c.fillStyle = "#5b4129"; c.fillRect(0, 0, w, w); for (let p = 0; p < 8; p++) { c.fillStyle = `rgba(${p*37 % 5 > 2 ? "20,10,4" : "255,200,140"},${0.05 + (p*53 % 7)*0.018})`; c.fillRect(0, p*128, w, 128); c.fillStyle = "rgba(0,0,0,.6)"; c.fillRect(0, p*128, w, 3); }
      for (let i = 0; i < 700; i++) { const y = Math.random()*w; c.strokeStyle = `rgba(${Math.random() < 0.6 ? "25,14,6" : "225,170,110"},${0.05 + Math.random()*0.12})`; c.lineWidth = 0.6 + Math.random()*1.6; c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(w*0.3, y + Math.random()*7 - 3, w*0.7, y + Math.random()*7 - 3, w, y); c.stroke(); }
      const x0 = 268, y0 = 330, ww = 488, hh = 470; c.fillStyle = "rgba(0,0,0,.5)"; c.fillRect(x0 - 5, y0 - 3, ww + 12, hh + 12); c.fillStyle = "#1d2025"; c.fillRect(x0, y0, ww, hh); c.strokeStyle = "rgba(255,255,255,.055)"; c.lineWidth = 1; for (let i = 0; i < 30; i++) { c.beginPath(); c.moveTo(x0 + i*17, y0); c.lineTo(x0 + i*17, y0 + hh); c.moveTo(x0, y0 + i*17); c.lineTo(x0 + ww, y0 + i*17); c.stroke(); }
      c.strokeStyle = "#ff6a1f"; c.lineWidth = 4; c.strokeRect(x0 + 9, y0 + 9, ww - 18, hh - 18);
      const g = c.createRadialGradient(w/2, 565, 90, w/2, 565, 600); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.72)"); c.fillStyle = g; c.fillRect(0, 0, w, w); });
    const top = mesh(new THREE.PlaneGeometry(34, 34), std(bench, 0.62), false, true); top.rotation.x = -HP; top.position.z = -1.6;
    // wall: tool board in a dark frame, lit from the lamps above
    const wall = tex(1024, 512, (c, w, h) => {
      c.fillStyle = "#23262c"; c.fillRect(0, 0, w, h); const x0 = 214, bw = 596, y0 = 96, bh = 330; c.fillStyle = "#a9835a"; c.fillRect(x0, y0, bw, bh); c.fillStyle = "rgba(46,28,14,.85)"; for (let y = y0 + 11; y < y0 + bh - 4; y += 15) for (let x = x0 + 11; x < x0 + bw - 4; x += 15) { c.beginPath(); c.arc(x, y, 2.1, 0, 7); c.fill(); }
      c.strokeStyle = "#111317"; c.lineWidth = 9; c.strokeRect(x0, y0, bw, bh); for (const x of [0, 107, 850, 940]) { c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(x, 0, 3, h); } c.fillStyle = "#ff6a1f"; c.fillRect(0, 446, w, 9); c.fillStyle = "#17191d"; c.fillRect(0, 455, w, h);
      for (const x of [330, 694]) { const g = c.createRadialGradient(x, 30, 20, x, 130, 420); g.addColorStop(0, "rgba(255,240,215,.38)"); g.addColorStop(0.5, "rgba(255,235,205,.08)"); g.addColorStop(1, "rgba(0,0,0,.25)"); c.fillStyle = g; c.fillRect(0, 0, w, h); }
      let g = c.createLinearGradient(0, 0, w, 0); g.addColorStop(0, "rgba(0,0,0,.75)"); g.addColorStop(0.24, "rgba(0,0,0,0)"); g.addColorStop(0.76, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.75)"); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    const wl = mesh(new THREE.PlaneGeometry(34, 17), std(wall, 0.85), false, true); wl.position.set(0, 6.4, -6.6);
    // sign with the team name
    const sign = tex(1024, 160, (c, w, h) => { c.fillStyle = "#101215"; c.fillRect(0, 0, w, h); c.fillStyle = "#ff6a1f"; c.beginPath(); c.moveTo(0, 0); c.lineTo(70, 0); c.lineTo(34, h); c.lineTo(0, h); c.fill(); c.beginPath(); c.moveTo(w, 0); c.lineTo(w - 34, 0); c.lineTo(w - 70, h); c.lineTo(w, h); c.fill(); c.fillStyle = "#f5f3ef"; let s = 142; const t = String(Career.s.team || "Team Rush").toUpperCase(); do { c.font = `italic 900 ${s}px "Sofia Sans Extra Condensed","Arial Narrow",Impact,sans-serif`; s -= 6; } while (c.measureText(t).width > w - 190 && s > 40); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(t, w/2, h/2 + 8); });
    const sg = mesh(new THREE.BoxGeometry(6.4, 1, 0.12), keep(new THREE.MeshStandardMaterial({ map: sign, roughness: 0.4, emissive: 0xffffff, emissiveMap: sign, emissiveIntensity: 0.35 }))); sg.position.set(0, 7.25, -6.5);
    // everything else in the room is one mesh
    const b = new Bits(), W0 = -6.5;
    for (const x of [-4.6, 4.6]) { b.box(5.4, 0.14, 0.42, x, 9.0, W0 + 1.1, 0x2a2d33, "alu"); b.cyl(0.075, 0.075, 5.1, x, 8.87, W0 + 1.1, 0xfff3de, "glow", 0, 0, HP, 10); for (const q of [-2, 2]) b.box(0.05, 0.05, 1.1, x + q, 9.05, W0 + 0.55, 0x15171a); }
    b.cyl(3.3, 3.25, TOP - 0.05, 0, (TOP - 0.05)/2, 0, 0x24272d, "satin", 0, 0, 0, 72); b.add(new THREE.TorusGeometry(3.26, 0.035, 6, 90), mat4(0, TOP - 0.05, 0, HP), 0xff6a1f, "led");
    // tool board: drivers, wrenches, pliers
    [0xff6a1f, 0x2a7fff, 0x2fbf6b, 0xf2c418, 0x9a4dff, 0xe8381f].forEach((c, i) => { const x = -5.6 + i*0.62; b.cyl(0.15, 0.13, 1.15, x, 5.45, W0 + 0.2, c, "alu", 0, 0, 0, 10); b.cyl(0.05, 0.05, 1.5 - i*0.08, x, 4.2 + i*0.04, W0 + 0.2, 0xd6dade, "steel", 0, 0, 0, 8); b.box(0.42, 0.06, 0.3, x, 4.9, W0 + 0.15, 0x1a1c20); });
    [1.9, 1.6, 1.35, 1.1].forEach((l, i) => { const x = 2.4 + i*0.62; b.box(0.17, l, 0.07, x, 5, W0 + 0.15, 0xc3c9d0, "steel"); for (const s of [-1, 1]) b.add(new THREE.TorusGeometry(0.19, 0.075, 6, 14, s > 0 ? 5 : 6.3), mat4(x, 5 + s*l/2, W0 + 0.15, 0, 0, s > 0 ? 2.2 : 0), 0xc3c9d0, "steel"); });
    for (const s of [-1, 1]) { b.box(0.14, 1.25, 0.12, 5.35 + s*0.16, 4.7, W0 + 0.2, 0xe8381f, "gloss", 0, 0, s*0.16); b.box(0.12, 0.6, 0.1, 5.35 + s*0.06, 5.55, W0 + 0.2, 0xb9bfc6, "steel", 0, 0, -s*0.1); }
    // left: drawers full of small parts, spray cans
    b.box(3.4, 2.7, 1.5, -7.6, 1.35, -4.6, 0x1c1f24); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const hot = (i*7 + j*5) % 6; b.box(0.74, 0.54, 0.1, -8.83 + i*0.82, 0.43 + j*0.63, -3.83, hot === 0 ? 0xff6a1f : hot === 3 ? 0x3d6fb0 : 0x4a5059, "gloss"); b.box(0.28, 0.07, 0.08, -8.83 + i*0.82, 0.38 + j*0.63, -3.76, 0xd9dde2, "satin"); }
    [0xe8381f, 0x1f6fe8, 0xf2c418, 0x1fae5a].forEach((c, i) => { const x = -5.35 + i*0.56, z = -5.2 + (i & 1)*0.3; b.cyl(0.22, 0.22, 1.05, x, 0.53, z, c, "gloss"); b.cyl(0.22, 0.12, 0.13, x, 1.12, z, 0xd9dde2, "alu"); b.cyl(0.13, 0.13, 0.22, x, 1.28, z, 0xf2f2f2, "satin"); });
    // right: charger with a battery on it, tool box
    b.box(2.1, 0.85, 1.3, 4.7, 0.43, -4.5, 0x17191d); b.box(1.1, 0.46, 0.04, 4.4, 0.5, -3.84, 0x2fe07a, "led"); for (let i = 0; i < 3; i++) b.cyl(0.08, 0.08, 0.06, 5.2 + (i % 2)*0.26, 0.62 - (i >> 1)*0.26, -3.83, i ? 0x8b9096 : 0xff6a1f, i ? "alu" : "led", HP); b.box(1.38, 0.33, 0.5, 4.6, 1.02, -4.5, 0x1f6fe8, "gloss"); b.box(0.12, 0.35, 0.52, 4.05, 1.02, -4.5, 0xf2c418, "gloss");
    b.box(3.2, 1.5, 1.6, 8.0, 0.75, -4.7, 0xb8311c, "gloss"); b.box(3.24, 0.08, 1.64, 8.0, 1.1, -4.7, 0x15171a); b.box(1.4, 0.12, 0.14, 8.0, 1.85, -4.7, 0xc3c9d0, "steel"); for (const s of [-1, 1]) { b.box(0.12, 0.36, 0.14, 8 + s*0.65, 1.66, -4.7, 0xc3c9d0, "steel"); b.box(0.3, 0.3, 0.06, 8 + s*0.9, 1.0, -3.88, 0xc3c9d0, "steel"); }
    // on the mat: hex drivers and screws
    b.cyl(0.11, 0.1, 0.8, -4.5, 0.11, 1.5, 0xff6a1f, "alu", HP, 0, 0.5, 10); b.cyl(0.035, 0.035, 1.1, -4.05, 0.11, 0.72, 0xd6dade, "steel", HP, 0, 0.5, 8); for (let i = 0; i < 7; i++) b.cyl(0.05, 0.05, 0.05, 4.1 + (i*0.37 % 0.9), 0.03, 1.3 + (i*0.53 % 0.8), 0xc3c9d0, "steel", 0, 0, 0, 8);
    const room = new THREE.Mesh(keep(b.geo()), CarKit.partMat); room.castShadow = room.receiveShadow = Q > 0; room.frustumCulled = false; sc.add(room);
    // stacks of tyres
    const sp = carById("sct"), wg = keep(CarKit.wheelGeo(sp, true, Q ? 1 : 0)), ty = keep(new THREE.InstancedMesh(wg, CarKit.partMat, 7)); [[-3.0, 0], [-3.0, 1], [-3.0, 2], [2.3, 0], [2.3, 1], [-4.15, 0], [6.35, 0]].forEach(([x, j], i) => ty.setMatrixAt(i, i > 4 ? mat4(x, 0.78, -4.6, 0.12, i*0.3, 0) : mat4(x + (j & 1)*0.06, 0.34 + j*0.67, -4.9, -HP, 0, i))); ty.castShadow = Q > 0; ty.frustumCulled = false; sc.add(ty);
    // sparks
    const N0 = 46, pg = keep(new THREE.BufferGeometry()); pg.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(N0*3), 3)); const pm = keep(new THREE.PointsMaterial({ color: new THREE.Color(LOW ? 0xffc266 : 0xffb04d).multiplyScalar(LOW ? 1 : 4), size: 0.075, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })), pts = new THREE.Points(pg, pm); pts.frustumCulled = false; pts.visible = false; sc.add(pts);
    const lab = keep(stickers());
    return { sc, cam, key, own, env, pts, vel: new Float32Array(N0*3), life: 0, labMat: std(lab, 0.42), dark: keep(new THREE.MeshBasicMaterial({ color: 0x08090b })), hem, parts: new Map(), car: null, yaw: 0.7, turn: 0.22, pitch: 0.2, dist: 13, look: V(0, 1.1, 0), lift: 0, up: 0, drop: 0, exp: 1, wantExp: 1, focus: null, swap: null, t: 0, rev: 0, spinGo: 0, idle: 9, ux: 0, off: { x: 0, y: 0 } };
  }
  const geoOf = (id, lv, w) => { const k = id + lv + (w || ""); if (!R.parts.has(k)) { const g = partGeo(id, lv, w); R.parts.set(k, g); R.own.push(g); } return R.parts.get(k); };
  const treadOf = (type, lv) => { type = pinsFor(R.car ? R.car.id : "sct", type); const k = "t" + type + lv; if (!R.parts.has(k)) { const g = treadGeo(type, lv); R.parts.set(k, g); R.own.push(g); } return R.parts.get(k); };

  // ---------- the car ----------
  const cuts = new WeakMap();                              // body and chassis halves of a car's detail mesh. They share the car's own buffers, so they stay with it
  function halves(g) { if (!cuts.has(g)) cuts.set(g, [[0, g.cut], [g.cut, g.gut[0] - g.cut], [g.gut[1], Infinity], [g.gut[0], g.gut[1] - g.gut[0]]].map(([a, n]) => { const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(g.index); h.boundingSphere = g.boundingSphere; h.setDrawRange(a, n); return h; })); return cuts.get(g); }
  function dropCar() { const c = R.car; if (!c) return; c.m.g.removeFromParent(); c.m.blob.removeFromParent(); for (const o of c.mine) if (o.isInstancedMesh) o.dispose(); c.m.dispose(); if (c.rig) c.rig.geometry.dispose(); R.car = null; }
  // a car nobody has shown you yet stays under a cloth (js/prize.js)
  function veil(id) {
    if (R.veil && R.veil.id !== id) { R.veil.free(); R.veil = null; } if (id && !R.veil && (R.veil = Prize3.cloth(id))) { R.veil.id = id; R.sc.add(R.veil.g); }
    if (R.car) R.car.m.g.visible = R.car.m.blob.visible = !R.veil;
  }
  function setCar(id, color, look, parts, tire, how) {      // how: "drop" lands on the table, "keep" stays put (new paint)
    const old = R.car; if (old && old.id !== id) clearSwap(); dropCar();
    const m = makeCar(color, null, id, look, myPlate(), null, myNum()), s = m.spec, c = R.car = { id, m, mine: [], slot: {}, on: {}, parts: { ...parts }, tire }; R.sc.add(m.g, m.blob); m.blob.renderOrder = 1;
    // the shell comes off like on a real RC car
    const trim = m.body.children.find(o => o.isMesh && o.geometry.cut > 0); c.shell = new THREE.Group();
    if (trim) { const [a, d, d2, gut] = halves(trim.geometry).map(q => new THREE.Mesh(q, trim.material)); c.gut = gut; for (const o of [a, d, d2, gut]) { o.castShadow = true; o.receiveShadow = Q > 0; } for (const o of [...m.body.children]) if (o !== trim) c.shell.add(o); trim.removeFromParent(); c.shell.add(a); m.body.add(d, d2, gut, c.shell); }
    const f = s.wx[0], r = s.wx[1], cy = m.cy, ax = s.wrR*0.98; c.real = new THREE.Group(); m.body.add(c.real);
    // the layout of a real belt-drive car: battery down one side, motor and electronics down the other, belt in the middle
    c.slot = { motor: V(r + 0.74, cy + 0.27, 0.32), gears: V(r + 1.09, cy + 0.27, -0.0), battery: V(Math.max((r + f)/2 + 0.2, r + 1.95), cy + 0.2, -0.345), esc: V(r + 1.32, cy + 0.12, 0.38), servo: V(f - 0.72, cy + 0.25, 0.32), brakes: V(r + 1.09, cy + 0.27, -0.175), diff: V(r, ax, 0), charger: V(0.15, 0.03, s.wz[0] + Math.max(s.twF, s.twR)/2 + 0.75), shell: V(0.9, cy + 0.75, 0) }; for (const p in s.slots) c.slot[p] = V(...s.slots[p]);      // a car may say where its parts sit: slots: { motor: [x, y, z], ... }
    for (const p of ["motor", "battery", "gears", "servo", "esc", "brakes", "diff", "charger"]) seat(p, c.parts[p]); c.rig = new THREE.Mesh(rigGeo(c), CarKit.partMat); c.rig.castShadow = c.rig.receiveShadow = Q > 0; c.real.add(c.rig);
    const lay = new THREE.InstancedMesh(treadOf(tire, c.parts.tires), CarKit.partMat, m.wheels.length); lay.frustumCulled = false; m.g.add(lay); c.mine.push(lay); c.tread = lay; seat("shocks", c.parts.shocks);
    if (how === "drop") { R.drop = 1.5; R.up = 0; } if (how === "drop" && old) m.lastAir = true;
  }
  function solid(id, lv) {                                 // a loose part
    const g = new THREE.Group(), c = R.car, s = c.m.spec, me2 = (geo, mt = CarKit.partMat) => { const m = new THREE.Mesh(geo, mt); m.castShadow = Q > 0; g.add(m); return m; };
    if (id === "tires") { const w = c.m.wheels[0]; me2(w.mesh.geometry); me2(treadOf(lv.type || c.tire, lv.lv ?? lv)).scale.set(w.wr, w.wr, w.tw); return g; }
    if (id === "shocks") { me2(geoOf(id, lv, s.wrR > 1 ? 1.45 : 1)); return g; }
    me2(geoOf(id, lv));
    if (STICK[id]) STICK[id](lv).forEach((q, n) => { const k = "label" + id + lv + n; if (!R.parts.has(k)) { const p = labelGeo(id, lv, q); R.parts.set(k, p); R.own.push(p); } stick(id, me2(R.parts.get(k), R.labMat), q); });
    return g;
  }
  function seat(id, lv) {                                  // put a part on the car (or on the pit bench for external charger)
    const c = R.car; c.parts[id] = lv; if (id === "shell") return; if (id === "tires") { if (c.tread) c.tread.geometry = treadOf(c.tire, lv); return; } if (id === "shocks") { if (c.m.shocks) c.m.shocks.geometry = geoOf(id, lv, c.m.spec.wrR > 1 ? 1.45 : 1); return; }
    if (c.on[id]) c.on[id].removeFromParent(); const o = c.on[id] = solid(id, lv); o.position.copy(c.slot[id]);
    if (id === "charger") c.m.g.add(o); else c.real.add(o);
    if (id === "battery" && c.rig) { c.rig.geometry.dispose(); c.rig.geometry = rigGeo(c); }      // the straps fit the new pack
  }
  // everything that never changes: floor, gearboxes, belt, straps, receiver and every wire from plug to plug
  function rigGeo(c) {
    const b = new Bits(), s = c.m.spec, f = s.wx[0], r = s.wx[1], cy = c.m.cy, P = c.slot, ax = s.wrR*0.98, blk = 0x15171a, x0 = r + 0.42, x1 = f - 0.36, L = x1 - x0, xm = (x0 + x1)/2, ano = 0x2b2e33;
    // floor with raised edges and screws
    b.cyl(0.032, 0.032, 0.3, P.gears.x, P.gears.y, -0.13, 0xc9ced4, "steel", HP, 0, 0, 12); b.rbox(0.1, 0.26, 0.05, P.gears.x, cy + 0.14, -0.27, 0x2b2e33, "alu", 0, 0, 0, 0.012);
    b.rbox(L, 0.035, 1.3, xm, cy + 0.012, 0, 0x3c424b, "satin", 0, 0, 0, 0.012); for (const z of [-0.64, 0.64]) b.rbox(L - 0.1, 0.09, 0.03, xm, cy + 0.05, z, 0x4a515b, "satin", 0, 0, 0, 0.01); for (let i = 0; i < 5; i++) for (const z of [-0.56, 0.6]) b.screw(x0 + 0.1 + i*(L - 0.2)/4, cy + 0.034, z, 0.026);
    // gearboxes: closed in front, open on top at the back so you see the diff
    const bh = Math.max(0.2, ax - cy); b.rbox(0.5, bh + 0.2, 0.42, f, cy + (bh + 0.2)/2, 0, 0x202327, "satin", 0, 0, 0, 0.05); for (const x of [-0.18, 0.18]) for (const z of [-0.15, 0.15]) b.screw(f + x, cy + bh + 0.205, z, 0.024);
    b.rbox(0.5, 0.08, 0.5, r, cy + 0.05, 0, 0x202327, "satin"); for (const z of [-0.235, 0.235]) { b.rbox(0.34, bh, 0.05, r, cy + bh/2, z, 0x202327, "satin", 0, 0, 0, 0.015); b.cyl(0.1, 0.1, 0.055, r, ax, z, 0x202327, "satin", HP, 0, 0, 20); }
    // motor plate, shaft blocks, belt to both ends
    b.rbox(0.62, 0.5, 0.035, P.motor.x + 0.16, cy + 0.27, 0.085, ano, "alu", 0, 0, 0, 0.012); b.rbox(0.09, 0.32, 0.05, P.gears.x, cy + 0.17, -0.055, ano, "alu", 0, 0, 0, 0.012); for (const [x, y] of [[-0.12, 0.13], [0.12, -0.13]]) b.cyl(0.022, 0.022, 0.012, P.motor.x + x, cy + 0.27 + y, 0.064, 0xaab0b8, "steel", HP, 0, 0, 10);
    const run = (ax0, ay0, bx, by, z) => { const d = Math.hypot(bx - ax0, by - ay0), a = Math.atan2(by - ay0, bx - ax0); b.box(d, 0.018, 0.055, (ax0 + bx)/2, (ay0 + by)/2, z, 0x0b0c0d, "rubber", 0, 0, a); }; for (const y of [0.075, -0.075]) { run(P.gears.x, P.gears.y + y, f - 0.2, ax + y*0.9, 0.05); run(P.gears.x, P.gears.y + y, r + 0.05, ax + y*1.6, 0.05); } b.gear(0.085, 18, 0.07, 0, P.gears.x, P.gears.y, 0.05, 0xd9dcdf, "satin");
    // battery straps
    const B = P.battery, bt = B.y + (c.parts.battery > 1 ? 0.18 : 0.15); for (const x of [-0.36, 0.3]) { b.rbox(0.13, 0.014, 0.55, B.x + x, bt + 0.009, B.z, 0x17191c, "rubber", 0, 0, 0, 0.004); for (const z of [-0.272, 0.272]) b.rbox(0.13, bt - cy, 0.014, B.x + x, (bt + cy)/2, B.z + z, 0x17191c, "rubber", 0, 0, 0, 0.004); b.rbox(0.03, 0.022, 0.17, B.x + x + 0.03, bt + 0.018, B.z - 0.12, 0x3a3e45, "satin", 0, 0, 0, 0.004); }
    // receiver
    const E = P.esc, V0 = P.servo, rx = (E.x + 0.24 + V0.x - 0.34)/2, rz = 0.44; b.rbox(0.24, 0.13, 0.3, rx, cy + 0.1, rz, 0x202327, "satin"); b.box(0.15, 0.004, 0.16, rx, cy + 0.167, rz + 0.03, 0xe4e6e9, "gloss"); b.box(0.11, 0.005, 0.03, rx, cy + 0.168, rz + 0.06, 0xb3263e, "gloss"); b.cyl(0.01, 0.01, 0.008, rx + 0.09, cy + 0.168, rz + 0.12, 0x46e07c, "led", 0, 0, 0, 8); for (let i = 0; i < 4; i++) b.box(0.02, 0.03, 0.02, rx - 0.06 + i*0.04, cy + 0.12, rz - 0.155, 0xc9a24a, "steel");
    // battery to speed control, with the yellow plug in the middle
    const bx = B.x + 0.53, ex = E.x + 0.27, py = Math.max(bt, E.y) + 0.17; for (const [z, q] of [[-0.12, 0xb01818], [0.12, 0x101113]]) { const o = z*0.28; b.cyl(0.036, 0.036, 0.08, bx, bt + 0.05, B.z + z, q, "satin", 0, 0, 0, 14); b.wire([[bx, bt + 0.07, B.z + z], [bx - 0.02, bt + 0.17, B.z + z*0.9], [bx - 0.12, py, -0.08 + o], [bx - 0.2, py, 0.02 + o]], 0.026, q); b.wire([[bx - 0.36, py, 0.04 + o], [(ex + bx)/2 - 0.18, py - 0.02, 0.1 + o], [ex + 0.08, E.y + 0.16, E.z + z*0.5], [ex + 0.06, E.y + 0.04, E.z + z*0.58], [ex - 0.02, E.y + 0.02, E.z + z*0.58]], 0.026, q); } b.rbox(0.11, 0.09, 0.15, bx - 0.24, py, 0.02, 0xd9a91c, "satin", 0, 0, 0, 0.02); b.rbox(0.09, 0.08, 0.14, bx - 0.335, py, 0.03, 0xc4961a, "satin", 0, 0, 0, 0.02);
    // speed control to motor
    for (let i = 0; i < 3; i++) { const q = [0x1f4fb0, 0xd8b01c, 0xc85a14][i], mx = P.motor.x - 0.11 + i*0.11; b.wire([[E.x - 0.25, E.y + 0.02, E.z - 0.11 + i*0.11], [E.x - 0.3, E.y + 0.05, E.z - 0.05 + i*0.1], [P.motor.x + 0.27 + i*0.02, P.motor.y + 0.12, 0.62 + i*0.035], [mx + 0.05, P.motor.y + 0.33, 0.66], [mx, P.motor.y + 0.26, P.motor.z + 0.28]], 0.021, q); }
    // thin three-colour leads to the receiver
    const lead = p => [0x101113, 0xa81c1c, 0xe4e4e0].forEach((q, i) => b.wire(p.map(([x, y, z]) => [x, y + i*0.0, z + (i - 1)*0.018]), 0.009, q)); lead([[E.x + 0.2, E.y - 0.02, E.z + 0.2], [E.x + 0.3, cy + 0.06, E.z + 0.24], [rx - 0.16, cy + 0.07, rz + 0.1], [rx - 0.11, cy + 0.11, rz + 0.06]]); lead([[V0.x - 0.24, V0.y - 0.14, V0.z + 0.02], [V0.x - 0.3, cy + 0.08, V0.z + 0.06], [rx + 0.16, cy + 0.08, rz - 0.04], [rx + 0.11, cy + 0.11, rz - 0.04]]);
    b.wire([[rx, cy + 0.12, rz + 0.15], [rx - 0.05, cy + 0.08, 0.61], [x0 + 0.5, cy + 0.11, 0.625], [x0 + 0.15, cy + 0.11, 0.62]], 0.008, 0x101113);      // antenna wire
    // steering: rod from the servo arm to the crank by the front axle
    const h = [V0.x + 0.13, V0.y + 0.32, V0.z - 0.21], g = [f - 0.32, cy + 0.36, 0.1]; b.wire([h, [(h[0] + g[0])/2, (h[1] + g[1])/2, (h[2] + g[2])/2], g], 0.018, 0xc9ced4, "steel"); b.cyl(0.05, 0.05, 0.36, f - 0.32, cy + 0.2, 0.16, 0x202327, "satin", 0, 0, 0, 16); b.rbox(0.08, 0.035, 0.36, f - 0.32, cy + 0.37, 0, ano, "alu", 0, 0, 0, 0.012); b.cyl(0.05, 0.05, 0.36, f - 0.32, cy + 0.2, -0.16, 0x202327, "satin", 0, 0, 0, 16); for (const z of [-0.16, 0.16]) b.screw(f - 0.32, cy + 0.395, z, 0.026);
    return b.geo();
  }
  // where a part sits, in the car's own space
  const q0 = new THREE.Quaternion(), p0 = V(0, 0, 0), s0 = V(0, 0, 0), p1 = V(0, 0, 0), m0 = new THREE.Matrix4(), m1 = new THREE.Matrix4();
  function place(id, o) {
    const c = R.car; o.quaternion.identity(); o.scale.set(1, 1, 1);
    if (id === "tires") { const w = c.m.wheels[0]; w.mesh.getMatrixAt(w.i, m0); m0.decompose(o.position, o.quaternion, s0); }
    else if (id === "shocks" && c.m.shocks) { c.m.shocks.getMatrixAt(0, m0); m0.decompose(o.position, o.quaternion, o.scale); }
    else if (id === "charger") o.position.copy(c.slot.charger);
    else o.position.copy(c.slot[id] || p1.set(c.m.wheels[0].x, c.m.wheels[0].wr*1.6, c.m.wheels[0].z*0.6)).add(c.m.body.position);
  }
  // how to look at each part: car angle, camera height angle, distance, where the loose part floats, shell off
  const VIEW = { motor: [0.45, 0.8, 4.6, 0, 0.95, 0, 1], battery: [2.75, 0.85, 5.4, 0, 0.95, 0, 1], gears: [3.3, 0.8, 4.4, 0, 0.85, 0, 1], servo: [-0.35, 0.8, 4.6, 0, 0.95, 0, 1], charger: [0.5, 0.42, 9.5, 0, 1.0, 0, 0], shocks: [0.75, 0.34, 6.4, 0.75, 0.3, 1.25, 1], tires: [0.32, 0.2, 7.2, 0.35, 0.75, 1.35, 0], esc: [0.1, 0.85, 4.6, 0, 0.95, 0, 1], brakes: [2.75, 0.75, 4.2, 0, 0.8, 0, 1], diff: [4.2, 0.8, 4.6, 0, 0.9, 0, 1], shell: [0.6, 0.3, 7.6, 0.2, 1.1, 0, 0] };
  function focus(id, next) {                               // next = the level (or { type, lv }) that floats beside the car
    const same = R.focus && R.focus.id === id; if (R.focus && R.focus.o) R.focus.o.removeFromParent(); R.focus = null; R.idle = same ? R.idle : 9; if (!same) R.ux = 0; if (!id || !R.car) return;
    let o = null; if (next != null && (id === "shell" || id === "tires" || next !== R.car.parts[id])) { o = solid(id, next); R.car.m.g.add(o); o.scale.setScalar(0.001); } R.focus = { id, o, t: 0 };
  }
  function clearSwap() { if (!R.swap) return; for (const o of [R.swap.a, R.swap.b]) if (o) o.removeFromParent(); R.swap = null; }
  function swap(id, lv, then) { finishSwap(); const F = R.focus, c = R.car, a = solid(id, id === "tires" ? { type: c.tire, lv: c.parts.tires } : c.parts[id]); let b = F && F.id === id && F.o; if (b) F.o = null; else { b = solid(id, lv); b.position.set(0, 3, 0); c.m.g.add(b); } c.m.g.add(a); place(id, a); const from = b.position.clone(); if (c.on[id]) c.on[id].traverse(o => { if (o.isMesh) o.material = R.dark; }); R.swap = { id, lv, a, b, from, t: 0, then, q: b.quaternion.clone(), k: b.scale.x }; }
  function finishSwap() { const w = R.swap; if (!w) return; clearSwap(); if (w.lv.type) { R.car.tire = w.lv.type; seat("tires", w.lv.lv); } else seat(w.id, w.lv); if (w.then) w.then(); }
  function sparks(p, power) { const a = R.pts.geometry.attributes.position; for (let i = 0; i < a.count; i++) { a.setXYZ(i, p.x, p.y, p.z); const t = Math.random()*6.283, u = Math.random(), v = (1.5 + Math.random()*4)*power; R.vel.set([Math.cos(t)*v*Math.sqrt(1 - u*u), u*v + 1, Math.sin(t)*v*Math.sqrt(1 - u*u)], i*3); } R.life = 1; R.pts.visible = true; }

  // ---------- every frame ----------
  let boxAt = -1e9;
  function fit() {                                         // the part of the screen that is free for the car
    const s = $("gSheet").getBoundingClientRect(), i = $("gInfo").getBoundingClientRect(), tall = s.width > W*0.9, x0 = tall ? 0 : s.right - 20, y0 = tall ? $("gHead").getBoundingClientRect().bottom : 10, y1 = Math.max(y0 + 60, i.top);
    R.off.x = (x0 + W)/2/W - 0.5; R.off.y = (y0 + y1)/2/H - 0.5; R.fw = (W - x0)/H; R.fh = (y1 - y0)/H;
  }
  const ease = (a, b, k, dt) => a + (b - a)*(1 - Math.exp(-k*dt)), st = t => t*t*(3 - 2*t);
  function frame(dt) {
    if (!R) return false; if (!$("garageScreen").classList.contains("show")) { close(); return false; }      // something else closed the panel
    if (performance.now() - boxAt > 400) { boxAt = performance.now(); fit(); }
    const c = R.car; if (!c) return false; const F = R.focus, v = F && VIEW[F.id], s = c.m.spec; R.t += dt; R.idle += dt;
    // turning: slow by itself, by hand when you drag, and to the right side when you look at a part
    if (v) { const w = v[0] + Math.sin(R.t*0.55)*0.13 + R.ux; R.turn = 0; R.yaw += angDiff(w, R.yaw)*(1 - Math.exp(-dt*(R.drag ? 18 : 5))); if (!R.drag && R.idle > 2.5) R.ux = ease(R.ux, 0, 2, dt); }
    else if (R.back && !R.drag && R.idle > 1.2) { R.turn = 0; R.yaw += angDiff(4.35 + Math.sin(R.t*0.55)*0.1, R.yaw)*(1 - Math.exp(-dt*5)); }      // the plate is on the back
    else { const calm = typeof isCalm === "function" && isCalm(); R.turn = ease(R.turn, R.drag || calm ? 0 : R.idle > 1.6 ? 0.26 : R.turn*0.98, 2.2, dt); R.yaw += R.turn*dt; }
    if (R.spinGo > 0) { const k = Math.min(1, dt/0.9); R.yaw += Math.PI*2*(st(1 - Math.max(0, R.spinGo - k)) - st(1 - R.spinGo)); R.spinGo = Math.max(0, R.spinGo - k); }
    // a new car drops onto the table, its own springs catch it
    let air = false; if (R.drop > 0) { R.up += 26*dt; R.drop = Math.max(0, R.drop - R.up*dt); air = R.drop > 0; if (!air) { thud(9); clack(0.7, 0.03); } }
    if (R.rev > 0) { R.rev -= dt; c.m.spin -= Math.min(1, R.rev)*46*dt; }
    if (F && F.id === "shocks" && !R.swap && (R.t % 1.9) < dt) c.m.susV -= 2.6;
    const steer = F && F.id === "servo" ? Math.sin(R.t*2.2)*0.75 : F && F.id === "tires" ? -0.35 : 0.28; R.st = ease(R.st ?? 0, steer, 6, dt);
    c.m.brake = 0; poseCar(c.m, 0, 0, TOP + R.drop, R.yaw, 0, R.st, 0, air, TOP, dt, 0); c.m.blob.position.y = TOP + 0.012; if (R.veil) { R.veil.tick(dt, R.yaw, R.t); R.veil.g.position.y = TOP + R.drop; }
    R.lift = ease(R.lift, v && v[6] && !air ? 1 : 0, 6, dt); c.shell.position.set(-0.25*R.lift, R.lift*7, 0); c.shell.rotation.z = R.lift*0.16; const off = R.lift > 0.4; if (off !== c.off) { c.off = off; c.shell.traverse(o => { if (o.isMesh) o.castShadow = !off; }); } R.hem.intensity = (LOW ? 1.5 : 0.75) + R.lift*(LOW ? 0.4 : 1.7); c.real.visible = R.lift > 0.25; if (c.on.charger) c.on.charger.visible = !!F && F.id === "charger"; if (c.gut) c.gut.visible = !c.real.visible;
    c.m.wheels.forEach((w, i) => { w.mesh.getMatrixAt(w.i, m0); c.tread.setMatrixAt(i, m0.multiply(m1.makeScale(w.wr, w.wr, w.tw))); }); c.tread.instanceMatrix.needsUpdate = true;
    // the part you look at
    if (F && F.o) { F.t = Math.min(1, F.t + dt*3); place(F.id, F.o); const k = st(F.t), z0 = F.o.scale.x, y0 = F.id === "shocks" ? Math.max(0.95, F.o.scale.y) : F.o.scale.y; F.o.scale.set(z0*k, y0*k, z0*k); F.o.position.x += v[3]; F.o.position.y += v[4]*(0.4 + 0.6*k) + Math.sin(R.t*2)*0.04; F.o.position.z += v[5]; if (F.id === "shocks") F.o.quaternion.identity(); F.o.quaternion.premultiply(q0.setFromAxisAngle(s0.set(0, 1, 0), Math.sin(R.t*0.9)*0.5)); }
    if (R.swap) {                                          // old part out, new part in
      const w = R.swap; w.t += dt/0.75; const o = Math.min(1, w.t/0.5), n = Math.max(0, Math.min(1, (w.t - 0.35)/0.45)), e = n*n; place(w.id, w.a); const side = w.id === "tires" ? 1 : 0; w.a.position.x -= o*o*1.6; w.a.position.y += Math.sin(o*2.2)*1.3; w.a.position.z += side*o*1.8; w.a.rotation.z += o*3; w.a.scale.multiplyScalar(Math.max(0.001, 1 - o*o*o));
      place(w.id, w.b); p0.copy(w.b.position); q0.copy(w.b.quaternion); w.b.position.lerpVectors(w.from, p0, e); w.b.quaternion.slerpQuaternions(w.q, q0, e);
      if (n >= 1) { const p = p0.clone(); c.m.g.updateMatrixWorld(); c.m.g.localToWorld(p); finishSwap(); sparks(p, 1); c.m.susV -= 1.6; clack(1); }
    }
    if (R.life > 0) { R.life -= dt*1.5; const a = R.pts.geometry.attributes.position; for (let i = 0; i < a.count; i++) { R.vel[i*3+1] -= 11*dt; a.setXYZ(i, a.getX(i) + R.vel[i*3]*dt, Math.max(0.03, a.getY(i) + R.vel[i*3+1]*dt), a.getZ(i) + R.vel[i*3+2]*dt); } a.needsUpdate = true; R.pts.material.opacity = Math.max(0, R.life); R.pts.visible = R.life > 0; }
    // camera: straight at the bench, close to a part or far enough for the whole car
    const cam = R.cam, half = Math.tan(cam.fov*Math.PI/360), len = (s.wx[0] - s.wx[1])/2 + 1.75; let d, px = 0, py, pz = 0, pitch;
    if (v) { if (F.o) p0.copy(F.o.position); else place(F.id, { position: p0, quaternion: q0, scale: s0 }); if (R.swap) p0.copy(R.swap.from); s0.copy(F.id in c.slot ? c.slot[F.id] : p0); if (!(F.id in c.slot)) { const w = c.m.wheels[0]; s0.set(w.x, w.wr, w.z); } p0.lerp(s0, 0.55); if (F.id === "charger") { p0.multiplyScalar(0.55); p0.y += 0.45; } const ca = Math.cos(R.yaw), sa = Math.sin(R.yaw); px = ca*p0.x - sa*p0.z; pz = sa*p0.x + ca*p0.z; py = p0.y + TOP; d = v[2]*Math.max(0.95, Math.min(1.9, 0.62/Math.min(R.fh, R.fw))); pitch = v[1]; }
    else { const hh = (s.labelY || 3.5) - 0.6; d = Math.max(len/(half*R.fw), (hh*0.62)/(half*R.fh))*1.2 + 0.8; d = Math.min(24, d); py = hh*0.42 + TOP; pitch = 0.2; }
    pitch = Math.max(0.06, Math.min(1.1, pitch + (R.uy || 0))); if (!R.drag && R.idle > 2.5) R.uy = ease(R.uy || 0, 0, 1.5, dt);
    const k = R.first ? 1e3 : 4.2; R.first = false; R.look.set(ease(R.look.x, px, k, dt), ease(R.look.y, py, k, dt), ease(R.look.z, pz, k, dt)); R.dist = ease(R.dist, d, k, dt); R.pitch = ease(R.pitch, pitch, k, dt);
    cam.position.set(R.look.x, R.look.y + Math.sin(R.pitch)*R.dist, R.look.z + Math.cos(R.pitch)*R.dist); cam.lookAt(R.look); cam.aspect = W/H; cam.setViewOffset(W, H, -R.off.x*W, -R.off.y*H, W, H);
    R.exp = ease(R.exp, R.wantExp, 4, dt); const ex = renderer.toneMappingExposure; renderer.toneMappingExposure = R.exp; autoResolution();
    if (Post) Post(0, R.sc, cam); else renderer.render(R.sc, cam);
    renderer.toneMappingExposure = ex; return true;
  }
  function open() { if (!R) { R = build(); R.first = true; boxAt = -1e9; } }
  function close() { if (!R) return; const r = R; document.body.classList.remove("in-garage"); clearSwap(); focus(null); veil(null); dropCar(); r.key.shadow.map && r.key.shadow.map.dispose(); r.key.dispose(); r.sc.clear(); for (const o of r.own) o.dispose(); R = null; }
  on("resize", () => { boxAt = -1e9; });
  return { Bits, studio, loose, frame, open, close, setCar, veil, focus, swap, finishSwap, get on() { return !!R; }, get R() { return R; }, spin() { R.spinGo = 1; }, rev() { R.rev = 1.5; }, refit() { boxAt = -1e9; },
    dim(on2) { R.wantExp = on2 ? 0.78 : 1; }, burst() { sparks(V(0, 1.6, 0), 1.7); }, drag(dx, dy, down) { if (!R) return; R.drag = down; R.idle = 0; if (R.focus) R.ux = Math.max(-1.6, Math.min(1.6, R.ux - dx*0.008)); else { R.yaw -= dx*0.009; if (down && dx) R.turn = Math.max(-6, Math.min(6, -dx*0.4)); } R.uy = Math.max(-0.2, Math.min(0.75, (R.uy || 0) + dy*0.005)); } };
})();

// ---------- the shop on top of it ----------
const openGarage = (() => {
  const TABS = [["cars", "Cars"], ["parts", "Parts"], ["looks", "Looks"]], CLS = { crawl: ["Rock crawlers", "Best for rock crawling"], dirt: ["Dirt", "Best for dirt racing"], super: ["Super", "The fastest cars"], drift: ["Drift", "Best for drifting"] };
  const PIC = { charger: '<path d="M5 7h14v11H5zM13 9.5L9.5 13h3l-1.5 3.5L15 12h-3zM8 3.5V7M16 3.5V7"/>', motor: '<path d="M4 8h12v9H4zM16 10.5h3v4h-3M19 12.5h3M7 8v9M10 8v9M13 8v9"/>', battery: '<path d="M2.5 8h17v9h-17zM19.5 11H22v3h-2.5M12 9.5l-3 3.5h4l-3 3"/>', gears: '<circle cx="9.5" cy="13.5" r="5"/><circle cx="9.5" cy="13.5" r="1.5"/><path d="M9.5 6v2.5M9.5 18.5V21M2 13.5h2.500M14.500 13.500H17M4.200 8.200L6 10M13 17l1.800 1.800M4.200 18.800L6 17M13 10l1.800-1.800"/><circle cx="18.500" cy="6.500" r="2.500"/>', shocks: '<path d="M12 2v4M8 6h8M8 6l8 3-8 3 8 3-8 3h8M12 18v4"/>', tires: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>', servo: '<path d="M4 9h12v10H4zM2 12h2M16 12h2M10 9V6M10 6h9M19 4.500v3"/>', brakes: '<circle cx="11" cy="13" r="8"/><circle cx="11" cy="13" r="3"/><path d="M14 3.500h6v7h-3M7 9l.1.1M7 17l.1.1M15 17l.1.1"/>', diff: '<circle cx="12" cy="12" r="5"/><path d="M1.500 12H7M17 12h5.500M12 7V3M9 3h6M12 17v4M9 21h6"/>', esc: '<path d="M5 6h14v12H5zM8 6V3M12 6V3M16 6V3M8 18v3M16 18v3"/><circle cx="12" cy="12" r="3"/>', shell: '<path d="M2 16h20l-1-4-5-1.500L12.500 6H7L4.500 11 2 12z"/><path d="M11 6v5M4.500 11H16"/>' };
  const MORE = { charger: "Gives a stronger launch off the line and faster acceleration.", motor: "The lower the number, the stronger the motor.", battery: "3S packs have more volts, so the wheels spin faster.", gears: "", shocks: "The springs soak up big jumps.", tires: "Soft rubber sticks to the ground.", servo: "This little motor turns the front wheels.", brakes: "", diff: "It lets the outside wheel turn faster than the inside one.", esc: "It is the box between the battery and the motor.", shell: "A thin body weighs almost nothing." };
  const GROUND = { dirt: "dirt", sand: "sand", snow: "snow", mud: "mud", slush: "snow", wet: "rain", road: "pavement" }, STATS = [["speed", "Top speed"], ["power", "Power"], ["grip", "Grip"], ["handling", "Turning"]];
  const SAY = { wheels: ["Wheels", "Stock", "Black", "Fan", "Gold", "Red Line", "Blue Ice", "Night Glow", "Purple Blade", "Molten", "Chrome Star", "Cyan Drift", "Gold Mesh", "Crimson Dish", "Acid Blade", "Platinum Aero", "USA Star"], body: ["Finish", "Gloss", "Satin", "Metallic", "Carbon", "Chrome", "Pearlescent"], wing: ["Wing", "Stock", "Sport", "Big"], stripe: ["Stripes", "Factory", "Twin", "Checkers", "Lightning", "Center", "USA", "Cyber"], glow: ["Underglow", "None", "Ice Cyan", "Neon Pink", "Acid Lime", "Solar Gold", "Crimson Fire", "Hyper Violet", "Arctic White", "USA Glow", "Rainbow"] };      // what makeCar's look numbers really show
  const WON = { paint: "Paint job", kit: "Body kit" }, wonName = (k, i) => i ? (k === "paint" && CRATE_PAINT[i] ? CRATE_PAINT[i].name : k === "kit" && PRO_KITS[i] ? PRO_KITS[i].name : REWARDS[i][k]) : k === "paint" ? "Your color" : "None";      // looks that story bosses hand over + real motorsport kits
  const kindName = k => WON[k] ? WON[k] : SAY[k] ? SAY[k][0] : LOOKS[k].name, lookName = (k, i) => SAY[k] && SAY[k][i + 1] || LOOKS[k].lv[i];
  const nameOf = id => carById(id).name, pic = id => '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + PIC[id] + "</svg>";
  const PLATE_SAY = "Up to 8 letters and numbers. Friends see it online, so no real names or phone numbers."; let plateT = 0;
  let el = null, tab = "cars", car = "sct", part = "motor", look = "color", pick = null, tire = null, spr = null, back = null, from = null, armed = "", armT = 0, armAt = 0, act = null, shown = "", ownOpen = false, ownTaps = 0, ownTapAt = 0;
  const OWNER_KEY = "rc_owner";
  const ownerIn = () => { const n = typeof Account !== "undefined" && Account.name; let a = 5381; for (const c of String(n || "").toLowerCase()) a = (a*33 ^ c.charCodeAt(0)) >>> 0; return a === 4024993917; };      // only while the owner is logged in to their own account
  const isOwner = () => { if (!ownerIn()) return false; try { if (new URLSearchParams(location.search).get("owner") === "1") localStorage.setItem(OWNER_KEY, "1"); return localStorage.getItem(OWNER_KEY) === "1"; } catch { return false; } };
  function ownerMaxCar(id) {
    if (!Career.has(id) && SHOP[id].crate) return;      // has to be won
    if (!Career.has(id)) { const c = Career.s.cars[id] = { parts: Object.fromEntries(PARTS.map(p => [p.id, PART_MAX])), fit: {}, gear: 0.75, tire: SHOP[id].cls === "drift" ? "drift" : homeSprings(id) === "low" ? "road" : "dirt", tires: Object.keys(TIRE_TYPES), springs: homeSprings(id), springSets: Object.keys(SPRINGS), useParts: true, color: COLORS[0], look: { wheels: 0, body: 0, wing: 0, stripe: 0, glow: 0, paint: 0, kit: 0 }, looks: { wheels: LOOKS.wheels.price.map((_, i) => i), body: LOOKS.body.price.map((_, i) => i), wing: LOOKS.wing.price.map((_, i) => i), stripe: LOOKS.stripe.price.map((_, i) => i), glow: LOOKS.glow.price.map((_, i) => i) } }; if (!c) return; }
    const c = Career.mine(id);
    for (const p of PARTS) c.parts[p.id] = PART_MAX;
    c.fit = {}; c.tires = Object.keys(TIRE_TYPES); c.springSets = Object.keys(SPRINGS); c.useParts = true;
    for (const k in LOOKS) c.looks[k] = LOOKS[k].price.map((_, i) => i);
  }
  function ownerAct(cmd) {
    if (!isOwner()) return;
    if (cmd === "toggle") { ownOpen = !ownOpen; drawOwner(); return; }
    if (cmd === "maxcar") { if (!Career.has(car) && SHOP[car].crate) return; ownerMaxCar(car); Career.setQuick(true, car); Career.save(); flashBuy(); Garage.spin(); Garage.burst(); draw(); return; }
    if (cmd === "maxall") { for (const id of Object.keys(SHOP)) if (Career.exists(id)) ownerMaxCar(id); Career.save(); flashBuy(); Garage.spin(); Garage.burst(); draw(); return; }
    if (cmd === "unlock") { for (let i = 1; i < REWARDS.length; i++) Career.s.got["c" + i] = 1; Career.s.story = { ...Career.s.story, s2: 1, sea: 2 }; Career.save(); flashBuy(); draw(); return; }
    if (cmd === "cash") { Career.earn(100000); flashBuy(); draw(); return; }
    if (cmd === "give") return Present.open();
    if (cmd === "admin") return void window.open("/admin", "_blank", "noopener");      // the admin website has its own login
    if (cmd === "hide") { try { localStorage.removeItem(OWNER_KEY); } catch {} ownOpen = false; drawOwner(); return; }
  }
  function drawOwner() {
    const on = isOwner(), b = $("gOwnBtn"), bar = $("gOwnBar");
    if (b) { b.hidden = !on; b.classList.toggle("on", ownOpen); }
    if (bar) bar.hidden = !on || !ownOpen;
  }

  function build() {
    el = document.createElement("div"); el.className = "overlay panel"; el.id = "garageScreen"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Garage");
    el.innerHTML = `<div class="g-stage" id="gStage"></div>
      <div class="sheet" id="gSheet"><div class="g-tabs" role="tablist">${TABS.map(([k, t]) => `<button type="button" role="tab" data-k="tab-${k}">${t}</button>`).join("")}</div>
        <div class="g-ownbar" id="gOwnBar" hidden><button type="button" data-k="own-maxcar">Max This Car</button><button type="button" data-k="own-maxall">Max All Cars</button><button type="button" data-k="own-unlock">Unlock All 1–18</button><button type="button" data-k="own-cash">+$100K</button><button type="button" data-k="own-give">Give a Gift</button><button type="button" data-k="own-admin">Admin</button><button type="button" class="dim" data-k="own-hide">Hide</button></div>
        <div class="g-list" id="gList"></div><div class="g-act" id="gAct"></div></div>
      <div class="g-head" id="gHead"><button type="button" class="ib" data-k="back" aria-label="Back" title="Back (Esc)">${icon("back")}</button><h2 id="gTitle">Garage</h2><button type="button" class="g-ownbtn" id="gOwnBtn" data-k="own-toggle" hidden>OWNER</button></div>
      <span class="cash" id="gCash" aria-live="polite"></span>
      <div class="g-info" id="gInfo"></div>`;
    document.body.appendChild(el); PANELS.push("garageScreen");
    $("gTitle").addEventListener("click", () => { const now = performance.now(); ownTaps = now - ownTapAt < 1200 ? ownTaps + 1 : 1; ownTapAt = now; if (ownTaps >= 5 && ownerIn()) { ownTaps = 0; try { localStorage.setItem(OWNER_KEY, "1"); } catch {} ownOpen = true; drawOwner(); flashBuy(); } });
    el.addEventListener("click", click); el.addEventListener("input", slide); el.addEventListener("change", e => { if (e.target.id === "gGear") Career.save(); });
    const s = $("gStage"); let p = null; s.addEventListener("pointerdown", e => { if (p) return; p = { id: e.pointerId, x: e.clientX, y: e.clientY }; s.setPointerCapture(e.pointerId); Garage.drag(0, 0, true); });
    s.addEventListener("pointermove", e => { if (!p || e.pointerId !== p.id) return; Garage.drag(e.clientX - p.x, e.clientY - p.y, true); p.x = e.clientX; p.y = e.clientY; });
    const up = e => { if (p && e.pointerId === p.id) { p = null; Garage.drag(0, 0, false); } }; s.addEventListener("pointerup", up); s.addEventListener("pointercancel", up); s.addEventListener("lostpointercapture", up);
    s.addEventListener("touchstart", e => e.preventDefault(), { passive: false });      // or the browser swallows a tap right after a swipe
    addEventListener("keydown", keys, true); on("career", () => { if (!Garage.on) return; cash(); queueMicrotask(() => { const aid = document.activeElement && document.activeElement.id; if (Garage.on && aid !== "gPlate" && aid !== "gNum" && aid !== "gGear") { drawList(); drawAct(); drawInfo(); } }); });
  }
  const mine = () => Career.has(car) ? Career.mine(car) : null, setText2 = (e, v) => { if (e.textContent !== v) e.textContent = v; };
  function cash() { const e = $("gCash"), v = money(Career.s.money); if (e.textContent !== v) { const was = e.textContent; e.textContent = v; if (was) { e.classList.remove("pop"); void e.offsetWidth; e.classList.add("pop"); } } }

  // ---------- what the player sees on the car ----------
  function wear() { const c = mine(); return { color: c ? pick && pick.k === "color" ? pick.v : c.color : CRATE_COLOR[car] || COLORS[(Object.keys(SHOP).indexOf(car)*3 + 1) % FIRST_COLORS], look: { ...(c ? c.look : { wheels: 0, body: 0, wing: 0, stripe: 0, glow: 0, paint: 0, kit: 0 }), ...(pick && pick.k !== "color" ? { [pick.k]: pick.v } : {}) } }; }
  let gift = null;                                           // the car picked in Give a Gift (js/present.js) stands on the bench the way the player gets it: no upgrades
  function showGift(id) { if (!Garage.on || gift === id) return; gift = id; drawInfo(); sync(); }
  function sync(how) {                                       // rebuild the 3D car only when something on it changed
    if (gift) {
      const k = "gift " + gift; if (shown !== k) { shown = k; Garage.setCar(gift, CRATE_COLOR[gift] || COLORS[(Object.keys(SHOP).indexOf(gift)*3 + 1) % FIRST_COLORS], { wheels: 0, body: 0, wing: 0, stripe: 0, paint: 0, kit: 0 }, Object.fromEntries(PARTS.map(p => [p.id, 0])), homeTire(gift), "drop"); Garage.veil(null); }
      Garage.R.car.m.lift = springLift(gift, homeSprings(gift)); Garage.dim(false); Garage.R.back = false; Garage.focus(null); return;
    }
    const w = wear(), c = mine(), key = JSON.stringify([car, w, myPlate(), myNum()]); if (key !== shown || !Garage.R.car) { const swapCar = !Garage.R.car || Garage.R.car.id !== car; shown = key; Garage.setCar(car, w.color, w.look, c ? Career.worn(c) : Object.fromEntries(PARTS.map(p => [p.id, 0])), c ? c.tire : homeTire(car), swapCar ? "drop" : how || "keep"); Garage.veil(hidden(car) ? car : null); }
    if (Garage.R.car) Garage.R.car.m.lift = springLift(car, c ? (tab === "parts" && part === "shocks" && spr) || c.springs : homeSprings(car));
    Garage.dim(!c && !SHOP[car].crate && !SHOP[car].vip && Career.s.money < SHOP[car].price);
    Garage.R.back = tab === "looks" && look === "plate";
    if (tab === "parts" && c) {
      const lv = c.parts[part], showLv = lv < PART_MAX ? lv + 1 : Career.worn(c)[part];
      Garage.focus(part, part === "tires" ? { type: tire || c.tire, lv: tire ? Career.worn(c).tires : showLv } : showLv);
    } else Garage.focus(null);
  }

  // ---------- drawing the panel ----------
  const hidden = i => SHOP[i].crate === "legend" && !Career.has(i);      // stays covered until you win it
  const won = i => SHOP[i].crate && CRATES[SHOP[i].crate], vip = i => SHOP[i].vip, need = n => "You need " + money(n - Career.s.money) + " more";
  function action() {                                       // the one big button at the bottom
    const c = mine(), M = Career.s.money, buy = (key, what, price, run, note) => M < price ? { key, no: need(price), note: "Win races to earn money." } : { key, buy: true, text: what, price, run, note };
    if (tab === "cars") return !c && won(car) ? { key: "crate-" + car, no: "Not for sale", note: "Only by luck in the " + won(car).name + ". " + won(car).spin.find(q => q[0] === "car")[1]/10 + "% chance each spin." } : !c && vip(car) ? { key: "vip-" + car, text: "VIP Shop (" + vip(car) + ")", run: () => { const target = car; leave(); if (typeof Shop !== "undefined") Shop.open(target); }, note: "Exclusive VIP hypercar — unlock in the Shop." } : !c ? buy("car-" + car, "Buy", SHOP[car].price, buyCar) : Career.s.car === car ? { key: "drive", done: "You drive this one" } : { key: "drive", text: "Drive this one", run: () => { Career.s.car = car; me.car = car; lsSet("rc_car", car); wearColor(); Career.save(); recolorMine(); Garage.spin(); uiSound("start"); draw(); } };
    if (!c) return { key: "goto", text: won(car) ? "Win this car first" : vip(car) ? "Unlock in VIP Shop" : "Buy this car first", run: () => go("cars") };
    if (tab === "parts") {
      if (part === "shocks" && spr && spr !== c.springs) return buy("spr-" + spr, "Buy " + SPRINGS[spr].name.toLowerCase(), springPrice(car), () => fitSprings(spr));
      if (part === "tires" && tire && tire !== c.tire) { const t = TIRE_TYPES[tire]; return buy("tire-" + tire, "Buy " + t.name, tirePrice(car, tire), () => fitTire(tire)); }
      const lv = c.parts[part]; if (lv < PART_MAX && !Career.stepOpen(lv + 1)) return { key: "wait", no: partById(part).lv[lv + 1] + " opens in " + Career.stepWhere(lv + 1), note: "Keep going in the story." }; return lv >= PART_MAX ? { key: "max", done: Career.worn(c)[part] >= PART_MAX ? "Best part is on" : "You own them all" } : buy(part + lv, "Buy " + partById(part).lv[lv + 1] + " " + ({ servo: "servo", diff: "diff" }[part] || partById(part).name.toLowerCase()), Career.partPrice(car, part, lv + 1), buyPart);
    }
    if (pick && WON[pick.k]) return { key: "won" + pick.v, no: CRATE_PAINT[pick.v] ? (CRATE_PAINT[pick.v].shop ? "Unlock in the VIP Shop" : "Win it in the " + CRATES[CRATE_PAINT[pick.v].crate].name) : "Beat the chapter " + pick.v + " boss to win it", note: "You are trying it on now." };
    if (pick && pick.k !== "color") { const L = LOOKS[pick.k]; if (L.price[pick.v] == null) { const q = Object.values(CRATES).find(x => x.wheel === pick.v); return { key: "crate" + pick.v, no: "A prize in the " + q.name, note: "Win races to get its key. You are trying it on now." }; } return buy("look-" + pick.k + pick.v, "Buy " + lookName(pick.k, pick.v) + " " + kindName(pick.k).toLowerCase(), L.price[pick.v], buyLook, "You are trying it on now."); }
    if (look === "plate") return { key: "look", done: "It goes on all your cars" };
    if (look === "num") return { key: "look", done: "Your racing number goes on all your cars" };
    return { key: "look", done: look === "color" ? "All colors are free" : "This is on your car" };
  }
  const special = id => { const n = REWARDS.findIndex(q => q && q.part === id), got = Career.special(id); return n < 0 ? "" : `<p class="g-spec${got ? " got" : ""}">${icon(got ? "check" : "lock")}<span><b>${esc(REWARDS[n].name)}</b><small>${got ? "Special part. It works on every car you own." : "Special part. Beat the chapter " + n + " boss to win it."}</small></span></p>`; };
  function drawAct() {
    act = action(); if (armed && armed !== act.key) disarm(); const a = armed === act.key, h = act.done ? `<p class="g-done">${icon("check")}${esc(act.done)}</p>` : act.no ? `<p class="g-no"><b>${esc(act.no)}</b><small>${esc(act.note)}</small></p>`
      : `<button type="button" class="btn hot${a ? " armed" : ""}" data-k="act"><span>${a ? (isTouch ? "Tap again to buy" : "Press again to buy") : esc(act.text)}</span>${act.price ? `<b>${money(act.price)}</b>` : ""}</button>${act.note ? `<small class="g-note">${esc(act.note)}</small>` : ""}`;
    put($("gAct"), h);
  }
  // write new HTML but keep the keyboard on the same button
  function put(box, h) { if (box._h === h) return; box._h = h; const f = box.contains(document.activeElement) && document.activeElement.dataset.k; box.innerHTML = h; if (f) { const n = box.querySelector(`[data-k="${f}"]`) || el.querySelector('[data-k="act"]') || el.querySelector(".g-list .on"); if (n) n.focus({ preventScroll: true }); } }
  function drawList() {
    const c = mine(), P = Career.s.money; let h = "";
    if (tab === "cars") for (const k in CLS) {
      const ids = Object.keys(SHOP).filter(i => carGroup(i) === k && Career.exists(i)).sort((a, b) => SHOP[a].price - SHOP[b].price); if (!ids.length) continue;
      h += `<h3>${CLS[k][0]}<small>${CLS[k][1]}</small></h3><div class="g-cars">` + ids.map(i => { const own = Career.has(i), can = won(i) || vip(i) || P >= SHOP[i].price; return `<button type="button" data-k="car-${i}" class="g-car${i === car ? " on" : ""}${own ? " own" : can ? "" : " lock"}" aria-pressed="${i === car}" ${own ? `style="--c:${carById(i).fixedColor ? "#19d3f3" : Career.mine(i).color}"` : ""}>${hidden(i) ? CAR_SVG("covered") : CAR_SVG(i, own && Career.mine(i))}<b>${esc(nameOf(i))}</b><span>${own ? i === Career.s.car ? icon("check") + "Driving" : "Yours" : won(i) ? won(i).name : vip(i) ? "VIP " + vip(i) : money(SHOP[i].price)}</span></button>`; }).join("") + "</div>";
    }
    else if (!c) h = `<p class="hint g-empty">The ${esc(nameOf(car))} is not yours yet. ${won(car) ? "Win it in the " + won(car).name : vip(car) ? "Unlock it in the VIP Shop" : "Buy it"}, then you can change its ${tab === "parts" ? "parts" : "looks"}.</p>`;
    else if (tab === "parts") {
      h = `<h3>Best for<small>One press changes the parts</small></h3><div class="g-sets">` + Object.keys(SETUPS).map(k => `<button type="button" data-k="set-${k}" class="${Career.setupIs(car, k) ? "on" : ""}" aria-pressed="${Career.setupIs(car, k)}" aria-label="Best for ${SETUPS[k].name.toLowerCase()}">${SETUPS[k].name}</button>`).join("") + `</div><div class="g-parts">` + PARTS.map(p => { const lv = Career.worn(c)[p.id]; return `<button type="button" data-k="part-${p.id}" class="g-part${p.id === part ? " on" : ""}" aria-pressed="${p.id === part}">${pic(p.id)}<span><b>${esc(p.short || p.name)}</b><small>${esc(p.lv[lv])}</small></span><i class="pips" aria-label="Step ${lv + 1} of ${PART_MAX + 1}">${p.lv.map((_, i) => `<s class="${i <= lv ? "f" : ""}"></s>`).join("")}</i></button>`; }).join("") + "</div>";
      const p = partById(part), lv = c.parts[part], on2 = Career.worn(c)[part]; h += `<div class="g-det"><p class="g-does"><b>${esc(p.does)}.</b> ${esc(MORE[part])}</p><div class="g-steps">` + p.lv.map((n, i) => i <= lv ? `<button type="button" data-k="fit-${i}" class="${i === on2 ? "now on" : "past"}" aria-pressed="${i === on2}"><b>${esc(n)}</b><small>${i === on2 ? "On the car" : "Put on"}</small></button>` : `<div class="${i === lv + 1 ? "next" : ""}"><b>${esc(n)}</b><small>${Career.stepOpen(i) ? money(Career.partPrice(car, part, i)) : esc("In " + Career.stepWhere(i))}</small></div>`).join("") + "</div>" + special(part) + (lv ? `<p class="hint">Swap between the parts you own for free.</p>` : "");
      if (part === "gears") h += `<div class="g-gear"><span>Quick start</span><input type="range" id="gGear" data-k="gear" min="0" max="100" step="5" value="${Math.round(c.gear*100)}" style="--v:${Math.round(c.gear*100)}%" aria-label="Gearing, from quick start to top speed"><span>Top speed</span></div><p class="hint">Free to change. Quick start is good for tight tracks, top speed for long straights.</p>`;
      if (part === "tires") h += `<h3>Kind of tire<small>Swap for free once you own it</small></h3><div class="g-tires">` + Object.keys(TIRE_TYPES).map(t => { const q = TIRE_TYPES[t], own = c.tires.includes(t), on2 = t === (tire || c.tire); return `<button type="button" data-k="tire-${t}" class="g-tire${on2 ? " on" : ""}" aria-pressed="${on2}"><b>${esc(q.name)}</b><small>${q.best}</small><span>${t === c.tire ? icon("check") + "On" : own ? "Yours" : money(tirePrice(car, t))}</span></button>`; }).join("") + "</div>";
      if (part === "shocks") h += `<h3>Kind of springs<small>How high the car sits</small></h3><div class="g-tires">` + Object.keys(SPRINGS).map(k => { const q = SPRINGS[k], own = c.springSets.includes(k), on2 = k === (spr || c.springs); return `<button type="button" data-k="spr-${k}" class="g-tire${on2 ? " on" : ""}" aria-pressed="${on2}"><b>${esc(q.name)}</b><small>${q.best}</small><span>${k === c.springs ? icon("check") + "On" : own ? "Yours" : money(springPrice(car))}</span></button>`; }).join("") + `</div><p class="hint">Low cars stick to roads but scrape on dirt. For dirt you need tall springs and dirt tires.</p>`;
      h += "</div>";
    } else {
      const noW = typeof NO_WING !== "undefined" && NO_WING[car];
      if (noW && look === "wing") look = "color";
      const kinds = [["color", "Colors"], ["paint", "Paint job"], ["kit", "Body kit"], ...Object.keys(LOOKS).filter(k => !(noW && k === "wing")).map(k => [k, kindName(k)]), ["num", "Number"], ["plate", "Plate"]];
      h = `<div class="g-kinds">` + kinds.map(([k, n]) => `<button type="button" data-k="kind-${k}" class="${k === look ? "on" : ""}" aria-pressed="${k === look}">${esc(n)}</button>`).join("") + "</div>";
      if (look === "color") h += colorRows(c) + (c.look.paint ? `<p class="hint">Your paint job covers these colors. Take it off under Paint job to see them.</p>` : "");
      else if (look === "num") h += `<div class="g-plate"><label for="gNum">Your racing number (0–99)</label><input type="text" inputmode="numeric" id="gNum" maxlength="2" value="${esc(myNum())}" placeholder="95" autocomplete="off" enterkeyhint="done" aria-describedby="gNumNote"><p class="hint" id="gNumNote">Shows on your doors and roof. Leave blank for the car's default.</p></div>`;
      else if (look === "plate") h += `<div class="g-plate"><label for="gPlate">Your license plate</label><input type="text" id="gPlate" maxlength="8" value="${esc(myPlate())}" placeholder="RUSH" autocomplete="off" spellcheck="false" autocapitalize="characters" enterkeyhint="done" aria-describedby="gPlateNote"><p class="hint" id="gPlateNote" role="status">${PLATE_SAY}</p></div>`;
      else if (WON[look]) { const cur = pick && pick.k === look ? pick.v : c.look[look], list = look === "kit" ? [0, ...Object.keys(PRO_KITS).map(Number), ...[...REWARDS.keys()].slice(1)] : [0, ...Object.keys(CRATE_PAINT).map(Number).filter(i => CRATE_PAINT[i].free), ...[...REWARDS.keys()].slice(1), ...Object.keys(CRATE_PAINT).map(Number).filter(i => !CRATE_PAINT[i].free)]; h += `<div class="g-opts">` + list.map(i => { const own = !i || (look === "paint" ? Career.hasPaint(i) : Career.hasKit(i)); return `<button type="button" data-k="opt-${i}" class="g-opt${i === cur ? " on" : ""}${own ? "" : " lock"}" aria-pressed="${i === cur}"><b>${esc(wonName(look, i))}</b><span>${c.look[look] === i ? icon("check") + "On" : own ? "Yours" : icon("lock") + (look === "paint" && CRATE_PAINT[i] ? (CRATE_PAINT[i].shop ? "VIP Shop" : CRATES[CRATE_PAINT[i].crate].name) : "Chapter " + i)}</span></button>`; }).join("") + `</div><p class="hint">${look === "kit" ? "Real motorsport widebody & aero kits are ready to equip! Boss kits unlock in Story chapters." : "Custom dream liveries are ready to equip! Story bosses, crates, and the VIP Shop unlock more."} Tap one to try it on.</p>`; }
      else { const L = LOOKS[look], cur = pick && pick.k === look ? pick.v : c.look[look]; h += `<div class="g-opts">` + L.lv.map((_, i) => { const n = lookName(look, i), own = c.looks[look].includes(i); return `<button type="button" data-k="opt-${i}" class="g-opt${i === cur ? " on" : ""}" aria-pressed="${i === cur}"><b>${esc(n)}</b><span>${c.look[look] === i ? icon("check") + "On" : own ? "Yours" : L.price[i] == null ? icon("lock") + "Crate" : money(L.price[i])}</span></button>`; }).join("") + `</div><p class="hint">Tap one to try it on. Looks never change how the car drives.</p>`; }
    }
    put($("gList"), h);
  }
  // Two colors on every car. Most cars: the body is `color`, the stripes look.trim. Cars that come with their own body color keep it in look.main (0 = as it came), and two of those use `color` for the stripes.
  const ownBody = id => !!carById(id).fixedColor || id === "phantom" || id === "fang" || id === "rboss", colorStripes = id => id === "phantom" || id === "fang";
  function colorsOf(c) { const n = COLORS.indexOf(c.color) + 1; return { main: ownBody(car) ? c.look.main | 0 : n, trim: colorStripes(car) ? (c.color === CRATE_COLOR[car] ? 0 : n) : c.look.trim | 0 }; }
  function colorRows(c) {
    const now = colorsOf(c), row = (k, title, first) => `<h3 class="g-ch">${title}</h3><div class="g-colors" role="group" aria-label="${title}">` + [first, ...COLOR_NAMES].map((n, i) => !n ? "" : `<button type="button" data-k="${k}-${i}" class="sw${i ? "" : " auto"}${i === now[k] ? " on" : ""}"${i ? ` style="background:${COLORS[i - 1]}"` : ""} aria-label="${title}: ${n}" title="${n}" aria-pressed="${i === now[k]}">${i ? "" : n}</button>`).join("") + "</div>";
    return row("main", "Main color", ownBody(car) ? "Original" : "") + row("trim", "Stripe color", "Original");
  }
  function setColor(k, n) { const c = mine(); if (!Number.isInteger(n) || n < 0 || n > COLORS.length) return; if (k === "main" ? !ownBody(car) : colorStripes(car)) c.color = n ? COLORS[n - 1] : CRATE_COLOR[car] || COLORS[0]; else if (n) c.look[k] = n; else delete c.look[k]; if (me.car === car) wearColor(); }
  function wearColor() { const c = mine(); if (!c || Career.ev) return; me.color = c.color; lsSet("rc_color", c.color); me.look = { ...c.look }; }      // the same colors on the main menu
  const carOn = () => car;
  function drawInfo() {
    const car = gift || carOn(), c = gift ? null : mine(), a = Career.stats(car, gift ? { stock: true } : {}); let b = null; if (tab === "parts" && c && !(part === "tires" && tire && tire !== c.tire) && c.parts[part] < PART_MAX) b = Career.stats(car, { parts: { [part]: c.parts[part] + 1 } });
    if (!$("gInfo").children.length) $("gInfo").innerHTML = `<div class="g-name"><b></b><small></small></div><div class="g-rate"><small>Rating</small><b></b><em></em></div><dl class="g-stats">${STATS.map(s => `<div><dt>${s[1]}</dt><dd><i></i><u></u></dd></div>`).join("")}</dl>`;
    const I = $("gInfo"), [n, r] = I.children; setText2(n.children[0], nameOf(car)); setText2(n.children[1], ((d, r) => "Dirt: " + Career.fitWord(d) + ". Road: " + Career.fitWord(r) + ". ")(Career.fits(car, "dirt", !!gift).v, Career.fits(car, "road", !!gift).v) + bestFor(car) + "."); setText2(r.children[1], String(a.rating)); setText2(r.children[2], b && b.rating > a.rating ? "+" + (b.rating - a.rating) : "");
    I.querySelectorAll("dd").forEach((d, i) => { const k = STATS[i][0], v = a[k], w = b ? Math.max(0, b[k] - v) : 0; d.children[0].style.width = v*100 + "%"; d.children[1].style.cssText = `left:${v*100}%;width:${w*100}%`; d.parentElement.classList.toggle("gain", w > 0.002); });
  }
  function draw(how) {
    el.querySelectorAll(".g-tabs button").forEach(b => { const o = b.dataset.k === "tab-" + tab; b.classList.toggle("on", o); b.setAttribute("aria-selected", o); });
    el.dataset.tab = tab; el.classList.toggle("locked", !Career.has(car)); drawOwner(); drawList(); drawAct(); drawInfo(); cash(); sync(how);
  }

  // ---------- buying ----------
  function disarm() { armed = ""; clearTimeout(armT); }
  function press() {                                         // buying asks for a second press, everything else is done at once
    if (!act || !act.run) return; if (!act.buy) { act.run(); return; }
    if (armed !== act.key) { armed = act.key; armAt = performance.now(); clearTimeout(armT); armT = setTimeout(() => { armed = ""; if (Garage.on) drawAct(); }, 3500); tone(520, 780, 0.09, 0.08, "triangle"); drawAct(); return; }
    if (performance.now() - armAt < 180) return; const run = act.run; disarm(); run();
  }
  const cashSound = () => { [1318.5, 1760].forEach((f, i) => bell(f, i*0.07, 0.35, 0.09)); hiss(5200, 3800, 0.12, 0.16, 2, 0.02); }, rattle = at => { for (let i = 0; i < 9; i++) tone(170 + i*6, 120, 0.035, 0.11, "square", at + i*0.032); hiss(2400, 1700, 0.3, 0.14, 1.5, at); };
  function flashBuy() { cashSound(); el.classList.remove("bought"); void el.offsetWidth; el.classList.add("bought"); }
  function buyCar() { if (!Career.buyCar(car)) return draw(); flashBuy(); draw(); Garage.spin(); Garage.burst(); [523.3, 659.3, 784, 1046.5].forEach((f, i) => bell(f, 0.12 + i*0.1, 0.5, 0.1)); }
  function buyPart() {
    const p = part, lv = mine().parts[p] + 1; if (!Career.buyPart(car, p)) return draw(); flashBuy(); rattle(0.3);
    Garage.swap(p, p === "tires" ? { type: mine().tire, lv } : lv, () => { if (Garage.on && tab === "parts" && part === p) sync(); }); if (["motor", "battery", "gears"].includes(p)) { Garage.rev(); tone(90, 520, 0.7, 0.1, "sawtooth", 0.75); tone(520, 110, 0.6, 0.08, "sawtooth", 1.4); }
    drawList(); drawAct(); drawInfo(); cash();
  }
  function fitPart(lv) {
    const p = part, c = mine(); if (Career.worn(c)[p] === lv) return; const as = n => p === "tires" ? { type: c.tire, lv: n } : n; if (!Career.fitPart(car, p, lv)) return draw(); rattle(0.3);
    Garage.swap(p, as(lv), () => { if (Garage.on && tab === "parts" && part === p) sync(); }); drawList(); drawAct(); drawInfo(); cash();
  }
  function setUp(k) {
    const got = Career.setUp(car, k); rattle(0.05); shown = "";      // builds the car again with the new parts
    const need = Career.setUpNeeds(car, k); tire = spr = null; if (need === "springs") { part = "shocks"; spr = "tall"; } else if (need) { part = "tires"; tire = SETUPS[k].tire; } draw(); if (got) { Garage.spin(); Garage.burst(); } else { const b = el.querySelector(`[data-k="${spr ? "spr-" + spr : "tire-" + tire}"]`); if (b) b.scrollIntoView({ block: "nearest" }); }
  }
  function fitTire(t) { const had = mine().tires.includes(t); if (!Career.buyTire(car, t)) return draw(); if (!had) flashBuy(); rattle(0.3); tire = null; const lv = Career.worn(mine()).tires; Garage.swap("tires", { type: t, lv }, () => { if (Garage.on && tab === "parts" && part === "tires") sync(); }); drawList(); drawAct(); drawInfo(); cash(); }
  function fitSprings(k) { const had = mine().springSets.includes(k); if (!Career.fitSprings(car, k)) return draw(); if (!had) flashBuy(); rattle(0.1); spr = null; draw(); Garage.spin(); }
  function buyLook() { const { k, v } = pick; if (!Career.buyLook(car, k, v)) return draw(); pick = null; flashBuy(); hiss(3500, 5200, 0.45, 0.2, 0.8, 0, "bandpass", 0.1); draw(); Garage.spin(); Garage.burst(); }

  // ---------- input ----------
  function go(t) { Garage.finishSwap(); disarm(); pick = null; tire = spr = null; if (t !== tab) { tab = t; $("gList").scrollTop = 0; } draw(); const s = el.querySelector(".g-list .on"); if (s) s.scrollIntoView({ block: "nearest" }); Garage.refit(); }
  function click(e) {
    const b = e.target.closest("button"); if (!b || !Garage.on) return; const [k, ...r] = (b.dataset.k || "").split("-"), v = r.join("-"), again = e.detail === 0 && b.classList.contains("on");      // Enter on something already picked = the big button
    if (k === "back") return leave(); if (k === "act") return press(); if (k === "tab") return go(v); if (k === "own") return ownerAct(v);
    if (again && act && act.run && ((k === "car") || (k === "part" && !tire) || k === "tire" || k === "spr" || k === "opt")) return press();
    if (k === "car") { disarm(); car = v; pick = null; tire = spr = null; draw(); }
    else if (k === "part") { Garage.finishSwap(); disarm(); part = v; tire = spr = null; draw(); }
    else if (k === "spr") { Garage.finishSwap(); disarm(); const c = mine(); if (c.springSets.includes(v)) { spr = null; if (c.springs !== v) fitSprings(v); else draw(); } else { spr = v; draw(); } }
    else if (k === "set") { Garage.finishSwap(); disarm(); setUp(v); }
    else if (k === "fit") { Garage.finishSwap(); disarm(); tire = null; fitPart(+v); }
    else if (k === "kind") { disarm(); pick = null; look = v; draw(); }
    else if (k === "main" || k === "trim") { setColor(k, +v); Career.save(); hiss(3500, 5200, 0.3, 0.14, 0.8, 0, "bandpass", 0.08); draw(); }
    else if (k === "opt") { disarm(); const c = mine(), i = +v; if (WON[look]) { const ok = !i || (look === "paint" ? Career.hasPaint(i) : Career.hasKit(i)); if (ok) { pick = null; if (c.look[look] !== i) { Career.wear(car, look, i); hiss(3500, 5200, 0.45, 0.2, 0.8, 0, "bandpass", 0.1); } } else pick = { k: look, v: i }; } else if (c.looks[look].includes(i)) { pick = null; if (c.look[look] !== i) Career.buyLook(car, look, i); } else pick = { k: look, v: i }; draw(); }
    else if (k === "tire") { Garage.finishSwap(); disarm(); const c = mine(); if (c.tires.includes(v)) { if (c.tire !== v) fitTire(v); else { tire = null; draw(); } } else { tire = v; draw(); } }
  }
  function plateTyped(e) {                                  // letters show up on the car while you type; a bad word never does
    const i = e.target, t = plateText(i.value), n = $("gPlateNote"), good = !t.trim() || plateOk(t); if (i.value !== t) i.value = t;
    i.classList.toggle("bad", !good); i.setAttribute("aria-invalid", !good); n.classList.toggle("bad", !good); n.textContent = good ? PLATE_SAY : "You can't use that one. Try something else.";
    if (!good) return; const v = t.trim(); if (v === myPlate()) return; try { if (v) localStorage.setItem("rc_plate", v); else localStorage.removeItem("rc_plate"); } catch {}
    clearTimeout(plateT); plateT = setTimeout(() => { if (Garage.on) sync(); }, 180);
  }
  function numTyped(e) {                                    // racing number shows up live on the car while you type
    const i = e.target, t = numText(i.value); if (i.value !== t) i.value = t;
    if (t === myNum()) return; try { if (t) localStorage.setItem("rc_num", t); else localStorage.removeItem("rc_num"); } catch {}
    clearTimeout(plateT); plateT = setTimeout(() => { if (Garage.on) sync(); }, 180);
  }
  function slide(e) { if (e.target.id === "gPlate") return plateTyped(e); if (e.target.id === "gNum") return numTyped(e); if (e.target.id !== "gGear") return; const c = mine(); if (!c) return; const v = e.target.value/100; e.target.style.setProperty("--v", e.target.value + "%"); c.gear = v; if (!c.useParts) Career.setQuick(true, car); drawInfo(); for (const k in SETUPS) { const b = el.querySelector(`[data-k="set-${k}"]`), o = Career.setupIs(car, k); if (b) { b.classList.toggle("on", o); b.setAttribute("aria-pressed", o); } } }
  function keys(e) {
    if (!Garage.on || !el.classList.contains("show") || $("present")?.classList.contains("show") || e.ctrlKey || e.metaKey || e.altKey) return; const f = document.activeElement, range = f && f.id === "gGear"; initAudio();
    if (f && (f.id === "gPlate" || f.id === "gNum") && e.code !== "Escape") { e.stopPropagation(); if (e.key === "Enter") { e.preventDefault(); f.blur(); } return; }
    const D = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] }[e.code];
    if (e.code === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); leave(); return; }
    if ((e.code === "Enter" || e.code === "Space") && e.repeat) { e.preventDefault(); e.stopPropagation(); return; }      // holding the key is not a second press
    if (e.code === "KeyQ" || e.code === "KeyE") { const i = TABS.findIndex(t => t[0] === tab), n = (i + (e.code === "KeyE" ? 1 : 2)) % 3; uiSound("click"); go(TABS[n][0]); focusPicked(); e.stopPropagation(); return; }
    if (D && !(range && D[0] && e.code.startsWith("Arrow"))) { e.preventDefault(); e.stopPropagation(); step(D[0], D[1]); return; }
    if (D || e.code === "KeyC" || e.code === "KeyR") e.stopPropagation();
  }
  function step(dx, dy) {                                    // the closest button in that direction
    const f = el.contains(document.activeElement) && document.activeElement !== el ? document.activeElement : null; if (!f) return focusPicked(); const a = f.getBoundingClientRect(), ax = a.left + a.width/2, ay = a.top + a.height/2; let best = null, bd = Infinity;
    for (const b of el.querySelectorAll("button,input")) { if (b === f || !b.offsetParent) continue; const r = b.getBoundingClientRect(), x = r.left + r.width/2 - ax, y = r.top + r.height/2 - ay, al = x*dx + y*dy, gap = dx ? Math.max(0, Math.max(r.top, a.top) - Math.min(r.bottom, a.bottom)) : Math.max(0, Math.max(r.left, a.left) - Math.min(r.right, a.right)); if (al < 6 || (dx ? r.height + a.height : r.width + a.width) === 0) continue; const d = al + gap*4 + Math.abs(dx ? y : x)*0.35; if (d < bd) { bd = d; best = b; } }
    if (best) { best.focus(); best.scrollIntoView({ block: "nearest" }); uiSound("hover"); }
  }
  function focusPicked() { const b = el.querySelector(".g-list .on") || el.querySelector('[data-k="act"]') || el.querySelector(".g-tabs .on"); if (b) { b.focus({ preventScroll: true }); b.scrollIntoView({ block: "nearest" }); } }
  function leave() {
    const cb = back, m = from; back = null; disarm(); clearTimeout(plateT); Garage.finishSwap(); uiSound("back"); show("garageScreen", false); Garage.close(); shown = ""; camPos.set(0, 0, 0);
    if (cb) cb(); else if (typeof openCareer === "function") openCareer(); else if (m) show("menu", true);
  }
  // out of the garage at once, without going back to where you came from (a friend's invite)
  openGarage.shut = () => { if (!Garage.on) return; back = null; disarm(); clearTimeout(plateT); Garage.finishSwap(); show("garageScreen", false); Garage.close(); shown = ""; camPos.set(0, 0, 0); };
  // openGarage("buggy", onBack, { tab, part, look }) shows that car and jumps straight to a tab/item if given.
  function openGarage(id, onBack, opts) {
    gift = null;
    if (!el) build(); if (Garage.on && !el.classList.contains("show")) Garage.close();
    if (typeof Story !== "undefined") for (const k of ["c1-b", "c6-b", "c8-b"]) if (Story.won(k)) Story.gift(k);
    back = typeof onBack === "function" ? onBack : null; from = $("menu").classList.contains("show"); pick = null; tire = null; spr = null; shown = ""; disarm();
    const ok = typeof id === "string" && Object.prototype.hasOwnProperty.call(SHOP, id) && Career.exists(id); car = ok ? id : Career.exists(Career.s.car) ? Career.s.car : "sct";
    tab = opts && opts.tab ? opts.tab : ok && Career.has(id) ? "parts" : "cars";
    if (opts && opts.part && partById(opts.part)) part = opts.part;
    if (opts && opts.look) look = opts.look;
    $("gCash").textContent = "";
    for (const p of PANELS) if (p !== "garageScreen") show(p, false); show("menu", false); document.body.classList.add("in-garage"); show("garageScreen", true); Garage.open(); draw(); setTimeout(() => { if (Garage.on) focusPicked(); }, 45);
  }
  openGarage.gift = showGift; return openGarage;
})();
