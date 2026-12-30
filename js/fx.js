"use strict";
// Effects: tyre tracks, dust, clods, sparks, boost flames, snow and floating motes. All particles share one instanced draw call and move on the graphics card.
const FxKit = (() => {
  const R = () => Math.random() - 0.5, clk = { value: 0 }; let fdt = 0.016;
  // looks per track: dust, clods, track marks (colour + strength), floating bits
  const LOOK = {
    farm: { dust: [0.50, 0.36, 0.23], clod: [0.16, 0.09, 0.045], mark: [0.10, 0.055, 0.03, 0.62], off: [0.09, 0.07, 0.03, 0.34], grass: [0.10, 0.17, 0.03], mote: [1.0, 0.93, 0.62, 0.55], sz: 0.085 },
    desert: { dust: [0.66, 0.37, 0.21], clod: [0.27, 0.11, 0.05], mark: [0.17, 0.065, 0.03, 0.55], off: [0.32, 0.19, 0.09, 0.36], grass: [0.45, 0.30, 0.16], mote: [1.0, 0.78, 0.5, 0.5], sz: 0.075 },
    snow: { dust: [0.80, 0.86, 0.94], clod: [0.74, 0.80, 0.88], mark: [0.065, 0.042, 0.028, 0.6], off: [0.15, 0.20, 0.30, 0.42], grass: [0.8, 0.85, 0.92], mote: [1, 1, 1, 0.95], sz: 0.17 },
    stadium: { dust: [0.58, 0.40, 0.25], clod: [0.22, 0.125, 0.06], mark: [0.15, 0.08, 0.04, 0.6], off: [0.10, 0.06, 0.03, 0.45], grass: [0.24, 0.14, 0.07], mote: [1.0, 0.72, 0.42, 0.7], sz: 0.08 },
    beach: { dust: [0.78, 0.62, 0.42], clod: [0.42, 0.28, 0.15], mark: [0.22, 0.13, 0.06, 0.55], off: [0.40, 0.29, 0.16, 0.42], grass: [0.60, 0.47, 0.30], mote: [1.0, 0.95, 0.8, 0.35], sz: 0.07 },
    docks: { dust: [0.80, 0.79, 0.80], clod: [0.10, 0.10, 0.10], mark: [0.012, 0.012, 0.013, 0.62], off: [0.03, 0.03, 0.03, 0.4], grass: [0.30, 0.27, 0.24], mote: [1.0, 0.75, 0.5, 0.5], sz: 0.07 },
    touge: { dust: [0.84, 0.84, 0.86], clod: [0.16, 0.10, 0.05], mark: [0.012, 0.012, 0.013, 0.62], off: [0.14, 0.09, 0.045, 0.45], grass: [0.42, 0.20, 0.06], mote: [1.0, 0.86, 0.6, 0.5], sz: 0.08 },
    airfield: { dust: [0.85, 0.85, 0.85], clod: [0.16, 0.14, 0.08], mark: [0.014, 0.014, 0.014, 0.6], off: [0.13, 0.11, 0.05, 0.4], grass: [0.24, 0.27, 0.10], mote: [1.0, 0.98, 0.85, 0.4], sz: 0.07 },
    neon: { dust: [0.72, 0.72, 0.80], clod: [0.10, 0.10, 0.11], mark: [0.010, 0.010, 0.012, 0.62], off: [0.03, 0.03, 0.035, 0.4], grass: [0.20, 0.20, 0.23], mote: [0.75, 0.7, 1.0, 0.35], sz: 0.07 },
    coast: { dust: [0.86, 0.84, 0.80], clod: [0.42, 0.30, 0.17], mark: [0.014, 0.014, 0.014, 0.6], off: [0.36, 0.28, 0.16, 0.4], grass: [0.30, 0.34, 0.14], mote: [1.0, 0.95, 0.8, 0.35], sz: 0.07 },
    dragpark: { dust: [0.85, 0.85, 0.85], clod: [0.16, 0.14, 0.08], mark: [0.014, 0.014, 0.014, 0.6], off: [0.13, 0.11, 0.05, 0.4], grass: [0.24, 0.27, 0.10], mote: [1.0, 0.98, 0.85, 0.4], sz: 0.07 },
    crag: { dust: [0.62, 0.56, 0.47], clod: [0.24, 0.21, 0.17], mark: [0.05, 0.045, 0.04, 0.4], off: [0.10, 0.09, 0.07, 0.3], grass: [0.30, 0.27, 0.18], mote: [1.0, 0.95, 0.8, 0.45], sz: 0.075 },
    city: { dust: [0.50, 0.42, 0.34], clod: [0.16, 0.10, 0.055], mark: [0.07, 0.042, 0.026, 0.6], off: [0.09, 0.08, 0.07, 0.42], grass: [0.24, 0.22, 0.19], mote: [1.0, 0.86, 0.6, 0.6], sz: 0.075 },
  };
  const ROAD = { dust: [0.52, 0.50, 0.47], clod: [0.12, 0.12, 0.12], mark: [0.02, 0.02, 0.022, 0.8], off: [0.09, 0.07, 0.04, 0.4], grass: [0.12, 0.15, 0.05], mote: [1.0, 0.95, 0.85, 0.35], sz: 0.07 };
  const paved = () => !!THEMES[TRACK.theme].paved, drifter = c => typeof Drift !== "undefined" && c.kind === "drift" || c === carById(me.car) && typeof Drift !== "undefined" && Drift.on(me);
  const look = () => wxFxLook(LOOK[TRACK.theme] || (paved() ? ROAD : LOOK.farm));
  // tileable cloud noise: R big shapes, G fine wisps
  const noiseTex = (() => {
    const n = LOW ? 64 : 128, d = new Uint8Array(n*n*4), tn = (x, y, p, s) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u*u*(3-2*u); v = v*v*(3-2*v); const h = (a, b) => hash2(((a % p) + p) % p + s, ((b % p) + p) % p); return (h(i, j)*(1-u) + h(i+1, j)*u)*(1-v) + (h(i, j+1)*(1-u) + h(i+1, j+1)*u)*v; };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i/n, y = j/n, k = (j*n + i)*4; let a = 0, b = 0; for (let o = 0; o < 4; o++) { const f = 4 << o; a += tn(x*f, y*f, f, 11 + o)/(2 << o); b += tn(x*f*2, y*f*2, f*2, 71 + o)/(2 << o); } d[k] = a/0.9375*255; d[k+1] = b/0.9375*255; d[k+3] = 255; }
    const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
  })();

  // ---------- particles ----------
  const MAX = [420, 1100, 2000][Q], CLOUD = 0, CLOD = 1, SPARK = 2, FLAME = 3, STREAK = 4, SMOKE = 5;
  const quad = new THREE.InstancedBufferGeometry(); quad.setAttribute("position", new THREE.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0], 3)); quad.setIndex([0,1,2,0,2,3]); quad.instanceCount = MAX;
  const A = {}; for (const [n, k] of [["aP", 4], ["aV", 4], ["aL", 4], ["aC", 4], ["aM", 2]]) { A[n] = new THREE.InstancedBufferAttribute(new Float32Array(MAX*k), k); A[n].setUsage(THREE.DynamicDrawUsage); quad.setAttribute(n, A[n]); }
  // aP position + ground height, aV velocity + gravity, aL birth/life/size/growth, aC colour + opacity, aM type/seed
  for (let i = 0; i < MAX; i++) { A.aL.array[i*4] = -99; A.aL.array[i*4+1] = 0.1; }
  const partU = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { noise: { value: null }, sun: { value: new THREE.Vector3() }, sunC: { value: new THREE.Color() }, amb: { value: new THREE.Color() } }]);
  partU.noise.value = noiseTex; partU.time = clk;
  const partMat = new THREE.ShaderMaterial({ uniforms: partU, fog: true, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `attribute vec4 aP, aV, aL, aC; attribute vec2 aM; uniform float time; varying vec2 vU; varying vec4 vC; varying vec4 vI; varying vec2 vR; varying float vH;
#include <fog_pars_vertex>
void main() {
  float age = time - aL.x, k = age/aL.y; vU = position.xy; vC = aC; vI = vec4(k, aM.x, aM.y, 1.0); vR = vec2(1.0, 0.0); vH = 1.0;
  if (k < 0.0 || k >= 1.0) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  float type = aM.x, drag = type < 0.5 ? 2.2 : type < 1.5 ? 0.25 : type < 2.5 ? 1.2 : type < 4.5 ? 3.5 : 2.4;
  vec3 p = aP.xyz + aV.xyz*(1.0 - exp(-drag*age))/drag; p.y -= 0.5*aV.w*age*age;
  float g = aP.w, size;
  if (type < 0.5) { size = aL.z*(1.0 + aL.w*(1.0 - pow(1.0 - k, 2.2))); p.y = max(p.y, g + size*0.25); p.x += sin(aM.y*40.0 + age*1.3)*0.25*k; }
  else if (type > 4.5) { size = aL.z*(1.0 + aL.w*(1.0 - pow(1.0 - k, 2.6))); p.y += 0.9*k*k; p.y = max(p.y, g + size*0.42); p.xz += vec2(sin(aM.y*40.0 + age*1.1), cos(aM.y*57.0 + age*0.9))*0.5*k; }
  else if (type < 1.5) { size = aL.z; p.y = max(p.y, g + size*0.6); }
  else size = aL.z*(1.0 - 0.6*k);
  vec4 mv = viewMatrix*vec4(p, 1.0);
  if (type > 1.5 && type < 4.5 && type != 3.0) {   // sparks and streaks stretch along their motion
    vec3 v = aV.xyz*exp(-drag*age); v.y -= aV.w*age; vec2 d = (viewMatrix*vec4(v, 0.0)).xy; float l = length(d); d = l > 0.001 ? d/l : vec2(1.0, 0.0);
    float ln = size*(1.0 + min(l*aL.w, 60.0)); mv.xy += d*position.x*ln + vec2(-d.y, d.x)*position.y*size;
  } else { float a = aM.y*6.283 + (type < 0.5 || type > 4.5 ? (aM.y - 0.5)*0.9*age : aM.y*20.0*age); float s = sin(a), c = cos(a); vR = vec2(c, s); mv.xy += mat2(c, s, -s, c)*position.xy*size; }
  if (type > 4.5) { vec2 o = mat2(vR.x, vR.y, -vR.y, vR.x)*position.xy*size; vH = (p.y - g + o.x*viewMatrix[1][0] + o.y*viewMatrix[1][1])/(0.35 + size*0.45); }      // height above the ground, so smoke never gets cut off by a hard line
  if (type < 0.5) vI.w = smoothstep(g - 0.02, g + 0.55, p.y + (mat2(vR.x, vR.y, -vR.y, vR.x)*position.xy).y*size*0.95);
  vI.w *= type > 4.5 ? smoothstep(2.0, 7.0, -mv.z) : smoothstep(1.2, 4.5, -mv.z);        // smoke right in front of the camera stays see-through: you must see the road
  gl_Position = projectionMatrix*mv; vec4 mvPosition = mv;
  #include <fog_vertex>
}`,
    fragmentShader: `uniform sampler2D noise; uniform vec3 sun, sunC, amb; varying vec2 vU; varying vec4 vC; varying vec4 vI; varying vec2 vR; varying float vH;
#include <common>
#include <fog_pars_fragment>
void main() {
  float r2 = dot(vU, vU), k = vI.x, type = vI.y; if (r2 > 1.0 && type != 1.0) discard; vec3 c = vC.rgb; float a;
  if (type > 4.5) {       // tyre smoke: thick and soft, lit by the sun, darker where the smoke itself is in the way of the light
    vec2 s2 = vec2(vR.x*sun.x + vR.y*sun.y, -vR.y*sun.x + vR.x*sun.y), q = vU*0.17 + vec2(vI.z*7.3, vI.z*3.1) + vec2(0.0, k*0.05);
    vec2 n = texture2D(noise, q).rg; float n2 = texture2D(noise, vU*0.36 - vec2(vI.z*5.0, k*0.10)).g, toSun = texture2D(noise, q + s2*0.045).r;
    float h = sqrt(max(0.0, 1.0 - r2)), d = (1.0 - r2)*1.05 + (n.r - 0.5)*1.9 + (n2 - 0.5)*0.9; a = smoothstep(0.02 + k*0.16, 0.92 + k*0.36, d);
    a *= vC.a*smoothstep(0.0, 0.07, k)*(1.0 - k*k)*(1.0 - 0.55*k)*vI.w*smoothstep(0.0, 0.55, 1.0 - r2)*smoothstep(0.0, 1.0, vH);
    vec3 N = normalize(vec3(vU*0.55 + (vec2(n.r, n2) - 0.5)*1.5, h*0.8 + 0.40)); N.xy = mat2(vR.x, vR.y, -vR.y, vR.x)*N.xy;
    float l = clamp(dot(N, sun)*0.55 + 0.45, 0.0, 1.0), self = clamp(0.66 + (n.r - toSun)*5.0 + (n2 - 0.5)*0.5, 0.18, 1.35), thru = pow(max(0.0, -sun.z), 2.0)*(1.0 - 0.7*a);
    c *= amb*(0.60 + 0.30*N.y + 0.35*n.r + 0.16*min(1.0, vH)) + sunC*(l*l*self + 0.45*thru); gl_FragColor = vec4(c*a, a);
  } else if (type < 0.5) {
    vec2 q = vU*0.24 + vec2(vI.z*7.3, vI.z*3.1); vec2 n = texture2D(noise, q + k*0.05).rg; vec2 n2 = texture2D(noise, vU*0.5 - vec2(vI.z*5.0, k*0.12)).rg;
    float d = (1.0 - r2)*1.25 + (n.r - 0.5)*1.5 + (n2.g - 0.5)*0.8; a = smoothstep(0.12 + k*0.55, 0.95 + k*0.35, d);
    a *= vC.a*smoothstep(0.0, 0.06, k)*(1.0 - k)*(1.0 - k*0.4)*vI.w;
    vec3 N = normalize(vec3(vU*0.9 + (n - 0.5)*1.6, sqrt(max(0.0, 1.0 - r2)) + 0.25)); N.xy = mat2(vR.x, vR.y, -vR.y, vR.x)*N.xy;
    float l = dot(N, sun)*0.5 + 0.5; c *= amb*(0.75 + 0.35*n2.r) + sunC*l*l; gl_FragColor = vec4(c*a, a);
  } else if (type < 1.5) {
    float e = length(vU*vec2(1.0, 1.0 + vI.z*0.5)) + (texture2D(noise, vU*0.12 + vI.z*5.0).r - 0.5)*1.5; if (e > 0.85) discard; c *= amb*0.8 + sunC*clamp(0.55 + 0.45*(vR.y*vU.x + vR.x*vU.y), 0.1, 1.0); a = vC.a*(1.0 - smoothstep(0.8, 1.0, k)); gl_FragColor = vec4(c*a, a);
  } else if (type < 2.5) { float f = (1.0 - vU.y*vU.y)*smoothstep(-1.0, 0.9, vU.x)*(1.0 - smoothstep(0.9, 1.0, vU.x)); gl_FragColor = vec4(c*f*vC.a*(1.0 - k*k), 0.0); a = 1.0; }
  else if (type < 3.5) { float n = texture2D(noise, vU*0.3 + vec2(vI.z*9.0, k)).r; float f = smoothstep(0.15 + k*0.5, 1.0, (1.0 - r2) + (n - 0.5)*0.9); gl_FragColor = vec4(mix(c, c*vec3(1.0, 0.45, 0.25), k)*f*vC.a*(1.0 - k)*vI.w, 0.0); }
  else { float f = (1.0 - vU.y*vU.y)*(1.0 - vU.x*vU.x); f *= vC.a*sin(k*3.1416); gl_FragColor = vec4(c*f, 0.0); }
  #ifdef USE_FOG
    float fg = smoothstep(fogNear, fogFar, vFogDepth); gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor*gl_FragColor.a, fg);
  #endif
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
  // tone mapping on premultiplied colour: keep the edge soft by mapping the un-multiplied colour (only matters when drawing straight to the screen)
  partMat.fragmentShader = partMat.fragmentShader.replace("#include <tonemapping_fragment>\n  #include <colorspace_fragment>", `float al = gl_FragColor.a; if (al > 0.001) gl_FragColor.rgb /= al;
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  if (al > 0.001) gl_FragColor.rgb *= al; gl_FragColor.a = al;`);
  const parts = new THREE.Mesh(quad, partMat); parts.frustumCulled = false; parts.renderOrder = 5; scene.add(parts);
  let head = 0, dirty = false;
  function spawn(type, x, y, z, vx, vy, vz, g, life, size, grow, col3, alpha, gy) {
    const i = head++ % MAX, j = i*4; A.aP.array.set([x, y, z, gy], j); A.aV.array.set([vx, vy, vz, g], j); A.aL.array.set([clk.value, life, size, grow], j); A.aC.array.set([col3[0], col3[1], col3[2], alpha], j); A.aM.array.set([type, Math.random()], i*2); dirty = true;
  }
  const few = LOW ? 0.45 : Q === 1 ? 0.75 : 1;
  // emit n on average (fractions become chance)
  const times = n => { n *= few; return Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); };
  function cloud(x, y, h, vx, vy, big, a = 0.55) { spawn(CLOUD, x*S + R()*0.5, h + 0.25, y*S + R()*0.5, -vx*S*0.1 + R()*2.6, 0.7 + Math.random()*1.7, -vy*S*0.1 + R()*2.6, -0.25, 0.9 + Math.random()*1.1, 0.42*big, 3.6, look().dust, a, h); }
  function clod(x, y, h, dx, dy, up, spd, small, grass) { const s = spd*(0.5 + Math.random()*0.8), c = grass ? look().grass : look().clod, v = 0.7 + Math.random()*0.7; spawn(CLOD, x*S + R()*0.35, h + 0.2, y*S + R()*0.35, dx*s + R()*3.5, up*(0.55 + Math.random()*0.7), dy*s + R()*3.5, 38, 0.55 + Math.random()*0.5, (0.045 + Math.random()*Math.random()*0.1)*(small || 1), 0, [c[0]*v, c[1]*v, c[2]*v], 1, h); }
  function spark(x, y, z, vx, vy, vz, c, life = 0.35, size = 0.035, gy = -99) { spawn(SPARK, x, y, z, vx, vy, vz, 22, life*(0.6 + Math.random()*0.8), size, 0.6, c, 1, gy); }

  // ---------- per car dust ----------
  function rear(x, y, a, c, side) { const s = c || CARS[0], fx = Math.cos(a), fy = Math.sin(a), bx = s.wx[1]*10, bz = s.wz[1]*10*side; return [x + fx*bx - fy*bz, y + fy*bx + fx*bz, fx, fy]; }
  const isMe = (x, y) => typeof me !== "undefined" && me.x === x && me.y === y;
  function specAt(x, y) { if (isMe(x, y)) return carById(me.car); if (typeof others !== "undefined") for (const o of others.values()) if (o.dx === x && o.dy === y) return carById(o.car); return CARS[0]; }
  // ---------- tyre smoke ----------
  const white = [0.84, 0.84, 0.86], smk = [0, 0, 0];
  function smoke(x, y, h, vx, vy, fx, fy, back, big, a, tint) {
    const d = look().dust, own = tint || white, v = 0.93 + Math.random()*0.1, f = fdt*Math.random();
    for (let i = 0; i < 3; i++) smk[i] = (own[i]*(1 - (paved() ? 0.06 : 0.22)) + d[i]*(paved() ? 0.06 : 0.22))*v;
    spawn(SMOKE, (x - vx*f)*S + R()*0.35, h + 0.3, (y - vy*f)*S + R()*0.35, vx*S*0.42 - fx*back + R()*3.4, 0.8 + Math.random()*2.0, vy*S*0.42 - fy*back + R()*2.2, -0.15, (LOW ? 1.5 : 2.1) + Math.random()*1.3, 0.5*big, LOW ? 6.6 : 6.4, smk, a, h);
  }
  function tyreSmoke(x, y, h, a, vx, vy, c, mine, drifting) {
    const fx = Math.cos(a), fy = Math.sin(a), sp = Math.hypot(vx, vy), sl = Math.abs(-vx*fy + vy*fx), burn = mine && me.burn > 0, dk = drifter(c); if (!burn && !(sl > 45 && (drifting || dk))) return 0;
    const k = burn ? Math.min(1, 0.35 + me.burn*0.8) : sstep(40, 210, sl)*(dk ? 1 : 0.55), tint = mine && typeof Drift !== "undefined" ? Drift.smoke : null;
    for (const sd of [-1, 1]) { const [rx, ry] = rear(x, y, a, c, sd); for (let i = times((burn ? 8.5 : 24 + 15*Math.min(1, sp/380))*k*fdt*(mine && me.donut ? 0.7 : 1)*(Q < 2 ? 0.8 : 1)/(LOW ? 0.8 : 1)); i > 0; i--) smoke(rx, ry, h, burn ? -fy*sd*(60 + Math.random()*230) : vx, burn ? fx*sd*(60 + Math.random()*230) : vy, fx, fy, burn ? 5 + Math.random()*4 : 7 + Math.random()*6, (0.8 + 0.5*k)*(c.wrR > 1 ? 1.35 : 1)*(LOW ? 1.12 : 1), burn ? 0.46 : 0.42 + 0.40*k, tint); }
    return k;
  }
  function carDust(x, y, h, a, vx, vy, lat, onDirt, drifting) {
    const sp = Math.hypot(vx, vy), mine = isMe(x, y), road = onDirt && paved(), thr = mine ? (Crawl.on ? (me.cw ? Math.max(0, me.cw.slip - 0.25)*0.5 : 0) : Math.max(0, me.thr || 0)) : sp > 120 ? 0.55 : 0; if (sp < 25 && thr < 0.4 && !(mine && me.burn > 0)) return;
    const c = specAt(x, y), slide = Math.min(1, Math.abs(lat || 0)/200) + (drifting ? 0.5 : 0), run = sstep(60, 480, sp), launch = thr*sstep(320, 20, sp), big = c.wrR > 1 ? 1.45 : 1;
    const snowy = TRACK.theme === "snow" || WX === "snow", soft = onDirt ? 1 : snowy ? 1 : TRACK.theme === "farm" ? 0.12 : 0.55;
    if (!mine && !LOW && camera.position.distanceToSquared(tmp.set(x*S, h, y*S)) > 9e4) return;
    const sm = onDirt && (road || drifter(c)) ? tyreSmoke(x, y, h, a, vx, vy, c, mine, drifting) : 0; if (road) return;      // a clean road makes no dust
    for (const sd of [-1, 1]) {
      const [rx, ry, fx, fy] = rear(x, y, a, c, sd);
      for (let i = times((run*20 + slide*20 + launch*18)*soft*(1 - 0.75*sm)*fdt); i > 0; i--) cloud(rx - fx*4, ry - fy*4, h, vx, vy, big*(0.75 + slide*0.5 + launch*0.3), 0.5 + slide*0.22);
      // rooster tail: clods thrown back and up by the driven wheels
      const roost = thr*(0.6 + launch*1.0 + slide*0.9)*(0.4 + run);
      const rel = vx*S*fx + vy*S*fy; for (let i = times(roost*60*fdt*(mine ? 1 : 0.45)); i > 0; i--) { const back = 9 + Math.random()*9; clod(rx - fx*c.wrR*7, ry - fy*c.wrR*7, h, (fx*(rel*0.55 - back) - fy*R()*4)/1, (fy*(rel*0.55 - back) + fx*R()*4)/1, 7 + Math.random()*6, 1, big, !onDirt); }
    }
  }
  function landingDust(x, y, h, vx, vy, n) {
    for (let i = times(n*1.6); i > 0; i--) { const a = Math.random()*Math.PI*2, s = 4 + Math.random()*5; spawn(CLOUD, x*S + Math.cos(a)*1.3, h + 0.2, y*S + Math.sin(a)*1.1, Math.cos(a)*s + vx*S*0.18, 0.4 + Math.random()*1.4, Math.sin(a)*s + vy*S*0.18, -0.2, 0.8 + Math.random()*0.9, 0.5 + n*0.02, 3.4, look().dust, 0.6, h); }
    for (let i = times(n*2.5); i > 0; i--) { const a = Math.random()*Math.PI*2; clod(x + Math.cos(a)*14, y + Math.sin(a)*11, h, Math.cos(a)*5 + vx*S*0.4, Math.sin(a)*5 + vy*S*0.4, 6 + n*0.3, 1); }
  }
  const puff = (x, y, h, vx, vy, big) => cloud(x, y, h, vx, vy, big);

  // ---------- the player's sparks, boost flames and speed lines ----------
  const CH = [null, [0.5, 1.6, 5.0], [5.0, 1.9, 0.35]], sc = LOW ? 0.3 : 1, CHc = CH.map(c => c && c.map(v => v*sc)), HOT = [3.4*sc, 1.35*sc, 0.3*sc], tmp = new THREE.Vector3();
  function boostBurst(level) { if (typeof me === "undefined") return; const c = CHc[Math.min(2, Math.max(1, level | 0 || 1))], s = carById(me.car); for (const sd of [-1, 1]) { const [rx, ry, fx, fy] = rear(me.x, me.y, me.a, s, sd); for (let i = times(16); i > 0; i--) spark(rx*S, me.z + 0.4, ry*S, me.vx*S - fx*(4 + Math.random()*14) + R()*9, 2 + Math.random()*7, me.vy*S - fy*(4 + Math.random()*14) + R()*9, c, 0.45, 0.045); }
    for (let i = times(8); i > 0; i--) { const [rx, ry] = rear(me.x, me.y, me.a, s, R()*1.4); spawn(FLAME, rx*S, me.z + 0.5, ry*S, me.vx*S*0.6 + R()*4, 1, me.vy*S*0.6 + R()*4, 0, 0.3, 0.7, 0, c, 0.5, me.z); } }
  function mine() {
    if (typeof me === "undefined" || typeof state === "undefined" || state === "menu") return;
    const s = carById(me.car), ch = me.charge | 0, vx = me.vx*S, vz = me.vy*S, sp = Math.hypot(vx, vz), fx = Math.cos(me.a), fy = Math.sin(me.a);
    if (ch > 0 && !me.air) for (const sd of [-1, 1]) { const [rx, ry] = rear(me.x, me.y, me.a, s, sd), c = CHc[Math.min(2, ch)];
      for (let i = times((ch > 1 ? 75 : 48)*fdt); i > 0; i--) spark(rx*S + R()*0.4, me.z + 0.15, ry*S + R()*0.4, vx*0.55 + R()*8, 2.5 + Math.random()*6, vz*0.55 + R()*8, c, 0.32, ch > 1 ? 0.05 : 0.04);
      for (let i = times(24*fdt); i > 0; i--) spawn(FLAME, rx*S, me.z + 0.25, ry*S, vx*0.8, 0.6, vz*0.8, 0, 0.16, 0.55, 0, c, 0.28, me.z); }
    if (me.scrape > 0) { me.scrape -= fdt; if (sp > 5 && !me.air) for (let i = times(130*fdt); i > 0; i--) spark(me.scrX*S + R()*0.3, me.z + 0.25 + Math.random()*0.8, me.scrY*S + R()*0.3, vx*(0.5 + Math.random()*0.4) + R()*6, 1 + Math.random()*5, vz*(0.5 + Math.random()*0.4) + R()*6, HOT, 0.45, 0.038); }      // scraping along something
    const b = Math.min(1, +me.boost || 0);
    if (b > 0.02) { const px = me.x*S + fx*(s.wx[1] - 0.75), pz = me.y*S + fy*(s.wx[1] - 0.75), h = me.z + (s.chassisY ? 1.9 : 0.75);
      for (const sd of [-0.32, 0.32]) for (let i = times(70*b*fdt); i > 0; i--) { spawn(FLAME, px - fy*sd + R()*0.1, h + R()*0.1, pz + fx*sd + R()*0.1, vx*1.25 - fx*(14 + Math.random()*8)*b, R()*1.2 + 0.4, vz*1.25 - fy*(14 + Math.random()*8)*b, 0, 0.16 + Math.random()*0.14, 0.3 + 0.16*b, 0, Math.random() < 0.3 ? CHc[1] : HOT, 0.28, h - 9); }
      for (let i = times(26*b*fdt); i > 0; i--) spark(px + R()*0.7, h, pz + R()*0.7, vx*0.7 - fx*9 + R()*5, 1 + Math.random()*4, vz*0.7 - fy*9 + R()*5, HOT, 0.4, 0.035); }
    // wind lines at high speed: long, thin, faint, passing beside the car
    const fast = Math.max(sstep(56, 78, sp)*0.55, b*0.9); if (fast > 0.05 && sp > 0.1 && !LOW) for (let i = times(26*fast*fdt); i > 0; i--) { const sd = (Math.random() < 0.5 ? -1 : 1)*(3 + Math.random()*6), f = 6 + Math.random()*22, dx = vx/sp, dz = vz/sp; spawn(STREAK, me.x*S + dx*f - dz*sd, me.z + 0.6 + Math.random()*4.5, me.y*S + dz*f + dx*sd, -dx*7, 0, -dz*7, 0, 0.35, 0.016, 26, [1, 0.97, 0.9], 0.22*fast + 0.05, -99); }
  }
  on("boost", d => boostBurst(d.level));
  on("bump", d => { if (typeof me === "undefined") return; const p = Math.min(1, (d.power ?? 6)/14), fx = Math.cos(me.a), fy = Math.sin(me.a), px = (d.x ?? me.x + fx*20)*S, pz = (d.y ?? me.y + fy*20)*S; for (let i = times(8 + 18*p); i > 0; i--) spark(px + R()*0.8, me.z + 0.6 + Math.random()*0.6, pz + R()*0.8, me.vx*S*0.4 + R()*18, 2 + Math.random()*8, me.vy*S*0.4 + R()*18, HOT, 0.45, 0.04); for (let i = times(4 + 5*p); i > 0; i--) cloud(px/S, pz/S, me.z, 0, 0, 1, 0.4); });
  on("crash", () => { if (typeof me === "undefined") return; for (let i = times(26); i > 0; i--) spark(me.x*S + R(), me.z + 0.7, me.y*S + R(), me.vx*S*0.5 + R()*20, 3 + Math.random()*9, me.vy*S*0.5 + R()*20, HOT, 0.6, 0.045); for (let i = times(16); i > 0; i--) clod(me.x, me.y, me.gh || 0, me.vx*S*0.5 + R()*12, me.vy*S*0.5 + R()*12, 11, 1, 1.4); });
  on("land", d => { if (typeof me === "undefined" || !((d.impact || 0) > 9)) return; const fx = Math.cos(me.a), fy = Math.sin(me.a); for (let i = times(Math.min(14, d.impact)); i > 0; i--) spark(me.x*S + fx*R()*3, (me.gh || 0) + 0.15, me.y*S + fy*R()*3, me.vx*S*0.6 + R()*8, 1 + Math.random()*3, me.vy*S*0.6 + R()*8, HOT, 0.3, 0.03); });

  // ---------- tyre tracks: a continuous tread-patterned ribbon per rear wheel, one draw call for all cars ----------
  const SEG = [420, 1100, 2000][Q], mg = new THREE.BufferGeometry(), mp = new THREE.BufferAttribute(new Float32Array(SEG*12), 3), mu = new THREE.BufferAttribute(new Float32Array(SEG*16), 4), mc = new THREE.BufferAttribute(new Float32Array(SEG*16), 4), mi = new Uint32Array(SEG*6);
  for (let i = 0; i < SEG; i++) mi.set([i*4, i*4+1, i*4+2, i*4+2, i*4+1, i*4+3], i*6);
  for (const a of [mp, mu, mc]) a.setUsage(THREE.DynamicDrawUsage); mg.setAttribute("position", mp); mg.setAttribute("aU", mu); mg.setAttribute("aC", mc); mg.setIndex(new THREE.BufferAttribute(mi, 1));
  const treadA = canvasTex(64, 128, (c, w, h) => { c.fillStyle = "#000"; c.fillRect(0, 0, w, h); c.fillStyle = "#777"; c.fillRect(5, 0, w - 10, h); c.fillStyle = "#fff"; for (let y = 0; y < h; y += 32) { for (const [x, o] of [[5, 0], [46, 12]]) c.fillRect(x, y + o, 13, 17); c.save(); c.translate(26, y + 10); c.rotate(0.3); c.fillRect(-7, -6, 13, 14); c.restore(); c.save(); c.translate(39, y + 26); c.rotate(-0.3); c.fillRect(-6, -7, 13, 14); c.restore(); } }, true); treadA.colorSpace = THREE.NoColorSpace;
  const markU = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: null }, head: { value: 0 } }]); markU.map.value = treadA; markU.time = clk;
  const marks = new THREE.Mesh(mg, new THREE.ShaderMaterial({ uniforms: markU, fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    vertexShader: `attribute vec4 aU, aC; uniform float time, head; varying vec2 vU; varying vec4 vC;
#include <fog_pars_vertex>
void main() { vU = aU.xy; float ring = (head - aU.w)/${SEG}.0; vC = aC; vC.a *= (1.0 - smoothstep(16.0, 34.0, time - aU.z))*(1.0 - smoothstep(0.75, 1.0, ring)); vec4 mvPosition = modelViewMatrix*vec4(position, 1.0); gl_Position = vC.a < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `uniform sampler2D map; varying vec2 vU; varying vec4 vC;
#include <common>
#include <fog_pars_fragment>
void main() { float t = vC.r < 0.03 && vC.b < 0.03 ? 0.72 + 0.28*texture2D(map, vec2(vU.x*0.5 + 0.25, vU.y*0.05)).r : texture2D(map, vU).r, e = smoothstep(0.0, 0.12, vU.x)*smoothstep(1.0, 0.88, vU.x); gl_FragColor = vec4(vC.rgb, vC.a*e*(0.25 + 0.75*t));
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}` })); marks.frustumCulled = false; marks.renderOrder = 0; scene.add(marks);
  let mh = 0, mDirty = false; const RUB = [0.016, 0.015, 0.015, 0.8];
  function clearMarks() { mc.array.fill(0); mh = 0; mDirty = true; for (let i = 0; i < MAX; i++) A.aL.array[i*4] = -99; dirty = true; themeLight(); }
  function trackMarks(c, x, y, a, h, onDirt) {
    const s = c.car ? carById(c.car) : CARS[0], moved = Math.hypot(x - (c.mx ?? x), y - (c.my ?? y));
    if (c.mx == null || c.mt == null || clk.value - c.mt > 0.16 || moved > 70) { c.mx = x; c.my = y; c.mt = clk.value; c.me = null; return; }
    c.mt = clk.value; if (moved < 6 && c.me) return; if (moved < 1) return;
    const L = look(), rub = onDirt && (paved() || drifter(s)), k = rub ? RUB : onDirt ? L.mark : L.off, n = [], w = (s.twR || 0.66)*0.42, fx = Math.cos(a), fy = Math.sin(a);
    let wx = -fy, wz = fx; if (rub && moved > 1) { wx = -(y - c.my)/moved; wz = (x - c.mx)/moved; if (wx*-fy + wz*fx < 0) { wx = -wx; wz = -wz; } }      // skid marks stay as wide as the tyre, also sideways
    const slip = Math.min(1, Math.abs(c === me ? c.lat || 0 : -(c.vx || 0)*fy + (c.vy || 0)*fx)/(rub ? 130 : 170)); c.mv = (c.mv || 0) + moved*S/1.15;
    for (const sd of [-1, 1]) { const cx = x*S + fx*s.wx[1] - fy*s.wz[1]*sd, cz = y*S + fy*s.wx[1] + fx*s.wz[1]*sd, gy = h + 0.045 + (onDirt ? 0.06 : terrainH(cx/S, cz/S) - terrainH(x, y)); n.push([cx - wx*w, gy, cz - wz*w, cx + wx*w, gy, cz + wz*w]); }
    const al = rub ? (paved() ? 0.05 : 0.22) + 0.74*sstep(0.12, 0.8, slip) : k[3]*(0.62 + 0.38*slip);
    if (c.me) for (const q of [0, 1]) { const i = mh++ % SEG, o = c.me[q], v = n[q]; mp.array.set([o[0], o[1], o[2], o[3], o[4], o[5], v[0], v[1], v[2], v[3], v[4], v[5]], i*12); const v0 = c.mv0, v1 = c.mv;
      mu.array.set([0, v0, clk.value, mh, 1, v0, clk.value, mh, 0, v1, clk.value, mh, 1, v1, clk.value, mh], i*16); for (let t = 0; t < 4; t++) mc.array.set([k[0], k[1], k[2], t < 2 ? (c.ma ?? al) : al], i*16 + t*4); mDirty = true; }
    c.ma = al; c.me = n; c.mv0 = c.mv; c.mx = x; c.my = y;
  }

  // ---------- snowfall and floating motes: a box of points that wraps around the camera ----------
  const NB = [450, 1100, 2400][Q], bg = new THREE.BufferGeometry(), bp = new Float32Array(NB*3), bs = new Float32Array(NB); for (let i = 0; i < NB; i++) { bp[i*3] = Math.random(); bp[i*3+1] = Math.random(); bp[i*3+2] = Math.random(); bs[i] = Math.random(); }
  bg.setAttribute("position", new THREE.BufferAttribute(bp, 3)); bg.setAttribute("aS", new THREE.BufferAttribute(bs, 1));
  const airU = { time: clk, cam: { value: new THREE.Vector3() }, box: { value: new THREE.Vector3(60, 32, 60) }, fall: { value: 5 }, size: { value: 0.17 }, sway: { value: 1 }, tint: { value: new THREE.Vector4(1, 1, 1, 1) }, px: { value: 800 } };
  const air = new THREE.Points(bg, new THREE.ShaderMaterial({ uniforms: airU, transparent: true, depthWrite: false,
    vertexShader: `attribute float aS; uniform float time, fall, size, sway, px; uniform vec3 cam, box; varying float vA, vS;
void main() { vec3 p = position*box; p.y -= time*fall*(0.6 + aS*0.8); p.x += time*sway*0.9 + sin(time*(0.7 + aS) + aS*50.0)*sway*0.7; p.z += cos(time*(0.5 + aS*0.8) + aS*31.0)*sway*0.7;
  p = mod(p - cam + box*0.5, box) - box*0.5; vec4 mv = viewMatrix*vec4(p + cam, 1.0); float d = -mv.z; vS = aS;
  float e = 1.0 - smoothstep(0.32, 0.5, length(p.xz/box.xz)); vA = e*smoothstep(2.0, 7.0, d); float s = size*(0.55 + aS*0.9)*px/max(d, 0.5); vA *= min(1.0, s/1.6); gl_PointSize = clamp(s, 1.6, 34.0); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `uniform vec4 tint; varying float vA, vS; void main() { float r = length(gl_PointCoord - 0.5)*2.0; float a = smoothstep(1.0, 0.25 + vS*0.3, r)*vA*tint.a; if (a < 0.01) discard; gl_FragColor = vec4(tint.rgb, a);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })); air.frustumCulled = false; air.renderOrder = 6; scene.add(air);
  function themeLight() {
    air.visible = WX === "clear" || WX === "night"; const th = wxTheme(TRACK.theme), L = look(), sn = !!th.snowfall; col.set(th.sun[0]); partU.sunC.value.setRGB(col.r, col.g, col.b).multiplyScalar(th.sun[1]*0.30); col.set(th.hemi[0]); partU.amb.value.setRGB(col.r, col.g, col.b).multiplyScalar(th.hemi[2]*0.32); wxDust(partU);
    bg.setDrawRange(0, sn ? NB : Math.round(NB*0.16)); airU.fall.value = sn ? 5.5 : 0.35; airU.sway.value = sn ? 1.2 : 0.7; airU.size.value = L.sz; airU.tint.value.set(...L.mote); airU.box.value.set(sn ? 64 : 46, sn ? 34 : 14, sn ? 64 : 46);
  }
  function updateDust(dt) {
    fdt = Math.min(0.05, dt); clk.value += fdt; mine();
    partU.sun.value.copy(SUN_DIR).transformDirection(camera.matrixWorldInverse);
    if (dirty) { for (const n in A) A[n].needsUpdate = true; dirty = false; }
    markU.head.value = mh; if (mDirty) { mp.needsUpdate = mu.needsUpdate = mc.needsUpdate = true; mDirty = false; }
  }
  function updateSnow() {
    if (snow) snow.visible = false;                  // the old simple flakes are replaced by the box above
    airU.cam.value.copy(camera.position); airU.px.value = renderer.domElement.height*0.5*camera.projectionMatrix.elements[5];
  }
  return { carDust, landingDust, puff, updateDust, updateSnow, trackMarks, clearMarks };
})();
const puff = FxKit.puff;
function clearMarks() { FxKit.clearMarks(); }
function trackMarks(c, x, y, a, h, onDirt) { FxKit.trackMarks(c, x, y, a, h, onDirt); }
function carDust(x, y, h, a, vx, vy, lat, onDirt, drifting) { FxKit.carDust(x, y, h, a, vx, vy, lat, onDirt, drifting); }
function landingDust(x, y, h, vx, vy, n) { FxKit.landingDust(x, y, h, vx, vy, n); }
function updateDust(dt) { FxKit.updateDust(dt); }
function updateSnow(dt) { FxKit.updateSnow(dt); }
