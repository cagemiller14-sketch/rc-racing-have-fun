"use strict";
// The 3D pictures on the crate pages (js/crates.js): the car you can win, and the prize you just got. The Legend Crate keeps its car under a cloth.
// It has its own small scene. The game's renderer draws it in a corner of the big canvas just before the world is drawn over it, and the picture is copied to the page.
const Prize3 = (() => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), HP = Math.PI/2, INK = 0x0b0e14, cl = (v, a, b) => Math.max(a, Math.min(b, v)), st = t => t*t*(3 - 2*t);
  const calm = () => (typeof isCalm === "function" ? isCalm() : matchMedia("(prefers-reduced-motion: reduce)").matches), CLOTH = 0x4a1c78, TRIM = 0xd9a441, GLOW = "160,70,255";
  const colorOf = id => (typeof CRATE_COLOR !== "undefined" && CRATE_COLOR[id]) || "#e3121f";
  let R = null, dead = false, skip = false;

  function room() {
    const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 0.3, 80), key = new THREE.DirectionalLight(0xfff0dc, LOW ? 2.6 : 3), rim = new THREE.DirectionalLight(0xbfd4ff, LOW ? 0.9 : 1.5), own = [];
    sc.background = new THREE.Color(INK); key.position.set(4, 10, 6.5); rim.position.set(-6, 5, -7); key.castShadow = true; key.shadow.mapSize.set(LOW ? 512 : 1024, LOW ? 512 : 1024); Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 2, far: 24 }); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.03;
    sc.add(new THREE.HemisphereLight(0xdfe8f5, 0x3a332e, LOW ? 1.5 : 0.8), key, key.target, rim);
    if (!LOW) { const e = Garage.studio(); own.push(e); sc.environment = e.texture; }
    const b = new Garage.Bits(); b.cyl(3.3, 3.25, 0.17, 0, -0.085, 0, 0x24272d, "satin", 0, 0, 0, 72); b.add(new THREE.TorusGeometry(3.26, 0.035, 6, 90), new THREE.Matrix4().makeRotationX(HP), 0xff6a1f, "led");
    const disc = new THREE.Mesh(b.geo(), CarKit.partMat); disc.receiveShadow = Q > 0; own.push(disc.geometry); sc.add(disc);
    return { sc, cam, key, own, disc, a: null, b: null, big: false, t: 0, yaw: 0.7, turn: 0.35, drag: false, idle: 9 };
  }

  // ---------- things to show: { g, r (half width), h (height), tick, free } ----------
  function car(id, color, look, gear) {
    const m = makeCar(color, null, id, look, myPlate(), gear || stockGear(id)), g = new THREE.Group(); g.add(m.g, m.blob);
    return { g, r: 3.35, h: Math.max(2.5, (m.spec.labelY || 3) - 0.7), car: true, tick(dt, yaw) { m.brake = 0; poseCar(m, 0, 0, 0, yaw, 0, 0.28, 0, false, 0, dt, 0); m.blob.position.y = 0.012; }, free() { m.g.removeFromParent(); m.blob.removeFromParent(); m.dispose(); }, m };
  }
  // loose things: made the same size, standing on the disc or floating above it
  function item(g, own, o = {}) {
    const box = new THREE.Box3().setFromObject(g), s = box.getSize(V(0, 0, 0)), c = box.getCenter(V(0, 0, 0)), k = Math.min((o.w || 3.4)/Math.max(s.x, s.z), (o.t || 2.6)/s.y), hold = new THREE.Group(), up = o.floor ? 0 : 0.35;
    g.position.sub(V(c.x, box.min.y, c.z)); hold.add(g); hold.scale.setScalar(k); g.traverse(q => { if (q.isMesh) { q.castShadow = true; q.receiveShadow = Q > 0; } });
    return { g: hold, r: 2.35, h: s.y*k + up, tick(dt, yaw, t) { hold.rotation.y = o.sway ? -(yaw - 0.7) + Math.sin(t*0.7)*0.6 : -yaw; hold.position.y = up && up + Math.sin(t*1.6)*0.07; }, sway: o.sway, free() { hold.removeFromParent(); for (const q of own) q.dispose(); } };
  }
  const mesh = (geo, own, mat = CarKit.partMat) => { own.push(geo); return new THREE.Mesh(geo, mat); };
  function wheel(id, rims, type, own) {
    const s = carById(id), g = new THREE.Group(); g.add(mesh(CarKit.wheelGeo(s, true, Q === 0 ? 0 : 2, rims), own));
    if (type) { const t = new THREE.Mesh(CarKit.treadGeo(type, 1), CarKit.partMat); t.scale.set(s.wrF, s.wrF, s.twF); g.add(t); } return g;
  }
  function cash(pay) {
    const own = [], g = new THREE.Group(), n = cl(Math.round(2.3*Math.log2(pay/75)), 1, 24);
    const face = canvasTex(512, 224, (c, w, h) => { c.fillStyle = "#cfd8bd"; c.fillRect(0, 0, w, h); c.strokeStyle = "#48704f"; c.lineWidth = 8; c.strokeRect(14, 14, w - 28, h - 28); c.lineWidth = 2; for (let i = 0; i < 26; i++) { c.beginPath(); c.ellipse(w/2, h/2, 60 + i*6.5, 14 + i*3.2, 0, 0, 7); c.globalAlpha = 0.45; c.stroke(); } c.globalAlpha = 1; c.fillStyle = "#cfd8bd"; c.beginPath(); c.arc(w/2, h/2, 66, 0, 7); c.fill(); c.lineWidth = 5; c.stroke(); c.fillStyle = "#2f5638"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = '900 60px "Sofia Sans Extra Condensed",Impact,sans-serif'; c.fillText("RUSH", w/2, h/2 + 4); c.font = '900 50px "Sofia Sans Extra Condensed",Impact,sans-serif'; for (const [x, y] of [[62, 52], [w - 62, 52], [62, h - 48], [w - 62, h - 48]]) c.fillText("100", x, y); });
    const edge = canvasTex(64, 128, (c, w, h) => { c.fillStyle = "#c6ceb6"; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 3) { c.fillStyle = `rgba(50,80,55,${0.18 + (y*37 % 11)*0.04})`; c.fillRect(0, y, w, 1.4); } });
    const F = new THREE.MeshStandardMaterial({ map: face, roughness: 0.8 }), E = new THREE.MeshStandardMaterial({ map: edge, roughness: 0.85 }), B = new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.6 }), a = new THREE.BoxGeometry(1.56, 0.26, 0.68), b = new THREE.BoxGeometry(0.3, 0.27, 0.69);
    own.push(face, edge, F, E, B, a, b); const per = n < 3 ? 1 : n < 9 ? 2 : 6, I = [new THREE.InstancedMesh(a, [E, E, F, F, E, E], n), new THREE.InstancedMesh(b, B, n)], m = new THREE.Matrix4();
    for (let i = 0; i < n; i++) { const j = i % per, ly = i/per | 0, rnd = q => { const v = Math.sin(i*91.7 + q)*4375.5; return v - Math.floor(v) - 0.5; }; m.makeRotationY(rnd(1)*0.12); m.setPosition(per === 6 ? (j % 2 - 0.5)*1.64 : rnd(2)*0.05, 0.135 + ly*0.27, per === 1 ? 0 : per === 2 ? (j - 0.5)*0.76 : ((j >> 1) - 1)*0.76); for (const q of I) q.setMatrixAt(i, m); }
    for (const q of I) { q.computeBoundingBox(); g.add(q); own.push(q); } return item(g, own, { floor: 1, w: n < 3 ? 2.6 : 3.5, t: 2.3 });
  }
  function key3(k) {      // a car key with a little rim as its grip
    const own = [], b = new Garage.Bits(), c = { street: 0xaab2bd, pro: 0x3f8dff, champ: 0xe2a92c, elite: 0x9a5cf0, legend: 0xe0303e }[k], T = (g, x, y, z, rz = 0) => b.add(g, new THREE.Matrix4().makeRotationZ(rz).setPosition(x, y, z), c, "alu");
    T(new THREE.TorusGeometry(0.62, 0.13, 14, 48), 0, 0, 0); for (let i = 0; i < 5; i++) { const a = i/5*Math.PI*2 + HP; b.rbox(0.5, 0.13, 0.13, Math.cos(a)*0.33, Math.sin(a)*0.33, 0, c, "alu", 0, 0, a, 0.03); } b.cyl(0.17, 0.17, 0.24, 0, 0, 0, 0x202327, "satin", HP, 0, 0, 24); b.cyl(0.08, 0.08, 0.27, 0, 0, 0, 0xc9ced4, "steel", HP, 0, 0, 6);
    b.cyl(0.19, 0.19, 0.16, 0, -0.82, 0, 0x202327, "satin", 0, 0, 0, 24); b.cyl(0.1, 0.1, 1.7, 0, -1.7, 0, c, "alu", 0, 0, 0, 20); [[-2.38, 0.42], [-2.14, 0.3], [-1.9, 0.42]].forEach(([y, w]) => b.rbox(w, 0.15, 0.12, 0.05 + w/2, y, 0, c, "alu", 0, 0, 0, 0.02));
    const g = new THREE.Group(), q = mesh(b.geo(), own); q.rotation.z = -0.5; g.add(q); return item(g, own, { t: 2.7, sway: 1 });
  }
  function parts(id, list) {
    const own = [], g = new THREE.Group(), ids = [...new Set(list)], n = ids.length, cols = n < 4 ? n : Math.ceil(n/2), mine = Career.s.cars[id];
    ids.forEach((p, i) => {
      const o = new THREE.Group(), lv = mine.parts[p]; if (p === "tires") o.add(wheel(id, mine.look.wheels || 0, mine.tire, own)); else { const q = Garage.loose(p, lv, own); q.rotation.set(0.35, -0.5, 0); o.add(q); }
      const box = new THREE.Box3().setFromObject(o), s = box.getSize(V(0, 0, 0)), c = box.getCenter(V(0, 0, 0)), k = 1/Math.max(s.x, s.y*1.05), h = new THREE.Group(); o.children[0].position.sub(c); h.add(o); h.scale.setScalar(k); const row = i/cols | 0, inRow = row ? n - cols : cols; h.position.set((i % cols - (inRow - 1)/2)*1.2, -row*1.15, 0); g.add(h);
    });
    return item(g, own, { sway: 1, w: n === 1 ? 2.6 : 4.4, t: 2.3 });
  }
  function springs(id, kind) { const own = [], g = new THREE.Group(), k = { low: 0.72, mid: 0.88, tall: 1.12 }[kind] || 1; for (const x of [-0.42, 0.42]) { const q = Garage.loose("shocks", 3, own); q.scale.set(1.1, k, 1.1); q.position.x = x; q.rotation.z = -x*0.35; g.add(q); } return item(g, own, { t: 2.4*Math.min(1, k + 0.1) }); }
  function thing(g, k) {
    const id = g.car || Career.s.car, mine = Career.s.cars[id];
    if (g.t === "car") return car(g.id, colorOf(g.id), null);
    if (g.t === "cash") return cash(g.pay);
    if (g.t === "key") return key3(g.key);
    if (g.t === "paint") return car(id, me.color, { ...mine.look, paint: g.paint });
    if (g.t === "look") return car(id, me.color, { ...mine.look, [g.look]: g.i });
    if (g.t === "springs") return springs(id, g.springs);
    if (g.t === "ups") return parts(id, g.ups);
    if (g.ups) return parts(id, g.ups);
    const own = [], w = wheel(id, g.t === "wheel" ? g.wheel : mine.look.wheels || 0, g.t === "tire" ? g.tire : "", own), h = new THREE.Group(); w.rotation.y = 0.45; h.add(w); return item(h, own, { sway: 1, floor: 1, t: 2.7 });
  }

  // ---------- the cloth: laid over the real shape of the car, with folds down to the floor ----------
  function cloth(id) {
    const s = carById(id), md = CarKit.model(s, Q === 0 ? 0 : 1), C = 0.065, pad = 0.3, bb = new THREE.Box3(); for (const g of [md.paint, md.trim]) { g.computeBoundingBox(); bb.union(g.boundingBox); }
    const zw = s.wz.map((z, i) => z + (i ? s.twR : s.twF)/2), wide = Math.max(bb.max.z, -bb.min.z, ...zw), x0 = Math.min(bb.min.x, s.wx[1] - s.wrR) - pad, z0 = -wide - pad, nx = Math.ceil((Math.max(bb.max.x, s.wx[0] + s.wrF) + pad - x0)/C), nz = Math.ceil((wide + pad - z0)/C), O = new Float32Array(nx*nz);
    const put = (i, j, h) => { if (i >= 0 && j >= 0 && i < nx && j < nz && h > O[j*nx + i]) O[j*nx + i] = h; };
    for (const g of [md.paint, md.trim, md.tail]) { const p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count;
      for (let t = 0; t + 2 < n; t += 3) { const q = [0, 1, 2].map(o => ix ? ix.getX(t + o) : t + o), ax = (p.getX(q[0]) - x0)/C, az = (p.getZ(q[0]) - z0)/C, bx = (p.getX(q[1]) - x0)/C, bz = (p.getZ(q[1]) - z0)/C, cx = (p.getX(q[2]) - x0)/C, cz = (p.getZ(q[2]) - z0)/C, ay = p.getY(q[0]), by = p.getY(q[1]), cy = p.getY(q[2]);
        put(Math.round(ax), Math.round(az), ay); put(Math.round(bx), Math.round(bz), by); put(Math.round(cx), Math.round(cz), cy); const d = (bx - ax)*(cz - az) - (cx - ax)*(bz - az); if (Math.abs(d) < 1e-6) continue;
        for (let j = Math.ceil(Math.min(az, bz, cz)); j <= Math.max(az, bz, cz); j++) for (let i = Math.ceil(Math.min(ax, bx, cx)); i <= Math.max(ax, bx, cx); i++) { const u = ((i - ax)*(cz - az) - (cx - ax)*(j - az))/d, v = ((bx - ax)*(j - az) - (i - ax)*(bz - az))/d; if (u >= 0 && v >= 0 && u + v <= 1) put(i, j, ay + (by - ay)*u + (cy - ay)*v); } } }
    for (const e of [0, 1]) for (const sg of [-1, 1]) { const wr = e ? s.wrR : s.wrF, tw = (e ? s.twR : s.twF)/2; for (let x = -wr; x <= wr; x += C*0.8) for (let z = -tw; z <= tw; z += C*0.8) put(Math.round((s.wx[e] + x - x0)/C), Math.round((s.wz[e]*sg + z - z0)/C), wr + Math.sqrt(wr*wr - x*x)); }
    // the outline seen from above, pulled tight like a string around it
    const pts = []; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (O[j*nx + i] > 0.3) pts.push([i, j]); pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const half = q => { const h = []; for (const p of q) { while (h.length > 1 && (h[h.length-1][0] - h[h.length-2][0])*(p[1] - h[h.length-2][1]) - (h[h.length-1][1] - h[h.length-2][1])*(p[0] - h[h.length-2][0]) <= 0) h.pop(); h.push(p); } h.pop(); return h; }, hull = [...half(pts), ...half(pts.reverse())];
    const inside = (x, z) => hull.every((a, i) => { const b = hull[(i + 1) % hull.length]; return (b[0] - a[0])*(z - a[1]) - (b[1] - a[1])*(x - a[0]) >= -0.6; });
    const inn = new Uint8Array(nx*nz), H = new Float32Array(nx*nz), top = O.reduce((a, b) => Math.max(a, b), 0); for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const n = j*nx + i; inn[n] = inside(i, j) ? 1 : 0; let m = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) m = Math.max(m, O[n + b*nx + a]); H[n] = m ? m + 0.05 : 0; } O.set(H); H.fill(top);
    for (let it = 0; it < 700; it++) for (let j = 1; j < nz - 1; j++) for (let i = 1; i < nx - 1; i++) { const n = j*nx + i; if (!inn[n]) continue; const c = H[n], q = ((inn[n-1] ? H[n-1] : c) + (inn[n+1] ? H[n+1] : c) + (inn[n-nx] ? H[n-nx] : c) + (inn[n+nx] ? H[n+nx] : c))/4 - 0.0007; H[n] = q > O[n] ? q : O[n]; }
    const at = (x, z) => { let i = Math.round(x), j = Math.round(z); return inn[j*nx + i] ? H[j*nx + i] : -1; }, cx = (nx - 1)/2, cz = (nz - 1)/2;
    // rings of points: over the car, then down the sides
    const NA = LOW ? 120 : 220, NI = LOW ? 16 : 30, NS = LOW ? 9 : 14, rad = []; for (let a = 0; a < NA; a++) { const t = a/NA*Math.PI*2, dx = Math.cos(t), dz = Math.sin(t); let r = 0; while (inside(cx + dx*(r + 0.25), cz + dz*(r + 0.25))) r += 0.25; rad.push(r); }
    let len = 0; const arc = [0]; for (let a = 1; a <= NA; a++) { const t = a/NA*Math.PI*2, u = (a - 1)/NA*Math.PI*2, r = rad[a % NA], q = rad[a - 1]; len += Math.hypot(Math.cos(t)*r - Math.cos(u)*q, Math.sin(t)*r - Math.sin(u)*q); arc.push(len); }
    const P = [], D = [], I = [], K = [], UV = [], base0 = new THREE.Color(CLOTH), trim = new THREE.Color(TRIM), col = new THREE.Color(); for (let j = 0; j < NI + NS; j++) for (let a = 0; a < NA; a++) {
      const t = a/NA*Math.PI*2, dx = Math.cos(t), dz = Math.sin(t), w = arc[a]/len*Math.PI*2, big = Math.abs(Math.sin(w*9.5 + 1.1*Math.sin(w*2 + 1) + 0.6*Math.sin(w*5))), fine = Math.abs(Math.sin(w*21 + 1.7*Math.sin(w*4))), fold = (Math.pow(big, 0.75)*1.5 - 0.95)*(0.8 + 0.3*Math.sin(w*3 + 2)) + (fine - 0.6)*0.35;      // wide round folds with tight valleys, none like the next
      let r = rad[a], y, out = 0; const edge = (() => { for (let q = r; q > 0; q -= 0.5) { const h = at(cx + dx*q, cz + dz*q); if (h >= 0) return h; } return 1; })();
      if (j < NI) { const f = Math.pow(j/(NI - 1), 0.9); r *= f; y = at(cx + dx*r, cz + dz*r); if (y < 0) y = edge; y += fold*0.02*Math.pow(f, 5); } else { const f = (j - NI + 1)/NS; y = edge*(1 - f) + 0.015 + (f === 1 ? 0.01 + fold*0.008 : 0); out = 0.08*Math.sqrt(f) + 0.14*f*f + fold*(0.02 + 0.13*Math.pow(f, 0.8)); if (f === 1) out += 0.08; }
      const s1 = j < NI ? 0 : (j - NI + 1)/NS, dark = j < NI ? 1 : 1 - (0.3 + 0.35*s1)*cl(0.55 - fold, 0, 1)*Math.min(1, s1*3) - 0.18*s1; col.copy(j >= NI + NS - 2 ? trim : base0).multiplyScalar(cl(dark, 0.2, 1)); K.push(col.r, col.g, col.b);
      P.push(x0 + (cx + dx*r)*C + dx*out, y, z0 + (cz + dz*r)*C + dz*out); D.push(j/(NI + NS - 1)); UV.push(((cx + dx*r)*C + x0)/6 + 0.5, 0.5 - ((cz + dz*r)*C + z0)/6); }
    for (let j = 0; j < NI + NS - 1; j++) for (let a = 0; a < NA; a++) { const b = (a + 1) % NA, p = j*NA + a, q = j*NA + b; I.push(p, q, p + NA, q, q + NA, p + NA); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(K, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(UV, 2)); geo.setIndex(I); geo.computeVertexNormals();
    // a big X sewn on the hood and the roof
    const mark = canvasTex(1024, 1024, (c, w) => { c.fillStyle = "#000"; c.fillRect(0, 0, w, w); c.translate(w*0.6, w/2); c.rotate(HP); c.textAlign = "center"; c.textBaseline = "middle"; c.font = '900 330px "Sofia Sans Extra Condensed",Impact,sans-serif'; c.fillStyle = "#fff"; c.fillText("X", 0, 0); });
    const opt = { color: 0xffffff, vertexColors: true, side: THREE.DoubleSide, emissive: 0xe0a83a, emissiveMap: mark, emissiveIntensity: 0.6 }, mat = Q === 2 ? new THREE.MeshPhysicalMaterial({ ...opt, roughness: 0.4, sheen: 0.5, sheenRoughness: 0.35, sheenColor: new THREE.Color(0x9a62e0) }) : new THREE.MeshStandardMaterial({ ...opt, roughness: 0.42 });
    let fade = 1; const m = new THREE.Mesh(geo, mat), base = new Float32Array(P), g = new THREE.Group(); m.castShadow = true; m.receiveShadow = Q > 0; m.frustumCulled = false; g.add(m); const mid = x0 + cx*C;
    // light that leaks out from below
    const gt = canvasTex(256, 256, (c, w) => { const q = c.createRadialGradient(w/2, w/2, w*0.2, w/2, w/2, w/2); q.addColorStop(0, `rgba(${GLOW},1)`); q.addColorStop(0.55, `rgba(${GLOW},.45)`); q.addColorStop(1, `rgba(${GLOW},0)`); c.fillStyle = q; c.fillRect(0, 0, w, w); }), gm = new THREE.MeshBasicMaterial({ map: gt, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), glow = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 5.2), gm); glow.rotation.x = -HP; glow.position.set(mid, 0.012, 0); g.add(glow);
    return { g, r: 3.35, h: top + 0.1, car: true, tick(dt, yaw, t = 0) { g.rotation.y = -yaw; gm.opacity = fade*(calm() ? 0.8 : 0.75 + 0.25*Math.sin(t*2)); }, free() { g.removeFromParent(); for (const q of [geo, mat, mark, gt, gm, glow.geometry]) q.dispose(); },
      pull(t) { fade = 1 - t;      // pulled up by the middle, the hem follows and closes behind it
        const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const d = D[i], q = Math.max(0, t - 0.3*d*d)/0.7, up = 11*q*q, n = st(cl((up - 2.7*d - 0.2)/4, 0, 1))*0.72, f = Math.sin(t*16 + base[i*3]*2.2 + base[i*3+2]*3)*0.09*n; p.setXYZ(i, mid + (base[i*3] - mid)*(1 - n) + f, base[i*3+1] + up, base[i*3+2]*(1 - n) + f); } p.needsUpdate = true; geo.computeVertexNormals(); } };
  }

  // ---------- on the page ----------
  const guard = f => (...a) => { if (dead) return false; try { return f(...a) !== false; } catch (e) { console.warn("3D prize", e); dead = true; try { stop(); } catch {} return false; } };      // a broken picture may never stop the game
  function drop(n) { if (R && R[n]) { R[n].free(); R[n] = null; } }
  function add(n, o) { drop(n); R[n] = o; R.sc.add(o.g); return o; }
  // the car of a crate, before you open it
  const stage = guard((k, id) => { if (!R) R = room(); drop("a"); drop("b"); drop("c"); R.big = false; R.t = 0; R.yaw = 0.7; R.cv = $("cwCover"); add("a", !id ? thing({ t: "wheel", wheel: CRATES[k].wheel }, k) : k === "legend" && !Career.has(id) ? cloth(id) : car(id, Career.has(id) && Career.s.car === id ? me.color : colorOf(id), Career.has(id) ? Career.s.cars[id].look : null)); R.k = k; });
  // any car on any page (the Shop, and Cars on a phone): a car you own is shown the way you built it
  const show3 = guard((cv, id) => {
    const o = Career.has(id) ? Career.s.cars[id] : null, color = o ? o.color : colorOf(id), gear = o ? { tire: o.tire, tireLv: Career.worn(o).tires, springs: o.springs } : null, key = JSON.stringify([id, color, o && o.look, gear, myPlate()]);
    if (R && R.cv === cv && R.now === key) return; const yaw = R && R.cv === cv ? R.yaw : 0.7;
    if (!R) R = room(); drop("a"); drop("b"); drop("c"); Object.assign(R, { big: false, t: 0, yaw, cv, k: "", now: key }); add("a", car(id, color, o ? o.look : null, gear));
  });
  const hide3 = cv => { if (R && R.cv === cv) stop(); };
  // the prize is built while the wheel gets going, and shown later
  const ready = guard(g => { if (!R) return false; add("b", thing(g, R.k)); R.b.g.visible = false; R.b.tick(0.016, R.yaw, 0); if (g.t === "car" && R.k === "legend" && !calm()) { add("c", cloth(g.id)); R.c.g.visible = false; } if (renderer.compile) { R.b.g.visible = true; renderer.compile(R.sc, R.cam); R.b.g.visible = false; } });
  const reveal = guard(() => { if (!R || !R.b) return false; if (R.a) R.a.g.visible = false; R.b.g.visible = true; R.big = true; R.cv = $("cwShow"); R.t = 0; R.yaw = 0.7; R.turn = calm() ? 0 : 0.35; if (R.c) R.c.g.visible = true; });
  function stop() { if (!R) return; const r = R; drop("a"); drop("b"); drop("c"); R = null; if (r.key.shadow.map) r.key.shadow.map.dispose(); r.key.dispose(); r.sc.clear(); for (const o of r.own) o.dispose(); }
  const draw = guard(dt => {
    const c = R.cv; if (!c) return; const panel = c.closest && c.closest(".panel"); if (panel && !panel.classList.contains("show")) { stop(); return; }
    const box = c.getBoundingClientRect(); if (box.width < 8 || box.height < 8 || box.bottom < 0 || box.top > innerHeight) return; R.t += dt; R.idle += dt; if (LOW && !R.drag && (skip = !skip)) { R.late = dt; return; } dt += R.late || 0; R.late = 0;
    const o = R.big ? R.b : R.a, T = R.big ? R.c ? Math.max(0, R.t - 0.9) : R.t : 1; if (!R.drag && R.idle > 1.2 && !calm()) R.yaw += R.turn*dt; o.tick(dt, R.yaw, R.t);
    if (R.big && !R.c && !calm()) { const q = Math.min(1, R.t/0.45), k = 1 - Math.pow(1 - q, 3); o.g.scale.setScalar(o.k0 = (o.k0 || o.g.scale.x)); if (q < 1) { o.g.scale.multiplyScalar(0.55 + 0.45*k); } }
    if (R.c) { const q = T/1.5; R.c.tick(dt, R.yaw, R.t); if (q > 0) R.c.pull(Math.min(1, q)); if (q >= 1) drop("c"); }
    const dpr = Math.min(window.devicePixelRatio || 1, LOW ? 1.4 : 2), f = Math.min(1, cv.width/(box.width*dpr), cv.height/(box.height*dpr)), w = Math.max(2, Math.floor(box.width*dpr*f)), h = Math.max(2, Math.floor(box.height*dpr*f)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const cam = R.cam, tan = Math.tan(cam.fov*Math.PI/360), as = w/h, H = o.h + 0.5; R.disc.scale.setScalar(o.car ? 1 : 0.66); cam.aspect = as; const d = Math.max((o.car ? 3.4 : 2.35)/(tan*as) + (o.car ? 0.6 : 0.4), (H/2 + (o.car ? 0.95 : 0.55))/tan + 1), p = 0.24, y = o.h*0.42 - 0.12; cam.position.set(0, y + Math.sin(p)*d, Math.cos(p)*d); cam.lookAt(0, y, 0); cam.updateProjectionMatrix();
    const pr = renderer.getPixelRatio(), ex = renderer.toneMappingExposure, wx = typeof WU !== "undefined" ? [WU.uWxOn.value, WU.uWxLens.value] : null; if (wx) { WU.uWxOn.value = 0; WU.uWxLens.value = 1; } renderer.toneMappingExposure = 1;
    try { renderer.setRenderTarget(null); renderer.setViewport(0, 0, w/pr, h/pr); renderer.setScissor(0, 0, w/pr, h/pr); renderer.setScissorTest(true); renderer.render(R.sc, cam); c.getContext("2d").drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h); }
    finally { renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H0()); renderer.toneMappingExposure = ex; if (wx) { WU.uWxOn.value = wx[0]; WU.uWxLens.value = wx[1]; } }
  });
  const H0 = () => window.innerHeight && renderer.domElement.height/renderer.getPixelRatio();
  function hand(c) {      // turn it with a finger or the mouse
    let x = 0; c.addEventListener("pointerdown", e => { if (!R) return; R.drag = true; x = e.clientX; try { c.setPointerCapture(e.pointerId); } catch {} }); c.addEventListener("pointermove", e => { if (!R || !R.drag) return; R.yaw -= (e.clientX - x)*0.011; x = e.clientX; R.idle = 0; });
    for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) c.addEventListener(t, () => { if (R) { R.drag = false; R.idle = 0; } });
  }
  // ---------- transparent 3D studio snapshot for Shop cards (matches bundle-*.webp look!) ----------
  const snaps = {}, SRGB = Uint8Array.from({ length: 256 }, (_, i) => Math.min(255, Math.round(Math.pow(i/255, 1/2.2)*255))); let S = null;
  function snap(id, look = null) {
    if (dead) return "";
    try {
    const key = id + (look ? JSON.stringify(look) : "");
    if (snaps[key]) return snaps[key];
    if (!S) {
      const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 560/340, 0.3, 80);
      const k1 = new THREE.DirectionalLight(0xfff6ea, 2.2), k2 = new THREE.DirectionalLight(0xc8e0ff, 1.1);
      k1.position.set(5, 9, 7); k2.position.set(-6, 5, -6);
      sc.add(new THREE.HemisphereLight(0xeef4ff, 0x48423c, 1.0), k1, k2);
      let env = null;
      if (!LOW) { env = Garage.studio(); sc.environment = env.texture; }
      const rt = new THREE.WebGLRenderTarget(560, 340, { format: THREE.RGBAFormat, type: THREE.UnsignedByteType, depthBuffer: true });
      S = { sc, cam, rt, env, buf: new Uint8Array(560*340*4) };
    }
    const m = makeCar(colorOf(id), null, id, look, myPlate(), stockGear(id));
    S.sc.add(m.g); m.brake = 0; poseCar(m, 0, 0, 0, 0.62, 0, 0.28, 0, false, 0, 0.016, 0); m.g.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(m.g), sz = box.getSize(V(0, 0, 0)), ctr = box.getCenter(V(0, 0, 0));
    const cam = S.cam, tan = Math.tan(cam.fov*Math.PI/360), as = 560/340;
    const d = Math.max((sz.x*0.52)/(tan*as) + sz.z*0.42, (sz.y*0.62)/tan + sz.z*0.52)*1.08, p = 0.22;
    cam.position.set(ctr.x, ctr.y + Math.sin(p)*d, ctr.z + Math.cos(p)*d); cam.lookAt(ctr.x, ctr.y - sz.y*0.04, ctr.z); cam.updateProjectionMatrix();
    const prevT = renderer.getRenderTarget(), prevC = renderer.getClearColor(new THREE.Color()), prevA = renderer.getClearAlpha(), ex = renderer.toneMappingExposure;
    const wx = typeof WU !== "undefined" ? [WU.uWxOn.value, WU.uWxLens.value] : null;
    if (wx) { WU.uWxOn.value = 0; WU.uWxLens.value = 1; }
    renderer.toneMappingExposure = 1.0;
    try {
      renderer.setRenderTarget(S.rt); renderer.setClearColor(0x000000, 0); renderer.clear(true, true, true);
      renderer.render(S.sc, cam);
      renderer.readRenderTargetPixels(S.rt, 0, 0, 560, 340, S.buf);
    } finally {
      renderer.setRenderTarget(prevT); renderer.setClearColor(prevC, prevA); renderer.toneMappingExposure = ex;
      if (wx) { WU.uWxOn.value = wx[0]; WU.uWxLens.value = wx[1]; }
      m.g.removeFromParent(); m.dispose();
    }
    const c = document.createElement("canvas"); c.width = 560; c.height = 340;
    const ctx = c.getContext("2d"), img = ctx.createImageData(560, 340), src = S.buf, dst = img.data, row = 560*4;
    for (let y = 0; y < 340; y++) {
      const sy = (339 - y)*row, dy = y*row;
      for (let x = 0; x < row; x += 4) { dst[dy + x] = SRGB[src[sy + x]]; dst[dy + x + 1] = SRGB[src[sy + x + 1]]; dst[dy + x + 2] = SRGB[src[sy + x + 2]]; dst[dy + x + 3] = src[sy + x + 3]; }
    }
    ctx.putImageData(img, 0, 0);
    return (snaps[key] = c.toDataURL("image/png"));
    } catch (e) { console.warn("3D snap", id, e); return ""; }
  }
  function freeSnap() {
    if (!S) return;
    S.rt.dispose(); if (S.env) S.env.dispose(); S.sc.clear(); S = null;
  }
  if (typeof on === "function") on("go", freeSnap);
  return { cloth(id) { try { return cloth(id); } catch (e) { console.warn("3D prize", e); return null; } }, stage, ready, reveal, stop, hand, snap, freeSnap, show: show3, hide: hide3, frame(dt) { if (R) draw(dt); }, get ok() { return !dead; }, get state() { return R && { big: R.big, cover: !!(R.c || R.k === "legend" && !R.big && R.a && !R.a.m), t: R.t }; } };
})();
