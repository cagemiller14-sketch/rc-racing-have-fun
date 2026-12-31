"use strict";
// People: real scanned-looking humans (Microsoft Rocketbox, MIT, see assets/people/LICENSE.txt).
// Everybody is a flat card with a picture of the posed person on it; whoever is close to the camera is swapped for a real 3D body.
// The pictures are drawn once per track from the same 3D bodies, so near and far look alike and nothing extra is downloaded.

const SHIRTS = [0x9c2f28, 0x34588f, 0xb8923e, 0xc9c6bd, 0x26282e, 0x3c6b4c, 0xb0653a, 0x54466f, 0x6b93a3, 0x5a6470, 0xa05c74, 0x2b3a5c, 0x7d6a4f, 0x7a3440];
let peopleJobs = [];
// pose: stand | cheer | radio | sit | sitcheer, feet at x,y,z, facing +z turned by ry. shirt 0xff5a0a = marshal
function person(pose, x, y, z, ry, s = 1, shirt) { peopleJobs.push({ pose, x, y, z, ry, s: s*(0.9 + rand()*0.17), shirt: shirt ?? SHIRTS[(rand()*SHIRTS.length) | 0], own: shirt === undefined }); }

const PPL = { U: 6.15, bin: null, tex: null, rt: null, posed: new Map(), cards: null, near: null, queue: [], clusters: [], build: null, cols: 48, rows: 12, cw: [42, 64, 85][Q], ch: [85, 128, 170][Q], range: [30, 52, 70][Q], seatRange: [14, 26, 34][Q],
  u: { uPA: { value: null }, uCA: { value: null }, uCN: { value: null } } };
const PPL_CELL = [7.1, 14.2, 0.35];       // size of one card in world units, and how far it reaches below the feet
// which poses each request can become, and how often
const PPL_POSES = { stand: [["idle", 5], ["cross", 3], ["pocket", 3], ["hips", 2], ["clap", 2], ["film", 2]], cheer: [["cheer", 4], ["fist", 4], ["clap", 2]], radio: [["radio", 1]], marshal: [["hips", 1], ["cross", 1]], sit: [["sit", 4], ["sitlean", 3], ["sitclap", 3]], sitcheer: [["sitcheer", 1]] };
const PPL_WHO = { all: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 1, 3, 6, 7, 8, 10, 11, 12], snow: [4, 5, 6, 7, 10, 11, 12, 13, 4, 5, 6, 7, 10, 12], radio: [6, 7, 8, 9, 10, 11, 12, 3, 13] };

PPL.load = Promise.all([
  fetch("assets/people/people" + Q + ".bin").then(r => r.ok ? r.arrayBuffer() : null).then(b => b && peopleParse(b)).catch(() => null),
  loadPhoto("assets/people/people" + (LOW ? "_s" : "") + ".webp", true),
]).then(([b, t]) => { if (b && t) { PPL.bin = b; PPL.tex = PPL.u.uPA.value = t; } });
photoCache.set("assets/people/bin", PPL.load);       // the loading screen waits for everything in here
renderer.domElement.addEventListener("webglcontextrestored", () => peopleBakeAll());

function peopleParse(buf) {
  const v = new DataView(buf); if (v.getUint32(0, true) !== 0x4c504352) return null;
  const n = v.getUint32(4, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), o = 8 + n, B = h.bones;
  for (const c of h.chars) { c.p = new Int16Array(buf, o + c.p, c.nv*3); c.n = new Int8Array(buf, o + c.n, c.nv*4); c.uv = new Uint16Array(buf, o + c.uv, c.nv*2); c.b = new Uint8Array(buf, o + c.b, c.nv*4); c.w = new Uint8Array(buf, o + c.w, c.nv*4); c.i = new Uint16Array(buf, o + c.i, c.ni); c.f = new Int16Array(buf, o + c.f, h.poses.length*2*B*7); }
  for (const c of h.props) { c.p = new Int16Array(buf, o + c.p, c.nv*3); c.uv = new Uint16Array(buf, o + c.uv, c.nv*2); c.i = new Uint16Array(buf, o + c.i, c.ni); }
  return h;
}
// bend one body into one pose: positions of both ends of its movement, normals, uv. Cached.
function peoplePosed(ci, pose) {
  const key = ci + pose; let r = PPL.posed.get(key); if (r) return r;
  const H = PPL.bin, c = H.chars[ci], B = H.bones, pi = H.poses.indexOf(pose), pr = pose === "radio" ? H.props[0] : pose === "film" ? H.props[1] : null, nv = c.nv + (pr ? pr.nv : 0), k = PPL.U/8000, M = [new Float32Array(B*12), new Float32Array(B*12)];
  for (let f = 0; f < 2; f++) for (let b = 0; b < B; b++) { const o = ((pi*2 + f)*B + b)*7, F = c.f, x = F[o]/32767, y = F[o+1]/32767, z = F[o+2]/32767, w = F[o+3]/32767, m = b*12, m_ = M[f];
    m_[m] = 1 - 2*(y*y + z*z); m_[m+1] = 2*(x*y - z*w); m_[m+2] = 2*(x*z + y*w); m_[m+3] = F[o+4]; m_[m+4] = 2*(x*y + z*w); m_[m+5] = 1 - 2*(x*x + z*z); m_[m+6] = 2*(y*z - x*w); m_[m+7] = F[o+5]; m_[m+8] = 2*(x*z - y*w); m_[m+9] = 2*(y*z + x*w); m_[m+10] = 1 - 2*(x*x + y*y); m_[m+11] = F[o+6]; }
  const P = [new Float32Array(nv*3), new Float32Array(nv*3)], N = new Float32Array(nv*3), uv = new Uint16Array(nv*2), body = new Uint8Array(nv), idx = new Uint16Array(c.ni + (pr ? pr.ni : 0)), a = new Float32Array(12);
  uv.set(c.uv); idx.set(c.i);
  for (let i = 0; i < nv; i++) {
    const own = i < c.nv, j = i - c.nv, S = own ? c.p : pr.p, q = own ? i*3 : j*3, x = S[q], y = S[q+1], z = S[q+2]; let nx, ny, nz;
    if (own) { nx = c.n[i*4]/127; ny = c.n[i*4+1]/127; nz = 1 - Math.abs(nx) - Math.abs(ny); if (nz < 0) { const t = nx; nx = (1 - Math.abs(ny))*(nx >= 0 ? 1 : -1); ny = (1 - Math.abs(t))*(ny >= 0 ? 1 : -1); } body[i] = c.n[i*4+2]; } else { nx = pr.nr[q]; ny = pr.nr[q+1]; nz = pr.nr[q+2]; uv[i*2] = pr.uv[j*2]; uv[i*2+1] = pr.uv[j*2+1]; }
    for (let f = 0; f < 2; f++) {
      a.fill(0); if (own) for (let e = 0; e < 4; e++) { const w = c.w[i*4+e]/255; if (w) { const m = c.b[i*4+e]*12; for (let t = 0; t < 12; t++) a[t] += M[f][m+t]*w; } } else a.set(M[f].subarray((B-1)*12, B*12));
      P[f][i*3] = (a[0]*x + a[1]*y + a[2]*z + a[3])*k; P[f][i*3+1] = (a[4]*x + a[5]*y + a[6]*z + a[7])*k; P[f][i*3+2] = (a[8]*x + a[9]*y + a[10]*z + a[11])*k;
      if (!f) { const X = a[0]*nx + a[1]*ny + a[2]*nz, Y = a[4]*nx + a[5]*ny + a[6]*nz, Z = a[8]*nx + a[9]*ny + a[10]*nz, l = 1/(Math.hypot(X, Y, Z) || 1); N[i*3] = X*l; N[i*3+1] = Y*l; N[i*3+2] = Z*l; }
    }
  }
  if (pr) for (let i = 0; i < pr.ni; i++) idx[c.ni + i] = pr.i[i] + c.nv;
  r = { nv, P: P[0], Q: P[1], N, uv, body, idx, lum: c.l }; PPL.posed.set(key, r); return r;
}

// ---------- looks ----------
// recolour the shirt (texture alpha marks the cloth), then a touch of shade under chins and arms
const PPL_TINT = `vec3 pplTint(vec3 c, float cloth, vec4 t, float mean) { return mix(c, t.rgb*min(dot(c, vec3(.3, .6, .1))/max(mean, .004), 2.4), cloth*t.a); }`;
const PPL_MOVE = `float pplW(float m, float s) { float t = wTime;
    if (m < .5) return .5 + .5*sin(t*(.45 + .5*s) + s*40.);
    if (m < 1.5) return mix(.75, .5 - .5*cos(t*(13. + 6.*s)), smoothstep(-.35, -.1, sin(t*.3 + s*50.)));
    return .5 + .5*sin(t*(5. + 3.*s) + s*40.); }
  vec3 pplMove(float m, float s, float h) { float t = wTime, hop = m > 1.5 && m < 2.5 ? abs(sin(t*(2.5 + 1.5*s) + s*20.))*.5*smoothstep(-.1, .5, sin(t*.4 + s*30.)) : 0.; return vec3(sin(t*(.6 + .3*s) + s*30.)*.010*h, hop, cos(t*(.45 + .3*s) + s*17.)*.007*h); }`;
const PPL_MODE = { idle: 0, cross: 0, hips: 0, film: 0, pocket: 0, radio: 0, sit: 0, sitlean: 0, clap: 1, sitclap: 1, cheer: 2, fist: 2, sitcheer: 3 };
const PPL_NEAR = { vDecl: PPL_MOVE + "attribute vec4 aD, aC, aS; attribute vec2 aU; varying vec2 vU; varying vec4 vC; varying vec2 vS;",
  vMain: "{ float m = floor(aS.y*255. + .5); vU = aU; vC = aC; vS = aS.zw; transformed += aD.xyz*6.*pplW(m, aS.x) + pplMove(m, aS.x, aD.w*16.); }",
  fDecl: "uniform sampler2D uPA; varying vec2 vU; varying vec4 vC; varying vec2 vS;" + PPL_TINT,
  color: "{ vec4 px = texture2D(uPA, vU); if (px.a < .4) discard; diffuseColor.rgb = pplTint(px.rgb, clamp((1. - px.a)*2.5, 0., 1.), vC, vS.y*.5)*(.74 + .26*smoothstep(-.7, .5, normalize(vWN).y)); }" };
const PPL_CARD = { vDecl: PPL_MOVE + "attribute vec4 iP, iA, iC, iT; attribute float iH; varying vec2 vU; varying vec4 vC; varying vec3 vK;",
  // iP feet + size, iA turn mirror seed mode, iC first cell, views, brightness
  vMain: `{ vec2 to = cameraPosition.xz - iP.xz; vec2 f = normalize(to); float a = (atan(to.x, to.y) - iA.x)*iA.y/.78539816, n = iC.y, v = floor(a + .5); v = mod(v, 8.); if (n < 7.5) { if (v > 4.) v -= 8.; v = clamp(v, -2., 2.) + 2.; }
    float c = iC.x + v; vec2 cell = vec2(mod(c, ${PPL.cols}.), floor(c/${PPL.cols}.)); vec2 q = vec2(position.x*iA.y + .5, position.y); vU = (cell + q)/vec2(${PPL.cols}., ${PPL.rows}.);
    vC = iT; vK = vec3(sin(iA.x), cos(iA.x), iC.z); if (iA.y < 0.) vC.a += 2.;
    float h = position.y*${PPL_CELL[1]} - ${PPL_CELL[2]}; vec3 P = iP.xyz + (vec3(f.y, 0., -f.x)*position.x*${PPL_CELL[0]} + vec3(0., h, 0.) + pplMove(iA.w, iA.z, h))*iP.w; transformed = iH > .5 ? vec3(0., -999., 0.) : P; }`,
  fDecl: "uniform sampler2D uCA, uCN; varying vec2 vU; varying vec4 vC; varying vec3 vK; vec3 pplN;" + PPL_TINT,
  color: "{ vec4 px = texture2D(uCA, vU), pn = texture2D(uCN, vU); if (px.a < .5) discard; float ia = 1./px.a; bool mir = vC.a > 1.5; vec4 t = vC; if (mir) t.a -= 2.; px.rgb *= ia; pn *= ia; pplN = normalize(pn.xyz*2. - 1.); if (mir) pplN.x = -pplN.x; pplN = vec3(pplN.x*vK.y + pplN.z*vK.x, pplN.y, pplN.z*vK.y - pplN.x*vK.x); diffuseColor.rgb = pplTint(px.rgb*px.rgb, clamp(pn.a, 0., 1.), t, vK.z)*(.74 + .26*smoothstep(-.7, .5, pplN.y)); }" };
function peopleMat(key, o, card) {
  const m = wMat(key, { color: 0xffffff, roughness: 0.82, metalness: 0, envMapIntensity: 0.9 }, o), old = m.onBeforeCompile;
  m.onBeforeCompile = sh => { Object.assign(sh.uniforms, PPL.u); old(sh); if (card) sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_maps>", "normal = normalize((viewMatrix*vec4(pplN, 0.)).xyz);"); };
  return m;
}

// ---------- pictures for the cards ----------
const PPL_BAKE = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide, uniforms: { uPA: PPL.u.uPA, uCell: { value: 0 } },
  vertexShader: `precision highp float; in vec3 position, aN; in vec2 aU; in float aB, iV; uniform float uCell; out vec2 vU, vQ; out vec3 vN; out float vB;
    void main() { float a = iV*.78539816, s = sin(a), c = cos(a), k = uCell + iV; vU = aU; vN = aN; vB = aB; float x = position.x*c - position.z*s, d = position.x*s + position.z*c;
      vQ = vec2(x/${PPL_CELL[0]} + .5, (position.y + d*.05 + ${PPL_CELL[2]})/${PPL_CELL[1]}); vec2 cell = vec2(mod(k, ${PPL.cols}.), floor(k/${PPL.cols}.)); gl_Position = vec4((cell + vQ)/vec2(${PPL.cols}., ${PPL.rows}.)*2. - 1., -d*.05, 1.); }`,
  fragmentShader: `precision highp float; uniform sampler2D uPA; in vec2 vU, vQ; in vec3 vN; in float vB; layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1;
    void main() { vec4 p = texture(uPA, vU); if (p.a < .4 || vQ.x < .012 || vQ.x > .988 || vQ.y < .006 || vQ.y > .994) discard; o0 = vec4(sqrt(p.rgb), 1.); o1 = vec4(normalize(vN)*.5 + .5, vB*clamp((1. - p.a)*2.5, 0., 1.)); }` });
const pplScene = new THREE.Scene(), pplCam = new THREE.Camera();
function peopleBakeAll() { const p = PPL; p.queue = p.combos ? [...p.combos.values()] : []; p.fresh = true; if (p.cards) p.cards.visible = false; }
function peopleBake(n) {
  const p = PPL, prev = renderer.getRenderTarget(), ac = renderer.autoClear, cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha();
  if (!p.rt) { p.rt = new THREE.WebGLMultipleRenderTargets(p.cols*p.cw, p.rows*p.ch, 2, { depthBuffer: true, stencilBuffer: false }); p.rt.texture.forEach(t => { t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; }); p.u.uCA.value = p.rt.texture[0]; p.u.uCN.value = p.rt.texture[1]; }
  renderer.setRenderTarget(p.rt); renderer.autoClear = false; if (p.fresh) { renderer.setClearColor(0, 0); renderer.clear(); p.fresh = false; }
  while (n-- && p.queue.length) {
    const c = p.queue.shift(), r = peoplePosed(c.ci, c.pose), g = new THREE.InstancedBufferGeometry(), S = (k, a, s, nm) => g.setAttribute(k, new THREE.BufferAttribute(a, s, nm));
    S("position", r.P, 3); S("aN", r.N, 3); S("aU", r.uv, 2, true); S("aB", r.body, 1); g.setIndex(new THREE.BufferAttribute(r.idx, 1)); const v = c.views === 8 ? [0, 1, 2, 3, 4, 5, 6, 7] : [-2, -1, 0, 1, 2]; g.setAttribute("iV", new THREE.InstancedBufferAttribute(new Float32Array(v), 1)); g.instanceCount = v.length;
    PPL_BAKE.uniforms.uCell.value = c.cell - v[0]; PPL_BAKE.uniformsNeedUpdate = true; const m = new THREE.Mesh(g, PPL_BAKE); m.frustumCulled = false; pplScene.add(m);
    if (!p.queue.length) p.rt.texture.forEach(t => t.generateMipmaps = true);
    renderer.render(pplScene, pplCam); pplScene.remove(m); g.dispose();
  }
  if (!p.queue.length) { p.rt.texture.forEach(t => t.generateMipmaps = false); if (p.cards) p.cards.visible = true; }
  renderer.setRenderTarget(prev); renderer.autoClear = ac; renderer.setClearColor(cc, ca);
}

// ---------- casting: who stands where ----------
function flushPeople() {
  const p = PPL; if (p.near) p.near.dispose(); p.cards = p.build = p.blob = p.warm = p.jobs = p.near = null; p.clusters = []; p.combos = new Map(); const jobs = peopleJobs; peopleJobs = []; if (!jobs.length) { p.queue = []; return; }
  let sd = 4242 + trackNo(TRACK)*77; const rn = () => (sd = (sd*16807)%2147483647)/2147483647, pick = l => l[(rn()*l.length) | 0], total = p.cols*p.rows; let used = 0;
  for (const j of jobs) { j.kind = j.pose === "stand" && !j.own ? "marshal" : j.pose; j.sit = j.pose.startsWith("sit"); }
  const near = new Map(), cellOf = (x, z) => ((x/14) | 0) + "," + ((z/14) | 0), first = { marshal: 0, radio: 1 };
  for (const j of [...jobs].sort((a, b) => (first[a.kind] ?? 2) - (first[b.kind] ?? 2))) {
    const nb = []; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const l = near.get(cellOf(j.x + a*14, j.z + b*14)); if (l) nb.push(...l); }
    const who = j.kind === "marshal" ? [0] : j.kind === "radio" ? PPL_WHO.radio : PPL_WHO[TRACK.theme === "snow" ? "snow" : "all"], poses = PPL_POSES[j.kind], sum = poses.reduce((a, b) => a + b[1], 0), views = j.sit ? 5 : 8;
    for (let t = 0; t < 14; t++) {
      let ci = 0, far = -1; for (let q = 0; q < 6; q++) { const k = pick(who); let d = 999; for (const o of nb) if (o.ci === k) d = Math.min(d, Math.hypot(o.x - j.x, o.z - j.z)); if (d > far) { far = d; ci = k; } }     // keep doubles far apart
      let r = rn()*sum, pose = poses[0][0]; for (const [n, w] of poses) if ((r -= w) < 0) { pose = n; break; }
      let c = p.combos.get(ci + pose); if (!c) { if (used%p.cols + views > p.cols) used += p.cols - used%p.cols; if (used + views > total - 8) continue; c = { ci, pose, views, cell: used }; used += views; p.combos.set(ci + pose, c); }
      j.c = c; j.ci = ci; break;
    }
    if (!j.c) { const l = [...p.combos.values()].filter(c => poses.some(q => q[0] === c.pose)); j.c = pick(l.length ? l : [...p.combos.values()]); j.ci = j.c.ci; }
    j.mir = j.ci && j.ci !== 14 && rn() < 0.5 ? -1 : 1; j.seed = rn(); j.mode = PPL_MODE[j.c.pose]; j.tint = j.own && rn() < 0.72 ? 1 : 0; const k = cellOf(j.x, j.z); if (!near.has(k)) near.set(k, []); near.get(k).push(j);
  }
  // cards: one draw call for everybody
  const n = jobs.length, g = new THREE.InstancedBufferGeometry(), L = { iP: new Float32Array(n*4), iA: new Float32Array(n*4), iC: new Float32Array(n*4), iT: new Float32Array(n*4), iH: new Float32Array(n) }, sets = new Map();
  g.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  jobs.forEach((j, i) => { j.i = i; col.set(j.shirt); j.rgb = [col.r, col.g, col.b]; L.iP.set([j.x, j.y, j.z, j.s], i*4); L.iA.set([j.ry, j.mir, j.seed, j.mode], i*4); L.iC.set([j.c.cell, j.c.views, 1, 0], i*4); L.iT.set([...j.rgb, j.tint], i*4);
    const w = j.sit ? 17 : 24, k = (j.sit ? "s" : "g") + ((j.x/w) | 0) + "," + ((j.z/w) | 0); let c = sets.get(k); if (!c) { sets.set(k, c = { list: [], box: new THREE.Box3(), sit: j.sit, mesh: null, shown: false }); p.clusters.push(c); } c.list.push(j); c.box.expandByPoint(_v.set(j.x, j.y + 6, j.z)); });
  for (const c of p.clusters) { c.c = c.box.getCenter(new THREE.Vector3()); c.r = c.box.getSize(_v).length()/2; }
  for (const k in L) g.setAttribute(k, new THREE.InstancedBufferAttribute(L[k], k === "iH" ? 1 : 4)); g.instanceCount = n;
  p.cards = new THREE.Mesh(g, peopleMat("pplcard", PPL_CARD, true)); p.cards.frustumCulled = false; p.cards.visible = false; p.cards.receiveShadow = false; p.cards.material.side = THREE.DoubleSide; world.add(p.cards);
  p.near = peopleMat("pplnear", PPL_NEAR, false); p.jobs = jobs; p.lum = false;
  // one invisible triangle, so the shader for the near bodies is ready before the first one shows up
  const wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(9), 3)); wg.setAttribute("normal", new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); p.warm = new THREE.Mesh(wg, p.near); p.warm.frustumCulled = false; p.warm.receiveShadow = true; p.warmN = 30; world.add(p.warm);
  // soft contact shadows, so feet sit on the ground on every quality level
  const st = jobs.filter(j => !j.sit), sg = new THREE.InstancedBufferGeometry(), a = new Float32Array(st.length*4); st.forEach((j, i) => a.set([j.x, j.y + 0.07, j.z, j.s], i*4)); sg.setAttribute("position", new THREE.Float32BufferAttribute([-1, 0, 1, 1, 0, 1, 1, 0, -1, -1, 0, -1], 3)); sg.setIndex([0, 1, 2, 0, 2, 3]); sg.setAttribute("iP", new THREE.InstancedBufferAttribute(a, 4)); sg.instanceCount = st.length;
  p.blob = new THREE.Mesh(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: "attribute vec4 iP; varying vec2 v; varying float f; void main() { v = position.xz; vec3 p = iP.xyz + position*vec3(2.1, 0., 1.7)*iP.w; f = exp(-distance(p, cameraPosition)*.006); gl_Position = projectionMatrix*viewMatrix*vec4(p, 1.); }", fragmentShader: "varying vec2 v; varying float f; void main() { float r = 1. - min(1., length(v)); gl_FragColor = vec4(0., 0., 0., r*r*" + (Q === 2 ? ".55" : ".8") + "*f); }" }));
  p.blob.frustumCulled = false; p.blob.visible = false; world.add(p.blob);
  peopleBakeAll();
}

// ---------- bodies close to the camera ----------
// fills one merged mesh for a group, a few people per frame, so there is no hitch
function peopleBuild(c, ms) {
  let b = c.b; const p = PPL;
  if (!b) { let nv = 0, ni = 0; for (const j of c.list) { const q = p.bin.chars[j.ci], pr = j.c.pose === "radio" ? p.bin.props[0] : j.c.pose === "film" ? p.bin.props[1] : null; nv += q.nv + (pr ? pr.nv : 0); ni += q.ni + (pr ? pr.ni : 0); } b = c.b = { k: 0, v: 0, i: 0, P: new Float32Array(nv*3), N: new Int8Array(nv*4), D: new Int16Array(nv*4), U: new Uint16Array(nv*2), C: new Uint8Array(nv*4), S: new Uint8Array(nv*4), I: nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni) }; }
  const t0 = performance.now();
  while (b.k < c.list.length && performance.now() - t0 < ms) {
    const j = c.list[b.k++], r = peoplePosed(j.ci, j.c.pose), cs = Math.cos(j.ry), sn = Math.sin(j.ry), m = j.mir, s = j.s, R = j.rgb.map(x => Math.min(255, x*255)), lum = Math.min(255, (r.lum || 0)*510);
    for (let i = 0, v = b.v; i < r.nv; i++, v++) { const a = i*3, x = r.P[a]*m, y = r.P[a+1], z = r.P[a+2], dx = (r.Q[a]*m - x)*s, dz = (r.Q[a+2] - z)*s, nx = r.N[a]*m, nz = r.N[a+2], q = v*4;
      b.P[v*3] = j.x + (cs*x + sn*z)*s; b.P[v*3+1] = j.y + y*s; b.P[v*3+2] = j.z + (cs*z - sn*x)*s; b.N[q] = (cs*nx + sn*nz)*127; b.N[q+1] = r.N[a+1]*127; b.N[q+2] = (cs*nz - sn*nx)*127;
      b.D[q] = (cs*dx + sn*dz)/6*32767; b.D[q+1] = (r.Q[a+1] - y)*s/6*32767; b.D[q+2] = (cs*dz - sn*dx)/6*32767; b.D[q+3] = Math.max(0, Math.min(32767, y*s/16*32767)); b.U[v*2] = r.uv[i*2]; b.U[v*2+1] = r.uv[i*2+1];
      b.C[q] = R[0]; b.C[q+1] = R[1]; b.C[q+2] = R[2]; b.C[q+3] = r.lum && r.body[i] ? j.tint*255 : 0; b.S[q] = j.seed*255; b.S[q+1] = j.mode; b.S[q+3] = lum; }
    for (let i = 0; i < r.idx.length; i += 3) { b.I[b.i++] = r.idx[i] + b.v; b.I[b.i++] = r.idx[i + (m < 0 ? 2 : 1)] + b.v; b.I[b.i++] = r.idx[i + (m < 0 ? 1 : 2)] + b.v; }
    b.v += r.nv;
  }
  if (b.k < c.list.length) return;
  const g = new THREE.BufferGeometry(), S = (n, a, k, nm) => g.setAttribute(n, new THREE.BufferAttribute(a, k, nm)); S("position", b.P, 3); S("normal", b.N, 4, true); S("aD", b.D, 4, true); S("aU", b.U, 2, true); S("aC", b.C, 4, true); S("aS", b.S, 4, true); g.setIndex(new THREE.BufferAttribute(b.I, 1));
  g.boundingSphere = new THREE.Sphere(c.c.clone(), c.r + 10); c.mesh = new THREE.Mesh(g, p.near); c.mesh.castShadow = Q === 2 && !c.sit; c.mesh.receiveShadow = true; c.mesh.visible = false; world.add(c.mesh); c.b = null;
}
function updatePeople() {
  const p = PPL; if (!p.cards || !p.bin) return;
  if (!p.lum) { p.lum = true; const a = p.cards.geometry.attributes.iC; for (const j of p.jobs) { const l = p.bin.chars[j.ci].l; if (l) a.array[j.i*4+2] = l; else p.cards.geometry.attributes.iT.array[j.i*4+3] = 0; } a.needsUpdate = p.cards.geometry.attributes.iT.needsUpdate = true; p.blob.visible = true; }
  if (p.queue.length) peopleBake(LOW ? 3 : 6); else if (p.warmN && !--p.warmN) p.warm.visible = false;
  const zoom = Math.tan(camera.fov*Math.PI/360)/0.6, H = p.cards.geometry.attributes.iH; let want = null, wd = 1e9;
  for (const c of p.clusters) {
    const d = Math.max(0, camera.position.distanceTo(c.c) - c.r)*zoom, R = c.sit ? p.seatRange : p.range, on = !!c.mesh && d < R + (c.shown ? 6 : 0);
    if (on !== c.shown) { c.shown = c.mesh.visible = on; for (const j of c.list) H.array[j.i] = on ? 1 : 0; H.needsUpdate = true; }
    if (!c.mesh && d < R + 14 && d < wd) { wd = d; want = c; }
    if (c.mesh && d > R + 45) { world.remove(c.mesh); c.mesh.geometry.dispose(); c.mesh = null; }
  }
  if (want) peopleBuild(want, LOW ? 2 : 3);
}
