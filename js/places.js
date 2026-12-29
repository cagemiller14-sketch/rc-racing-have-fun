"use strict";
// Places: everything that belongs to one of the newer tracks (Pirate Beach, Night Construction). world.js calls PLACES[theme].props() while the
// kits are open, .barrier() and .fence() for the trackside, and .nature() at the end. Parts go into the shared kits, so a whole place costs few draw calls.

// ---------- lamps: floodlight pools baked into one small texture over the track ----------
let lamps = [];                    // {x, z, r (units), c: [r,g,b] light} added by props()
let litTex = null, placeTick = null, halos = [];
const WT_BLACK = flatTex(0, 0, 0);
function bakeLamps() {
  const n = DG.w*DG.h, a = new Float32Array(n*3), b = new Uint16Array(n*4), H = THREE.DataUtils.toHalfFloat;
  for (const l of lamps) {
    const cx = (l.x/S + DG.pad)/DG.cell, cz = (l.z/S + DG.pad)/DG.cell, R = l.r/S/DG.cell, k = Math.ceil(R*3.2);
    for (let j = Math.max(0, cz - k | 0); j < Math.min(DG.h, cz + k); j++) for (let i = Math.max(0, cx - k | 0); i < Math.min(DG.w, cx + k); i++) {
      const d2 = ((i - cx)**2 + (j - cz)**2)/(R*R), f = Math.pow(1 + d2, -2)*Math.max(0, 1 - d2/10.2), q = (j*DG.w + i)*3; a[q] += l.c[0]*f; a[q+1] += l.c[1]*f; a[q+2] += l.c[2]*f;
    }
  }
  for (let i = 0; i < n; i++) { b[i*4] = H(a[i*3]); b[i*4+1] = H(a[i*3+1]); b[i*4+2] = H(a[i*3+2]); b[i*4+3] = H(1); }
  litTex = new THREE.DataTexture(b, DG.w, DG.h, THREE.RGBAFormat, THREE.HalfFloatType); litTex.minFilter = litTex.magFilter = THREE.LinearFilter; litTex.needsUpdate = true; WU.uLit.value = litTex;
}
function clearPlace() { placeTick = null; halos = []; lamps = []; if (litTex) { litTex.dispose(); litTex = null; } WU.uLit.value = WT_BLACK; }
// called while the kits are still open: closes the extra kits, bakes the lamps, adds the glow around lights
function finishPlace(th) {
  K.cont.mesh(wMat("cont", { vertexColors: true, roughness: 0.6, metalness: 0.15 }, { vDecl: "varying vec2 vB;", vMain: "vB = uv;", fDecl: "varying vec2 vB;", color: `{ float s = sin(vB.x*6.2832), e = smoothstep(-.35, .35, s); float fd = 1. - smoothstep(120., 260., distance(cameraPosition, vWP)); diffuseColor.rgb *= mix(.86, .70 + .34*e, fd*step(.5, abs(vB.x))); float ru = texture2D(uN, abs(vWN.y) > .7 ? vWP.xz*.045 : vec2(vWP.x + vWP.z, vWP.y*.35)*.07).r; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.16, .075, .035), smoothstep(.66, .80, ru)*.7); }` + GRIME }));
  K.blink.mesh(wMat("blink", { vertexColors: true }, { basic: true, vDecl: "attribute float aW; varying float vBl;", vMain: "vBl = aW;", fDecl: "varying float vBl;", color: "diffuseColor.rgb *= .06 + 1.3*smoothstep(.0, .06, fract(wTime*.8 + vBl))*smoothstep(.42, .30, fract(wTime*.8 + vBl));" }), false);
  if (th.lamps) bakeLamps();
  if (halos.length) {      // one draw call for the soft glow around every lamp
    const tex = canvasTex(64, 64, g => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, "rgba(255,255,255,1)"); q.addColorStop(.12, "rgba(255,255,255,.5)"); q.addColorStop(.4, "rgba(255,255,255,.12)"); q.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0], 3)); g.setIndex([0,1,2,0,2,3]);
    g.setAttribute("aH", new THREE.InstancedBufferAttribute(new Float32Array(halos.flatMap(h => [h[0], h[1], h[2], h[3]])), 4)); g.setAttribute("aHC", new THREE.InstancedBufferAttribute(new Float32Array(halos.flatMap(h => h[4])), 3)); g.instanceCount = halos.length;
    const m = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); m.customProgramCacheKey = () => "halo";
    m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aH; attribute vec3 aHC; varying vec3 vHC;").replace("#include <project_vertex>", "vec4 mvPosition = viewMatrix*vec4(aH.xyz, 1.); mvPosition.xy += position.xy*aH.w; mvPosition.z += 1.5; gl_Position = projectionMatrix*mvPosition; vHC = aHC*smoothstep(3., 14., -mvPosition.z);");
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vHC;").replace("#include <color_fragment>", "diffuseColor.rgb *= vHC;"); };
    const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 4; world.add(o);
  }
}
function tickPlace(dt) { if (placeTick) placeTick(dt); }
const lampHere = (x, y, z, size, c) => { const p = new THREE.Vector3(x, y, z).applyMatrix4(frameM); halos.push([p.x, p.y, p.z, size, c]); return p; };
// a frame that can lean: like at(), plus tilt
function atTilt(x, y, z, ry, rx, rz) { frameM = mtx(x, y, z, ry, rx, rz).clone(); }

// nature(): natRnd is set again before the rocks, so they are the same at every graphics level (the number of bushes is not)

// ---------- small shared props ----------
const tubeGeo = (r0, r1, L, n) => { const g = new THREE.LatheGeometry([[r0, 0], [r1, 0], [r1, L], [r0, L], [r0, 0]].flatMap(([a, b], i, l) => i ? [new THREE.Vector2(l[i-1][0], l[i-1][1]), new THREE.Vector2(a, b)] : []), n); g.computeVertexNormals(); return g; };
function crate(x, y, z, s, ry, c = 0xb08a58) { const F = frameM; frameM = F.clone().multiply(mtx(x, y, z, ry)); box(K.wood, s, s, s, 0, s/2, 0, c); const t = s*0.12; for (const q of [-1, 1]) { for (const u of [t/2, s - t/2]) plank(K.wood, s + 0.1, t, 0.12, 0, u, q*(s/2 + 0.04), 0x8a6840); plank(K.wood, t, s, 0.12, -s/2 + t/2, s/2, q*(s/2 + 0.05), 0x8a6840); plank(K.wood, t, s, 0.12, s/2 - t/2, s/2, q*(s/2 + 0.05), 0x8a6840); plank(K.wood, s*1.25, t*0.8, 0.1, 0, s/2, q*(s/2 + 0.03), 0x7a5a36, 0, 0, 0.78); } frameM = F; }
const barrelGeo = () => new THREE.LatheGeometry([[0, 0], [0.76, 0], [0.92, 0.45], [1, 1.1], [0.92, 1.75], [0.76, 2.2], [0, 2.2]].map(p => new THREE.Vector2(...p)), LOW ? 9 : 14);
function barrel(x, y, z, s, lie = 0, ry = 0, c = 0x8a6038) { const m = mtx(x, y, z, ry, 0, lie ? Math.PI/2 : 0, s, s, s); K.wood.add(barrelGeo(), m, c); for (const h of [0.35, 0.8, 1.4, 1.85]) K.metal.add(new THREE.CylinderGeometry(1.0 - Math.abs(h - 1.1)*0.13, 1.0 - Math.abs(h - 1.1)*0.13, 0.13, LOW ? 9 : 14, 1, true), m.clone().multiply(mtx(0, h, 0)), 0x4b4038); }
function container(x, y, z, ry, c, L = 38) {      // shipping container, doors at one end
  const F = frameM; frameM = F.clone().multiply(mtx(x, y, z, ry)); const W = 15, H = 15.5, ribs = { uv: [1, 0, 1 + Math.round(L/1.5), 1] };
  K.cont.add(unitBox, mtx(0, H/2, 0, 0, 0, 0, L - 0.7, H - 0.7, W - 0.5), c, ribs); const d = new THREE.Color(c).multiplyScalar(0.72).getHex();
  for (const a of [-1, 1]) { for (const b of [-1, 1]) { box(K.cont, 0.9, H, 0.9, a*(L/2 - 0.45), H/2, b*(W/2 - 0.45), d); box(K.cont, L, 0.8, 0.8, 0, a > 0 ? H - 0.4 : 0.4, b*(W/2 - 0.4), d); } for (const q of [0.45, H - 0.45]) box(K.cont, 0.8, 0.9, W, a*(L/2 - 0.4), q, 0, d); }
  if (!LOW) for (const b of [-5, -1.8, 1.8, 5]) beam(K.metal, [L/2 + 0.12, 0.8, b], [L/2 + 0.12, H - 0.8, b], 0.16, 0xc3c7cb, 4);
  frameM = F;
}

// ---------- water ----------
const WAVE_GLSL = `vec3 wWave(vec2 p, float t) { vec2 a = texture2D(uN, p*.021 + vec2(t*.010, t*.006)).rg, b = texture2D(uN, p*.057 - vec2(t*.013, -t*.019)).gb, c = texture2D(uN, p*.16 + vec2(-t*.03, t*.041)).rg; return vec3((a - .5)*.9 + (b - .5)*.8 + (c - .5)*.55, a.r*.5 + b.g*.5); }`;
// o: {y, shore: (x,y) -> units offshore, deep, shallow (colours), fine: [z0, z1] band with small cells}
function buildWater(o) {
  const w = WORLD.w*S, k = [2, 1.25, 1][Q], line = (a, b, st, far) => { const v = []; for (let x = a; x < b; x += st) v.push(x); v.push(b); let d = st, x = a; while (x > -far) { d *= 1.16; x -= d; v.unshift(x); } d = st; x = b; while (x < w + far) { d *= 1.16; x += d; v.push(x); } return v; };
  const X = line(-70, w + 70, 7*k, 1250), Z = line(o.fine[0], o.fine[1], 3*k, 1250), nx = X.length, pos = [], dep = [], idx = [];
  for (const z of Z) for (const x of X) { pos.push(x, o.y, z); dep.push(o.y - terrainH(x/S, z/S), o.shore(x/S, z/S)); }
  for (let j = 1; j < Z.length; j++) for (let i = 1; i < nx; i++) { const a = (j-1)*nx + i - 1; if (Math.max(dep[a*2], dep[a*2+2], dep[(a+nx)*2], dep[(a+nx)*2+2]) < -0.35) continue; idx.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(new Float32Array(pos.length).map((_, i) => i%3 === 1 ? 1 : 0), 3)); g.setAttribute("aDp", new THREE.Float32BufferAttribute(dep, 2)); g.setIndex(idx);
  const cv3 = c => { const q = new THREE.Color(c); return `vec3(${q.r.toFixed(4)}, ${q.g.toFixed(4)}, ${q.b.toFixed(4)})`; };
  const m = new THREE.Mesh(g, wMat("water", { color: 0xffffff, roughness: 0.09, metalness: 0, transparent: true, envMapIntensity: 1.0 }, { vDecl: "attribute vec2 aDp; varying vec2 vDp;", vMain: "vDp = aDp;", noNormal: true,
    fDecl: `varying vec2 vDp; vec3 wv; float fo; ${WAVE_GLSL}`,
    color: `vec2 p = vWP.xz; float cd = distance(cameraPosition, vWP); wv = wWave(p, wTime); vec4 nz = texture2D(uN, p*.05 + wTime*.004), ny = texture2D(uN, p*.23 - wTime*.012);
      float d = vDp.x, off = vDp.y + (nz.g - .5)*3.; vec3 c = mix(${cv3(o.shallow)}, ${cv3(o.deep)}, smoothstep(.2, 7.5, d + (nz.r - .5)*1.5)); c *= .85 + .5*(wv.z - .35);
      // surf: the edge breathes in and out, and lines of white water roll towards the sand
      float sw = sin(wTime*.62 + nz.b*5.)*.13, edge = d + sw - .16; fo = smoothstep(.26, .02, abs(edge))*(.55 + .6*ny.r);
      float br = fract(off/17. + wTime*.075), fade = smoothstep(1., 5., off)*smoothstep(52., 24., off); fo = max(fo, smoothstep(.16, .02, br)*smoothstep(.0, .015, br)*fade*smoothstep(.40, .56, nz.r*.55 + ny.g*.45 + .06));
      fo = max(fo, smoothstep(.16, .5, br)*0. + smoothstep(.60, .72, ny.r*.6 + nz.g*.4)*fade*smoothstep(.5, .08, br)*.7);
      fo = clamp(fo, 0., 1.)*${(o.foam ?? 1).toFixed(2)}; c = mix(c, vec3(.90, .93, .92), fo);
      #ifdef LOWQ
        { vec3 v = normalize(cameraPosition - vWP); float fr = pow(1. - clamp(dot(v, normalize(vec3(wv.x*.12, 1., wv.y*.12))), 0., 1.), 4.); c = mix(c, texture2D(uHz, vec2(atan(-v.z, -v.x)/6.2831853 + .5, .5)).rgb*.8, fr*.7); }
      #endif
      diffuseColor.rgb = c; diffuseColor.a = clamp(smoothstep(-.02, .30, edge + .12)*mix(.55, .97, smoothstep(.2, 2.2, d)) + fo, 0., 1.);`,
    rough: "roughnessFactor = mix(mix(.07, .20, smoothstep(40., 400., cd)), .8, fo);",
    normal: "{ float k = mix(.26, .08, smoothstep(20., 260., cd)); normal = normalize((viewMatrix*vec4(normalize(vec3(wv.x*k, 1., wv.y*k)), 0.)).xyz); }" }));
  m.renderOrder = 2; m.receiveShadow = false; world.add(m); return m;
}
// a flock circling over the water: one draw call, wings flap in the shader
function buildGulls(n, cx, cz, R, y0) {
  const pos = [], ix = [], quad = (...p) => { const b = pos.length/3; p.forEach(v => pos.push(...v)); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); };
  const T4 = [[1.1, 0.02, 0], [0, 0.16, 0.17], [-0.95, 0.03, 0], [0, 0.16, -0.17]], B4 = [0, -0.17, 0]; for (let k = 0; k < 4; k++) { const a = T4[k], b = T4[(k + 1)%4], q = pos.length/3; pos.push(...a, ...b, ...B4); ix.push(q, q + 1, q + 2); } quad(...T4);
  for (const s of [-1, 1]) { quad([0.32, 0.08, s*0.12], [-0.28, 0.08, s*0.12], [-0.12, 0.08, s*1.25], [0.30, 0.08, s*1.25]); quad([0.30, 0.08, s*1.25], [-0.12, 0.08, s*1.25], [-0.42, 0.08, s*2.5], [-0.32, 0.08, s*2.5]); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals();
  const m = inst(g, wMat("gull", { color: 0xffffff, side: THREE.DoubleSide }, { cheap: true, vMain: "{ float w = abs(position.z), ph = instanceMatrix[3].x*.02 + instanceMatrix[0].x*2. + wTime*6.5, gl = smoothstep(-.2, .5, sin(wTime*.7 + instanceMatrix[1].y*40.)); transformed.y += w*(.26 + .34*sin(ph)*gl) - step(1.3, w)*(w - 1.25)*.35; }", vDecl: "varying float vW;", fDecl: "varying float vW;", color: "", emissive: "totalEmissiveRadiance += vec3(.22, .24, .26);" }), n, false);
  m.frustumCulled = false; const B = Array.from({ length: n }, (_, k) => ({ a: rand()*6.28, r: R*(0.4 + rand()*0.9), y: y0 + rand()*16, v: (0.10 + rand()*0.08)*(k%5 ? 1 : -1), x: cx + (rand() - 0.5)*R*1.6, z: cz + (rand() - 0.5)*R*0.7, s: 0.85 + rand()*0.35 }));
  return dt => { B.forEach((b, i) => { b.a += dt*b.v; const d = Math.sign(b.v); dummy.position.set(b.x + Math.cos(b.a)*b.r, b.y + Math.sin(b.a*2.3)*2.5, b.z + Math.sin(b.a)*b.r*0.6); dummy.rotation.set(0, 0, 0); dummy.rotation.order = "YXZ"; dummy.rotation.y = -Math.atan2(Math.cos(b.a)*0.6*d, -Math.sin(b.a)*d); dummy.rotation.x = 0.32*d; dummy.scale.setScalar(b.s); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); }); dummy.rotation.set(0, 0, 0); dummy.rotation.order = "XYZ"; m.instanceMatrix.needsUpdate = true; };
}

// ---------- Pirate Beach ----------
function shipwreck(x, z, ry) {
  const y = gy(x, z), L = 66, B = 10.5, ns = LOW ? 14 : 26, nr = LOW ? 6 : 10; atTilt(x, y - 4.2, z, ry, 0.20, 0.07);
  // hull section: u 0 = stern, 1 = bow; v 0 = keel, 1 = rail
  const half = u => B*Math.pow(Math.min(1, (u*1.5 + 0.52)), 0.8)*Math.pow(Math.max(0, 1 - Math.pow(u, 3.4)), 0.72), sheer = u => 13 + 9*Math.pow(Math.abs(u - 0.42)*1.7, 2.2), P = (u, v, s) => [(u - 0.5)*L + (u > 0.8 ? (u - 0.8)*16*v : 0), Math.pow(v, 1.35)*sheer(u), s*half(u)*Math.pow(Math.sin(Math.min(1, v*1.12)*Math.PI/2), 0.62)*(1 - 0.10*Math.max(0, v - 0.7)/0.3)];
  const cols = [0x6f5138, 0x7d5d40, 0x64482f, 0x86674a, 0x5a412b], gone = (u, v, s) => { const h = vnoise(u*9 + (s > 0 ? 3 : 40), v*3.2 + 7); return s > 0 ? h > 0.60 && v > 0.28 && u > 0.14 : h > 0.68 && v > 0.45; };
  for (const s of [-1, 1]) for (let r = 0; r < nr; r++) {
    const v0 = r/nr, v1 = (r + 1.12)/nr, pos = [], uv = [], ix = []; let run = 0;
    for (let i = 0; i < ns; i++) { const u0 = i/ns, u1 = (i + 1)/ns; if (gone(u0, v0, s)) continue; const jag = 0, a = P(u0, v0, s*1.012), b = P(u1 - jag, v0, s*1.012), c = P(u1 - jag, Math.min(1.02, v1), s), d = P(u0, Math.min(1.02, v1), s), q = pos.length/3; pos.push(...a, ...b, ...c, ...d); uv.push(u0*5, r*0.2, u1*5, r*0.2, u1*5, r*0.2 + 0.2, u0*5, r*0.2 + 0.2); s > 0 ? ix.push(q, q + 1, q + 2, q, q + 2, q + 3) : ix.push(q, q + 2, q + 1, q, q + 3, q + 2); run++; }
    if (!run) continue; const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); K.wood.add(g, null, r === nr - 1 ? 0xa8362a : r === nr - 2 ? 0xd9b45a : cols[(r*3 + (s > 0 ? 1 : 0))%5]);
  }
  for (let i = 1; i < 15; i++) { const u = i/15; for (const s of [-1, 1]) for (let k = 0; k < 5; k++) beam(K.wood, P(u, k/5, s*0.955), P(u, (k + 1)/5 + (k === 4 && i%3 === 0 ? 0.09 : 0), s*0.955), 0.42, 0x4b3625, 5); beam(K.wood, P(u, 0.62, -0.95), P(u, 0.62, 0.95), 0.34, 0x4b3625, 4); }
  beam(K.wood, [-L/2 - 1, 0, 0], [L/2, 0, 0], 0.8, 0x4b3625, 6);
  for (let k = 0; k < 17; k++) { const u = 0.03 + k*0.028; if (k > 11 && k%3) continue; const p = P(u, 0.66, 0.93); plank(K.wood, L*0.027, 0.3, p[2]*2, p[0], p[1] + 0.2, 0, k%2 ? 0x9a7a55 : 0x876846); }      // what is left of the deck
  { const w = half(0.02)*2 - 1; const sy = sheer(0.02); plank(K.wood, 0.6, sy*0.86, w, -L/2, sy*0.62, 0, 0x7a4a2c); for (const q of [-1, 0, 1]) { box(K.matte, 0.3, 3.2, 3.0, -L/2 - 0.35, sy*0.72, q*4.6, 0x181410); for (const e of [-1.75, 1.75]) plank(K.wood, 0.5, 3.8, 0.45, -L/2 - 0.5, sy*0.72, q*4.6 + e, 0xd9b45a); plank(K.wood, 0.5, 0.45, 4, -L/2 - 0.5, sy*0.72 + 1.8, q*4.6, 0xd9b45a); plank(K.wood, 0.45, 0.25, 3, -L/2 - 0.5, sy*0.72, q*4.6, 0xd9b45a); }
    for (const s of [-1, 1]) { for (let k = 0; k < 7; k++) { const a = P(0.02 + k*0.045, 1, s*0.97); beam(K.wood, a, [a[0], a[1] + 2.6, a[2]], 0.17, 0xd9b45a, 4); } const a = P(0.02, 1, s*0.97), b = P(0.29, 1, s*0.97); beam(K.wood, [a[0], a[1] + 2.6, a[2]], [b[0], b[1] + 2.6, b[2]], 0.24, 0x6f4a2a, 4); } }
  // masts: one stands, one snapped off and lies over the side
  const mast = (u, H, lean) => { const b = P(u, 0.3, 0), t = [b[0] + lean[0], b[1] + H, lean[1]]; beam(K.wood, b, t, 0.85, 0x8a6a48, 8, 0.45); return [b, t]; }, lerp3 = (a, b, f) => a.map((v, i) => v + (b[i] - v)*f);
  const [b1, t1] = mast(0.44, 58, [-7, 2]), ya = lerp3(b1, t1, 0.74), yb = lerp3(b1, t1, 0.36);
  beam(K.wood, [ya[0] + 0.6, ya[1] + 0.6, -13], [ya[0] + 0.6, ya[1] - 1.4, 13], 0.34, 0x7a5a3a, 6); beam(K.wood, [yb[0] + 0.6, yb[1] - 1, -15.5], [yb[0] + 0.6, yb[1] + 1.6, 15.5], 0.36, 0x7a5a3a, 6);
  { const n = LOW ? 6 : 14, g = new THREE.PlaneGeometry(1, 1, n, n), Q3 = g.attributes.position, ixn = []; for (let i = 0; i < Q3.count; i++) { const a = Q3.getX(i) + 0.5, b = Q3.getY(i) + 0.5, zz = -12 + a*24 + (b - 0.5)*-0.6, yy = (yb[1] + (a - 0.5)*2.6) + b*(ya[1] - yb[1] - (a - 0.5)*4), xx = yb[0] + (ya[0] - yb[0])*b + Math.sin(b*Math.PI)*Math.sin(a*Math.PI)*4.6 + 0.6; Q3.setXYZ(i, xx, yy, zz); }
    const I = g.index.array; for (let q = 0; q < I.length; q += 3) { const c = I[q], u = (c%(n + 1))/n, v = Math.floor(c/(n + 1))/n; if (vnoise(u*5 + 9, v*5 + 3) + (v > 0.6 ? (v - 0.6)*0.9 : 0) > 0.74) continue; ixn.push(I[q], I[q+1], I[q+2]); } g.setIndex(ixn); g.computeVertexNormals(); K.cloth.add(g, null, 0xe6d9bc, { uv: SG.spare, wave: (px, py) => Math.max(0, (ya[1] - py)/20)*0.35 }); }
  { const c = lerp3(b1, t1, 0.86); K.wood.add(new THREE.CylinderGeometry(2.5, 1.8, 2.6, 10, 1, true), mtx(c[0], c[1], c[2]), 0x7a5a3a); K.wood.add(new THREE.CylinderGeometry(1.9, 1.9, 0.3, 10), mtx(c[0], c[1] - 1.2, c[2]), 0x6f5138);
    const g = new THREE.PlaneGeometry(10, 6.6, 10, 3); K.cloth.add(g, mtx(t1[0] - 5.2, t1[1] - 2.6, t1[2], 0), 0xffffff, { uv: SG.skull, wave: px => (5 - px)*0.20 }); }
  for (const s of [-1, 1]) for (const u of [0.32, 0.40, 0.48]) beam(K.matte, P(u, 1, s*0.98), lerp3(b1, t1, 0.84), 0.09, 0xb79c6c, 3);
  { const b = P(0.72, 0.3, 0); beam(K.wood, b, [b[0] + 1, b[1] + 15, 1.5], 0.8, 0x8a6a48, 8, 0.7); for (let k = 0; k < 4; k++) K.wood.add(new THREE.ConeGeometry(0.22, 2.6, 4), mtx(b[0] + 1 + Math.cos(k*1.7)*0.4, b[1] + 15.8, 1.5 + Math.sin(k*1.7)*0.4, 0, Math.sin(k)*0.2, Math.cos(k*2)*0.2), 0xc7a877); beam(K.wood, [b[0] + 4, b[1] + 12.5, 5], [b[0] - 12, 4.4, 27], 0.62, 0x8a6a48, 8, 0.4); }
  beam(K.wood, P(0.99, 0.9, 0), [L/2 + 19, sheer(1) + 6, 0], 0.62, 0x7a5a3a, 7, 0.3);
  for (const u of [0.36, 0.5]) { const p = P(u, 0.78, -0.96); K.metal.add(new THREE.CylinderGeometry(0.62, 0.85, 5.4, 10), mtx(p[0], p[1], p[2] - 1.4, 0, Math.PI/2), 0x33363a); }
  const c = Math.cos(ry), s = Math.sin(ry); for (const [k, r] of [[-28, 92], [-14, 108], [0, 112], [14, 104], [27, 80]]) claim((x + c*k)/S, (z - s*k)/S, r, r - 6);
}
function treasure(x, z, ry) {
  at(x, gy(x, z) + 0.1, z, ry); claim(x/S, z/S, 42, 30); box(K.wood, 5.2, 2.6, 3.2, 0, 1.3, 0, 0x7a4a26); for (const a of [-2.2, 0, 2.2]) { box(K.metal, 0.45, 2.7, 3.4, a, 1.35, 0, 0xd9a83a); K.metal.add(new THREE.CylinderGeometry(1.72, 1.72, 0.45, 12, 1, false, 0, Math.PI), mtx(a, 3.5, -2.2, 0, 0.9, Math.PI/2), 0xd9a83a); }
  K.wood.add(new THREE.CylinderGeometry(1.62, 1.62, 5.1, 12, 1, false, 0, Math.PI), mtx(0, 3.5, -2.2, 0, 0.9, Math.PI/2), 0x8a5a30);
  for (let k = 0; k < (LOW ? 14 : 46); k++) { const inn = k < 30, a = rand()*6.28, r = inn ? 0 : 2.4 + rand()*2.4; K.glow.add(new THREE.CylinderGeometry(0.32, 0.32, 0.09, 8), mtx(inn ? (rand() - 0.5)*4.4 : Math.cos(a)*r, inn ? 2.6 + rand()*0.5 : 0.12, inn ? (rand() - 0.5)*2.4 : 1 + Math.abs(Math.sin(a))*r, rand()*3, (rand() - 0.5)*(inn ? 1.6 : 0.3), (rand() - 0.5)*(inn ? 1.6 : 0.3)), [0xffc62e, 0xf2a81c, 0xffdc6a][k%3], { gain: 0.95 }); }
}
function rowboat(x, y, z, ry, tilt, c) { atTilt(x, y, z, ry, tilt, 0.04); const L = 15, n = 10, pos = [], ix = [], uv = []; for (let i = 0; i <= n; i++) { const u = i/n, w = 2.7*Math.pow(Math.sin(Math.PI*(0.12 + u*0.88)), 0.7), h = 2.6 + Math.pow(Math.abs(u - 0.4), 2)*4; for (const [a, b] of [[-1, 1], [-0.8, 0.35], [0, 0], [0.8, 0.35], [1, 1]]) { pos.push((u - 0.5)*L, b*h, a*w); uv.push(u*2, b); } if (i) for (let k = 0; k < 4; k++) { const q = (i - 1)*5 + k; ix.push(q, q + 5, q + 1, q + 1, q + 5, q + 6); } } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); K.wood.add(g, null, c); for (const a of [-3, 0.5, 3.6]) plank(K.wood, 1.2, 0.25, 4.6, a, 1.8, 0, 0xb08a58); for (const s of [-1, 1]) beam(K.wood, [-3, 2.8, s*1.4], [4.5, 3.0, s*3.4], 0.12, 0xd9bd8a, 5); }
function lighthouse(x, z) {
  const y = gy(x, z) - 1; at(x, y, z); const H = 58, n = LOW ? 12 : 24, r = v => 7.2 - 3.0*v; for (let k = 0; k < 6; k++) K.matte.add(new THREE.CylinderGeometry(r((k + 1)/6), r(k/6), H/6, n, 1, true), mtx(0, H*(k + 0.5)/6, 0), k%2 ? 0xc8341f : 0xf1ece0);
  K.matte.add(new THREE.CylinderGeometry(5.8, 5.2, 1, n), mtx(0, H + 0.4, 0), 0x2b2e34); K.glow.add(new THREE.CylinderGeometry(2.3, 2.3, 4.6, 12), mtx(0, H + 3.4, 0), 0xfff0c0, { gain: 2.2 }); for (let k = 0; k < 8; k++) { const a = k/8*6.283; beam(K.metal, [Math.cos(a)*3.1, H + 0.8, Math.sin(a)*3.1], [Math.cos(a)*3.1, H + 6, Math.sin(a)*3.1], 0.14, 0x2b2e34, 4); beam(K.metal, [Math.cos(a)*5.4, H + 0.8, Math.sin(a)*5.4], [Math.cos(a)*5.4, H + 3, Math.sin(a)*5.4], 0.1, 0xd4d8dc, 3); } K.matte.add(new THREE.ConeGeometry(4.1, 3.6, n), mtx(0, H + 7.8, 0), 0xc8341f); box(K.wood, 0.4, 6, 3.4, -7.2, 3.4, 0, 0x6f4a2a);
  box(K.matte, 20, 9, 13, 14, 4.5, 6, 0xf1ece0); const s = new THREE.CylinderGeometry(0.01, 8.6, 6, 4, 1, true, Math.PI/4); K.matte.add(s, mtx(14, 12, 6, 0, 0, 0, 1.85, 1, 1.22), 0xb8402a);
}
function thatchHut(x, z, ry, W, open) {
  at(x, gy(x, z), z, ry); const H = 11; for (const a of [-1, 1]) for (const b of [-1, 1]) beam(K.wood, [a*W/2, -0.5, b*W*0.36], [a*W/2*0.97, H, b*W*0.35], 0.42, 0x9a7a50, 7);
  for (let l = 0; l < 3; l++) { const g = new THREE.ConeGeometry(W*(0.86 - l*0.20), 5.2 - l*0.4, LOW ? 12 : 28, 1, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, p.getY(i) - hash2(i, l)*0.9); g.computeVertexNormals(); K.wood.add(g, mtx(0, H + 1.4 + l*2.7, 0, l*0.3, 0, 0, 1, 1, 0.78), [0xb89250, 0xc9a462, 0xd8b674][l]); }
  if (open) { plank(K.wood, W*0.9, 0.5, 2.6, 0, 5.2, W*0.33, 0xb08a58); for (let k = 0; k < 9; k++) plank(K.wood, W*0.098, 5, 0.3, (k - 4)*W*0.1, 2.5, W*0.33 + 1, k%2 ? 0x2f8f9a : 0xe8dcc0); for (let k = 0; k < 3; k++) K.matte.add(new THREE.SphereGeometry(0.55, 8, 6), mtx(-3 + k*1.3, 6, W*0.33), [0x7a5530, 0xe0a02a, 0x7a5530][k]); sign("skull", 3.2, 3.2, 0, H - 1.6, W*0.38); }
}
// boulders that hide where a stone arch meets the sand
function archFeet(i) { const R = (TW*S/2 + 16)/S; for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const p = edge(T[i], s*(R + (k === 1 ? 26 : -4)), 0), a = T[i].a, o = (k - 1)*52, x = (p[0] + Math.cos(a)*o)*S, z = (p[2] + Math.sin(a)*o)*S; rockColumn(x, z, 3.6 + rand()*1.8, 5.5 + rand()*3.5, i + k*7 + s, 0.9); } }
// ---------- Night Construction ----------
const WARM = [1.0, 0.80, 0.52], COOL = [0.80, 0.92, 1.0], SODIUM = [1.0, 0.58, 0.22];
const lit = (c, k) => c.map(v => v*k);
function lightTower(x, z, tx, tz, H = 27, warm = true) {       // trailer with a mast and six flood lamps, aimed at (tx, tz)
  const ry = Math.atan2(tx - x, tz - z), y = gy(x, z), c = warm ? WARM : COOL; at(x, y, z, ry); box(K.matte, 4.4, 2.6, 6.4, 0, 2.2, -1, 0xf2b41a); box(K.matte, 4.5, 0.5, 6.5, 0, 1.0, -1, 0x23262c); for (const s of [-1, 1]) { K.matte.add(new THREE.CylinderGeometry(1.05, 1.05, 0.7, 12), mtx(s*2.4, 1.05, -1.4, 0, 0, Math.PI/2), 0x1a1b1e); for (const q of [-1, 1]) beam(K.metal, [s*2, 1, q*2.6 - 1], [s*4.4, 0.1, q*3.4 - 1], 0.16, 0x9aa1a6, 4); }
  truss(K.metal, [0, 3, 0], [0, H, 0], 1.0, 0.13, 0xc3c8cd, 2.4); beam(K.metal, [-4.4, H, 0.2], [4.4, H, 0.2], 0.2, 0xc3c8cd, 6);
  for (let k = 0; k < 6; k++) { const a = (k%3 - 1)*3.1, b = H + (k < 3 ? 1.1 : -1.1); box(K.matte, 2.7, 1.8, 0.7, a, b, 0.6, 0x23262c, 0, 0.45); K.glow.add(planeGeo, mtx(a, b - 0.12, 1.02, 0, 0.45, 0, 2.3, 1.4, 1), warm ? 0xffe2b0 : 0xe4f0ff, { gain: 6 }); }
  lampHere(0, H, 1.2, 15, lit(c, 0.85)); lamps.push({ x: tx, z: tz, r: 21, c: lit(c, 2.0) }, { x: (x + tx)/2, z: (z + tz)/2, r: 13, c: lit(c, 0.8) });
}
function towerCrane(x, z, H, ry, c = 0xf2a81a) {
  const y = gy(x, z); at(x, y, z, ry); claim(x/S, z/S, 80, 62); box(K.matte, 13, 3, 13, 0, 1.2, 0, 0x8d8880); truss(K.metal, [0, 2, 0], [0, H, 0], 3.6, 0.34, c, 4.2);
  box(K.matte, 5.2, 2, 5.2, 0, H + 1, 0, 0x3a3d42); box(K.glass, 4, 5, 4, 3.8, H + 3.4, 2.6, 0x9fc6d8); box(K.matte, 4.3, 0.5, 4.3, 3.8, H + 6.1, 2.6, c); K.glow.add(unitBox, mtx(3.8, H + 5.6, 2.6, 0, 0, 0, 2.4, 0.2, 2.4), 0xffe2b0, { gain: 2.4 });
  truss(K.metal, [0, H + 4, 0], [82, H + 4, 0], 2.6, 0.24, c, 4.4); truss(K.metal, [0, H + 4, 0], [-26, H + 4, 0], 2.6, 0.24, c, 4.4); truss(K.metal, [0, H + 2, 0], [0, H + 19, 0], 2.4, 0.26, c, 4); for (const s of [52, 80, -24]) beam(K.metal, [0, H + 19, 0], [s, H + 5.2, 0], 0.14, 0x9aa1a6, 4);
  for (let k = 0; k < 3; k++) box(K.matte, 3, 7, 4.4, -24 + k*3.3, H + 1.4, 0, 0x77736c);
  const hx = 48; for (const s of [-0.5, 0.5]) beam(K.metal, [hx + s, H + 3, 0], [hx + s, H - 24, 0], 0.07, 0x23262c, 3); box(K.metal, 2, 2.6, 1.4, hx, H - 25, 0, c); beam(K.metal, [hx, H - 26, 0], [hx - 6, H - 33, 0], 0.08, 0x23262c, 3); beam(K.metal, [hx, H - 26, 0], [hx + 6, H - 33, 0], 0.08, 0x23262c, 3); for (let k = 0; k < 5; k++) beam(K.metal, [hx - 9, H - 33.4 + (k > 2 ? 0.8 : 0), (k%3 - 1)*1.0], [hx + 9, H - 33.4 + (k > 2 ? 0.8 : 0), (k%3 - 1)*1.0], 0.42, 0xa35a34, 6, 0.42, false);
  for (const [a, b] of [[81, H + 6], [0, H + 20], [-25, H + 7]]) { K.blink.add(new THREE.SphereGeometry(0.7, 8, 6), mtx(a, b, 0), 0xff2a18, { gain: 5, wave: () => 0.1 }); }
  for (let k = 1; k < 8; k++) { K.glow.add(new THREE.SphereGeometry(0.34, 6, 5), mtx(k*10.4, H + 2.2, 0), 0xffe2b0, { gain: 4 }); if (k%2) lampHere(k*10.4, H + 2.2, 0, 4.5, lit(WARM, 0.5)); }
}
function halfBuilt(x, z, ry, nx, nz, floors, seed) {      // bare concrete floors on columns, steel sticking out of the top, one side in scaffolding
  const y = gy(x, z) - 0.4, B = 14, FH = 13.5, W = nx*B, D = nz*B, cc = [0x9d9890, 0x8f8a82, 0xa8a39a]; at(x, y, z, ry);
  for (let f = 0; f <= floors; f++) { const cut = f === floors ? 0.6 : 1, w = W*cut + 3; box(K.matte, w, 1.2, D + 3, -(W + 3 - w)/2, f*FH, 0, cc[(f + seed)%3]); if (f && f <= floors) { for (const s of [-1, 1]) { beam(K.metal, [-W/2 - 1.3, f*FH + 3.8, s*(D/2 + 1.3)], [-W/2 - 1.3 + w - 0.4, f*FH + 3.8, s*(D/2 + 1.3)], 0.13, 0xf2b41a, 4); beam(K.metal, [-W/2 - 1.3, f*FH + 2.2, s*(D/2 + 1.3)], [-W/2 - 1.3 + w - 0.4, f*FH + 2.2, s*(D/2 + 1.3)], 0.1, 0xf2b41a, 4); } }
    if (f < floors) { K.glow.add(unitBox, mtx(0, (f + 1)*FH - 0.9, D/2 - 2, 0, 0, 0, 5, 0.25, 0.5), f%2 ? 0xffe2b0 : 0xe4f0ff, { gain: 4 }); lampHere(0, (f + 1)*FH - 1.6, D/2 - 1.5, 9, lit(f%2 ? WARM : COOL, 0.45)); } }
  for (let i = 0; i <= nx; i++) for (let k = 0; k <= nz; k++) { const cx = -W/2 + i*B, cz = -D/2 + k*B, top = i <= nx*0.6 ? floors : floors - 1; box(K.matte, 1.9, top*FH + (top < floors ? FH*0.55 : 0), 1.9, cx, (top*FH + (top < floors ? FH*0.55 : 0))/2, cz, 0x969188); if (!LOW || (i + k)%2 === 0) for (const [a, b] of [[-0.6, -0.6], [0.6, -0.6], [0.6, 0.6], [-0.6, 0.6]]) { const h = (top < floors ? (top + 0.55)*FH : top*FH + 0.5); beam(K.metal, [cx + a, h, cz + b], [cx + a*1.2, h + 3.6 + hash2(i*7 + k, seed)*1.6, cz + b*1.2], 0.1, 0x9a5a34, 3); } }
  box(K.matte, B*0.9, floors*FH*0.92, B*0.9, W/2 - B/2, floors*FH*0.46, -D/2 + B/2, 0x87827a);          // stair core
  { const zf = D/2 + 4.4, n = nx*2, sx = B/2; for (let i = 0; i <= n; i++) for (const q of [0, 2.4]) beam(K.metal, [-W/2 + i*sx, 0, zf + q], [-W/2 + i*sx, (floors - 0.4)*FH, zf + q], 0.15, 0xb9bec4, 4); const lv = Math.floor((floors - 0.4)*FH/6.6); for (let l = 1; l <= lv; l++) { if (l%2 || !LOW) plank(K.wood, W, 0.25, 2.4, 0, l*6.6, zf + 1.2, 0xb08a58); beam(K.metal, [-W/2, l*6.6 + 2.4, zf + 2.4], [W/2, l*6.6 + 2.4, zf + 2.4], 0.1, 0xb9bec4, 3); if (!LOW) for (let i = l%2; i < n; i += 2) beam(K.metal, [-W/2 + i*sx, (l - 1)*6.6, zf + 2.4], [-W/2 + (i + 1)*sx, l*6.6, zf + 2.4], 0.09, 0xb9bec4, 3); }
    // green site netting over part of the scaffolding
    K.cloth.add(new THREE.PlaneGeometry(1, 1, 8, 6), mtx(-W*0.22, floors*FH*0.62, zf + 2.7, 0, 0, 0, W*0.5, floors*FH*0.5, 1), 0x2f8a5a, { uv: SG.spare, wave: (a, b) => 0.35*(0.5 - b) }); sign("rush", W*0.42, W*0.105, W*0.24, floors*FH*0.70, zf + 2.75); }
  const c = Math.cos(ry), s = Math.sin(ry); for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) { const a = i*W*0.36, b = k*D*0.36; claim((x + c*a + s*b)/S, (z - s*a + c*b)/S, Math.max(W/3, D/3)*0.62/S, Math.max(W/3, D/3)*0.62/S); }
}
function excavator(x, z, ry, c = 0xf2a81a) {
  at(x, gy(x, z), z, ry); const d = 0x23262c; for (const s of [-1, 1]) { K.matte.add(new THREE.CapsuleGeometry(1.9, 11, 4, 10), mtx(0, 1.9, s*4.6, 0, 0, Math.PI/2, 1, 1, 1.05), d); for (let k = -3; k <= 3; k++) K.metal.add(new THREE.CylinderGeometry(1.0, 1.0, 2.4, 9), mtx(k*2, 1.7, s*4.6, 0, Math.PI/2), 0x6d6a64); if (!LOW) for (let k = 0; k < 16; k++) for (const u of [0.02, 3.8]) box(K.matte, 0.5, 0.22, 3.6, (k - 7.5)*0.95, u, s*4.6, 0x34373c); }
  box(K.matte, 7, 1.6, 6.5, 0, 3.7, 0, d); box(K.matte, 12.5, 5.2, 9.4, -1.8, 7, 0, c); box(K.matte, 4.4, 4, 9.6, -7.6, 6.8, 0, 0x33363c); box(K.matte, 5.6, 7.6, 4.4, 2.4, 10, -2.4, c); box(K.glass, 5.2, 4.8, 4.6, 2.7, 11.2, -2.4, 0x9fc6d8); box(K.matte, 5.8, 0.5, 4.7, 2.4, 14, -2.4, d); K.blink.add(new THREE.CylinderGeometry(0.5, 0.5, 0.9, 8), mtx(1, 14.8, -2.4), 0xff8a14, { gain: 5, wave: () => 0.5 });
  const seg = (a, b, w0, w1) => { const L = Math.hypot(b[0]-a[0], b[1]-a[1]), an = Math.atan2(b[1]-a[1], b[0]-a[0]); box(K.matte, L + w1*0.5, (w0 + w1)/2, 1.7, (a[0]+b[0])/2, (a[1]+b[1])/2, 1.6, c, 0, 0, an); }; seg([3.5, 7.5], [11, 18.5], 2.4, 2.1); seg([11, 18.5], [18.5, 17], 2.1, 1.8); seg([18.5, 17], [22, 6], 1.9, 1.3); beam(K.metal, [5, 8, 1.6], [10, 15.5, 1.6], 0.42, 0xd4d8dc, 8); beam(K.metal, [12, 20, 1.6], [18, 19.2, 1.6], 0.36, 0xd4d8dc, 8); beam(K.metal, [19.6, 17.5, 1.6], [23, 8.6, 1.6], 0.3, 0xd4d8dc, 8);
  K.matte.add(new THREE.CylinderGeometry(2.6, 2.6, 5, 10, 1, true, 0.4, 3.9), mtx(21, 4, 1.6, 0, Math.PI/2, 0, 1, 1, 1), 0x4a4640); for (let k = 0; k < 5; k++) K.metal.add(new THREE.ConeGeometry(0.35, 1.3, 4), mtx(18.8, 2.6, -0.4 + k*1.0, 0, 0, 2.6), 0x9aa1a6); for (const s of [-1, 1]) { K.glow.add(unitBox, mtx(5.3, 13.4, -2.4 + s*1.6, 0, 0, 0, 0.2, 0.7, 0.9), 0xffe2b0, { gain: 5 }); } lampHere(6, 13.4, -2.4, 7, lit(WARM, 0.6));
}
function pipeStack(x, z, ry, r, L, rows, c) { at(x, gy(x, z), z, ry); const g = tubeGeo(r*0.80, r, L, LOW ? 12 : 22); for (let l = 0; l < rows; l++) for (let k = 0; k < rows - l; k++) K.matte.add(g, mtx(-L/2 + (hash2(k, l) - 0.5), r + l*r*1.74, (k - (rows - l - 1)/2)*r*2.02, 0, 0, -Math.PI/2), c); for (const s of [-1, 1]) for (const q of [-1, 1]) box(K.wood, 1.4, 1.6, 1.4, q*L*0.3, 0.8, s*(rows*r + 0.4), 0x8f6b45); }
function dirtPile(x, z, ry, R, H, seed) { const n = LOW ? 14 : 26, m = LOW ? 5 : 9, g = new THREE.CylinderGeometry(0.02, 1, 1, n, m, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) + 0.5, a = Math.atan2(p.getZ(i), p.getX(i)), r = R*(1 - v)*(0.82 + 0.36*vnoise(Math.cos(a)*2 + seed + 9, Math.sin(a)*2 + 9)) + 0.05, h = H*Math.pow(v, 0.85)*(0.88 + 0.25*vnoise(Math.cos(a)*3 + v*6 + seed, Math.sin(a)*3 + 20)); p.setXYZ(i, Math.cos(a)*r, h - 0.6, Math.sin(a)*r); } g.computeVertexNormals(); at(x, gy(x, z), z); K.matte.add(g, null, 0x6a4a30); }
function mixer(x, z, ry) {       // concrete mixer truck
  at(x, gy(x, z), z, ry); const wh = (a, s) => { K.matte.add(new THREE.CylinderGeometry(2.3, 2.3, 2.2, LOW ? 12 : 20), mtx(a, 2.3, s*4, 0, Math.PI/2), 0x1a1b1e); K.metal.add(new THREE.CylinderGeometry(1.2, 1.2, 2.3, 10), mtx(a, 2.3, s*4, 0, Math.PI/2), 0xc3c7cb); }; for (const a of [11, -4, -9.5]) for (const s of [-1, 1]) wh(a, s);
  box(K.matte, 30, 1.6, 6, 0, 4, 0, 0x23262c); box(K.matte, 7.5, 9.5, 9, 12, 8.6, 0, 0xe8e4da); box(K.glass, 0.4, 4, 8, 15.7, 10.6, 0, 0x9fc6d8); box(K.glass, 4.6, 3.6, 9.2, 12.4, 10.6, 0, 0x9fc6d8); box(K.matte, 7.7, 1.8, 9.2, 12, 4.8, 0, 0xe8450f); for (const s of [-1, 1]) { K.glow.add(unitBox, mtx(15.85, 6.2, s*3.4, 0, 0, 0, 0.2, 1, 1.6), 0xfff0d0, { gain: 5 }); lampHere(16.6, 6.2, s*3.4, 5, lit(COOL, 0.6)); }
  const F = frameM; frameM = F.clone().multiply(mtx(-3.5, 10.6, 0, 0, 0, -0.24)); const g = new THREE.LatheGeometry([[2, -10.5], [3.4, -9], [5.6, -2], [5.6, 3], [4.2, 8], [3.4, 9]].map(p => new THREE.Vector2(...p)), LOW ? 14 : 26); K.matte.add(g, mtx(0, 0, 0, 0, 0, Math.PI/2), 0xf2efe6); for (let k = 0; k < 4; k++) K.matte.add(new THREE.TorusGeometry(5.5 - (k === 0 || k === 3 ? 0.7 : 0), 0.32, 5, LOW ? 14 : 26), mtx(-5 + k*3.6, 0, 0, Math.PI/2, 0.22), 0xe8450f); frameM = F; box(K.matte, 1.4, 8, 5, 6, 8.5, 0, 0x3a3d42); beam(K.metal, [-14, 15, 0], [-19, 7, 0], 1.0, 0x9aa1a6, 8); K.blink.add(new THREE.CylinderGeometry(0.5, 0.5, 0.9, 8), mtx(12, 13.9, 0), 0xff8a14, { gain: 5, wave: () => 0.8 });
}
const towerMat = () => wMat("tower", { color: 0xffffff }, { basic: true, fDecl: "float wh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }", color: `{ vec3 an = abs(normalize(vWN)); vec3 q = vWP; float sd = floor(an.x > an.z ? q.x*.05 : q.z*.05)*7.; vec2 w = vec2((an.x > an.z ? q.z : q.x)/4.2, q.y/5.4), c = floor(w), f = fract(w); vec3 b = vec3(.020, .026, .045)*(1. + .8*an.x) + vec3(.05, .034, .02)*exp(-q.y*.03);
    if (an.y < .5) { float h = wh(c + sd), row = wh(vec2(c.y, sd)), on = step(.60 - .25*step(.8, row), h), wn = smoothstep(.12, .2, f.x)*smoothstep(.88, .8, f.x)*smoothstep(.2, .3, f.y)*smoothstep(.86, .76, f.y); vec3 lc = mix(vec3(1., .66, .30), vec3(.72, .86, 1.), step(.62, fract(h*17.))); b += lc*on*wn*(.35 + 1.1*fract(h*31.)); }
    else b *= .6; diffuseColor.rgb = b; }` });
function skyline(n) {       // tall lit buildings around the site: one instanced draw call, windows are drawn by the shader
  const m = inst(new THREE.BoxGeometry(1, 1, 1), towerMat(), n, false), w = WORLD.w*S, h = WORLD.h*S;
  for (let i = 0; i < n; i++) { const a = i/n*6.2832 + rand()*0.1, far = i%3, r = 150 + far*85 + rand()*50, bw = 26 + rand()*30, bd = 26 + rand()*30, bh = (40 + Math.pow(rand(), 1.8)*150)*(0.65 + far*0.28), x = w/2 + Math.cos(a)*(w/2 + r), z = h/2 + Math.sin(a)*(h/2 + r); dummy.position.set(x, bh/2 - 2, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(bw, bh, bd); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); if (bh > 105) { at(x, bh - 2, z); beam(K.metal, [0, 0, 0], [0, 16, 0], 0.4, 0x3a3d42, 4); K.blink.add(new THREE.SphereGeometry(1.3, 8, 6), mtx(0, 16.5, 0), 0xff2a18, { gain: 4, wave: () => (i*0.37)%1 }); } }
  m.computeBoundingSphere(); m.receiveShadow = false;
}
function overhead(i, name) {      // steel frame across the road with lamps
  const t = T[i], half = TW*S/2 + 6.5, H = 15; at(t.x*S, 0, t.y*S, -t.a - Math.PI/2); for (const s of [-1, 1]) { truss(K.metal, [s*half, 0, 0], [s*half, H + 2, 0], 1.6, 0.17, 0xf2a81a, 2.6); box(K.matte, 4, 1.2, 4, s*half, 0.5, 0, 0x8d8880); const p = edge(t, s*half/S, 0); claim(p[0], p[2], 24, 20); K.blink.add(new THREE.SphereGeometry(0.5, 8, 6), mtx(s*half, H + 3.6, 0), 0xff8a14, { gain: 5, wave: () => s > 0 ? 0 : 0.5 }); }
  truss(K.metal, [-half, H + 1, 0], [half, H + 1, 0], 1.8, 0.17, 0xf2a81a, 2.6); for (const s of [-1, 1]) for (const e of [-1, 1]) { box(K.matte, 3, 0.7, 1.5, s*5, H - 0.4, e*0.4, 0x23262c); K.glow.add(unitBox, mtx(s*5, H - 0.85, e*0.4, 0, 0, 0, 2.6, 0.15, 0.6), 0xfff0d8, { gain: 6 }); } for (const s of [-1, 1]) lampHere(s*5, H - 1, 0, 8, lit(WARM, 0.7)); sign(name, 9, 4.2, 0, H + 1, 1.2); sign(name, 9, 4.2, 0, H + 1, -1.2, Math.PI); lamps.push({ x: t.x*S, z: t.y*S, r: 13, c: lit(WARM, 2.2) });
}
// nearest free place for a round prop of radius r (units) near (x, z)
function spot(x, z, r) { for (let k = 0; k < 420; k++) { const q = Math.sqrt(k)*1.7, a = k*2.4, X = x + Math.cos(a)*q, Z = z + Math.sin(a)*q; if (isFree(X/S, Z/S, r/S, TW/2 + 26)) return [X, Z]; } return null; }
// put fn(x, z, ry, ...) there; ox = how far the middle of the prop lies along its own x axis
function place(fn, x, z, r, ry, ox, ...more) { const p = spot(x, z, r); if (!p) return; fn(p[0] - Math.cos(ry)*ox, p[1] + Math.sin(ry)*ox, ry, ...more); claim(p[0]/S, p[1]/S, r/S, (r - 2)/S); }
const PLACES = {
  city: {
    props() {
      const w = WORLD.w*S, h = WORLD.h*S; skyline(LOW ? 48 : 84);
      halfBuilt(98, 143, 0.0, 3, 2, 3, 1); halfBuilt(w + 62, 92, -Math.PI/2, 5, 3, 5, 2); halfBuilt(150, -62, 0, 5, 3, 4, 5);
      towerCrane(131, 156, 88, 2.75); towerCrane(w + 34, 176, 112, 2.5, 0xe8450f); towerCrane(40, -44, 100, -0.4);
      overhead(236, "volt"); overhead(445, "torq"); overhead(620, "nitro");
      // containers: a wall behind the rhythm section, a gate at the hairpin, a few loose ones
      const cc = [0xc8371c, 0x1f5fd0, 0xe08a1a, 0x2a8a56, 0x8a9096, 0xd8c9a0], put = (x, z, ry, l, c) => { at(0, 0, 0); container(x, gy(x, z) + l*15.5, z, ry, cc[c%6]); if (!l) { const q = Math.cos(ry), s = Math.sin(ry); for (const o of [-13, 0, 13]) claim((x + q*o)/S, (z - s*o)/S, 96, 74); } };
      for (let k = 0; k < 5; k++) { put(66 + k*42, h + 16, 0, 0, k*2 + 1); if (k%2 === 0 || k === 3) put(68 + k*42, h + 16.5, 0.02, 1, k + 3); } put(70, h + 34, 0.05, 0, 4);
      { const p = spot(174, 154, 22); if (p) { put(p[0], p[1], 0.10, 0, 0); put(p[0] + 1, p[1], 0.06, 1, 3); } } { const p = spot(208, 164, 18); if (p) put(p[0], p[1], -0.1, 0, 5); } put(w + 16, 30, Math.PI/2, 0, 0); put(w + 17, 30, Math.PI/2 + 0.04, 1, 4);
      place(excavator, 78, 84, 17, 0.5, 6); place(mixer, 203, 73, 18, 1.0, -1); place(pipeStack, 72, 60, 11, 0.1, 0, 2.6, 18, 3, 0x9d9890); place(pipeStack, 226, 70, 10, 1.3, 0, 1.4, 17, 4, 0x2f7f8f); place(pipeStack, 142, 54, 11, 1.5, 0, 1.5, 18, 3, 0xe08a1a);
      place(dirtPile, 90, 100, 10, 0, 0, 9, 6.5, 1); place(dirtPile, 70, 110, 8, 0, 0, 7.5, 5.5, 4); place(dirtPile, 184, 121, 9, 0, 0, 8, 6, 7); place(dirtPile, 143, 74, 9, 0, 0, 8.5, 7, 9); place(excavator, w + 40, 128, 17, 2.2, 6, 0xe8e4da);
      // flood lights all the way round: mostly warm, some cool white
      const step = LEN/15; let n = 0; for (let s = step*0.4; s < LEN; s += step) { const t = atS(s); let done = false; for (const o of [0, 90, -90, 170]) { const q = atS(s + o); for (const sd of (n%2 ? [1, -1] : [-1, 1])) { if (done) break; const p = edge(q, sd*(TW/2 + 112), 0); if (p[0] < 40 || p[2] < 40 || p[0] > WORLD.w - 40 || p[2] > WORLD.h - 40 || !isFree(p[0], p[2], 34, TW/2 + 60)) continue; lightTower(p[0]*S, p[2]*S, q.x*S, q.y*S, 27, n%3 !== 2); claim(p[0], p[2], 36, 24); done = true; } if (done) break; } if (!done) lamps.push({ x: t.x*S, z: t.y*S, r: 20, c: lit(WARM, 1.4) }); n++; }
      for (const [x, z, r, c] of [[88, 170, 30, lit(COOL, 0.7)], [w + 40, 92, 36, lit(WARM, 0.8)], [150, -36, 40, lit(SODIUM, 0.7)], [-26, T[0].y*S, 34, lit(WARM, 1.3)], [150, h + 10, 60, lit(SODIUM, 0.5)]]) lamps.push({ x, z, r, c });
      // cones and flashing lamps down both sides of the bends
      for (const c of CORNERS) for (let k = 0; k < 5; k++) { const t = T[(c.i0 + Math.round(c.len*(k + 0.5)/5))%N], p = edge(t, c.dir*(TW/2 + 34), 0); if (trackDist(p[0], p[2]) < TW/2 + 26 || !isFree(p[0], p[2], 5, TW/2 + 20)) continue; at(p[0]*S, gy(p[0]*S, p[2]*S), p[2]*S, k); box(K.matte, 1.7, 0.2, 1.7, 0, 0.1, 0, 0x23262c); K.matte.add(new THREE.CylinderGeometry(0.16, 0.68, 2.5, LOW ? 8 : 14, 1, true), mtx(0, 1.4, 0), 0xf0601a); K.matte.add(new THREE.CylinderGeometry(0.36, 0.50, 0.62, LOW ? 8 : 14, 1, true), mtx(0, 1.5, 0), 0xf6f4ee); if (k%2 === 0) K.blink.add(new THREE.SphereGeometry(0.34, 8, 6), mtx(0, 2.9, 0), 0xff8a14, { gain: 6, wave: () => k*0.2 }); wPlaced.push({ x: p[0], y: p[2], r: 6 }); }
    },
    fence(x0, z0, x1, z1, c, st, ry) {
      for (let k = 0; k < c; k++) { const f = (k + 0.5)/c, x = x0 + (x1 - x0)*f, z = z0 + (z1 - z0)*f; at(x, gy(x, z), z, ry); const H = 6.4, hoard = k%5 < 3; box(K.matte, 2.2, 0.8, 1.1, -st/2, 0.4, 0, 0x8d8880); beam(K.metal, [-st/2, 0, 0], [-st/2, H, 0], 0.15, 0xc3c7cb, 5);
        if (hoard) { box(K.matte, st - 0.2, 4.8, 0.2, 0, 3.4, 0, k%2 ? 0x1b4f8a : 0xe9e7e2); if (k%5 === 1) { sign(SPON[(k*5 + (x0 > 0 ? 2 : 0))%6], st - 1, 4.0, 0, 3.4, 0.14); sign(SPON[(k*5 + (x0 > 0 ? 2 : 0))%6], st - 1, 4.0, 0, 3.4, -0.14, Math.PI); } else for (const e of [-1, 1]) box(K.matte, st - 0.2, 0.7, 0.24, 0, 3.4 + e*2.0, 0, 0xf08a1a); }
        else { for (const y of [0.9, H - 0.2]) beam(K.metal, [-st/2, y, 0], [st/2, y, 0], 0.12, 0xc3c7cb, 4); const n = LOW ? 5 : 11; for (let q = 1; q < n; q++) K.metal.add(unitBox, mtx(-st/2 + q*st/n, H/2 + 0.3, 0, 0, 0, 0, 0.07, H - 1, 0.07), 0xaeb3b8); if (!LOW) for (let q = 1; q < 5; q++) K.metal.add(unitBox, mtx(0, 0.9 + q*1.06, 0, 0, 0, 0, st, 0.06, 0.06), 0xaeb3b8); }
        if (k%4 === 0) { K.blink.add(new THREE.SphereGeometry(0.42, 8, 6), mtx(-st/2, H + 0.5, 0), 0xff3a14, { gain: 5, wave: () => (k*0.11)%1 }); } }
    },
    nature() {
      natBegin(); const taken = []; natRocks("sand", natRockPts(34, 122, taken, 1.4, 4, 0), 0xaaa49c, false);
      natGrassBuild({ file: "g_dry", cells: [0.3, 0.3, 0.4, 0], n: [160, 700, 1500], size: 1.4, root: 0x57523f, tint: 0xd8e0b0, boost: 1.3, dens: (x, y) => 0.8*sstep(0.52, 0.64, fbm(x/120 + 5, y/120, 3)) });
      natEnd();
    } },
  beach: {
    props() {
      buildWater({ y: THEMES.beach.sea, shore: (x, y) => (shoreAt(x) - y)*S, deep: 0x0a4a72, shallow: 0x4fc3b8, fine: [-34, 14] });
      const w = WORLD.w*S, h = WORLD.h*S;
      const bx = x => x > 0 ? 40 + (x - 40)*BIGGER : x, bz = (z, x = 1) => x > 0 ? 33 + (z - 33)*BIGGER : z;      // the spots below were picked on the smaller track
      shipwreck(bx(196), bz(66), -0.34); treasure(bx(152), bz(78), 0.5);
      at(0, 0, 0); for (const [x, z, s, r] of [[150, 64, 3.2, 0.4], [153.6, 65.6, 2.6, 1.0], [151, 64.5, 0, 0], [238, 74, 3, 0.2]]) if (s) crate(bx(x), gy(bx(x), bz(z)), bz(z), s, r);
      for (const [x, z, l] of [[147, 69, 0], [146, 72, 1], [234, 78, 0], [236.5, 80.5, 1], [232, 82, 0], [-14, 120, 0], [-13, 123, 0]]) barrel(bx(x), gy(bx(x), bz(z, x)) + (l ? 1 : 0), bz(z, x), 1.15, l, x);
      claim(bx(148)/S, bz(70)/S, 60, 40); claim(bx(235)/S, bz(79)/S, 50, 36);
      // stone arches over the road, and one standing in the sea
      const flat = (from, to) => { let best = from, bk = 9; for (let i = from; i < to; i++) { const ok = [1, -1].every(s => { const p = edge(T[i], s*330, 0); return trackDist(p[0], p[2]) > 285; }) && !FEAT.some(f => { const d = (Ls[i] - f.s0 + LEN)%LEN; return d < FLEN[f.type] + 60 || d > LEN - 160; }); const k = Math.abs(CURV[i]) + (ok ? 0 : 1); if (k < bk) { bk = k; best = i; } } return best; };
      for (const i of [flat(200, 262), flat(700, 728)]) { buildArch(i); archFeet(i); }
      at(118, -5, -78, 0.5); archRock(24, 30); at(156, -6, -120, -0.2); archRock(16, 40);
      let n = 0; for (let k = 0; k < 300 && n < (LOW ? 7 : 13); k++) { const x = -40 + rand()*(w + 260), z = -45 - rand()*230; if (Math.hypot(x - 118, z + 78) < 50 || Math.hypot(x - 156, z + 120) < 40 || Math.abs(x - 62) < 22 && z > -110) continue; const R = 5 + rand()*9; rockColumn(x, z, R, R*(1.6 + rand()*1.8), k); n++; }
      lighthouse(w + 96, 12);
      // jetty with a boat
      { const x = 62, L = 78; at(x, 0, -4); for (let k = 0; k < L/2; k++) plank(K.wood, 9, 0.4, 1.8, (rand() - 0.5)*0.3, 3.0, -k*2, k%3 ? 0xa5855c : 0x8f7048, (rand() - 0.5)*0.03); for (let k = 0; k <= 8; k++) for (const s of [-1, 1]) { beam(K.wood, [s*4.2, -8, -k*L/8.2], [s*4.2, 5.4, -k*L/8.2], 0.5, 0x6f5238, 7); if (k) beam(K.matte, [s*4.2, 5, -(k-1)*L/8.2], [s*4.2, 5, -k*L/8.2], 0.12, 0xc9ab78, 4); } rowboat(x + 10, -0.9, -46, 1.4, 0.06, 0x2f7f8f); rowboat(118, gy(118, 18) + 0.4, 17, 0.5, 0.22, 0xb8402a); claim(1180, 170, 70, 44); }
      { const x = -26, z = 62; thatchHut(x, z, Math.PI/2, 20, true); claim(x/S, z/S, 150); } for (const [x, z, r, W, o] of [[118, 146, 0.4, 16, true], [226, 200, 2.4, 14, false]]) { const p = spot(x, z, W*0.9); if (p) { thatchHut(p[0], p[1], r, W, o); claim(p[0]/S, p[1]/S, W*8, W*5); } }
      for (let k = 0; k < (LOW ? 5 : 10); k++) { const x = -18 - rand()*30, z = 78 + rand()*52; at(x, gy(x, z), z, rand()*3); beam(K.metal, [0, 0, 0], [0.6, 11, 0], 0.16, 0xf1ece0, 5); K.cloth.add(new THREE.ConeGeometry(6, 2.4, LOW ? 8 : 12, 1, true), mtx(0.6, 11.2, 0), [0xe8450f, 0xf2c21a, 0x1f9aa8, 0xf4f1e8][k%4], { uv: SG.spare }); }
      const g1 = buildGulls(LOW ? 8 : 16, w*0.45, -22, 58, 20); placeTick = g1;
    },
    barrier(p, t) {        // driftwood tied with rope
      const x = p[0]*S, z = p[2]*S; at(x, gy(x, z), z, -t.a); const c = [0xb9a78c, 0xa8957a, 0xcabb9f];
      for (let k = 0; k < 3; k++) { const L = 9.6 - k*1.2, a = (rand() - 0.5)*0.10, y = k === 2 ? 1.75 : 0.62, o = k === 2 ? 0 : (k ? 0.72 : -0.72); beam(K.wood, [-L/2, y + a, o - a*3], [L/2, y - a, o + a*3], 0.72, c[k], LOW ? 6 : 9, 0.5, false); if (!LOW) beam(K.wood, [L*0.2, y, o], [L*0.2 + 1.4, y + 1.5, o + (k - 1)*0.9], 0.26, c[k], 5, 0.1); }
      for (const q of [-2.6, 2.4]) for (const e of [0, 0.32]) K.matte.add(new THREE.TorusGeometry(1.45, 0.13, 5, LOW ? 8 : 14), mtx(q + e, 1.05, 0, Math.PI/2, 0, 0, 1, 0.9, 1), 0xd8bd86);
      for (const o of [-35, 0, 35]) treeCols.push({ x: p[0] + Math.cos(t.a)*o, y: p[2] + Math.sin(t.a)*o, r: 17 });
    },
    fence(x0, z0, x1, z1, c, st, ry) {
      const sea = z0 === 0 && z1 === 0;
      for (let k = 0; k < c; k++) { const f = (k + 0.5)/c, x = x0 + (x1 - x0)*f, z = z0 + (z1 - z0)*f; at(x, 0, z, ry); const y = gy(x - Math.cos(ry)*st/2, z + Math.sin(ry)*st/2), y2 = gy(x + Math.cos(ry)*st/2, z - Math.sin(ry)*st/2), top = sea ? 3.4 : 4.4, tl = (rand() - 0.5)*0.5;
        beam(K.wood, [-st/2, y - 1, 0], [-st/2 + tl, (sea ? 0 : y) + top + rand()*0.7, (rand() - 0.5)*0.4], sea ? 0.52 : 0.38, [0xa08c70, 0xb5a283, 0x8f7a5c][(rand()*3) | 0], LOW ? 5 : 7, 0.3, false);
        for (const q of sea ? [2.7] : [2.1, 3.7]) { const a = (sea ? 0 : y) + q, b = (sea ? 0 : y2) + q; beam(K.matte, [-st/2, a, 0], [0, (a + b)/2 - 0.55, 0], 0.11, 0xd8bd86, 4); beam(K.matte, [0, (a + b)/2 - 0.55, 0], [st/2, b, 0], 0.11, 0xd8bd86, 4); } }
    },
    nature() {
      natBegin(); const w = WORLD.w, h = WORLD.h;
      const taken = buildTrees({ n: 105, gap: 120, seed: 6.4, lo: 0.36, hi: 0.58, warm: 0.4, near: 165, nFar: 420, far: 300, gapFar: 120,
        mix: [["palm_a", 0.62, 24, 35], ["palm_b", 0.38, 15, 22]], farMix: [["palm_a", 0.55, 24, 34], ["palm_b", 0.45, 16, 24]],
        nBush: 110, bushMix: [["bush2", 0.55, 2.4, 4.2], ["bush", 0.45, 3, 5.4]] });
      natRnd = 4242; natRocks("sand", natRockPts(52, 125, taken, 1.8, 6, 0.10), 0xf2e4cc, false);
      natGrassBuild({ file: "g_dry", cells: [0.45, 0.55, 0, 0], n: [360, 1600, 3600], size: 1.9, root: 0xb79a66, tint: 0xf2ffc0, boost: 1.75,
        dens: (x, y) => terrainH(x, y) < 0 ? 0 : sstep(0.46, 0.60, fbm(x/140 + 5, y/140, 3)) });
      natEnd();
    } },
};

// ---------- drift tracks: shared parts ----------
// skin through oval / boxy cross sections along x: secs = [[x, y, half width, half height], ...], e: 2 = oval, 8 = nearly square
function loft(kit, secs, e, c, m = mtx(0, 0, 0), n = LOW ? 10 : 18) {
  const pos = [], ix = [], sp = v => Math.sign(v)*Math.pow(Math.abs(v), 2/e);
  secs.forEach(([x, y, a, b], i) => { for (let k = 0; k <= n; k++) { const t = k/n*6.28318 + 0.785; pos.push(x, y + sp(Math.sin(t))*b, sp(Math.cos(t))*a); if (i && k) { const q = (i - 1)*(n + 1) + k - 1; ix.push(q, q + 1, q + n + 1, q + 1, q + n + 2, q + n + 1); } } });
  let g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); if (e > 3) { g = g.toNonIndexed(); } g.computeVertexNormals(); kit.add(g, m, c); return g;
}
// flat tapered panel for wings and fins: root chord at z = 0, tip at z = span
function panel(kit, c0, c1, span, th, sweep, m, c) { const v = [], q = (z, ch, sx, t) => [[sx + ch/2, -t/2, z], [sx + ch/2, t/2, z], [sx - ch/2, t/3, z], [sx - ch/2, -t/3, z]], A = q(0, c0, 0, th), B = q(span, c1, sweep, th*0.6), ix = []; for (const p of [...A, ...B]) v.push(...p); for (let k = 0; k < 4; k++) { const a = k, b = (k + 1)%4; ix.push(a, b, b + 4, a, b + 4, a + 4, b, a, b + 4, b + 4, a, a + 4); } ix.push(4, 5, 6, 4, 6, 7, 5, 4, 6, 6, 4, 7); let g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3)); g.setIndex(ix.filter((_, i) => i < 48 ? i%12 < 6 : true)); g = g.toNonIndexed(); g.computeVertexNormals(); kit.add(g, m, c); }
function railRow(sides, off, fn, stepPx) {       // walks along the road edge and calls fn for every pair of neighbouring points that keep clear of the road
  for (const sd of sides) { let last = null; for (let s = 0; s <= LEN + stepPx; s += stepPx) { const t = atS(s), p = edge(t, sd*(TW/2 + off), 0), ok = trackDist(p[0], p[2]) > TW/2 + off - 7; if (ok && last && Math.hypot(p[0] - last[0], p[2] - last[2]) > stepPx*0.35) fn(last, p, sd, s); if (!ok) last = null; else if (!last || Math.hypot(p[0] - last[0], p[2] - last[2]) > stepPx*0.35) last = p; } }
}
function lightMast(x, z, H, c) { at(x, gy(x, z), z); beam(K.metal, [0, 0, 0], [0, H, 0], 0.7, 0x9aa1a6, 8, 0.35); box(K.matte, 3, 1.4, 3, 0, 0.6, 0, 0x8d8880); K.metal.add(new THREE.CylinderGeometry(2.4, 2.4, 0.5, 12), mtx(0, H, 0), 0x6d757b); for (let k = 0; k < 6; k++) { const a = k/6*6.283; box(K.matte, 1.6, 1.0, 1.2, Math.cos(a)*2.6, H - 0.5, Math.sin(a)*2.6, 0x23262c, -a); K.glow.add(unitBox, mtx(Math.cos(a)*3.1, H - 1.05, Math.sin(a)*3.1, -a, 0, 0, 1.3, 0.12, 1.0), 0xfff0d0, { gain: 3 }); } lampHere(0, H - 1, 0, 11, lit(c, 0.38)); claim(x/S, z/S, 22, 12); }
const CCOL = [0xc8371c, 0x1f5fd0, 0xe08a1a, 0x2a8a56, 0x8a9096, 0xd8c9a0, 0x7a2f4a, 0x2f8f9a];
function stack(x, z, ry, n, tall, seed) {      // n rows of containers side by side
  const c = Math.cos(ry), s = Math.sin(ry); for (let k = 0; k < n; k++) { const h = 1 + Math.floor(hash2(k, seed)*tall), oz = (k - (n - 1)/2)*16, X = x + s*oz, Z = z + c*oz; for (let l = 0; l < h; l++) { at(0, 0, 0); container(X + (hash2(k, l + seed) - 0.5)*0.8, gy(X, Z) + l*15.5, Z, ry, CCOL[Math.floor(hash2(k + 5, l + seed*3)*8)]); } }
}
function stackAt(x, z, ry, n, tall, seed) { const r = Math.hypot(19, n*8) + 1, p = spot(x, z, r + 7) || spot(x, z, r + 3); if (!p) return false; stack(p[0], p[1], ry, n, tall, seed); claim(p[0]/S, p[1]/S, r/S, (r - 5)/S); return true; }
function warehouse(x, z, ry, W, D, H, c, name) {
  at(x, gy(x, z) - 0.3, z, ry); K.cont.add(unitBox, mtx(0, H/2, 0, 0, 0, 0, W, H, D), c, { uv: [1, 0, 1 + W/2.6, 1] }); const n = Math.round(W/16); for (let k = 0; k < n; k++) { const x0 = -W/2 + (k + 0.5)*W/n; const g = new THREE.CylinderGeometry(1, 1, D + 2, 3, 1); K.matte.add(g, mtx(x0, H + 1.6, 0, 0, Math.PI/2, 0, W/n*0.577, 1, 3.4), 0x5a6068); }
  box(K.matte, W + 1, 1, D + 1, 0, 1, 0, 0x6d6a64); for (let k = 0; k < Math.floor(W/20); k++) { const a = -W/2 + 12 + k*20; box(K.matte, 12, H*0.62, 0.5, a, H*0.31, D/2 + 0.2, k%3 === 1 ? 0x17191d : 0xd6d8da); for (let q = 1; q < 6; q++) box(K.matte, 12, 0.18, 0.62, a, H*0.62*q/6, D/2 + 0.2, 0x8a9096); box(K.matte, 0.7, H*0.66, 0.9, a - 6.3, H*0.33, D/2 + 0.3, 0xf2b41a); box(K.matte, 0.7, H*0.66, 0.9, a + 6.3, H*0.33, D/2 + 0.3, 0xf2b41a); K.glow.add(unitBox, mtx(a, H*0.70, D/2 + 0.9, 0, 0, 0, 2.4, 0.4, 1), 0xffe2b0, { gain: 2.4 }); lampHere(a, H*0.69, D/2 + 1.4, 6, lit(WARM, 0.35)); }
  if (name) sign(name, W*0.34, W*0.085, 0, H*0.85, D/2 + 0.4);
}

// ---------- Drift Docks ----------
function harbourCrane(x, z, c) {       // ship-to-shore crane, boom over the water (towards -z)
  at(x, 0, z); const L = 26, D = 32, H = 62; for (const a of [-1, 1]) { for (const b of [-1, 1]) { box(K.matte, 2.6, H, 2.6, a*L/2, H/2 + 2, b*D/2, c); box(K.matte, 5.4, 2.2, 3.6, a*L/2, 1.4, b*D/2, 0x23262c); } box(K.matte, 2, 2.4, D, a*L/2, H*0.36, 0, c); beam(K.matte, [a*L/2, H*0.38, -D/2], [a*L/2, H, D/2], 0.7, c, 6); box(K.matte, 2, 2.6, D + 6, a*L/2, H + 2, 0, c); }
  for (const b of [-1, 1]) { box(K.matte, L, 2.4, 2, 0, H*0.36, b*D/2, c); box(K.matte, L, 2.6, 2.2, 0, H + 2, b*D/2, c); }
  for (const a of [-3.4, 3.4]) box(K.matte, 1.6, 3, 128, a, H + 5.4, -34, c); for (let k = 0; k < 10; k++) box(K.matte, 7, 0.7, 0.8, 0, H + 5.4, 26 - k*13, c); for (const a of [-1, 1]) { beam(K.matte, [a*L/2, H + 3, -D/2], [a*2.4, H + 30, -D/2 + 5], 0.85, c, 6); beam(K.matte, [a*L/2, H + 3, D/2], [a*2.4, H + 30, -D/2 + 5], 0.6, c, 6); for (const q of [-52, -94, 26]) beam(K.metal, [a*2.4, H + 30, -D/2 + 5], [a*3.2, H + 7, q], 0.22, 0x9aa1a6, 4); }
  box(K.matte, 12, 7, 14, 0, H + 10, 14, 0xe9e7e2); box(K.glass, 4.4, 4, 4, 0, H + 0.6, -46, 0x9fc6d8); box(K.matte, 4.8, 0.6, 4.4, 0, H + 2.8, -46, 0x23262c); for (const a of [-3, 3]) for (const b of [-1, 1]) beam(K.metal, [a, H + 4, -52 + b], [a, 34, -52 + b], 0.08, 0x23262c, 3); box(K.matte, 34, 1.4, 5, 0, 33, -52, 0xf2b41a); container(0, 17, -52, 0, CCOL[(x|0)%8]);
  K.blink.add(new THREE.SphereGeometry(0.9, 8, 6), mtx(0, H + 31.4, -D/2 + 5), 0xff2a18, { gain: 5, wave: () => 0.2 }); K.blink.add(new THREE.SphereGeometry(0.9, 8, 6), mtx(0, H + 8, -97), 0xff2a18, { gain: 5, wave: () => 0.7 }); for (let k = 0; k < 5; k++) { K.glow.add(new THREE.SphereGeometry(0.5, 6, 5), mtx(0, H + 3.4, 18 - k*24), 0xffe2b0, { gain: 4 }); lampHere(0, H + 3.4, 18 - k*24, 6, lit(WARM, 0.45)); }
}
function cargoShip(x, z) {
  at(x, THEMES.docks.sea, z); const L = 236; loft(K.matte, [[-L/2, 9, 13, 8], [-L/2 + 8, 7.5, 17, 10.5], [L/2 - 40, 7.5, 17, 10.5], [L/2 - 18, 8.4, 12, 11.4], [L/2 - 4, 10, 4, 12.6], [L/2 + 3, 11, 0.6, 13.4]], 7, 0x1d3a5c); loft(K.matte, [[-L/2 - 0.2, 2, 13.2, 2], [-L/2 + 8, 0.6, 17.2, 2.2], [L/2 - 40, 0.6, 17.2, 2.2], [L/2 - 18, 0.6, 12.2, 2.2], [L/2 - 4, 0.6, 4.2, 2.2], [L/2 + 2, 0.6, 0.8, 2.2]], 7, 0xa8321f); box(K.matte, L - 46, 0.8, 34.6, -14, 18.4, 0, 0xe9e7e2);
  box(K.matte, 17, 36, 31, -L/2 + 26, 36, 0, 0xf1eee6); for (let l = 0; l < 5; l++) { box(K.matte, 17.4, 1.7, 28, -L/2 + 26, 26 + l*6, 0, 0x26303a); if (l%2 === 0) for (const b of [-1, 1]) K.glow.add(unitBox, mtx(-L/2 + 22 + l*2, 26 + l*6, b*15.55, 0, 0, 0, 4, 1, 0.2), 0xffd9a0, { gain: 1.8 }); } box(K.matte, 9, 2.4, 40, -L/2 + 29, 53, 0, 0xf1eee6); box(K.matte, 9, 14, 11, -L/2 + 11, 32, 0, 0xe8450f); beam(K.metal, [-L/2 + 26, 54, 0], [-L/2 + 26, 68, 0], 0.5, 0xd4d8dc, 5);
  for (let k = 0; k < 4; k++) for (let r = 0; r < 2; r++) { const h = 1 + Math.floor(hash2(k, r + 3)*3); for (let l = 0; l < h; l++) container(-L/2 + 62 + k*39, 18.8 + l*15.5, (r - 0.5)*16, 0, CCOL[Math.floor(hash2(k*3 + r, l + 7)*8)]); }
  for (const a of [-80, -20, 40, 92]) beam(K.matte, [a, 17, 16], [a + 14, 2.6, 26], 0.22, 0xd8c39a, 4);
}
function forklift(x, z, ry) { at(x, gy(x, z), z, ry); const c = 0xf2a81a, d = 0x23262c; box(K.matte, 9, 4.4, 6, -1, 4.2, 0, c); box(K.matte, 3.4, 5.4, 6.2, -5.4, 5, 0, d); for (const a of [-4, 3]) for (const s of [-1, 1]) K.matte.add(new THREE.CylinderGeometry(1.7, 1.7, 1.4, 14), mtx(a, 1.7, s*3, 0, Math.PI/2), 0x1a1b1e); for (const a of [-3.4, 2.4]) for (const s of [-1, 1]) beam(K.matte, [a, 6, s*2.7], [a*0.86, 12, s*2.5], 0.25, d, 5); box(K.matte, 6.6, 0.4, 5.8, -0.5, 12.1, 0, d); for (const s of [-1.5, 1.5]) { box(K.metal, 0.6, 15, 0.6, 4.6, 8, s, 0x6d757b); box(K.metal, 6.4, 0.35, 0.8, 7.8, 1.6, s, 0x9aa1a6); } crate(8, 1.8, 0, 5, 0); K.blink.add(new THREE.CylinderGeometry(0.4, 0.4, 0.8, 8), mtx(-0.5, 12.7, 0), 0xff8a14, { gain: 5, wave: () => 0.3 }); }
function lowRail(z0, x0, x1) { for (let x = x0; x < x1; x += 16) { at(x, 0, z0); K.matte.add(new THREE.CylinderGeometry(0.9, 1.3, 2.2, 10), mtx(0, 1.1, 0), 0xf2b41a); K.matte.add(new THREE.CylinderGeometry(1.5, 1.2, 0.8, 10), mtx(0, 2.4, 0), 0x23262c); } }
PLACES.docks = {
  props() {
    const w = WORLD.w*S, h = WORLD.h*S; buildWater({ y: THEMES.docks.sea, shore: (x, y) => (-150 - y)*S, deep: 0x15384f, shallow: 0x2f6f7c, fine: [-60, -10], foam: 0.30 });
    at(0, 0, 0); box(K.matte, w + 1500, 11, 3, w/2, -5.0, -12.2, 0x77736c); box(K.matte, w + 1500, 0.7, 4.4, w/2, 0.2, -11.8, 0xd9b43a); for (let x = -120; x < w + 120; x += 21) { K.matte.add(new THREE.TorusGeometry(1.7, 0.75, 6, 12), mtx(x, -1.4, -14.2), 0x1a1b1e); } lowRail(-8.6, -150, w + 160);
    cargoShip(w*0.60, -36); harbourCrane(w*0.30, 8 - 36 + 6, 0xe8450f); harbourCrane(w*0.86, 8 - 36 + 6, 0x1f5fd0);
    // the cranes stand on a pier that reaches out beside the ship
    warehouse(-70, 120, Math.PI/2, 110, 50, 30, 0x8a9aa4, "rush"); warehouse(w*0.34, h + 50, Math.PI, 130, 46, 28, 0xb06a4a, "rush"); warehouse(w*0.82, h + 56, Math.PI, 90, 46, 34, 0x6f8a96, "rush"); for (const [x, z, a] of [[-70, 120, 0], [w*0.34, h + 50, 1], [w*0.82, h + 56, 1]]) for (const o of [-40, 0, 40]) claim((x + (a ? o : 0))/S, (z + (a ? 0 : o))/S, 300);
    for (const [x, z, n, t, sd] of [[w + 34, 40, 3, 3, 1], [w + 36, 104, 3, 3, 2], [w + 34, 170, 3, 2, 3], [w + 80, 70, 4, 4, 4], [w + 82, 150, 4, 3, 5], [-34, 30, 2, 3, 6]]) { stack(x, z, 0, n, t, sd); claim(x/S, z/S, 300); }
    for (const [x, z, a, n, t] of [[76, 100, 1.571, 2, 2], [80, 150, 1.571, 2, 3], [140, 76, 0, 2, 2], [212, 82, 0, 3, 3], [226, 130, 0, 1, 2], [120, 178, 0, 2, 2], [150, 205, 0, 1, 2], [220, 208, 0, 1, 2]]) stackAt(x, z, a, n, t, x + z);
    for (const [x, z, r] of [[96, 122, 0.6], [210, 104, 2.4], [130, 160, 1.2]]) place(forklift, x, z, 11, r, 1.5);
    for (const [x, z] of [[70, 64], [w*0.5, 60], [w - 30, 80], [w - 26, h - 30], [w*0.42, h - 44], [60, 184]]) { const p = spot(x, z, 3); if (p) lightMast(p[0], p[1], 46, WARM); }
    for (const [x, z, r] of [[132, 100, 0.3], [180, 160, 1.1], [90, 80, 2]]) { const p = spot(x, z, 6); if (p) { at(0, 0, 0); for (const [a, b, l] of [[0, 0, 0], [3, 1, 0], [1.2, 3.2, 0]]) { at(p[0] + a, gy(p[0], p[1]), p[1] + b, r); K.matte.add(barrelGeo(), mtx(0, 0, 0, 0, 0, 0, 1.4, 1.6, 1.4), [0x1f5fd0, 0xe08a1a, 0x2a8a56][(a|0)%3]); } claim(p[0]/S, p[1]/S, 60, 40); } }
    placeTick = buildGulls(LOW ? 6 : 12, w*0.5, -30, 70, 34);
  },
  fence(x0, z0, x1, z1, c, st, ry) {
    if (z0 === 0 && z1 === 0) { for (let k = 0; k < c; k++) { at((k + 0.5)*st, 0, 0, 0); beam(K.metal, [-st/2, 0, 0], [-st/2, 3.6, 0], 0.18, 0xf2b41a, 5); for (const q of [1.8, 3.5]) beam(K.metal, [-st/2, q, 0], [st/2, q, 0], 0.13, 0xf2b41a, 4); } return; }
    for (let k = 0; k < c; k++) { const f = (k + 0.5)/c, x = x0 + (x1 - x0)*f, z = z0 + (z1 - z0)*f; at(x, gy(x, z), z, ry); box(K.matte, st - 0.25, 1.1, 2.0, 0, 0.55, 0, 0xb4b0a6); box(K.matte, st - 0.25, 2.2, 0.9, 0, 2.0, 0, k%6 === 0 ? 0xd8261c : 0xc4c0b6); if (k%7 === 3) { sign(SPON[k%6], st - 1.6, 2.1, 0, 2.0, 0.49); sign(SPON[k%6], st - 1.6, 2.1, 0, 2.0, -0.49, Math.PI); } beam(K.metal, [-st/2, 3, 0], [-st/2, 7.4, 0], 0.13, 0x9aa1a6, 4); for (const q of LOW ? [7.2] : [4.4, 5.8, 7.2]) beam(K.metal, [-st/2, q, 0], [st/2, q, 0], 0.07, 0x9aa1a6, 3); }
  },
  nature() { natBegin(); natGrassBuild({ file: "g_dry", cells: [0.3, 0.3, 0.4, 0], n: [80, 320, 700], size: 1.3, root: 0x6a6048, tint: 0xf0e6b0, boost: 1.4, dens: (x, y) => terrainH(x, y) < -0.05 ? 0 : 0.7*sstep(0.54, 0.66, fbm(x/120 + 5, y/120, 3)) }); natEnd(); },
};

// ---------- Mountain Pass ----------
function lantern(x, z, s = 1) { at(x, gy(x, z), z, 0.4); const c = 0x9a978c; box(K.matte, 3.4*s, 0.8*s, 3.4*s, 0, 0.4*s, 0, c); K.matte.add(new THREE.CylinderGeometry(0.62*s, 0.8*s, 4.2*s, 8), mtx(0, 2.8*s, 0), c); box(K.matte, 2.8*s, 0.6*s, 2.8*s, 0, 5.1*s, 0, c); for (const a of [-1, 1]) for (const b of [-1, 1]) box(K.matte, 0.4*s, 1.9*s, 0.4*s, a*0.95*s, 6.3*s, b*0.95*s, c); K.glow.add(unitBox, mtx(0, 6.3*s, 0, 0, 0, 0, 1.4*s, 1.5*s, 1.4*s), 0xffc070, { gain: 2.2 }); K.matte.add(new THREE.CylinderGeometry(0.5*s, 2.7*s, 1.3*s, 4), mtx(0, 7.8*s, 0, Math.PI/4), 0x86837a); K.matte.add(new THREE.SphereGeometry(0.5*s, 8, 6), mtx(0, 8.8*s, 0), 0x86837a); lampHere(0, 6.3*s, 0, 4.5*s, lit(WARM, 0.35)); }
function redGate(x, z, ry, W = 24, H = 22) { at(x, gy(x, z), z, ry); const c = 0xc4331c; for (const s of [-1, 1]) { beam(K.matte, [s*W/2, 0, 0], [s*W/2*0.93, H, 0], 1.15, c, LOW ? 8 : 14); K.matte.add(new THREE.CylinderGeometry(1.7, 1.8, 2.2, 12), mtx(s*W/2, 1, 0), 0x23262c); } box(K.matte, W*1.16, 1.5, 1.7, 0, H*0.78, 0, c); box(K.matte, W*1.3, 1.7, 2.4, 0, H + 0.4, 0, c); for (const s of [-1, 1]) box(K.matte, W*0.68, 1.1, 3.2, s*W*0.335, H + 2.0, 0, 0x2a2320, 0, 0, s*0.05); box(K.matte, 2.6, H*0.16, 0.7, 0, H*0.90, 0, 0x2a2320); for (let k = -2; k <= 2; k++) K.cloth.add(new THREE.PlaneGeometry(1.1, 2.6), mtx(k*4, H*0.69, 0.4), 0xf4f1e8, { uv: SG.spare, wave: (a, b) => b < 0 ? 0.4 : 0 }); }
function teaHouse(x, z, ry) { at(x, gy(x, z), z, ry); const W = 34, D = 22, H = 11, w = 0x5a3c26; box(K.matte, W + 6, 1.6, D + 6, 0, 0.6, 0, 0x8a877c); box(K.matte, W, H, D, 0, H/2 + 1.4, 0, 0xeee4cc); for (let k = 0; k <= 6; k++) for (const b of [-1, 1]) box(K.wood, 0.7, H, 0.5, -W/2 + k*W/6, H/2 + 1.4, b*(D/2 + 0.1), w); for (const b of [-1, 1]) for (const y of [2.2, 7, H + 1]) box(K.wood, W, 0.5, 0.5, 0, y, b*(D/2 + 0.12), w); for (let k = 0; k < 6; k += 1) if (k%3 !== 2) K.glow.add(unitBox, mtx(-W/2 + (k + 0.5)*W/6, 4.6, D/2 + 0.08, 0, 0, 0, W/6 - 0.9, 4.2, 0.1), 0xffd8a0, { gain: 1.15 });
  const roof = (y, w0, d0, w1, d1, hh) => { const g = new THREE.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2, 1, 4, LOW ? 1 : 5, true); g.rotateY(Math.PI/4); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) + 0.5, k = Math.pow(v, 0.62); p.setXYZ(i, p.getX(i)*(w0 + (w1 - w0)*k), y + v*hh, p.getZ(i)*(d0 + (d1 - d0)*k)); } const q = g.toNonIndexed(); q.computeVertexNormals(); K.matte.add(q, null, 0x39424a); }; roof(H + 1.2, W + 12, D + 12, W*0.62, 2.4, 8.4); box(K.matte, W*0.66, 1, 1.6, 0, H + 10, 0, 0x2a3036); for (const k of [-1, 1]) { K.glow.add(new THREE.SphereGeometry(1.1, 10, 8), mtx(k*(W/2 + 2), H - 0.6, D/2 + 4, 0, 0, 0, 1, 1.25, 1), 0xff6a3a, { gain: 1.6 }); lampHere(k*(W/2 + 2), H - 0.6, D/2 + 4, 5, [0.5, 0.18, 0.08]); } sign("rush", 13, 3.2, 0, H - 0.6, D/2 + 0.6); }
function curveMirror(x, z, ry) { at(x, gy(x, z), z, ry); beam(K.matte, [0, 0, 0], [0, 10, 0], 0.32, 0xf07a1c, 8); K.matte.add(new THREE.CylinderGeometry(2.1, 2.1, 0.5, LOW ? 14 : 22), mtx(0, 11, 0.4, 0, Math.PI/2 + 0.12), 0xf07a1c); K.metal.add(new THREE.SphereGeometry(3.6, 16, 6, 0, 6.2832, 0, 0.53), mtx(0, 11, -2.35, 0, Math.PI/2 + 0.12), 0xdfe8ee); }
PLACES.touge = {
  rails: true, noTree: (x, z) => Math.hypot(x + 44, z - 52) < 24,
  props() {
    const w = WORLD.w*S, h = WORLD.h*S;
    // steel guard rails on both sides, all the way round
    const n = LOW ? 58 : 38; railRow([1, -1], 34, (a, b, sd, s) => { const x0 = a[0]*S, z0 = a[2]*S, x1 = b[0]*S, z1 = b[2]*S, y0 = gy(x0, z0), y1 = gy(x1, z1); at(0, 0, 0); for (const q of [1.55, 2.25]) beam(K.metal, [x0, y0 + q, z0], [x1, y1 + q, z1], 0.34, 0xa9b0b5, LOW ? 4 : 5, 0.34, false); box(K.metal, 0.5, 2.6, 0.5, x0, y0 + 1.2, z0, 0xaeb4b8); if (((s/n) | 0)%3 === 0) { const t = Math.atan2(x1 - x0, z1 - z0); K.glow.add(unitBox, mtx(x0, y0 + 2.75, z0, t, 0, 0, 0.5, 0.34, 0.4), sd > 0 ? 0xff7a1a : 0xf4f4f4, { gain: 1.2 }); } const m = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2])/22); for (let k = 0; k < m; k++) treeCols.push({ x: a[0] + (b[0] - a[0])*k/m, y: a[2] + (b[2] - a[2])*k/m, r: 9 }); wPlaced.push({ x: a[0], y: a[2], r: 5 }); keepOut.push({ x: a[0], y: a[2], r: 14 }); }, n);
    for (const c of CORNERS) { const t = T[c.i], p = edge(t, -c.dir*(TW/2 + 58), 0); if (trackDist(p[0], p[2]) > TW/2 + 50) { const q = T[(c.i0 - 6 + N)%N]; curveMirror(p[0]*S, p[2]*S, Math.atan2(q.x - p[0], q.y - p[2])); claim(p[0], p[2], 12, 8); } }
    place(teaHouse, 150, 125, 25, -0.5, 0); { const p = spot(92, 80, 15); if (p) { redGate(p[0], p[1], 0.5); claim(p[0]/S, p[1]/S, 150, 0); for (const s of [-1, 1]) for (const k of [0, 1]) { const x = p[0] + Math.cos(0.5)*s*9 + Math.sin(0.5)*(9 + k*9), z = p[1] - Math.sin(0.5)*s*9 + Math.cos(0.5)*(9 + k*9); if (trackDist(x/S, z/S) > TW/2 + 55) { lantern(x, z, 0.8); claim(x/S, z/S, 24, 16); } } } }
    redGate(-44, 52, Math.PI/2, 34, 30); claim(-440, 520, 220); for (const [x, z] of [[118, 172], [196, 96], [232, 130], [70, 130], [172, 190], [150, 64], [226, 190]]) { const p = spot(x, z, 4); if (p) { lantern(p[0], p[1]); claim(p[0]/S, p[1]/S, 28, 18); } }
    for (const [x, z, R, H] of [[w + 30, 70, 14, 30], [w + 44, 120, 18, 40], [120, -40, 16, 34], [200, -46, 20, 44]]) { rockColumn(x, z, R, H, x); claim(x/S, z/S, R*13, R*11); }
  },
  barrier() {},
  fence(x0, z0, x1, z1, c, st, ry) { for (let k = 0; k < c; k++) { const f = (k + 0.5)/c, x = x0 + (x1 - x0)*f, z = z0 + (z1 - z0)*f; at(x, gy(x, z), z, ry); beam(K.wood, [-st/2, -1, 0], [-st/2, 4.2, 0], 0.45, 0x6a4a30, LOW ? 5 : 7, 0.42); K.matte.add(new THREE.ConeGeometry(0.56, 0.7, 6), mtx(-st/2, 4.5, 0), 0x3a2c22); const y0 = 0, y1 = gy(x + Math.cos(ry)*st, z - Math.sin(ry)*st) - gy(x, z); for (const q of [1.7, 3.4]) beam(K.wood, [-st/2 - 0.3, q + y0, 0], [st/2 + 0.3, q + y1*0.5, 0], 0.24, 0x7d5a3c, 5); } },
  nature() {
    natBegin();
    const taken = buildTrees({ n: 170, gap: 100, seed: 8.2, lo: 0.30, hi: 0.52, warm: 0.6, near: 125, nFar: 620, far: 330, gapFar: 95,
      mix: [["maple_r", 0.32, 18, 27], ["maple_o", 0.28, 16, 24], ["maple_y", 0.18, 16, 23], ["firt", 0.22, 28, 40]], farMix: [["maple_r", 0.24, 18, 27], ["maple_o", 0.24, 16, 24], ["maple_y", 0.14, 16, 23], ["firt", 0.38, 28, 42]],
      nBush: 90, bushMix: [["bush", 0.5, 3, 6], ["rooi", 0.5, 2.4, 4]] });
    natRnd = 4242; natRocks("moss", natRockPts(54, 118, taken, 2, 6, 0.2), 0xffffff, false);
    natGrassBuild({ file: "g_farm", cells: [0.5, 0.44, 0.04, 0.02], n: [500, 2200, 5200], size: 1.5, root: 0x6a6428, tint: 0xf6f0a0, boost: 1.8, dens: (x, y) => 0.15 + 0.7*sstep(0.40, 0.58, fbm(x/150 + 5, y/150, 3)) });
    natEnd();
  },
};

// ---------- Old Airfield ----------
function hangar(x, z, ry, W, D, c, open) {
  at(x, gy(x, z) - 0.3, z, ry); const n = LOW ? 12 : 24, H = W*0.42, arc = (r, o) => { const pos = [], uv = [], ix = []; for (let k = 0; k <= n; k++) { const a = Math.PI*k/n, X = Math.cos(a)*W/2*r, Y = Math.sin(a)*H*r; pos.push(X, Y, -D/2, X, Y, D/2); uv.push(1, k/n, 1 + D/2.2, k/n); if (k) { const q = (k - 1)*2; ix.push(...(o ? [q, q + 2, q + 1, q + 1, q + 2, q + 3] : [q, q + 1, q + 2, q + 1, q + 3, q + 2])); } } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  K.cont.add(arc(1, true), null, c); K.cont.add(arc(0.985, false), null, 0x4a4d50); const wall = (zz, hole) => { const sh = new THREE.Shape(); sh.moveTo(W/2, 0); for (let k = 0; k <= n; k++) sh.lineTo(Math.cos(Math.PI*k/n)*W/2, Math.sin(Math.PI*k/n)*H); if (hole) { const p = new THREE.Path(), a = W*0.36, b = H*0.72; p.moveTo(-a, 0.1); p.lineTo(-a, b); p.lineTo(a, b); p.lineTo(a, 0.1); p.lineTo(-a, 0.1); sh.holes.push(p); } const g = new THREE.ExtrudeGeometry(sh, { depth: 0.6, bevelEnabled: false }); K.matte.add(g, mtx(0, 0, zz), 0xd6d2c4); }; wall(-D/2, false); wall(D/2 - 0.6, open);
  if (open) for (const s of [-1, 1]) { box(K.cont, W*0.17, H*0.72, 0.6, s*W*0.41, H*0.36, D/2 + 0.6, 0x5f7f8c); box(K.matte, W*0.74, 0.8, 0.9, 0, H*0.73, D/2 + 0.4, 0x3a3d42); } else for (let k = -2; k < 2; k++) K.cont.add(unitBox, mtx((k + 0.5)*W*0.18, H*0.36, D/2 + 0.4, 0, 0, 0, W*0.175, H*0.72, 0.6), k%2 ? 0x5f7f8c : 0x6b8c99, { uv: [1, 0, 5, 1] }); sign("rush", W*0.32, W*0.08, 0, H*0.83, D/2 + 0.8);
}
function controlTower(x, z) { at(x, gy(x, z), z, 0.3); box(K.matte, 30, 11, 20, 9, 5.5, 0, 0xe6e0d0); box(K.matte, 31, 0.9, 21, 9, 11.4, 0, 0x7a7d80); for (let k = 0; k < 5; k++) box(K.matte, 3.6, 3.6, 0.3, -2 + k*5.4, 6, 10.1, 0x26343e); K.matte.add(new THREE.CylinderGeometry(5.6, 6.4, 40, 8), mtx(-6, 20, 0), 0xe6e0d0); for (let k = 0; k < 4; k++) K.matte.add(new THREE.CylinderGeometry(5.98 - k*0.12, 6.0 - k*0.12, 2.2, 8), mtx(-6, 14 + k*7, 0), k%2 ? 0xe6e0d0 : 0xc8371c); K.matte.add(new THREE.CylinderGeometry(9, 7, 2, 8), mtx(-6, 41, 0), 0x7a7d80); K.glass.add(new THREE.CylinderGeometry(9.2, 7.8, 7, 8, 1, true), mtx(-6, 45.5, 0), 0x7fb0c4); K.matte.add(new THREE.CylinderGeometry(4, 4, 6.8, 8), mtx(-6, 45.4, 0), 0x3a4650); for (let k = 0; k < 8; k++) { const a = (k + 0.5)/8*6.283; beam(K.matte, [-6 + Math.sin(a)*7.8, 42, Math.cos(a)*7.8], [-6 + Math.sin(a)*9.2, 49, Math.cos(a)*9.2], 0.25, 0xf1ece0, 4); } K.matte.add(new THREE.CylinderGeometry(8.4, 10, 1.6, 8), mtx(-6, 49.6, 0), 0xc8371c); beam(K.metal, [-6, 50, 0], [-6, 64, 0], 0.25, 0xd4d8dc, 4); K.blink.add(new THREE.SphereGeometry(0.8, 8, 6), mtx(-6, 64.4, 0), 0xff2a18, { gain: 5, wave: () => 0.1 }); }
function propPlane(x, z, ry, c, c2, s = 1) {        // small high-wing plane, nose along +x
  const y = gy(x, z); frameM = mtx(x, y, z, ry, 0, 0.0, s, s, s).clone(); loft(K.matte, [[9, 5.2, 0.4, 0.4], [8.4, 5.2, 1.5, 1.5], [5.5, 5.3, 2.0, 2.1], [2.5, 5.9, 2.1, 2.7], [-2, 6.0, 2.0, 2.6], [-6, 5.7, 1.3, 1.6], [-14, 5.9, 0.45, 0.8], [-15.6, 6.0, 0.15, 0.5]], 2.7, c); loft(K.matte, [[8.0, 4.9, 1.58, 0.3], [2.5, 4.9, 2.2, 0.34], [-6, 5.2, 1.44, 0.3], [-14, 5.8, 0.52, 0.2]], 3, c2);
  loft(K.glass, [[4.4, 7.2, 1.7, 0.7], [3.2, 7.6, 2.0, 1.1], [-1.8, 7.6, 2.0, 1.05], [-3.2, 7.1, 1.6, 0.7]], 4, 0x4a6a78); for (const sd of [-1, 1]) { panel(K.matte, 4.6, 3.2, 18.5, 0.6, -0.3, mtx(1.2, 8.7, 0, sd > 0 ? 0 : 0, 0, 0, 1, 1, sd), sd > 0 ? c : c); panel(K.matte, 1.2, 1.0, 4, 0.66, 0, mtx(1.0, 8.72, sd*14.6, 0, 0, 0, 3.4, 1, sd), c2); beam(K.metal, [0.8, 4.4, sd*1.9], [0.8, 8.5, sd*9], 0.16, 0xd4d8dc, 5); panel(K.matte, 3.0, 1.9, 6, 0.36, -0.5, mtx(-13.6, 6.3, 0, 0, 0, 0, 1, 1, sd), c); beam(K.metal, [1.0, 4, sd*1.6], [0.6, 1.3, sd*4], 0.2, 0x8b9096, 5); K.matte.add(new THREE.CylinderGeometry(1.15, 1.15, 0.8, 14), mtx(0.6, 1.15, sd*4.2, 0, Math.PI/2), 0x1a1b1e); }
  panel(K.matte, 4.4, 2.0, 5.4, 0.4, -1.6, mtx(-13.4, 6.4, 0, 0, -Math.PI/2), c2); K.matte.add(new THREE.CylinderGeometry(0.8, 0.8, 0.6, 12), mtx(7, 0.8, 0, 0, Math.PI/2), 0x1a1b1e); beam(K.metal, [7, 0.8, 0], [7.2, 4.2, 0], 0.18, 0x8b9096, 5); K.matte.add(new THREE.ConeGeometry(0.62, 1.4, 10), mtx(9.6, 5.2, 0, 0, 0, -Math.PI/2), c2); for (const a of [0.5, 0.5 + Math.PI]) box(K.matte, 0.14, 4.6, 0.6, 9.3, 5.2 + Math.cos(a)*2.3, Math.sin(a)*2.3, 0x23262c, 0, a); frameM = new THREE.Matrix4();
}
function oldLiner(x, z, ry, c2 = 0xc8371c) {      // retired twin-engine airliner on its tail wheel
  const y = gy(x, z); frameM = mtx(x, y + 1.2, z, ry, 0, 0.13).clone(); const c = 0xd9dcdc; loft(K.metal, [[30, 11.4, 0.5, 0.5], [29, 11.5, 1.9, 1.9], [25, 11.8, 3.6, 3.8], [19, 12.2, 4.3, 4.7], [-6, 12.2, 4.3, 4.7], [-20, 13.0, 2.7, 3.2], [-33, 14.4, 0.8, 1.4], [-35, 14.6, 0.2, 0.6]], 2.1, c, mtx(0, 0, 0), LOW ? 12 : 24); loft(K.matte, [[26, 12.4, 3.86, 0.5], [19, 12.6, 4.42, 0.5], [-6, 12.6, 4.42, 0.5], [-20, 13.3, 2.82, 0.42], [-33, 14.6, 0.95, 0.3]], 3, c2); for (const s of [-1, 1]) { for (let k = 0; k < 8; k++) box(K.matte, 1.5, 1.5, 0.3, 15 - k*3.4, 14, s*4.16, 0x1c2830, 0, s*0.35); box(K.glass, 3, 1.7, 2.6, 24.6, 14.6, s*1.6, 0x3a5a68, s*0.35);
    panel(K.metal, 13, 5, 42, 1.5, -5, mtx(4, 9.4, s*2, 0, s*-0.07, 0, 1, 1, s), c); const ez = s*13; loft(K.metal, [[16, 10.6, 1.1, 1.1], [15.4, 10.6, 2.3, 2.3], [9, 10.5, 2.5, 2.6], [0, 10.6, 1.0, 1.2]], 2, 0xc3c7c8, mtx(0, 0, ez)); K.matte.add(new THREE.CylinderGeometry(2.1, 2.1, 0.2, 16), mtx(15.7, 10.6, ez, 0, 0, Math.PI/2), 0x23262c); for (let k = 0; k < 3; k++) { const a = k*2.094 + s; box(K.matte, 0.2, 5.4, 0.8, 16.4, 10.6 + Math.cos(a)*2.7, ez + Math.sin(a)*2.7, 0x23262c, 0, a); } beam(K.metal, [9, 9, ez], [9.6, 2.2, ez], 0.45, 0x8b9096, 6); K.matte.add(new THREE.CylinderGeometry(2.3, 2.3, 1.5, 16), mtx(9.6, 1.4, ez, 0, Math.PI/2), 0x1a1b1e);
    panel(K.metal, 7, 3.4, 13, 0.7, -1.6, mtx(-30, 15, 0, 0, 0, 0, 1, 1, s), c); } panel(K.matte, 9, 4, 13, 0.7, -4, mtx(-29, 15, 0, 0, -Math.PI/2), c2); beam(K.metal, [-28, 13, 0], [-28.4, 3.6, 0], 0.3, 0x8b9096, 5); K.matte.add(new THREE.CylinderGeometry(1.0, 1.0, 0.7, 12), mtx(-28.4, 3.4, 0, 0, Math.PI/2), 0x1a1b1e); frameM = new THREE.Matrix4();
}
function windsock(x, z) { at(x, gy(x, z), z); beam(K.metal, [0, 0, 0], [0, 19, 0], 0.26, 0xf4f1e8, 6); for (let k = 0; k < 5; k++) K.cloth.add(new THREE.CylinderGeometry(1.7 - k*0.24, 1.46 - k*0.24, 2.6, 10, 1, true), mtx(1.5 + k*2.6, 18.2 - k*0.35, 0, 0, 0, Math.PI/2 - 0.13), k%2 ? 0xf4f1e8 : 0xf0601a, { uv: SG.spare, wave: () => 0.10 + k*0.10 }); claim(x/S, z/S, 24, 8); }
function fuelTruck(x, z, ry) { at(x, gy(x, z), z, ry); const y = 0xf2c21a; for (const a of [9, -3, -8]) for (const s of [-1, 1]) K.matte.add(new THREE.CylinderGeometry(1.9, 1.9, 1.8, 14), mtx(a, 1.9, s*3.4, 0, Math.PI/2), 0x1a1b1e); box(K.matte, 26, 1.2, 5, 0, 3.4, 0, 0x23262c); box(K.matte, 6.4, 7.4, 7.6, 10, 7, 0, y); box(K.glass, 0.3, 3, 6.8, 13.3, 8.8, 0, 0x7fb0c4); box(K.glass, 4, 2.8, 7.8, 10.6, 8.8, 0, 0x7fb0c4); loft(K.matte, [[5.6, 7.6, 0.4, 0.4], [5.4, 7.6, 3.7, 3.3], [-12.4, 7.6, 3.7, 3.3], [-12.6, 7.6, 0.4, 0.4]], 2.6, 0xe9e7e2); for (const a of [2, -4, -10]) loft(K.matte, [[a, 7.6, 3.8, 3.4], [a - 0.7, 7.6, 3.8, 3.4]], 2.6, 0xc8371c); }
// RC club drag strip: canopies and pit tables along the strip, people standing at the rail, foot boards. Nothing full size
function footBoard(s, txt, sd) { const t = T[0], p = trackAt(s), e = sd*(TW/2 + 26), x = (p.x - Math.sin(t.a)*e)*S, z = (p.y + Math.cos(t.a)*e)*S, y = gy(x, z); at(x, y, z, -Math.PI/2); for (const q of [-1.1, 1.1]) beam(K.metal, [q, 0, -0.1], [q, 2.2, -0.1], 0.08, 0xb9bec4, 5); box(K.matte, 3.4, 1.5, 0.16, 0, 1.75, -0.12, 0x12161e);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.3), new THREE.MeshBasicMaterial({ fog: false, map: canvasTex(256, 104, (c, w, h) => { c.fillStyle = "#12161e"; c.fillRect(0, 0, w, h); c.fillStyle = "#ff6a1f"; c.fillRect(0, 0, w, 8); c.fillStyle = "#fff"; c.font = "900 italic 64px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(txt, w/2, h/2 + 6); }) })); m.position.set(0, 1.75, 0).applyMatrix4(frameM); m.rotation.y = -Math.PI/2; world.add(m); }
PLACES.dragpark = {
  noTree: (x, z) => x > -75 && x < WORLD.w*S + 12 && z > -16 && z < WORLD.h*S + 60,
  props() {
    const w = WORLD.w*S, z0 = T[0].y*S, x0 = T[0].x*S, out = z0 + TW/2*S, col = [0xe8450f, 0x1f5fd0, 0xf2f2ee, 0x23262c, 0xf2c21a];
    for (const [ft, tx] of [[33, "33 FT"], [66, "66 FT"], [132, "132 FT"], [200, "200 FT"], [330, "330 FT"]]) for (const sd of [-1, 1]) footBoard(ft*13.64, tx, sd);
    // people at the rail: outside the strip and on the grass in the middle
    for (const [a, b] of [[8, 118], [128, 230]]) { crowdLine(x0 + a, out + 13, x0 + b, out + 13, Math.PI, LOW ? 6 : 20); crowdLine(x0 + a, z0 - TW/2*S - 13, x0 + b, z0 - TW/2*S - 13, 0, LOW ? 4 : 14); }
    for (const zz of [out + 9.6, z0 - TW/2*S - 9.6]) for (let x = x0 - 6; x < x0 + 250; x += 9) { at(x, gy(x, zz), zz); beam(K.metal, [0, 0, 0], [0, 4.2, 0], 0.16, 0x2a2f38, 6); for (const q of [2.1, 4.1]) beam(K.metal, [0, q, 0], [9, q, 0], q > 3 ? 0.16 : 0.09, q > 3 ? 0xff5a1f : 0x8f98a3, 5); }
    for (let x = x0 - 10; x < x0 + 270; x += 12) for (const zz of [out + 11, z0 - TW/2*S - 11]) claim(x/S, zz/S, 60);
    // pits: a row of canopies behind the people
    for (let k = 0; k < (LOW ? 5 : 9); k++) { const x = x0 + 14 + k*(LOW ? 52 : 29); tent(x, z0 - TW/2*S - 27, 0, col[k%5]); claim(x/S, (z0 - TW/2*S - 27)/S, 130); }
  },
  fence(x0, z0, x1, z1, c, st, ry) { for (let k = 0; k < c; k++) { const f = (k + 0.5)/c, x = x0 + (x1 - x0)*f, z = z0 + (z1 - z0)*f; at(x, gy(x, z), z, ry); beam(K.metal, [-st/2, 0, 0], [-st/2, 4.6, 0], 0.22, 0x2a2f38, 6); box(K.matte, st + 0.1, 0.36, 0.24, 0, 4.45, 0, k%3 ? 0x23272e : 0xff5a1f); for (const q of [1.5, 3]) beam(K.metal, [-st/2, q, 0], [st/2, q, 0], 0.08, 0x8f98a3, 4); if (k%5 === 0) sign(SPON[k%6], st - 0.8, 2.8, 0, 2.3, 0.22); } },
  nature() {
    natBegin();
    buildTrees({ n: 14, gap: 260, seed: 5.1, lo: 0.44, hi: 0.62, warm: 0.5, near: 260, nFar: 260, far: 340, gapFar: 120, mix: [["jaca", 0.5, 20, 28], ["small", 0.5, 16, 22]], farMix: [["jaca", 0.36, 20, 30], ["small", 0.30, 16, 24], ["firt", 0.34, 28, 40]], nBush: 50, bushMix: [["bush", 0.5, 3, 6], ["bush2", 0.5, 2.4, 4]] });
    natRnd = 4242; natGrassBuild({ file: "g_farm", cells: [0.4, 0.36, 0.14, 0.10], n: [700, 2800, 6500], size: 1.3, root: 0x6a7030, tint: 0xf6f0a8, boost: 1.95, dens: (x, y) => x < 25 ? 0 : 0.35 + 0.6*sstep(0.36, 0.56, fbm(x/170 + 5, y/170, 3)) });
    natEnd();
  },
};
PLACES.airfield = {
  noTree: (x, z) => x < 4 && x > -165 && z > -75 && z < WORLD.h*S + 45 || z > WORLD.h*S && z < WORLD.h*S + 105 && x > WORLD.w*S*0.40 && x < WORLD.w*S*0.95 || z < 0 && z > -110 && x > WORLD.w*S*0.36 && x < WORLD.w*S*0.88,
  props() {
    const w = WORLD.w*S, h = WORLD.h*S;
    hangar(-118, 40, Math.PI/2, 62, 58, 0x8fa39a, true); hangar(-118, 112, Math.PI/2, 62, 58, 0xa8927a, false); hangar(-118, 184, Math.PI/2, 62, 58, 0x7f97a4, true); controlTower(-62, -44);
    hangar(w*0.56, h + 62, Math.PI, 66, 54, 0x8fa39a, true); hangar(w*0.80, h + 62, Math.PI, 66, 54, 0xa8927a, false);
    propPlane(-60, 70, 0.5, 0xf1ece0, 0x1f5fd0, 1.25); propPlane(-62, 14, -0.3, 0xf2c21a, 0x23262c, 1.25); propPlane(w*0.44, -40, 1.9, 0xf1ece0, 0xc8371c, 1.3); oldLiner(w*0.70, -62, -2.5, 0x1f5fd0); propPlane(w + 44, 90, 2.7, 0xe9e7e2, 0x2a8a56, 1.3);
    for (const [x, z, r] of [[-60, 70, 200], [-62, 14, 200], [w*0.44, -40, 230], [w*0.70, -62, 460], [w + 44, 90, 230], [-118, 40, 420], [-118, 112, 420], [-118, 184, 420], [-62, -44, 260], [w*0.56, h + 62, 460], [w*0.80, h + 62, 460]]) claim(x/S, z/S, r);
    place((x, z, r) => oldLiner(x, z, r), 112, 100, 41, 0.7, 0); for (const [x, z, r, a, b] of [[190, 150, 0.4, 0xc8371c, 0xf1ece0], [300, 105, 2.4, 0xf1ece0, 0xe08a1a], [96, 160, -0.8, 0x2f6f9a, 0xf1ece0], [262, 74, 1.2, 0xf2c21a, 0x23262c]]) place((x, z, r) => propPlane(x, z, r, a, b, 1.05), x, z, 20, r, -1);
    place(fuelTruck, 150, 128, 15, 0.9, 0); place(fuelTruck, 268, 130, 15, 2.2, 0); for (const [x, z] of [[60, 60], [228, 146], [w - 24, h - 40]]) { const p = spot(x, z, 3); if (p) windsock(p[0], p[1]); }
    // low runway lights along both edges, and sandbags of drums and cones on the bends
    let k = 0; for (let s = 40; s < LEN; s += LOW ? 260 : 130) for (const sd of [1, -1]) { const p = edge(atS(s), sd*(TW/2 + 16), 0); if (trackDist(p[0], p[2]) < TW/2 + 12) continue; at(p[0]*S, 0, p[2]*S); K.matte.add(new THREE.CylinderGeometry(0.42, 0.56, 0.7, 8), mtx(0, 0.35, 0), 0xf2b41a); K.glow.add(new THREE.SphereGeometry(0.34, 8, 5), mtx(0, 0.8, 0), sd > 0 ? 0xffffff : 0xffe0a0, { gain: 1.6 }); }
    for (const [x, z] of [[130, 60], [210, 170], [306, 140], [70, 190]]) { const p = spot(x, z, 7); if (!p) continue; for (const [a, b, l] of [[0, 0, 0], [3.2, 0.4, 0], [1.5, 3, 0], [6.6, 1.5, 1]]) { at(p[0] + a - 2, gy(p[0], p[1]) + (l ? 1.5 : 0), p[1] + b, a); K.metal.add(barrelGeo(), mtx(0, 0, 0, 0, l*Math.PI/2, 0, 1.4, 1.7, 1.4), [0xc8371c, 0x2f6f9a, 0xe08a1a][k++%3]); } claim(p[0]/S, p[1]/S, 70, 50); }
  },
  fence(x0, z0, x1, z1, c, st, ry) { for (let k = 0; k < c; k++) { const f = (k + 0.5)/c, x = x0 + (x1 - x0)*f, z = z0 + (z1 - z0)*f, y = gy(x, z); at(x, y, z, ry); box(K.matte, 0.7, 6, 0.7, -st/2, 2.8, 0, 0xc8c4b8); beam(K.matte, [-st/2, 5.7, 0], [-st/2, 7, 0.9], 0.24, 0xc8c4b8, 4); for (const q of LOW ? [2, 4.4] : [1.2, 2.4, 3.6, 4.8, 6.4]) beam(K.metal, [-st/2, q, q > 6 ? 0.7 : 0], [st/2, q, q > 6 ? 0.7 : 0], 0.07, 0x9aa1a6, 3); if (k%9 === 4) { box(K.matte, st*0.8, 3, 0.2, 0, 3.2, 0, 0x2a2c31); for (const s of [1, -1]) sign(SPON[k%6], st*0.76, 2.8, 0, 3.2, s*0.14, s > 0 ? 0 : Math.PI); } } },
  nature() {
    natBegin();
    const taken = buildTrees({ n: 16, gap: 260, seed: 5.1, lo: 0.44, hi: 0.62, warm: 0.5, near: 260, nFar: 330, far: 340, gapFar: 120, mix: [["jaca", 0.5, 20, 28], ["small", 0.5, 16, 22]], farMix: [["jaca", 0.36, 20, 30], ["small", 0.30, 16, 24], ["firt", 0.34, 28, 40]], nBush: 70, bushMix: [["bush", 0.5, 3, 6], ["bush2", 0.5, 2.4, 4]] });
    natRnd = 4242; natRocks("moss", natRockPts(12, 140, taken, 1.6, 3.5, 0), 0xffffff, false);
    natGrassBuild({ file: "g_farm", cells: [0.4, 0.36, 0.14, 0.10], n: [900, 3800, 9000], size: 1.7, root: 0x6a7030, tint: 0xf6f0a8, boost: 1.95, dens: (x, y) => x < 25 ? 0 : 0.35 + 0.6*sstep(0.36, 0.56, fbm(x/170 + 5, y/170, 3)) });
    natEnd();
  },
};

// ---------- Neon Nights ----------
// the low houses between the roads: lit windows like the skyline, a shop on the ground floor, tubes of light along the roof
const NEON = [0xff2f9a, 0x24c8f2, 0xffa21f, 0x8a5cff, 0x2ff0a0], neonLit = (c, k) => { const q = new THREE.Color(c); return [q.r*k, q.g*k, q.b*k]; };
function tubeBox(w, d, y, c, r = 0.22) { for (const s of [-1, 1]) { K.glow.add(unitBox, mtx(0, y, s*d/2, 0, 0, 0, w, r, r), c, { gain: 2.6 }); K.glow.add(unitBox, mtx(s*w/2, y, 0, 0, 0, 0, r, r, d), c, { gain: 2.6 }); } }
function neonHouse(x, z, W, D, H, n) {
  const c = NEON[n%5], c2 = NEON[(n + 1)%5], wall = [0x2b2d38, 0x3a2f3e, 0x26343c, 0x3a3630][n%4]; at(x, gy(x, z), z); box(K.matte, W, 6.4, D, 0, 3.2, 0, wall); box(K.matte, W + 1.2, 0.8, D + 1.2, 0, 6.8, 0, 0x17181d); box(K.matte, W + 0.6, 1.4, D + 0.6, 0, H + 0.5, 0, 0x17181d); tubeBox(W + 1.3, D + 1.3, 6.8, c2, 0.24); tubeBox(W + 0.8, D + 0.8, H + 1.2, c, 0.28);
  for (const [w, d, r] of [[W, D, 0], [W, D, Math.PI], [D, W, Math.PI/2], [D, W, -Math.PI/2]]) { const F = frameM; frameM = F.clone().multiply(mtx(0, 0, 0, r)); const k = Math.max(1, Math.floor(w/7)), s = w/k;
    for (let i = 0; i < k; i++) { const a = -w/2 + (i + 0.5)*s, door = i === (n + (r > 0 ? 1 : 0))%k; K.glow.add(unitBox, mtx(a, door ? 2.5 : 3.0, d/2 + 0.05, 0, 0, 0, door ? 2.4 : s - 1.4, door ? 4.6 : 3.6, 0.1), door ? 0x9fd8ff : [0xffd9a0, 0xffc4dc, 0xcfe6ff][(i + n)%3], { gain: door ? 0.5 : 0.85 }); if (!door) box(K.matte, 0.22, 3.6, 0.2, a, 3.0, d/2 + 0.12, 0x17181d); }
    if (!LOW || r === 0) { const m = Math.min(11, w*0.62); box(K.matte, m + 0.7, m*0.5 + 0.7, 0.5, 0, 6.9 + m*0.25 + 1, d/2 + 0.7, 0x121318); sign(SPON[(n + (r ? 2 : 0) + (r > 1 ? 1 : 0))%6], m, m*0.5, 0, 6.9 + m*0.25 + 1, d/2 + 1.0); for (const s2 of [-1, 1]) { K.glow.add(unitBox, mtx(0, 7.9 + m*0.25 + s2*(m*0.25 + 0.25), d/2 + 1.0, 0, 0, 0, m + 0.7, 0.2, 0.2), c, { gain: 3 }); K.glow.add(unitBox, mtx(s2*(m/2 + 0.25), 7.9 + m*0.25, d/2 + 1.0, 0, 0, 0, 0.2, m*0.5 + 0.7, 0.2), c, { gain: 3 }); } }
    frameM = F; }
  for (let k = 0; k < 3; k++) { const a = (hash2(n, k) - 0.5)*W*0.6, b = (hash2(k, n + 9) - 0.5)*D*0.6; box(K.metal, 3.4, 2.2, 2.8, a, H + 2, b, 0x6d757b); } lampHere(0, 6.8, D/2 + 1.5, 9, neonLit(c2, 0.30)); lampHere(0, 6.8, -D/2 - 1.5, 9, neonLit(c, 0.30)); lamps.push({ x, z, r: Math.hypot(W, D)*0.62, c: neonLit(c, 1.1) }); claim(x/S, z/S, Math.hypot(W, D)/2/S + 14, Math.min(W, D)/2/S + 14);
}
function neonGate(i, n) {      // an arch of light over the road
  const t = T[i], half = TW*S/2 + 6, H = 13.5, c = NEON[n%5], c2 = NEON[(n + 1)%5]; at(t.x*S, 0, t.y*S, -t.a - Math.PI/2);
  for (const s of [-1, 1]) { box(K.matte, 2.6, 1.4, 5, s*half, 0.6, 0, 0x3a3c46); const p = edge(t, s*half/S, 0); claim(p[0], p[2], 24, 18); for (const z of [-1.4, 1.4]) { beam(K.metal, [s*half, 1, z], [s*half, H, z], 0.42, 0x2a2c33, 6); beam(K.metal, [s*half, H, z], [s*(half - 5), H + 4, z], 0.42, 0x2a2c33, 6); } }
  for (const z of [-1.4, 1.4]) beam(K.metal, [-half + 5, H + 4, z], [half - 5, H + 4, z], 0.42, 0x2a2c33, 6);
  for (const [z, q, col] of [[1.9, 0, c], [-1.9, 0, c], [1.9, -0.9, c2], [-1.9, -0.9, c2]]) { const P = [[-half - q, 1.4], [-half - q, H + q*0.4], [-half + 5 - q*0.4, H + 4 + q], [half - 5 + q*0.4, H + 4 + q], [half + q, H + q*0.4], [half + q, 1.4]]; for (let k = 0; k < 5; k++) beam(K.glow, [...P[k], z], [...P[k + 1], z], 0.17, new THREE.Color(col).multiplyScalar(2.6), 5); }
  sign(SPON[(n*2 + 1)%6], 7, 3.4, 0, H + 1.6, 1.5); sign(SPON[(n*2 + 1)%6], 7, 3.4, 0, H + 1.6, -1.5, Math.PI); for (const s of [-1, 1]) lampHere(s*(half - 3), H + 2, 0, 12, neonLit(s > 0 ? c : c2, 0.4)); lamps.push({ x: t.x*S, z: t.y*S, r: 15, c: neonLit(c, 1.5) }, { x: t.x*S, z: t.y*S, r: 9, c: neonLit(c2, 1.0) });
}
function streetLight(x, z, tx, tz, cool) {
  const ry = Math.atan2(tx - x, tz - z), c = cool ? COOL : WARM, H = 17; at(x, gy(x, z), z, ry); box(K.matte, 1.6, 0.9, 1.6, 0, 0.4, 0, 0x2a2c33); beam(K.metal, [0, 0.5, 0], [0, H, 0], 0.3, 0x3a3d46, 7, 0.18); beam(K.metal, [0, H, 0], [0, H + 1.1, 5.4], 0.18, 0x3a3d46, 6); box(K.matte, 1.5, 0.4, 3.6, 0, H + 1.2, 6, 0x23262c); K.glow.add(unitBox, mtx(0, H + 0.96, 6, 0, 0, 0, 1.15, 0.12, 3), cool ? 0xdcebff : 0xffe2b0, { gain: 6 });
  lampHere(0, H + 0.7, 6, 7, lit(c, 0.7)); const L = new THREE.Vector3(0, 0, 9).applyMatrix4(frameM); lamps.push({ x: L.x, z: L.z, r: 15, c: lit(c, 1.55) }); claim(x/S, z/S, 14, 10);
}
function snackVan(x, z, ry, c) { at(x, gy(x, z), z, ry); for (const a of [-5.4, 5]) for (const s of [-1, 1]) K.matte.add(new THREE.CylinderGeometry(1.35, 1.35, 1, 14), mtx(a, 1.35, s*3.1, 0, Math.PI/2), 0x121316); box(K.matte, 15, 8, 6.8, -1.4, 5.4, 0, c); box(K.matte, 4.4, 4.6, 6.4, 8, 3.7, 0, c); box(K.glass, 0.3, 2.4, 5.4, 10.2, 5, 0, 0x7fa0b4); box(K.matte, 15.2, 0.7, 7, -1.4, 3, 0, 0xf4f1e8); K.glow.add(unitBox, mtx(-1.6, 6.2, 3.45, 0, 0, 0, 9, 3, 0.12), 0xffdfa8, { gain: 1.5 }); box(K.matte, 9.6, 0.3, 1.6, -1.6, 4.5, 4.1, 0xd8dadc); for (let k = 0; k < 6; k++) box(K.cloth, 1.6, 0.16, 3.4, -5.6 + k*1.6, 8.6, 5, k%2 ? 0xf4f1e8 : 0xd8261c, 0, 0.3); lampHere(-1.6, 6.2, 4, 7, lit(WARM, 0.4)); const p = new THREE.Vector3(-1.6, 0, 6).applyMatrix4(frameM); lamps.push({ x: p.x, z: p.z, r: 8, c: lit(WARM, 1.2) }); for (const k of [-3.6, 0.4]) { const q = new THREE.Vector3(k, 0, 8).applyMatrix4(frameM); person("stand", q.x, gy(q.x, q.z), q.z, ry + Math.PI + k*0.1); } }
// which parts of the road (every 6th sample) would a round building hide from the camera on the driver stand?
function hides(x, z, R, H) { const e = standPos(), out = []; for (let i = 0; i < N; i += 6) { const dx = T[i].x*S - e.x, dz = T[i].y*S - e.z, L2 = dx*dx + dz*dz, f = ((x - e.x)*dx + (z - e.z)*dz)/L2; if (f <= 0 || f >= 1) continue; if (Math.hypot(e.x + dx*f - x, e.z + dz*f - z) < R && H > e.y + (1.5 - e.y)*Math.min(1, f + R/Math.sqrt(L2))) out.push(i); } return out; }
// straightest sample of the road between two samples
const straightest = (a, b) => { let best = a; for (let i = a; i < b; i++) if (Math.abs(CURV[i]) < Math.abs(CURV[best])) best = i; return best; };
PLACES.neon = {
  rails: true, barrier() {},
  props() {
    const w = WORLD.w*S, h = WORLD.h*S, houses = [], roof = LOW ? 16 : 1e3; let n = 0; skyline(LOW ? 48 : 90);
    [[60, 235], [140, 235], [205, 330], [420, 480], [560, 625], [700, 760], [860, 930]].forEach(([a, b], k) => { if (a > N - 6) return; const i = straightest(a, Math.min(b, N - 1)); if (k !== 2 && k !== 5 && [1, -1].every(s => { const p = edge(T[i], s*(TW/2 + 60), 0); return isFree(p[0], p[2], 26, TW/2 + 28); })) neonGate(i, n++); });
    // low walls with a line of light, close to the road like a real street race
    const st = LOW ? 62 : 42; railRow([1, -1], 46, (a, b, sd, s) => { const x0 = a[0]*S, z0 = a[2]*S, x1 = b[0]*S, z1 = b[2]*S, L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(-(z1 - z0), x1 - x0), c = ((s/520) | 0)%2 ? 0xff2f9a : 0x24c8f2; at((x0 + x1)/2, 0, (z0 + z1)/2, ry); box(K.matte, L + 0.1, 1.9, 0.9, 0, 0.95, 0, ((s/st) | 0)%2 ? 0x8d8f9a : 0x7b7d8a); K.glow.add(unitBox, mtx(0, 2.0, 0, 0, 0, 0, L + 0.1, 0.16, 0.34), c, { gain: 2.2 });
      const m = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2])/22); for (let k = 0; k < m; k++) treeCols.push({ x: a[0] + (b[0] - a[0])*k/m, y: a[2] + (b[2] - a[2])*k/m, r: 9 }); wPlaced.push({ x: a[0], y: a[2], r: 5 }); keepOut.push({ x: a[0], y: a[2], r: 14 }); }, st);
    const step = LEN/30; let q = 0; for (let s = step*0.5; s < LEN; s += step) { const t = atS(s); let done = false; for (const o of [0, 70, -70]) for (const sd of q%2 ? [1, -1] : [-1, 1]) { if (done) continue; const u = atS(s + o), p = edge(u, sd*(TW/2 + 76), 0); if (trackDist(p[0], p[2]) < TW/2 + 66 || !isFree(p[0], p[2], 8, TW/2 + 50)) continue; streetLight(p[0]*S, p[2]*S, u.x*S, u.y*S, q%3 === 1); done = true; } if (!done) lamps.push({ x: t.x*S, z: t.y*S, r: 15, c: lit(WARM, 1.2) }); q++; }
    // houses wherever there is room between the roads, taller ones just outside
    // The ones that hide the least of the road come first, and together they may hide only a little of it
    const C = [], hid = new Set(), most = N/6*0.10; for (let k = 0, x = 60; x < w - 20; x += 13) for (let z = 40; z < h - 20; z += 13) { k++; const W = 20 + hash2(k, 3)*12, D = 18 + hash2(k, 7)*10, H = 11 + hash2(k, 11)*7, r = Math.hypot(W, D)/2/S; if (isFree(x/S, z/S, r + 16, TW/2 + 84) && Math.hypot(x - standPos().x, z - standPos().z) > 60) C.push([x, z, W, D, H, hides(x, z, r*S*0.9, H + 2)]); }
    C.sort((a, b) => a[5].length - b[5].length); for (const [x, z, W, D, H, hd] of C) { if (houses.length >= (LOW ? 9 : 16)) break; if (!isFree(x/S, z/S, Math.hypot(W, D)/2/S + 16, TW/2 + 84) || new Set([...hid, ...hd]).size > most) continue; hd.forEach(i => hid.add(i)); houses.push([x, z, W, D, H]); neonHouse(x, z, W, D, H, n++); }
    for (let x = 30; x < w; x += 48) { for (const [z, d] of [[-46, 34], [h + 48, 34]]) { const H = 34 + hash2(x | 0, z | 0)*42; houses.push([x, z, 38, d, H]); neonHouse(x, z, 38, d, H, n++); } } for (let z = 30; z < h; z += 48) { const H = 34 + hash2(z | 0, 5)*46; houses.push([w + 48, z, 34, 38, H]); neonHouse(w + 48, z, 34, 38, H, n++); }
    { const m = inst(new THREE.BoxGeometry(1, 1, 1), towerMat(), houses.length, false); houses.forEach(([x, z, W, D, H], i) => { dummy.position.set(x, 7 + (H - 7)/2, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(W - 0.4, H - 7, D - 0.4); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); }); m.computeBoundingSphere(); m.receiveShadow = false; }
    for (const [x, z, r, c] of [[130, 120, 0.3, 0xe0358f], [250, 96, 2.2, 0x1fa0c4], [210, 190, 1.2, 0xf2a81a]]) place(snackVan, x, z, 11, r, 0, c);
    for (const [x, z, r, c] of [[-26, T[0].y*S, 34, lit(WARM, 1.3)], [w/2, -16, 60, neonLit(0x24c8f2, 0.5)], [w/2, h + 16, 60, neonLit(0xff2f9a, 0.5)], [w + 16, h/2, 60, neonLit(0x8a5cff, 0.6)]]) lamps.push({ x, z, r, c });
  },
  fence(x0, z0, x1, z1, c, st, ry) { for (let k = 0; k < c; k++) { const f = (k + 0.5)/c, x = x0 + (x1 - x0)*f, z = z0 + (z1 - z0)*f; at(x, gy(x, z), z, ry); box(K.matte, st - 0.2, 1.8, 1.4, 0, 0.9, 0, 0x7b7d8a); beam(K.metal, [-st/2, 1.6, 0], [-st/2, 7.2, 0], 0.15, 0x6d727c, 5); for (const q of LOW ? [4.4, 7.1] : [3, 4.4, 5.8, 7.1]) beam(K.metal, [-st/2, q, 0], [st/2, q, 0], 0.07, 0x8b9099, 3); if (k%6 === 2) { box(K.matte, st*0.9, 3.4, 0.2, 0, 4, 0, 0x121318); for (const s of [0, Math.PI]) sign(SPON[k%5], st*0.86, 3.2, 0, 4, s ? -0.14 : 0.14, s); } K.glow.add(unitBox, mtx(0, 1.9, 0, 0, 0, 0, st, 0.14, 0.3), k%12 < 6 ? 0x24c8f2 : 0xff2f9a, { gain: 1.8 }); } },
  nature() {
    natBegin(); buildTrees({ n: 14, gap: 170, seed: 3.3, lo: 0.1, hi: 0.5, warm: 0.3, near: 92, nFar: 0, mix: [["small", 1, 11, 15]], nBush: 0 });
    natEnd();
  },
};

// ---------- Palm Bay ----------
function hotel(x, z, ry, W, D, fl, c, n) {      // seaside hotel: rounded white balconies, one glass door per room, a tall fin with lights
  at(x, gy(x, z) - 0.4, z, ry); const fh = 6.2, H = 8 + fl*fh, white = 0xf6f1e6; box(K.matte, W, H, D, 0, H/2, 0, c); box(K.matte, W + 1.4, 1.3, D + 1.4, 0, H + 0.3, 0, white); box(K.matte, W*0.4, 5, D*0.5, -W*0.1, H + 3, 0, white); box(K.matte, W + 2, 0.8, D + 3, 0, 7.6, 0.8, white);
  const k = Math.max(3, Math.round(W/8)), s = W/k; for (let i = 0; i < k; i++) { const a = -W/2 + (i + 0.5)*s; box(K.matte, s - 1.6, 5.4, 0.3, a, 3.4, D/2 + 0.1, i === (k >> 1) ? 0x2a4a5a : 0x3a5a68); }
  for (let f = 0; f < fl; f++) { const y = 8.2 + f*fh; for (const q of LOW ? [1] : [1, -1]) { box(K.matte, W*0.94, 0.5, 2.6, 0, y, q*(D/2 + 1.2), white); box(K.matte, W*0.94, 1.5, 0.22, 0, y + 1.3, q*(D/2 + 2.4), f%2 ? white : c); for (let i = 0; i < k; i++) box(K.matte, s*0.58, 4.1, 0.2, -W/2 + (i + 0.5)*s, y + 2.5, q*(D/2 + 0.08), 0x3f6270); } for (const q of [-1, 1]) { K.matte.add(new THREE.CylinderGeometry(2.4, 2.4, 0.5, LOW ? 8 : 14, 1, false, q > 0 ? 0 : -Math.PI/2, Math.PI/2), mtx(q*W*0.47, y, D/2), white); box(K.matte, 0.2, 3.4, D*0.5, q*(W/2 + 0.06), y + 2.8, 0, 0x3f6270); } }
  box(K.matte, 3, H*0.9 + 8, 5, W*0.32, H*0.55 + 5, D/2 + 1, white); K.glow.add(unitBox, mtx(W*0.32, H*0.6 + 5, D/2 + 3.6, 0, 0, 0, 0.6, H*0.7, 0.2), [0xff7a9a, 0x48d8e0, 0xffb84a][n%3], { gain: 1.3 }); for (let i = 0; i < 3; i++) { const a = -W*0.36 + i*W*0.2; box(K.cloth, W*0.15, 0.2, 4, a, 6.4, D/2 + 3.4, [0xe8505a, 0x14a3b4, 0xf2b82a][(i + n)%3], 0, 0.22); }
  const cs = Math.cos(ry), sn = Math.sin(ry); for (const o of [-W*0.3, 0, W*0.3]) claim((x + cs*o)/S, (z - sn*o)/S, Math.max(D, W*0.4)/2/S + 30);
}
function bigWheel(x, z) {      // fun wheel at the end of a pier. It turns slowly and the cabins stay level
  const R = 27, y = R + 7, c = 0xf4f1e8, n = 14; at(x, 0, z); for (const s of [-1, 1]) for (const a of [-1, 1]) beam(K.metal, [a*13, 2, s*5.4], [0, y, s*3], 0.75, c, 8, 0.6); K.metal.add(new THREE.CylinderGeometry(1.8, 1.8, 8, 14), mtx(0, y, 0, 0, Math.PI/2), 0xe8505a);
  const k = new Kit(), keep = frameM; frameM = new THREE.Matrix4(); for (const s of [-1, 1]) { for (const [r, t] of [[R, 0.42], [R*0.62, 0.24]]) k.add(new THREE.TorusGeometry(r, t, 5, LOW ? 28 : 56), mtx(0, 0, s*2.2), c); for (let i = 0; i < n; i++) { const a = i/n*6.2832; beam(k, [0, 0, s*2.2], [Math.cos(a)*R, Math.sin(a)*R, s*2.2], 0.17, i%2 ? 0x14a3b4 : 0xe8505a, 4); } } for (let i = 0; i < n; i++) { const a = i/n*6.2832; beam(k, [Math.cos(a)*R, Math.sin(a)*R, -2.2], [Math.cos(a)*R, Math.sin(a)*R, 2.2], 0.2, c, 4); } frameM = keep;
  const ms = k.mesh(wMat("metal", { vertexColors: true, roughness: 0.42, metalness: 0.6 }, { color: GRIME }), false, false); for (const m of ms) { m.position.set(x, y, z); wSpin.push([m, 0.10]); }
  const cab = inst(new THREE.CylinderGeometry(1.7, 1.4, 3, LOW ? 8 : 12), new THREE.MeshLambertMaterial({ color: 0xffffff }), n, false); for (let i = 0; i < n; i++) cab.setColorAt(i, col.set([0xe8505a, 0xf2b82a, 0x14a3b4, 0xf4f1e8][i%4])); cab.frustumCulled = false; let a0 = 0;
  return dt => { a0 += dt*0.10; for (let i = 0; i < n; i++) { const a = a0 + i/n*6.2832; cab.setMatrixAt(i, _m.makeTranslation(x + Math.cos(a)*R, y + Math.sin(a)*R - 2.2, z)); } cab.instanceMatrix.needsUpdate = true; };
}
function pier(x, z0, L, W) { at(x, 0, z0); box(K.wood, W, 0.8, L, 0, 3, -L/2, 0xa5855c); for (let k = 0; k <= L/11; k++) for (const s of [-1, 1]) { beam(K.wood, [s*(W/2 - 1), -9, -k*11], [s*(W/2 - 1), 3, -k*11], 0.55, 0x6f5238, 6); beam(K.metal, [s*(W/2 - 0.3), 3, -k*11], [s*(W/2 - 0.3), 6.2, -k*11], 0.18, 0xf4f1e8, 5); if (k) for (const y of [4.7, 6.1]) beam(K.metal, [s*(W/2 - 0.3), y, -k*11 + 11], [s*(W/2 - 0.3), y, -k*11], 0.13, 0xf4f1e8, 4); } }
function sailBoat(x, z, ry, c, s = 1) { frameM = mtx(x, THEMES.coast.sea - 0.2, z, ry, 0, 0.03, s, s, s).clone(); loft(K.matte, [[11, 2.4, 0.15, 0.4], [8, 1.7, 1.5, 1.4], [2, 1.4, 2.7, 1.6], [-6, 1.4, 2.5, 1.5], [-9, 1.6, 2.0, 1.2]], 2.6, 0xf4f1e8); box(K.wood, 13, 0.3, 3.6, -1, 2.9, 0, 0xb08a58); box(K.matte, 5, 1.6, 2.6, -1, 3.6, 0, c); beam(K.metal, [1, 2.8, 0], [1, 29, 0], 0.2, 0xd4d8dc, 6); beam(K.metal, [1, 5.2, 0], [-9, 5, 0], 0.16, 0xd4d8dc, 5); const tri = p => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2)); g.computeVertexNormals(); return g; }; K.cloth.add(tri([0.8, 5.6, 0, -8.8, 5.4, 0.8, 0.8, 28, 0]), null, 0xfbf8f0, { uv: SG.spare }); K.cloth.add(tri([10.4, 3.4, 0, 1.6, 4.4, 0.9, 1.2, 25, 0]), null, c, { uv: SG.spare }); frameM = new THREE.Matrix4(); }
function guardHut(x, z, ry, c) { at(x, gy(x, z), z, ry); for (const a of [-1, 1]) for (const b of [-1, 1]) beam(K.wood, [a*3.6, -0.6, b*3], [a*3, 5, b*2.6], 0.35, 0xf4f1e8, 5); box(K.wood, 10, 0.5, 9, 0, 5.2, 0, 0xd8c39a); box(K.wood, 6.6, 5, 5.6, 0, 8, -0.6, c); box(K.matte, 4.4, 2.2, 0.2, 0, 8.6, 2.3, 0x3f6270); box(K.matte, 8.4, 0.5, 7.6, 0, 10.8, -0.4, 0xf4f1e8, 0, 0.08); for (const a of [-4.8, 4.8]) beam(K.metal, [a, 5.4, 4.3], [a, 8, 4.3], 0.12, 0xf4f1e8, 4); beam(K.metal, [-4.8, 8, 4.3], [4.8, 8, 4.3], 0.12, 0xf4f1e8, 4); for (let k = 0; k < 6; k++) box(K.wood, 2, 0.24, 1.2, 0, 4.4 - k*0.85, 5.2 + k*1.1, 0xd8c39a); claim(x/S, z/S, 80, 50); }
function sunSpot(x, z, k) { at(x, gy(x, z), z, k*1.7); beam(K.metal, [0, 0, 0], [0.4, 8, 0], 0.14, 0xf4f1e8, 5); K.cloth.add(new THREE.ConeGeometry(4.6, 1.9, LOW ? 8 : 12, 1, true), mtx(0.4, 8.2, 0), [0xe8505a, 0xf2b82a, 0x14a3b4, 0xf4f1e8][k%4], { uv: SG.spare }); for (const s of [-1, 1]) { box(K.cloth, 1.7, 0.2, 4, s*2.2, 1, 0.8, k%2 ? 0xf4f1e8 : 0x9adbe0); box(K.cloth, 1.7, 0.2, 2, s*2.2, 1.7, -1.9, k%2 ? 0xf4f1e8 : 0x9adbe0, 0, 0.8); } }
PLACES.coast = {
  props() {
    const w = WORLD.w*S, h = WORLD.h*S; buildWater({ y: THEMES.coast.sea, shore: (x, y) => (shoreAt(x) - y)*S, deep: 0x0a4a72, shallow: 0x4fc3b8, fine: [-34, 14] });
    // hotels in a row behind the track, and at the far end
    const C2 = [0xf6b8a6, 0xa8dcd4, 0xf8dc9c, 0xc9bfe6, 0xf4f1e8, 0xf0a48c]; let n = 0; for (let x = 24; x < w; x += 64) hotel(x, h + 52, Math.PI, 46 + hash2(n, 2)*10, 24, 4 + (hash2(n, 5)*5 | 0), C2[n%6], n++); for (let z = 74; z < h; z += 66) hotel(w + 56, z, -Math.PI/2, 46, 24, 3 + (hash2(n, 5)*5 | 0), C2[(n + 2)%6], n++);
    // low ones between the roads
    { const C = [], hid = new Set(); for (let x = 70; x < w - 30; x += 12) for (let z = 60; z < h - 30; z += 12) if (isFree(x/S, z/S, 210, TW/2 + 30) && Math.hypot(x - standPos().x, z - standPos().z) > 60) C.push([x, z, hides(x, z, 15, 15)]); C.sort((a, b) => a[2].length - b[2].length); let m = 0; for (const [x, z, hd] of C) { if (m >= 4) break; if (!isFree(x/S, z/S, 210, TW/2 + 30) || new Set([...hid, ...hd]).size > N/6*0.08) continue; hd.forEach(i => hid.add(i)); m++; hotel(x, z, z > h*0.55 ? Math.PI : 0, 30, 16, 1, C2[n%6], n++); } }
    pier(w*0.60, 2, 96, 15); { const F = [w*0.60, -96]; at(F[0], 0, F[1]); box(K.wood, 46, 0.9, 30, 0, 3, 0, 0xa5855c); for (const a of [-20, 0, 20]) for (const b of [-12, 12]) beam(K.wood, [a, -14, b], [a, 3, b], 0.8, 0x6f5238, 6); }
    const wheel = bigWheel(w*0.60, -96); for (const s of [-1, 1]) { at(w*0.60 + s*17, 3.4, -90); box(K.matte, 7, 5, 6, 0, 2.5, 0, s > 0 ? 0xf2b82a : 0x14a3b4); K.cloth.add(new THREE.ConeGeometry(5.6, 3, 4, 1, true), mtx(0, 6.5, 0, Math.PI/4), 0xf4f1e8, { uv: SG.spare }); }
    [[0.10, -46, 0.4, 0x14a3b4, 1.1], [0.24, -92, 2.6, 0xe8505a, 1.3], [0.38, -58, 1.0, 0xf2b82a, 1], [0.80, -52, 2.2, 0x14a3b4, 1.1], [0.94, -110, 0.2, 0xe8505a, 1.5]].forEach(([f, z, r, c, s]) => sailBoat(w*f, z, r, c, s));
    // white railing between the road and the beach
    railRow([1, -1], 44, (a, b) => { if (a[2] > 330 || b[2] > 330) return; const x0 = a[0]*S, z0 = a[2]*S, x1 = b[0]*S, z1 = b[2]*S, y0 = gy(x0, z0), y1 = gy(x1, z1); at(0, 0, 0); box(K.matte, 0.8, 3.2, 0.8, x0, y0 + 1.5, z0, 0xf4f1e8); for (const q of [1.2, 2.7]) beam(K.matte, [x0, y0 + q, z0], [x1, y1 + q, z1], 0.24, 0xf4f1e8, 5); const m = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2])/22); for (let k = 0; k < m; k++) treeCols.push({ x: a[0] + (b[0] - a[0])*k/m, y: a[2] + (b[2] - a[2])*k/m, r: 9 }); wPlaced.push({ x: a[0], y: a[2], r: 5 }); keepOut.push({ x: a[0], y: a[2], r: 14 }); }, LOW ? 58 : 40);
    // the beach itself
    for (const x of [-30, w + 34]) guardHut(x, 34, x < 0 ? 0.6 : -0.6, x < 0 ? 0xe8505a : 0x14a3b4); for (let k = 0; k < (LOW ? 8 : 18); k++) { const x = -90 + hash2(k, 4)*72, z = 30 + hash2(k, 8)*44; if (Math.hypot(x + 30, z - 34) > 12) sunSpot(x, z, k); } for (let k = 0; k < (LOW ? 4 : 9); k++) sunSpot(w + 52 + k*9, 26 + (k%3)*9, k);
    { const p = spot(168, 196, 17); if (p) { thatchHut(p[0], p[1], 2.6, 16, true); claim(p[0]/S, p[1]/S, 130, 80); } }
    const gulls = buildGulls(LOW ? 7 : 14, w*0.5, -24, 60, 22); placeTick = dt => { gulls(dt); wheel(dt); }; wheel(0);
  },
  fence(x0, z0, x1, z1, c, st, ry) {
    if (z0 === 0 && z1 === 0) { for (let k = 0; k < c; k += 3) { at((k + 0.5)*st, THEMES.coast.sea, 0); K.matte.add(new THREE.SphereGeometry(0.8, 9, 7), mtx(0, 0.2, 0), k%2 ? 0xe8505a : 0xf4f1e8); beam(K.matte, [0, 0.2, 0], [st*3, 0.2, 0], 0.1, 0xf4f1e8, 3); } return; }      // a line of swimming buoys
    for (let k = 0; k < c; k++) { const f = (k + 0.5)/c, x = x0 + (x1 - x0)*f, z = z0 + (z1 - z0)*f; at(x, gy(x, z), z, ry); box(K.matte, st, 1.6, 1.1, 0, 0.6, 0, 0xf0e8d6); box(K.matte, st, 0.35, 1.5, 0, 1.55, 0, 0xf8f4ea); if (k%3 === 0) box(K.matte, 1.5, 4.6, 1.5, -st/2, 2, 0, 0xf8f4ea); beam(K.metal, [-st/2, 4, 0], [st/2, 4, 0], 0.14, 0x14a3b4, 5); if (!LOW) for (let q = 0; q < 6; q++) beam(K.metal, [-st/2 + (q + 0.5)*st/6, 1.6, 0], [-st/2 + (q + 0.5)*st/6, 4, 0], 0.08, 0x14a3b4, 3); if (k%9 === 4) for (const s of [0, Math.PI]) sign(SPON[k%6], st*0.7, 2.6, 0, 3, s ? -0.3 : 0.3, s); }
  },
  nature() {
    natBegin();
    const taken = buildTrees({ n: 130, gap: 105, seed: 6.4, lo: 0.26, hi: 0.5, warm: 0.4, near: 105, nFar: 300, far: 320, gapFar: 120, mix: [["palm_a", 0.72, 25, 36], ["palm_b", 0.28, 15, 22]], farMix: [["palm_a", 0.55, 24, 34], ["palm_b", 0.45, 16, 24]], nBush: 120, bushMix: [["bush2", 0.5, 2.4, 4.2], ["bush", 0.5, 3, 5]] });
    natRnd = 4242; natRocks("sand", natRockPts(14, 130, taken, 1.6, 4, 0.05), 0xf2e4cc, false);
    natGrassBuild({ file: "g_farm", cells: [0.6, 0.36, 0.02, 0.02], n: [500, 2200, 5200], size: 1.2, root: 0x5a7a2c, tint: 0xe2f6a0, boost: 1.7, dens: (x, y) => y < 380 || trackDist(x, y) < 165 || x < 0 || x > WORLD.w ? 0 : 0.6 });
    natEnd();
  },
};
