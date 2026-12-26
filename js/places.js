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
  K.cont.mesh(wMat("cont", { vertexColors: true, roughness: 0.6, metalness: 0.15 }, { vDecl: "varying vec2 vB;", vMain: "vB = uv;", fDecl: "varying vec2 vB;", color: `{ float s = sin(vB.x*6.2832), e = smoothstep(-.35, .35, s); float fd = 1. - smoothstep(120., 260., distance(cameraPosition, vWP)); diffuseColor.rgb *= mix(.86, .70 + .34*e, fd*step(.5, abs(vB.x))); float ru = texture2D(uN, vec2(vWP.x + vWP.z, vWP.y*.35)*.07).r; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.16, .075, .035), smoothstep(.66, .80, ru)*.7); }` + GRIME }));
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
function skyline(n) {       // tall lit buildings around the site: one instanced draw call, windows are drawn by the shader
  const m = inst(unitBox, wMat("tower", { color: 0xffffff }, { basic: true, fDecl: "float wh(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); }", color: `{ vec3 an = abs(normalize(vWN)); vec3 q = vWP; float sd = floor(an.x > an.z ? q.x*.05 : q.z*.05)*7.; vec2 w = vec2((an.x > an.z ? q.z : q.x)/4.2, q.y/5.4), c = floor(w), f = fract(w); vec3 b = vec3(.020, .026, .045)*(1. + .8*an.x) + vec3(.05, .034, .02)*exp(-q.y*.03);
    if (an.y < .5) { float h = wh(c + sd), row = wh(vec2(c.y, sd)), on = step(.60 - .25*step(.8, row), h), wn = smoothstep(.12, .2, f.x)*smoothstep(.88, .8, f.x)*smoothstep(.2, .3, f.y)*smoothstep(.86, .76, f.y); vec3 lc = mix(vec3(1., .66, .30), vec3(.72, .86, 1.), step(.62, fract(h*17.))); b += lc*on*wn*(.35 + 1.1*fract(h*31.)); }
    else b *= .6; diffuseColor.rgb = b; }` }), n, false), w = WORLD.w*S, h = WORLD.h*S;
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
      put(174, 154, 0.10, 0, 0); put(175, 154, 0.06, 1, 3); { const p = spot(208, 164, 18); if (p) put(p[0], p[1], -0.1, 0, 5); } put(w + 16, 30, Math.PI/2, 0, 0); put(w + 17, 30, Math.PI/2 + 0.04, 1, 4);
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
      shipwreck(196, 66, -0.34); treasure(152, 78, 0.5);
      at(0, 0, 0); for (const [x, z, s, r] of [[150, 64, 3.2, 0.4], [153.6, 65.6, 2.6, 1.0], [151, 64.5, 0, 0], [238, 74, 3, 0.2]]) if (s) crate(x, gy(x, z) + (x === 151 ? 3.2 : 0), z, s, r);
      for (const [x, z, l] of [[147, 69, 0], [146, 72, 1], [234, 78, 0], [236.5, 80.5, 1], [232, 82, 0], [-14, 120, 0], [-13, 123, 0]]) barrel(x, gy(x, z) + (l ? 1 : 0), z, 1.15, l, x);
      claim(1480, 700, 60, 40); claim(2350, 790, 50, 36);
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
      natRocks("sand", natRockPts(52, 125, taken, 1.8, 6, 0.10), 0xf2e4cc, false);
      natGrassBuild({ file: "g_dry", cells: [0.45, 0.55, 0, 0], n: [360, 1600, 3600], size: 1.9, root: 0xb79a66, tint: 0xf2ffc0, boost: 1.75,
        dens: (x, y) => terrainH(x, y) < 0 ? 0 : sstep(0.46, 0.60, fbm(x/140 + 5, y/140, 3)) });
      natEnd();
    } },
};
