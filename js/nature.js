"use strict";
// Nature: photoscanned trees, cacti, bushes, rocks and grass.
// Trees are "impostors": assets/nature/<name>.webp holds 8 side views (45° apart) with ambient occlusion baked in, <name>_n.webp the matching
// normals (RG) and depth (B). One camera-facing quad per tree picks the nearest view, uses the depth to turn it smoothly between views, and is lit by the real sun.
// Placement uses its own seeded random numbers and is the same at every graphics level, because players race against the same solid trees online.
const NAT_DIR = "assets/nature/";
// asp: frame width/height, fill: tree height/frame height, base: empty strip under the trunk, r: trunk radius (units at height 1), sway, trans: light shining through leaves, boost: brightness
// file: use the pictures of another entry; tint + leaf: repaint the green parts (autumn)
const NAT_SP = {
  isl:    { asp: 1.0313, fill: 0.9652, base: 0.0151, r: 0.060, sway: 0.022, trans: 0.9, boost: 1.5 },
  small:  { asp: 1.1875, fill: 0.9637, base: 0.0151, r: 0.030, sway: 0.035, trans: 0.9, boost: 1.7 },
  jaca:   { asp: 1.2813, fill: 0.9637, base: 0.0151, r: 0.035, sway: 0.025, trans: 0.9, boost: 1.5 },
  firs_a: { asp: 0.6875, fill: 0.9697, base: 0.0152, r: 0.018, sway: 0.014, trans: 0.3, boost: 1.15 },
  firs_b: { asp: 0.8571, fill: 0.9655, base: 0.0172, r: 0.018, sway: 0.014, trans: 0.3, boost: 1.15 },
  firt:   { asp: 0.3500, fill: 0.9756, base: 0.0122, r: 0.016, sway: 0.016, trans: 0.4, boost: 1.9 },
  firts:  { asp: 0.3500, fill: 0.9756, base: 0.0122, r: 0.016, sway: 0.016, trans: 0.3, boost: 1.15 },
  bush:   { asp: 0.9375, fill: 0.9146, base: 0.0286, r: 0, sway: 0.03, trans: 0.9, boost: 1.15 },
  bush2:  { asp: 1.2500, fill: 0.9412, base: 0.0294, r: 0, sway: 0.03, trans: 1.0, boost: 1.2 },
  bushs:  { asp: 1.3125, fill: 0.9412, base: 0.0294, r: 0, sway: 0.02, trans: 0.3, boost: 1.1 },
  rooi:   { asp: 1.2857, fill: 0.6968, base: 0.0249, r: 0, sway: 0.03, trans: 0.7, boost: 2.2 },
  dry:    { asp: 1.1250, fill: 0.9412, base: 0.0294, r: 0, sway: 0.03, trans: 0.7, boost: 1.6 },
  quiver: { asp: 0.6429, fill: 0.9655, base: 0.0172, r: 0.075, sway: 0.004, trans: 0.3, boost: 1.5 },
  sag_a:  { asp: 0.4062, fill: 0.9576, base: 0.0150, r: 0.055, sway: 0, trans: 0.45, boost: 1.35 },
  sag_b:  { asp: 0.3929, fill: 0.9319, base: 0.0166, r: 0.065, sway: 0, trans: 0.45, boost: 1.35 },
  pear:   { asp: 1.3125, fill: 0.9412, base: 0.0294, r: 0.20, sway: 0, trans: 0.45, boost: 1.3 },
  palm_a: { asp: 0.9167, fill: 0.9594, base: 0.0133, r: 0.026, sway: 0.030, trans: 0.8, boost: 1.55 },
  palm_b: { asp: 1.0000, fill: 0.9697, base: 0.0152, r: 0.034, sway: 0.030, trans: 0.8, boost: 1.55 },
  maple_r: { file: "jaca", asp: 1.2813, fill: 0.9637, base: 0.0151, r: 0.035, sway: 0.025, trans: 0.9, boost: 1.5, leaf: 0.95, tint: [2.1, 0.46, 0.14] },
  maple_o: { file: "small", asp: 1.1875, fill: 0.9637, base: 0.0151, r: 0.030, sway: 0.035, trans: 0.9, boost: 1.7, leaf: 0.95, tint: [2.0, 0.82, 0.16] },
  maple_y: { file: "isl", asp: 1.0313, fill: 0.9652, base: 0.0151, r: 0.060, sway: 0.022, trans: 0.9, boost: 1.5, leaf: 0.9, tint: [1.85, 1.22, 0.22] },
};
// rocks.bin layout per theme set: 4 models x 2 detail levels, [byte offset, vertices, indices]; h = height when the model is 1 unit wide
const NAT_ROCKS = { moss:  [{h:  0.825, lod:  [[0, 631, 2247], [12700, 258, 717]]}, {h:  0.656, lod:  [[17488, 550, 1950], [28540, 210, 600]]}, {h:  0.346, lod:  [[32472, 525, 1800], [42900, 233, 600]]}, {h:  0.246, lod:  [[47132, 814, 2700], [63116, 379, 1020]]}], sand:  [{h:  0.474, lod:  [[0, 555, 2250], [11716, 227, 720]]}, {h:  0.751, lod:  [[16108, 554, 2250], [27812, 225, 720]]}, {h:  0.549, lod:  [[32180, 819, 2250], [47328, 326, 720]]}, {h:  0.246, lod:  [[53008, 814, 2700], [68992, 379, 1020]]}]};

// ---------- shared textures: loaded once, only for the track that needs them ----------
const natTexs = new Map();
function natTex(file, color, wrap) {
  let e = natTexs.get(file);
  if (!e) {
    e = { ready: false, used: 0, tex: null };
    e.p = new Promise(res => {
      e.tex = texLoader.load(NAT_DIR + file + ".webp", () => { e.ready = true; res(true); }, undefined, () => { natTexs.delete(file); res(false); });
    });
    if (color) e.tex.colorSpace = THREE.SRGBColorSpace;
    e.tex.anisotropy = wrap ? 4 : 1;
    natTexs.set(file, e);
  }
  e.used = natGen; return e;
}
let natGen = 0, natObjs = [], natRnd = 1;
const nrand = () => (natRnd = (natRnd*48271) % 2147483647)/2147483647;
const natReveal = (mesh, ...texs) => { const g = natGen; mesh.visible = false; Promise.all(texs.map(t => t.p)).then(ok => { if (g === natGen && ok.every(Boolean)) mesh.visible = true; }); };
function natAdd(mesh) { world.add(mesh); natObjs.push(mesh); return mesh; }
function natBegin() {
  for (const o of natObjs) if (o.isInstancedMesh) o.dispose();          // frees the instance buffers of the old track
  natObjs = []; natGen++; natGrass = null; natRnd = 1234 + trackNo(TRACK)*777;
}
function natEnd() { for (const e of natTexs.values()) if (e.used !== natGen) e.tex.dispose(); }   // free GPU memory of the other tracks' textures, they upload again when needed

// ---------- impostor trees ----------
const natU = { sun: { value: new THREE.Vector3(0, 1, 0) }, car: { value: new THREE.Vector3(0, -99, 0) }, cen: { value: new THREE.Vector2() } };
const NAT_NOISE = "float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(0.06711056,0.00583715))));}\n";
const NAT_V = `
attribute vec4 iPos; attribute vec4 iDat;
uniform float uTime, uSway, uAsp, uBase; uniform vec3 uSunW, uCar;
varying vec2 vQ; varying vec3 vAng; varying vec4 vTint; varying float vNear;
// trees standing between the camera and your car turn see-through
float natClear(vec2 eye){
  vec2 ab = uCar.xz - eye; float t = clamp(dot(iPos.xz - eye, ab)/max(dot(ab, ab), 1.), 0., 0.9), hw = 0.5*uAsp*iDat.x;
  return smoothstep(hw*0.75 + 1., hw + 2.5, distance(iPos.xz, eye + ab*t));
}
vec3 natPos(vec2 toEye){
  float l = length(toEye); vec2 d = l > 0.01 ? toEye/l : vec2(0., 1.);
  float a = atan(d.x, d.y), f = (a - iPos.w)/6.2831853*8.; f = mod(f, 8.);
  float t = fract(f); vAng = vec3(floor(f), t, a);
  vQ = vec2(position.x, position.y);
  float h = iDat.x, y = position.y - uBase;
  float g = sin(uTime*0.9 + iPos.x*0.05 + iPos.z*0.03)*0.6 + sin(uTime*2.1 + iPos.x*0.21)*0.4;
  float s = (g + 0.35)*uSway*y*y*h;
  return iPos.xyz + vec3(d.y, 0., -d.x)*(position.x*0.5*uAsp*h*iDat.y) + vec3(0., y*h, 0.) + vec3(0.8, 0., 0.6)*s;
}`;
// picks the view, slides the pixel by the stored depth so neighbouring views line up, returns colour + alpha
const NAT_F = `
uniform sampler2D uMap, uNor; uniform vec2 uPx; uniform float uTime, uSway;
varying vec2 vQ; varying vec3 vAng; varying vec4 vTint; varying float vNear;
vec3 natN; float natLod;
${NAT_NOISE}
vec4 natSample(){
  // the switch between two views happens leaf cluster by leaf cluster, not as a see-through fade
  vec2 z = vQ*vec2(5., 11.) + vAng.x; float n = 0.5 + 0.27*sin(z.x*1.7 + 2.*sin(z.y*0.9)) + 0.23*sin(z.y*1.9 + 2.3*sin(z.x*1.3)), k = step(n, smoothstep(0.3, 0.7, vAng.y));
  float fr = mod(floor(vAng.x + 0.5) + k, 8.), dl = (vAng.y - k)*0.785398, c = cos(dl), s = sin(dl);
  vec2 q = vQ; q.x += sin(uTime*2.7 + vQ.y*31. + vQ.x*17.)*uSway*0.09*smoothstep(0.03, 0.2, abs(vQ.x));
  vec2 org = vec2(mod(fr, 4.), 1. - floor(fr/4.));
  vec2 gx = dFdx(vQ)*vec2(0.125, 0.5), gy = dFdy(vQ)*vec2(0.125, 0.5);
  float x = q.x/c;
  float dp = textureGrad(uNor, (org + vec2(clamp(x, -.99, .99)*0.5 + 0.5, q.y))*vec2(0.25, 0.5), gx, gy).b*2. - 1.;
  x = (q.x + dp*s)/c;
  if (abs(x) > .99) discard;
  vec2 uv = (org + vec2(x*0.5 + 0.5, q.y))*vec2(0.25, 0.5);
  vec3 nd = textureGrad(uNor, uv, gx, gy).rgb*2. - 1.;
  float a = vAng.z - dl; vec2 D = vec2(sin(a), cos(a));
  natN = normalize(vec3(D.y, 0., -D.x)*nd.x + vec3(0., 1., 0.)*nd.y + vec3(D.x, 0., D.y)*sqrt(max(0.02, 1. - dot(nd.xy, nd.xy))));
  natLod = 0.5*log2(max(1e-6, max(dot(gx*uPx, gx*uPx), dot(gy*uPx, gy*uPx))));
  vec4 t = textureGrad(uMap, uv, gx, gy);
  t.a = (t.a*(1. + max(0., natLod)*0.28) - 0.45)*clamp(1.7*exp2(-natLod), 1.7, 7.) + 0.5;      // keep far trees full, near edges crisp
  return t;
}`;
const NAT_MATTE = ["#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nmaterial.specularColor = vec3(0.); material.specularF90 = 0.;"];   // leaves do not shine like plastic
// smooth leaf edges through MSAA; the alpha channel itself stays at 1 so the page never shows through the canvas
function natCover(m) { m.alphaToCoverage = true; m.blending = THREE.CustomBlending; m.blendSrc = THREE.OneFactor; m.blendDst = THREE.ZeroFactor; m.blendEquationAlpha = THREE.MaxEquation; m.blendSrcAlpha = THREE.OneFactor; m.blendDstAlpha = THREE.OneFactor; }
const natMats = new Map();
function natTreeMat(sp) {
  const P = NAT_SP[sp], fl = P.file || sp, col = natTex(fl + (LOW ? "_s" : ""), true), nor = natTex(fl + "_n", false);
  let m = natMats.get(sp); if (m) { m.u.uMap.value = col.tex; m.u.uNor.value = nor.tex; col.p.then(m.px); return m; }
  const u = { uMap: { value: col.tex }, uNor: { value: nor.tex }, uTime: U.time, uSway: { value: P.sway }, uAsp: { value: P.asp }, uBase: { value: P.base }, uPx: { value: new THREE.Vector2(1024, 1024) }, uSunW: natU.sun, uCar: natU.car, uTrans: { value: P.trans }, uBoost: { value: P.boost }, uLeaf: { value: new THREE.Vector4(...(P.tint || [1, 1, 1]), P.leaf || 0) } };
  const px = () => { if (col.tex.image) u.uPx.value.set(col.tex.image.width, col.tex.image.height); }; col.p.then(px);
  const mat = LOW ? new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 1, metalness: 0, envMapIntensity: 0.8 });
  mat.userData.shared = true;
  if (!LOW) natCover(mat);
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\n" + NAT_V)
      .replace("#include <project_vertex>", "vec3 natW = natPos(cameraPosition.xz - iPos.xz); vec4 mvPosition = viewMatrix*vec4(natW, 1.); gl_Position = projectionMatrix*mvPosition; vNear = smoothstep(3.5, 9., -mvPosition.z)*natClear(cameraPosition.xz); vTint = vec4(iDat.zzz, iDat.w);")
      .replace("#include <worldpos_vertex>", "vec4 worldPosition = vec4(natW, 1.);");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uTrans, uBoost; uniform vec4 uLeaf;\n" + NAT_F)
      .replace("#include <map_fragment>", `vec4 nt = natSample();
        if (nt.a < ${LOW ? "0.5" : "0.2"} || ign(gl_FragCoord.yx + 7.) > vNear) discard;
        nt.rgb = mix(nt.rgb, dot(nt.rgb, vec3(.3, .6, .1))*uLeaf.rgb*(.8 + .4*vTint.a), uLeaf.a*smoothstep(.0, .035, nt.g - max(nt.r*.92, nt.b*1.1)));
        nt.rgb *= uBoost*vTint.r; nt.rgb = mix(nt.rgb, nt.rgb*vec3(1.22, 1.02, 0.66), vTint.a); diffuseColor.rgb *= nt.rgb;`)
      .replace("#include <normal_fragment_begin>", "vec3 normal = normalize((viewMatrix*vec4(natN, 0.)).xyz); vec3 nonPerturbedNormal = normal;").replace("#include <normal_fragment_maps>", "")
      .replace(...NAT_MATTE).replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
        { vec3 L = directionalLights[0].direction; float back = pow(saturate(dot(normalize(vViewPosition), -L)), 3.), wrap = saturate(0.35 - dot(normal, L)*0.5);
          reflectedLight.directDiffuse += directionalLights[0].color*BRDF_Lambert(diffuseColor.rgb)*uTrans*(back*0.9 + wrap*0.4)*vec3(1.05, 1.1, 0.6); }
        #endif`)
      .replace("#include <dithering_fragment>", "#include <dithering_fragment>\ngl_FragColor.a = " + (LOW ? "1.;" : "clamp(nt.a, 0., 1.);"));
    wxNat(s, "tree");
  };
  mat.customProgramCacheKey = () => "natTree" + Q + (WX === "clear" ? "" : WX + TRACK.theme);
  const dep = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  dep.userData.shared = true;
  dep.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\n" + NAT_V).replace("#include <project_vertex>", "vec4 mvPosition = viewMatrix*vec4(natPos(uSunW.xz), 1.); gl_Position = projectionMatrix*mvPosition;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\n" + NAT_F).replace("#include <map_fragment>", "if (natSample().a < 0.5) discard;");
  };
  dep.customProgramCacheKey = () => "natTreeDepth";
  m = { mat, dep, px, u }; natMats.set(sp, m); return m;
}
const NAT_QUAD = [[-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], [0, 1, 2, 0, 2, 3]];
// list: {x, y (world px), h (units), yaw, br, warm, sx}
function natTrees(sp, list, shadow) {
  if (!list.length) return;
  const P = NAT_SP[sp], g = new THREE.InstancedBufferGeometry(), a = new Float32Array(list.length*4), b = new Float32Array(list.length*4);
  g.setAttribute("position", new THREE.Float32BufferAttribute(NAT_QUAD[0], 3)); g.setIndex(NAT_QUAD[1]);
  list.forEach((t, i) => { a.set([t.x*S, terrainH(t.x, t.y) - 0.012*t.h, t.y*S, t.yaw], i*4); b.set([t.h/P.fill, t.sx || 1, t.br, t.warm], i*4); });
  g.setAttribute("iPos", new THREE.InstancedBufferAttribute(a, 4)); g.setAttribute("iDat", new THREE.InstancedBufferAttribute(b, 4)); g.instanceCount = list.length;
  const M = natTreeMat(sp), fl = P.file || sp, c = natTex(fl + (LOW ? "_s" : ""), true), n = natTex(fl + "_n", false);
  const m = new THREE.Mesh(g, M.mat); m.customDepthMaterial = M.dep; m.castShadow = !!shadow; m.frustumCulled = false; m.name = "nat_" + sp;
  natAdd(m); natReveal(m, c, n);
}
// soft dark patch under every tree, so trees outside the sun-shadow box still stand on the ground
let natBlobTex = null;
function natBlobs(list) {
  if (!list.length) return;
  if (!natBlobTex) { natBlobTex = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.45, "rgba(255,255,255,.62)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }); natBlobTex.userData.shared = true; }
  const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI/2);
  const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ map: natBlobTex, color: TRACK.theme === "snow" ? 0x39465c : 0x0c0d08, transparent: true, opacity: TRACK.theme === "snow" ? 0.4 : 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), list.length);
  const up = new THREE.Vector3(0, 1, 0), nn = new THREE.Vector3(), k = Math.min(1.4, Math.hypot(SUN_DIR.x, SUN_DIR.z)/Math.max(0.2, SUN_DIR.y));
  list.forEach((t, i) => {
    const w = t.w, x = t.x*S - SUN_DIR.x*k*w*0.22, z = t.y*S - SUN_DIR.z*k*w*0.22, e = 1.5;
    nn.set(terrainH((x - e)/S, z/S) - terrainH((x + e)/S, z/S), 2*e, terrainH(x/S, (z - e)/S) - terrainH(x/S, (z + e)/S)).normalize();
    dummy.position.set(x, terrainH(x/S, z/S) + 0.12, z); dummy.quaternion.setFromUnitVectors(up, nn); dummy.scale.set(w, 1, w); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix);
  });
  m.computeBoundingSphere(); m.renderOrder = 1; natAdd(m);
}

// ---------- placement ----------
const natBlocked = (x, y, pad) => {
  if (typeof keepOut !== "undefined") for (const k of keepOut) if (Math.hypot(k.x - x, k.y - y) < k.r + pad) return true;
  const st = standPos(); return Math.hypot(st.x/S - x, st.z/S - y) < 230 + pad;
};
// the inside of a bend must stay open, or trees hide the road from the chase camera
function natInCorner(x, y, depth) {
  const n = nearest(x, y), t = T[n.i]; if (n.dist > TW/2 + depth) return false;
  const turn = angDiff(T[(n.i + 14) % N].a, T[(n.i - 14 + N) % N].a), side = -(x - t.x)*Math.sin(t.a) + (y - t.y)*Math.cos(t.a);
  return Math.abs(turn) > 0.35 && Math.sign(turn) === Math.sign(side);
}
const natOut = (x, y) => Math.hypot(Math.max(0, -x, x - WORLD.w), Math.max(0, -y, y - WORLD.h))*S;      // units beyond the fence
// clumped random points: noise decides where groves are. o: {n, gap, near, region px beyond the fence, seed, lo, hi, corner, far}
function natGroves(o, taken) {
  const out = [], pad = o.pad || 0;
  for (let k = 0; k < o.n*40 && out.length < o.n; k++) {
    let x, y;
    if (o.far) { const an = nrand()*6.2832, r = (o.from + (o.far - o.from)*Math.pow(nrand(), 0.8))/S; x = WORLD.w/2 + Math.cos(an)*(WORLD.w/2 + r); y = WORLD.h/2 + Math.sin(an)*(WORLD.h/2 + r); if (natOut(x, y) < o.from) continue; }
    else { x = -pad + nrand()*(WORLD.w + pad*2); y = -pad + nrand()*(WORLD.h + pad*2); }
    if (THEMES[TRACK.theme].sea != null && terrainH(x, y) < (o.far ? 0.4 : -0.05)) continue;      // not in the water
    if (PLACES[TRACK.theme] && PLACES[TRACK.theme].noTree && PLACES[TRACK.theme].noTree(x*S, y*S)) continue;
    const g = fbm(x/o.size + o.seed, y/o.size - o.seed, 3), pick = nrand();
    if (pick > sstep(o.lo ?? 0.44, o.hi ?? 0.62, g)) continue;
    if (!o.far) {
      if (Math.abs(x) < 25 || Math.abs(y) < 25 || Math.abs(x - WORLD.w) < 25 || Math.abs(y - WORLD.h) < 25) continue;   // not in the fence
      if (trackDist(x, y) < TW/2 + o.near || natBlocked(x, y, 40) || natInCorner(x, y, o.corner ?? 330)) continue;
    }
    const gap = o.gap; let ok = true;
    for (const t of taken) if (Math.abs(t.x - x) < gap && Math.abs(t.y - y) < gap && Math.hypot(t.x - x, t.y - y) < Math.min(gap, t.g || gap)) { ok = false; break; }
    if (!ok) continue;
    const p = { x, y, g: gap }; taken.push(p); out.push(p);
  }
  return out;
}
// mix: [[species, share, minH, maxH]...]
function natPlant(mix, pts, o = {}) {
  const by = {};
  for (const p of pts) {
    let r = nrand(), m = mix[mix.length - 1]; for (const c of mix) { if (r < c[1]) { m = c; break; } r -= c[1]; }
    const h = (m[2] + (m[3] - m[2])*Math.pow(nrand(), 1.3))*(o.scale || 1), P = NAT_SP[m[0]];
    const t = { x: p.x, y: p.y, h, yaw: nrand()*6.2832, br: 0.84 + nrand()*0.3, warm: nrand()*nrand()*(o.warm ?? 0.7), sx: 0.92 + nrand()*0.16, w: h*P.asp*0.95 };
    (by[m[0]] = by[m[0]] || []).push(t);
    if (P.r && !o.far && trackDist(p.x, p.y) < 900) treeCols.push({ x: p.x, y: p.y, r: Math.max(6, P.r*h/S) });
    if (o.blobs) o.blobs.push(t);
  }
  return by;
}
function natMerge(...sets) { const r = {}; for (const s of sets) for (const k in s) r[k] = (r[k] || []).concat(s[k]); return r; }
const natFew = (list, q1, q0) => { const k = Q === 2 ? 1 : Q === 1 ? q1 : q0; return k >= 1 ? list : list.filter((_, i) => (i*0.618034) % 1 < k); };   // drop some decoration (never solid things) on weaker devices

// ---------- rocks ----------
const natRockGeo = new Map();
function natRockLoad(set, lod = Q === 2 ? 0 : 1) {      // lod: 0 all the detail, 1 a lighter model
  const key = set + lod;
  if (!natRockGeo.has(key)) natRockGeo.set(key, fetch(NAT_DIR + "r_" + set + ".bin").then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => NAT_ROCKS[set].map(k => {
    const [off, nv, ni] = k.lod[lod], g = new THREE.BufferGeometry(), p = new Int16Array(b, off, nv*3), pos = new Float32Array(nv*3);
    for (let i = 0; i < pos.length; i++) pos[i] = p[i]/20000;
    const n = new Int8Array(b, off + nv*10 + ni*2, nv*3), nor = new Float32Array(nv*3); for (let i = 0; i < nor.length; i++) nor[i] = n[i]/127;
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.BufferAttribute(new Uint16Array(b, off + nv*6, nv*2), 2, true));
    g.setAttribute("normal", new THREE.BufferAttribute(nor, 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, off + nv*10, ni), 1));
    g.userData.shared = true;
    return g;
  })).catch(() => { natRockGeo.delete(key); return null; }));
  return natRockGeo.get(key);
}
// list: {x, y, k (model 0-3), s (width in units), yaw, sink}
function natRocks(set, list, tint, snowy, o = {}) {      // o.small: only the light model and no shadow. o.swap: a list to put the groups in, their owner picks the model by distance
  const c = natTex("r_" + set, true, true), n = LOW ? null : natTex("r_" + set + "_n", false, true), gen = natGen;
  c.tex.userData.shared = true; if (n) n.tex.userData.shared = true;
  for (const r of list) if (r.s > 1.8 && r.solid !== false) treeCols.push({ x: r.x, y: r.y, r: r.s*0.4/S });
  natBlobs(list.filter(r => r.s > 1.8 && r.yy == null).map(r => ({ x: r.x, y: r.y, w: r.s*1.7 })));
  const mat = LOW ? new THREE.MeshLambertMaterial({ map: c.tex, color: tint }) : new THREE.MeshStandardMaterial({ map: c.tex, normalMap: n.tex, color: tint, roughness: 0.92, metalness: 0, envMapIntensity: 0.7 });
  snowy = snowy || WX === "snow"; if (WX === "rain" || WX === "night") { mat.onBeforeCompile = s => wxNat(s, "rock"); mat.customProgramCacheKey = () => "natRock" + WX; }
  if (snowy) {
    mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\n{ float up = inverseTransformDirection(normal, viewMatrix).y; float sn = smoothstep(0.32, 0.62, up + (diffuseColor.g - 0.15)*0.8); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.82, 0.87, 0.94), sn); }"); wxNat(s, "rock"); };
    mat.customProgramCacheKey = () => "natRockSnow" + (WX === "clear" ? "" : WX);
  }
  Promise.all([natRockLoad(set, o.small ? 1 : undefined), c.p, n ? n.p : true, o.swap ? natRockLoad(set, 1) : null]).then(([geos, cok, nok, lows]) => {
    if (!geos || !cok || !nok || gen !== natGen) { mat.dispose(); return; }
    let used = false;
    const tiles = new Map(); for (const r of list) { const t = list.length > 150 ? (r.x/500 | 0) + "," + (r.y/500 | 0) : ""; if (!tiles.has(t)) tiles.set(t, []); tiles.get(t).push(r); }      // many rocks: one group per part of the map, so rocks behind you cost nothing
    for (const part of tiles.values()) geos.forEach((g, k) => {
      const L = part.filter(r => r.k === k); if (!L.length) return;
      used = true;
      const m = new THREE.InstancedMesh(g, mat, L.length); m.castShadow = !o.small; m.receiveShadow = true;
      L.forEach((r, i) => { setInst(m, i, r.x*S, r.yy ?? terrainH(r.x, r.y) - r.s*NAT_ROCKS[set][k].h*(r.sink ?? 0.24), r.y*S, r.yaw, r.s, r.sy ?? r.s*(0.85 + (i*0.37 % 1)*0.35), r.s); m.setColorAt(i, col.setScalar(0.85 + (i*0.618 % 1)*0.3)); });
      m.computeBoundingSphere(); m.name = "nat_rock"; natAdd(m); if (o.swap && lows) o.swap.push({ m, hi: g, lo: lows[k] });
    });
    if (!used) mat.dispose();
  });
}
function natRockPts(n, near, taken, smin, smax, logs, far) {
  const out = [], base = natGroves(Object.assign({ n: Math.ceil(n/2.4), gap: 150, near, size: 260, seed: 40.3, lo: 0.4, hi: 0.6, corner: 150, pad: 0 }, far), taken);
  for (const p of base) {     // every spot gets one big rock with smaller ones leaning on it
    const s = smin + (smax - smin)*Math.pow(nrand(), 1.6), log = nrand() < logs, c = 1 + Math.floor(nrand()*2.7);
    out.push({ x: p.x, y: p.y, k: log ? 3 : Math.floor(nrand()*3), s: log ? 7 + nrand()*4 : s, yaw: nrand()*6.28, sink: log ? 0.1 : 0.3 });
    if (!log) for (let i = 1; i < c; i++) { const a = nrand()*6.28, r = (s*0.62)/S, x = p.x + Math.cos(a)*r, y = p.y + Math.sin(a)*r; if (trackDist(x, y) > TW/2 + near - 15) out.push({ x, y, k: Math.floor(nrand()*3), s: s*(0.25 + nrand()*0.3), yaw: nrand()*6.28, sink: 0.22 }); }
  }
  return out;
}

// ---------- grass that follows the camera ----------
let natGrass = null;
const natLand = { tex: null };       // R = land height, G = how much grows here (0 on the track)
function natLandMap(dens) {
  const b = new Uint16Array(DG.w*DG.h*2), H = THREE.DataUtils.toHalfFloat;
  let row = [], at = -1; const all = typeof keepOut !== "undefined" ? keepOut : [];
  for (let j = 0; j < DG.h; j++) for (let i = 0; i < DG.w; i++) {
    if (at !== j) { at = j; const y0 = j*DG.cell - DG.pad; row = all.filter(q => Math.abs(q.y - y0) < q.r); }      // only what is near this row
    const x = i*DG.cell - DG.pad, y = j*DG.cell - DG.pad, d = DG.a[j*DG.w + i], k = (j*DG.w + i)*2;
    b[k] = H(terrainH(x, y));
    let g = sstep(TW/2 + 42, TW/2 + 120, d); if (g > 0) g *= dens(x, y, d);
    if (g > 0) for (const q of row) { const dx = q.x - x, dy = q.y - y; if (dx*dx + dy*dy < q.r*q.r) { g = 0; break; } }
    b[k + 1] = H(g);
  }
  if (natLand.tex) natLand.tex.dispose();
  const t = natLand.tex = new THREE.DataTexture(b, DG.w, DG.h, THREE.RGFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}
// o: {file, cells: [weights of the 4 pictures], n: [q0,q1,q2], size, root (ground colour), tint, dens(x,y,d), flower}
function natGrassBuild(o) {
  const n = o.n[Q]; if (!n) return;
  const L = [46, 74, 96][Q], cards = LOW ? 2 : 3, pos = [], uv = [], nor = [], idx = [];
  for (let c = 0; c < cards; c++) {
    const a = c/cards*Math.PI + 0.3, cx = Math.cos(a), cz = Math.sin(a), k = c*4, off = LOW ? 0 : 0.13;
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const w = u - 0.5, lean = v*0.16; pos.push(cx*w*1.3125 - cz*(off + lean), v, cz*w*1.3125 + cx*(off + lean)); uv.push(u, v); nor.push(0, 1, 0); }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const g = new THREE.InstancedBufferGeometry(); g.setIndex(idx);
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  const d = new Float32Array(n*4), side = Math.ceil(Math.sqrt(n));
  for (let i = 0; i < n; i++) {      // jittered grid: even cover without rows
    const gx = i % side, gy = Math.floor(i/side); let r = nrand(), cell = 0; for (cell = 0; cell < 3 && r > o.cells[cell]; cell++) r -= o.cells[cell];
    d.set([(gx + nrand())/side*L, (gy + nrand())/Math.ceil(n/side)*L, cell + Math.min(0.99, nrand()), nrand()], i*4);
  }
  g.setAttribute("aG", new THREE.InstancedBufferAttribute(d, 4)); g.instanceCount = n;
  const tx = natTex(o.file, true), land = natLandMap(o.dens);
  const u = { uMap: { value: tx.tex }, uLand: { value: land }, uL: { value: L }, uCen: natU.cen, uCar: natU.car, uTime: U.time, uWind: U.wind, uSize: { value: o.size }, uRoot: { value: new THREE.Color(o.root) }, uTint: { value: new THREE.Color(o.tint) }, uTipB: { value: o.boost || 1.6 },
    uLP: { value: new THREE.Vector4(1/(S*DG.cell*DG.w), 1/(S*DG.cell*DG.h), (DG.pad/DG.cell + 0.5)/DG.w, (DG.pad/DG.cell + 0.5)/DG.h) } };
  const mat = LOW ? new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 1, metalness: 0, envMapIntensity: 0.8 });
  if (!LOW) natCover(mat);
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
      attribute vec4 aG; uniform sampler2D uLand; uniform vec4 uLP; uniform vec2 uCen; uniform vec3 uCar; uniform float uL, uTime, uWind, uSize; varying vec2 vG; varying vec3 vGt;`)
      .replace("#include <begin_vertex>", `
      vec2 gp = aG.xy + floor((uCen - aG.xy)/uL + 0.5)*uL;
      vec4 ld = texture2D(uLand, gp*uLP.xy + uLP.zw);
      float rn = fract(aG.z), grow = smoothstep(rn*0.85, rn*0.85 + 0.2, ld.y)*(1. - smoothstep(0.7, 1., length(gp - uCen)/(uL*0.5)));
      float sz = uSize*(0.6 + 0.65*aG.w)*(0.55 + 0.45*ld.y)*grow, an = rn*43.;
      vec3 p = position*sz; p.xz = mat2(cos(an), sin(an), -sin(an), cos(an))*p.xz;
      float gust = sin(uTime*1.3 + gp.x*0.11 + gp.y*0.07)*0.6 + sin(uTime*3.4 + gp.x*0.5 + rn*6.)*0.25 + 0.35;
      p.xz += vec2(0.8, 0.6)*gust*uWind*0.16*sz*position.y*position.y;
      vec2 cd = gp + p.xz - uCar.xz; float cl = length(cd), push = (1. - smoothstep(1.2, 3.4, cl))*(1. - smoothstep(0.6, 2., uCar.y - ld.x));
      p.xz += cd/max(cl, 0.2)*push*1.1*position.y; p.y *= 1. - push*0.65;
      vec3 transformed = vec3(gp.x + p.x, ld.x - 0.1*sz + p.y, gp.y + p.z);
      vG = vec2((floor(aG.z) + uv.x)*0.25, uv.y); vGt = vec3(uv.y, 0.82 + 0.36*fract(rn*7.7), fract(rn*3.1));`)
      .replace("#include <project_vertex>", "vec4 mvPosition = viewMatrix*vec4(transformed, 1.); gl_Position = grow < 0.03 ? vec4(2., 2., 2., 1.) : projectionMatrix*mvPosition;")
      .replace("#include <worldpos_vertex>", "vec4 worldPosition = vec4(transformed, 1.);");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uMap; uniform vec3 uRoot, uTint; uniform float uTipB; varying vec2 vG; varying vec3 vGt;")
      .replace("#include <map_fragment>", `vec4 nt = texture2D(uMap, vG); vec2 gx = dFdx(vG)*vec2(1344., 256.), gy = dFdy(vG)*vec2(1344., 256.); float gl = 0.5*log2(max(1e-6, max(dot(gx, gx), dot(gy, gy))));
        nt.a *= smoothstep(0., 0.2, vGt.x + 0.09*sin(vG.x*150.) + 0.05*sin(vG.x*410.) - 0.03);      // ragged foot instead of a straight card edge
        nt.a = (nt.a*(1. + max(0., gl)*0.3) - 0.42)*clamp(1.6*exp2(-gl), 1.6, 6.) + 0.5; if (nt.a < ${LOW ? "0.5" : "0.2"}) discard;
        vec3 gc = nt.rgb*uTint*uTipB*vGt.y; gc = mix(gc, gc*vec3(1.25, 1.05, 0.7), vGt.z*0.5);
        diffuseColor.rgb *= mix(uRoot*0.75, gc, smoothstep(0., 0.42, vGt.x));`)
      .replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;")
      .replace(...NAT_MATTE).replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
        reflectedLight.directDiffuse += reflectedLight.directDiffuse*pow(saturate(dot(normalize(vViewPosition), -directionalLights[0].direction)), 3.)*vGt.x*1.2;
        #endif`)
      .replace("#include <dithering_fragment>", "#include <dithering_fragment>\ngl_FragColor.a = " + (LOW ? "1.;" : "clamp(nt.a, 0., 1.);"));
    wxNat(s, "grass");
  };
  mat.customProgramCacheKey = () => "natGrass" + Q + (WX === "clear" ? "" : WX);
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.receiveShadow = true; m.name = "nat_grass"; natAdd(m); natReveal(m, tx);
  natGrass = { m, L };
}
const natFwd = new THREE.Vector3();
function updateNature(dt) {
  natU.sun.value.copy(SUN_DIR);
  if (typeof me !== "undefined" && me) natU.car.value.set(me.x*S, me.z || 0, me.y*S);
  if (natGrass) {
    camera.getWorldDirection(natFwd); const l = Math.hypot(natFwd.x, natFwd.z) || 1, k = natGrass.L*0.36;
    natU.cen.value.set(camera.position.x + natFwd.x/l*k, camera.position.z + natFwd.z/l*k);
  }
}

// ---------- the four tracks ----------
function scatter(count, minDist, spread) {      // even random points clear of the track (also used by world.js)
  const out = [];
  for (let k = 0; k < count*4 && out.length < count; k++) {
    const x = -spread + rand()*(WORLD.w + spread*2), y = -spread + rand()*(WORLD.h + spread*2);
    if (farFromTrack(x, y, minDist)) out.push([x, y, rand()]);
  }
  return out;
}
// groves near the track + undergrowth + a forest on the hills outside. Returns the points already taken.
function buildTrees(o) {
  const taken = o.taken || [], blobs = [];
  const near = natPlant(o.mix, natGroves({ n: o.n, gap: o.gap, near: o.near || 160, size: o.size || 520, seed: o.seed, lo: o.lo, hi: o.hi }, taken), { blobs, warm: o.warm });
  const far = o.nFar ? natPlant(o.farMix || o.mix, natFew(natGroves({ n: o.nFar, gap: o.gapFar || 110, far: o.far, from: 6, size: 900, seed: o.seed + 9, lo: 0.36, hi: 0.52 }, taken), 0.75, 0.5), { far: true, scale: 1.25, warm: o.warm }) : {};
  const low = o.nBush ? natPlant(o.bushMix, natFew(natGroves({ n: o.nBush, gap: 46, near: 125, size: o.bushSize || 420, seed: o.bushSeed ?? o.seed, lo: 0.4, hi: 0.6, corner: 200 }, taken), 0.8, 0.5), { blobs, warm: o.warm }) : {};
  const all = natMerge(near, far, low); for (const k in all) natTrees(k, all[k], true);
  natBlobs(blobs); return taken;
}
function buildFarm() {
  natBegin();
  const taken = buildTrees({ n: 120, gap: 125, seed: 3.7, warm: 0.6, nFar: 520, far: 330,
    mix: [["isl", 0.34, 17, 25], ["jaca", 0.28, 22, 32], ["small", 0.24, 17, 24], ["firt", 0.14, 30, 42]],
    farMix: [["isl", 0.3, 18, 26], ["jaca", 0.3, 22, 32], ["firt", 0.4, 28, 42]],
    nBush: 110, bushMix: [["bush", 0.6, 4, 7.5], ["bush2", 0.4, 2.6, 4.4]] });
  natRocks("moss", natRockPts(46, 125, taken, 2, 5.5, 0.22), 0xffffff, false);
  natGrassBuild({ file: "g_farm", cells: [0.44, 0.44, 0.07, 0.05], n: [1100, 4600, 11000], size: 1.75, root: 0x4f6a22, tint: 0xeaffb0, boost: 2.0,
    dens: (x, y) => 0.42 + 0.58*sstep(0.34, 0.52, fbm(x/170 + 5, y/170, 3)) });
  natEnd();
}
function natSnowmanGeo() {
  const pos = [], nor = [], cl = [], idx = [];
  const put = (g, c, f) => {
    const p = g.attributes.position, o = pos.length/3; if (f) f(g); g.computeVertexNormals(); const n = g.attributes.normal; col.set(c);
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); cl.push(col.r, col.g, col.b); }
    const q = g.index; for (let i = 0; i < q.count; i++) idx.push(q.getX(i) + o); g.dispose();
  };
  const ball = (r, y, sq) => put(new THREE.SphereGeometry(r, 22, 16), 0xeef3fa, g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), Y = p.getY(i), z = p.getZ(i), k = 1 + 0.05*Math.sin(x*3.1/r + y)*Math.cos(z*2.7/r + Y*2.2/r); p.setXYZ(i, x*k, Y*k*sq + y, z*k); } });
  ball(1.45, 1.05, 0.88); ball(1.05, 2.85, 0.92); ball(0.72, 4.25, 0.96);
  const at = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))); return g; };
  put(at(new THREE.ConeGeometry(0.13, 0.95, 10), 1.1, 4.22, 0, 0, 0, -1.62), 0xe8701c);
  for (const s of [-1, 1]) {
    put(at(new THREE.SphereGeometry(0.1, 8, 6), 0.64, 4.48, s*0.26), 0x17181b);
    put(at(new THREE.CylinderGeometry(0.045, 0.08, 1.9, 6), 0, 3.5, s*1.7, s*1.0, 0, 0), 0x4b3524);
    put(at(new THREE.CylinderGeometry(0.03, 0.045, 0.6, 5), 0.1, 4.1, s*2.4, s*0.4, 0, 0.5), 0x4b3524);
    put(at(new THREE.CylinderGeometry(0.03, 0.045, 0.55, 5), -0.05, 3.95, s*2.55, s*1.5, 0, -0.3), 0x4b3524);
  }
  for (let i = -3; i <= 3; i++) put(at(new THREE.SphereGeometry(0.055, 6, 5), 0.66 - Math.abs(i)*0.015, 3.98 + i*i*0.018, i*0.1), 0x17181b);
  for (let i = 0; i < 3; i++) put(at(new THREE.SphereGeometry(0.1, 8, 6), 1.03 - (i === 0 ? 0.1 : 0) + (i === 2 ? -0.02 : 0), 3.35 - i*0.42, 0), 0x17181b);
  put(at(new THREE.TorusGeometry(0.62, 0.17, 10, 24), 0, 3.68, 0, Math.PI/2, 0, 0), 0xb3202a);
  put(at(new THREE.BoxGeometry(0.1, 1.15, 0.34, 1, 3, 1), 0.92, 3.1, 0.42, 0, -0.35, 0.16), 0xb3202a);
  put(at(new THREE.CylinderGeometry(0.95, 0.95, 0.09, 22), 0, 4.82, 0, 0, 0, 0.09), 0x1d1f24);
  put(at(new THREE.CylinderGeometry(0.62, 0.56, 0.95, 22), -0.04, 5.28, 0, 0, 0, 0.09), 0x1d1f24);
  put(at(new THREE.CylinderGeometry(0.6, 0.585, 0.2, 22), 0, 4.96, 0, 0, 0, 0.09), 0xb3202a);
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(idx); return g;
}
function buildSnow() {
  natBegin();
  const taken = buildTrees({ n: 165, gap: 105, seed: 8.2, warm: 0.12, nFar: 760, far: 330, gapFar: 95,
    mix: [["firs_a", 0.45, 20, 34], ["firs_b", 0.3, 12, 22], ["firts", 0.25, 28, 42]],
    nBush: 70, bushMix: [["bushs", 1, 3.6, 6.2]] });
  natRocks("moss", natRockPts(44, 120, taken, 2, 6, 0.16), 0xe4e8f0, true);
  const men = natGroves({ n: 6, gap: 300, near: 130, size: 300, seed: 21, lo: 0.1, hi: 0.3, corner: 120 }, taken);
  if (men.length) {
    const m = new THREE.InstancedMesh(natSnowmanGeo(), LOW ? new THREE.MeshLambertMaterial({ vertexColors: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }), men.length);
    men.forEach((p, i) => { const t = T[nearest(p.x, p.y).i], s = 0.85 + nrand()*0.3; setInst(m, i, p.x*S, terrainH(p.x, p.y) - 0.1, p.y*S, -Math.atan2(t.y - p.y, t.x - p.x), s); treeCols.push({ x: p.x, y: p.y, r: 14*s }); });
    m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); natAdd(m);
  }
  natGrassBuild({ file: "g_dry", cells: [0.3, 0.45, 0, 0.25], n: [160, 700, 1500], size: 1.6, root: 0x9a948a, tint: 0xffe9c8, boost: 1.5,
    dens: (x, y) => 0.75*sstep(0.5, 0.64, fbm(x/120 + 5, y/120, 3)) });
  natEnd();
}
function buildDesert() {
  natBegin();
  const taken = buildTrees({ n: 105, gap: 130, seed: 5.1, lo: 0.34, hi: 0.6, warm: 0.35, nFar: 230, far: 190, gapFar: 160, near: 145,
    mix: [["sag_a", 0.4, 14, 24], ["sag_b", 0.24, 8, 15], ["quiver", 0.2, 9, 15], ["pear", 0.16, 3, 5]],
    nBush: 150, bushMix: [["rooi", 0.62, 2, 3.8], ["dry", 0.38, 2.2, 4]], bushSeed: 14.4, bushSize: 260 });
  natRocks("sand", natRockPts(90, 118, taken, 2.2, 8.5, 0.14).concat(natFew(natRockPts(60, 118, taken, 6, 17, 0.05, { far: 170, from: 10, gap: 260 }), 0.7, 0.4)), 0xffffff, false);
  natGrassBuild({ file: "g_dry", cells: [0.55, 0.45, 0, 0], n: [380, 1700, 3600], size: 1.6, root: 0x8c5a36, tint: 0xfff0cf, boost: 1.7,
    dens: (x, y) => 0.95*sstep(0.44, 0.6, fbm(x/110 + 5, y/110, 3)) });
  natEnd();
}
function buildStadiumNature(def) {
  natBegin();
  const taken = buildTrees({ n: 16, gap: 150, seed: 11.3, lo: 0.4, hi: 0.55, near: 230, warm: 0.5, mix: [["small", 1, 11, 16]],
    nBush: 60, bushMix: [["bush", 0.55, 3, 5], ["rooi", 0.45, 1.8, 3.2]], bushSize: 300 });
  natRocks("sand", natRockPts(30, 125, taken, 1.6, 4, 0), 0xd8cbbd, false);
  natGrassBuild({ file: "g_dry", cells: [0.38, 0.3, 0.32, 0], n: [420, 1900, 4200], size: 1.35, root: 0x50492a, tint: 0xf4e6b8, boost: 1.6,
    dens: (x, y) => 0.85*sstep(0.44, 0.6, fbm(x/130 + 5, y/130, 3)) });
  natEnd();
}
