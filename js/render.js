"use strict";
// Cameras, ghost car, frame rendering.
// ---------- camera / render ----------
let camH = 0, camInit = false, camY = 5;
let showBox = null;               // a page element that is a window onto your car (story race page): the car is placed in the middle of it
const showRect = () => { if (!showBox || !showBox.isConnected || state !== "menu") return null; const r = showBox.getBoundingClientRect(); return r.width > 40 && r.height > 40 ? r : null; };
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), camWant = new THREE.Vector3();
// ---------- picture: bright lights glow, film colours, a gentle vignette (strong and medium graphics only) ----------
const Post = Q === 0 ? null : (() => {
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), sc = new THREE.Scene(); quad.frustumCulled = false; sc.add(quad);
  const vs = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
  const mk = (fs, u, blend) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: "varying vec2 vUv; uniform sampler2D t; uniform vec2 px;\n" + fs, uniforms: Object.assign({ t: { value: null }, px: { value: new THREE.Vector2() } }, u), depthTest: false, depthWrite: false, ...(blend ? { blending: THREE.AdditiveBlending, transparent: true } : {}) });
  const bright = mk("uniform float ex; void main(){ vec3 s = vec3(0.0); float w = 0.0; for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -1.0 : 1.0, (i == 0 || i == 2) ? -1.0 : 1.0); vec3 c = min(texture2D(t, vUv + o*px).rgb, vec3(24.0)); float l = max(c.r, max(c.g, c.b))*ex; float k = 1.0/(1.0 + l); s += c*max(0.0, l - 1.0)/max(l, 0.001)*k; w += k; } gl_FragColor = vec4(s/w, 1.0); }", { ex: { value: 1 } });
  const down = mk("void main(){ gl_FragColor = vec4((texture2D(t, vUv).rgb*4.0 + texture2D(t, vUv - px).rgb + texture2D(t, vUv + px).rgb + texture2D(t, vUv + vec2(px.x, -px.y)).rgb + texture2D(t, vUv + vec2(-px.x, px.y)).rgb)/8.0, 1.0); }", {});
  const up = mk("void main(){ vec2 a = px*2.0; vec3 c = texture2D(t, vUv + vec2(-a.x, 0.0)).rgb + texture2D(t, vUv + vec2(a.x, 0.0)).rgb + texture2D(t, vUv + vec2(0.0, a.y)).rgb + texture2D(t, vUv - vec2(0.0, a.y)).rgb + 2.0*(texture2D(t, vUv + px).rgb + texture2D(t, vUv - px).rgb + texture2D(t, vUv + vec2(px.x, -px.y)).rgb + texture2D(t, vUv + vec2(-px.x, px.y)).rgb); gl_FragColor = vec4(c/12.0*0.85, 1.0); }", {}, true);
  const out = mk(`uniform sampler2D b; uniform float glow, speed, time; void main(){
    vec2 q = vUv - 0.5; float r2 = dot(q, q);
    vec3 c = texture2D(t, vUv).rgb;
    if (speed > 0.01) { vec3 m = c; for (int i = 1; i < 6; i++) m += texture2D(t, vUv - q*r2*speed*float(i)*0.022).rgb; c = m/6.0; }     // only the edges of the picture streak
    c += texture2D(b, vUv).rgb*glow; gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    vec3 g = gl_FragColor.rgb; float l = dot(g, vec3(0.2126, 0.7152, 0.0722));
    g = mix(vec3(l), g, 1.10); g = mix(g, g*g*(3.0 - 2.0*g), 0.16); g *= mix(vec3(0.985, 1.0, 1.02), vec3(1.015, 1.0, 0.975), l);
    gl_FragColor.rgb = clamp(g*(1.0 - r2*0.42), 0.0, 1.0);
    #include <colorspace_fragment>
    gl_FragColor.rgb += (fract(sin(dot(gl_FragCoord.xy + time, vec2(12.9898, 78.233)))*43758.5453) - 0.5)/255.0; }`, { b: { value: null }, glow: { value: 0.55 }, speed: { value: 0 }, time: { value: 0 } });
  let main = null, mips = [], w = 0, h = 0;
  const v2 = new THREE.Vector2();
  function size() {
    renderer.getDrawingBufferSize(v2); if (v2.x < 1 || v2.y < 1 || (v2.x === w && v2.y === h)) return; w = v2.x; h = v2.y;
    if (main) main.dispose(); mips.forEach(m => m.dispose());
    main = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 }); mips = [];
    for (let i = 0, a = w >> 1, c = h >> 1; i < (Q === 2 ? 6 : 5) && a > 8 && c > 8; i++, a >>= 1, c >>= 1) mips.push(new THREE.WebGLRenderTarget(a, c, { type: THREE.HalfFloatType, depthBuffer: false }));
  }
  function pass(mat, src, dst) { mat.uniforms.t.value = src.texture; mat.uniforms.px.value.set(1/src.width, 1/src.height); quad.material = mat; renderer.setRenderTarget(dst); renderer.render(sc, cam); }
  return function draw(speed, scn = scene, eye = camera) {
    size(); if (!main || !mips.length) { renderer.setRenderTarget(null); renderer.render(scn, eye); return; }
    renderer.setRenderTarget(main); renderer.render(scn, eye);
    const calls = renderer.info.render.calls, tris = renderer.info.render.triangles, sh = renderer.shadowMap.autoUpdate, ac = renderer.autoClear; renderer.shadowMap.autoUpdate = false; renderer.autoClear = false;
    bright.uniforms.ex.value = renderer.toneMappingExposure; pass(bright, main, mips[0]);
    for (let i = 1; i < mips.length; i++) pass(down, mips[i-1], mips[i]);
    for (let i = mips.length - 1; i > 0; i--) pass(up, mips[i], mips[i-1]);
    out.uniforms.b.value = mips[0].texture; out.uniforms.speed.value = speed; out.uniforms.time.value = (U.time.value*60 | 0) % 97; pass(out, main, null);
    renderer.shadowMap.autoUpdate = sh; renderer.autoClear = ac; renderer.info.render.calls = calls; renderer.info.render.triangles = tris;
  };
})();
// Too slow? Draw fewer pixels until it is smooth again. Never goes below a readable picture.
const Auto = { scale: 1, base: renderer.getPixelRatio(), last: 0, slow: 0, fast: 0, n: 0 };
function autoResolution() {
  const now = performance.now(), d = now - Auto.last; Auto.last = now; if (d > 200 || document.hidden || ++Auto.n < 90) return;
  Auto.slow = d > 21 ? Auto.slow + d : Math.max(0, Auto.slow - d*0.7);
  Auto.fast = d < 17 && Auto.scale < 0.99 ? Auto.fast + d : Math.max(0, Auto.fast - d);
  if (Auto.slow >= 900 && Auto.scale > 0.56) {
    Auto.scale = Math.max(0.55, Auto.scale*0.86); Auto.slow = Auto.fast = Auto.n = 0; renderer.setPixelRatio(Auto.base*Auto.scale); if (W > 0 && H > 0) renderer.setSize(W, H, false);
  } else if (Auto.fast >= 4000 && Auto.scale < 0.99) {
    Auto.scale = Math.min(1, Auto.scale/0.86); Auto.slow = Auto.fast = Auto.n = 0; renderer.setPixelRatio(Auto.base*Auto.scale); if (W > 0 && H > 0) renderer.setSize(W, H, false);
  }
}
// a road car without tires of its own in the model shows the road tires it comes with
const stockGear = id => typeof homeTire === "function" && SHOP[id] && homeTire(id) === "road" && !carById(id).trF ? { tire: "road", tireLv: 0, springs: "" } : null;
function myGear() {
  if (typeof Career === "undefined" || !Career.has(me.car)) return stockGear(me.car);
  if (Career.ev) { if (Career.ev.cap === 0) return stockGear(me.car); const c = Career.mine(me.car), cap = Career.ev.cap ?? 3; return { tire: Career.ev.type === "drift" ? "drift" : c.tire, tireLv: Math.min(Career.worn(c).tires, cap), springs: Career.ev.type === "drift" ? "" : c.springs }; }
  if (!Career.quickOn()) return stockGear(me.car);
  const c = Career.mine(me.car); return { tire: c.tire, tireLv: Career.worn(c).tires, springs: c.springs };
}
// a computer driver in a road car on a dirt track has it set up for dirt
const botGear = o => o.bot && typeof homeSprings === "function" && SHOP[o.car || "sct"] && homeSprings(o.car || "sct") === "low" && !THEMES[TRACK.theme].paved ? { tire: "dirt", tireLv: 0, springs: "tall" } : o.gear || stockGear(o.car || "sct");
let camD = 12, menuT = 0, rush = 0;
const isReducedMotion = () => typeof isCalm === "function" ? isCalm() : (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);
function render(dt) {
  U.time.value += dt;
  if (typeof Garage !== "undefined" && Garage.on) {
    const wxOn = typeof WU !== "undefined" ? WU.uWxOn.value : 0, wxLens = typeof WU !== "undefined" ? WU.uWxLens.value : 1;
    if (typeof WU !== "undefined") { WU.uWxOn.value = 0; WU.uWxLens.value = 1; }
    if (typeof wxSound === "function") wxSound(dt, true);
    let drew = false;
    try { drew = Garage.frame(dt); } finally { if (typeof WU !== "undefined") { WU.uWxOn.value = wxOn; WU.uWxLens.value = wxLens; } }
    if (drew) return;
  }
  if (typeof Prize3 !== "undefined") Prize3.frame(dt);
  const g0 = myGear(), gk = gearKeyOf(g0);
  if (!myMesh || myMesh.plate !== myPlate() || myMesh.rnum !== myNum() || (myMesh.gearKey || "") !== gk) { if (myMesh) myMesh.dispose(); myMesh = makeCar(me.color, null, me.car, me.look, myPlate(), g0, myNum()); }
  myMesh.k = 110 + 130*(1 - setup.susp);
  myMesh.accLat = me.air ? 0 : (me.ay || 0); myMesh.accLong = me.air ? 0 : (me.ax || 0);
  myMesh.rollG = -(me.rollG || 0); myMesh.brake = (me.thr || 0) < -0.1 && me.speed > 20 ? 1 : 0;
  myMesh.live = true; myMesh.phys = Crawl.on && state !== "menu" || Crawl.on && me.cw ? me.cw : null;
  poseCar(myMesh, me.x, me.y, me.z, me.a, me.pitch, me.steer, me.speed || 0, me.air || me.crash > 0, me.gh, dt, me.tumble);
  if (myMesh.g.visible === Watch.on) myMesh.g.visible = myMesh.blob.visible = !Watch.on;      // whoever watches has no car on the track
  poseGhost(dt);
  for (const [id, o] of others) {
    let m = carMeshes.get(id);
    if (o.dx == null) { if (m) { m.dispose(); carMeshes.delete(id); } continue; }
    const lk = o.look ? (o._lookRef === o.look ? o._lk : (o._lookRef = o.look, o._lk = JSON.stringify(o.look))) : "";
    const bg = botGear(o);
    if (!m || m.gearKey !== gearKeyOf(bg) || m.color !== o.color || m.name !== o.name || m.car !== (o.car || "sct") || m.lookKey !== lk || m.plate !== (o.plate || "") || m.rnum !== (o.rnum || "")) { if (m) m.dispose(); m = makeCar(o.color, o.name, o.car, o.look, o.plate, bg, o.rnum || ""); m.lookKey = lk; m.color = o.color; m.name = o.name; m.car = o.car || "sct"; carMeshes.set(id, m); }
    const n = nearest(o.dx, o.dy, o.idx ?? -1); o.idx = n.i;
    const gh = groundAt(o.dx, o.dy, n.i, n.d);
    const z = Crawl.on ? gh : Math.max(gh, o.dz || 0), air = z > gh + 0.12;
    const spd = (o.vx||0)*Math.cos(o.da) + (o.vy||0)*Math.sin(o.da);
    const sNow = sOf(o.dx, o.dy, n.i), slope = n.d <= TW/2 ? (trackH(sNow + 6) - trackH(sNow - 6))/(12*S) : 0;
    o.pitchV = (o.pitchV || 0) + ((air ? (o.dp || 0) : Math.atan(slope*Math.cos(angDiff(o.da, T[n.i].a)))) - (o.pitchV || 0))*Math.min(1, dt*8);
    m.live = true; m.flip = Crawl.on && Math.abs(o.k || 0) > 0.9 ? o.k : 0;
    poseCar(m, o.dx, o.dy, z, o.da, o.pitchV, o.steer || 0, spd, air, gh, dt, o.k || 0);
    if (!air) { carDust(o.dx, o.dy, gh, o.da, o.vx||0, o.vy||0, 0, n.d <= TW/2, false); trackMarks(o, o.dx, o.dy, o.da, gh, n.d <= TW/2); }
  }
  for (const [id, m] of carMeshes) if (!others.has(id)) { m.dispose(); carMeshes.delete(id); }
  if (state !== "menu" && !me.air && !Watch.on) { carDust(me.x, me.y, me.gh, me.a, me.vx, me.vy, me.lat, !me.off, me.drifting); if (Math.hypot(me.vx, me.vy) > 30 || me.burn > 0) trackMarks(me, me.x, me.y, me.a, me.gh, !me.off); }
  updateDust(dt);
  // cameras: chase, driver's stand (like a real RC driver watching from the rostrum), bumper
  if (!camInit) { camH = me.a; camInit = true; }
  if (camPos.lengthSq() === 0) { camH = me.a; camD = 12; }
  camH += angDiff(me.sl ? me.a - me.ang*0.88 : me.a, camH)*(1 - Math.exp(-dt*(me.donut ? 1.1 : 5.5)));       // drift cars: the camera looks where you are going, not where the nose points
  const sp0 = Math.hypot(me.vx, me.vy)/PH.maxF, sp = Math.min(1, sp0) + Math.min(1, Math.max(0, sp0 - 1.2));
  const tx = me.x*S, tz = me.y*S, ch = Math.cos(camH), sh = Math.sin(camH);
  rush += ((me.boost > 0.02 ? 1 : 0) - rush)*Math.min(1, dt*5);
  let wantFov = (W < H ? 76 : 60) + sp*7 + rush*8;
  const inMenu = state === "menu"; menuT += dt;
  if (Watch.on && !inMenu) { wantFov = Watch.look(dt); camPos.set(0, 0, 0); }
  else if (inMenu) {                                 // showroom: slowly circles your car, placed in the free part of the menu. drag to turn it, scroll or pinch to get closer
    showroom.idle += dt; if (!orbit.drag && !showroom.drag && showroom.idle > 6) { showroom.t += dt; const k = Math.exp(-dt*0.7); showroom.up *= k; showroom.zoom = 1 + (showroom.zoom - 1)*k; }
    const a = me.a + 0.75 + Math.sin(showroom.t*0.13)*0.75 + showroom.yaw, win = showRect(), d = (win ? 11 : W < H ? 16 : 13)*showroom.zoom, e = Math.max(0.03, Math.min(1.35, 0.19 + Math.sin(showroom.t*0.17)*0.05 + showroom.up)), f = Math.cos(e);
    camera.position.set(tx + Math.cos(a)*d*f, me.z + 0.9 + Math.sin(e)*d, tz + Math.sin(a)*d*f);
    camLook.set(tx, me.z + 0.9, tz); camera.lookAt(camLook); wantFov = 42; camPos.set(0, 0, 0);
    if (win) { wantFov = 2*Math.atan(Math.max(7.4/(win.width*0.86), 5.1/(win.height*0.8))*H/2/11)*180/Math.PI; if (Math.abs(camera.fov - wantFov) > 0.05) { camera.fov = wantFov; camera.updateProjectionMatrix(); } }      // a small window: a wider picture, not a camera further away, so nothing gets in front of the car
  } else if (camMode === 1) {
    const st = Crawl.on ? Crawl.spotCam(me.x, me.y) : standPos();      // on the rocks you walk along beside the course
    camera.position.set(st.x, st.y, st.z);
    camLook.set(tx, me.z + 0.8, tz); camera.lookAt(camLook);
    const d = camera.position.distanceTo(camLook);
    wantFov = Math.max(14, Math.min(55, 2*Math.atan(16/d)*180/Math.PI)) * (W < H ? 1.25 : 1);
    camPos.set(0, 0, 0);
  } else if (camMode === 2) {
    const fx = Math.cos(me.a), fy = Math.sin(me.a);
    const nose = myMesh.spec.wx[0] + 2.0, cp = Math.max(-0.8, Math.min(0.8, me.pitch));                      // just in front of the nose, never inside the body
    camera.position.set(tx + fx*nose, me.z + 1.25 + Math.max(0, Math.tan(cp))*nose, tz + fy*nose);
    camLook.set(tx + fx*14, me.z + 1.3 + Math.tan(cp)*12, tz + fy*14); camera.lookAt(camLook);
    wantFov = (W < H ? 85 : 72) + sp*8;
    camPos.set(0, 0, 0);
  } else {
    // free camera: drag to swing around the car, scroll / pinch to zoom
    if (!orbit.drag && Math.abs(orbit.yaw) > 0.001 && orbit.idle > 2.5) orbit.yaw *= Math.exp(-dt*1.5);   // slowly swings back behind you
    orbit.idle += dt;
    camD += ((Crawl.on ? 10.5 : 11.5) + sp*3.2 - rush*1.2 - camD)*Math.min(1, dt*3);
    const dist = camD*orbit.zoom, ang = camH + orbit.yaw;
    const ca = Math.cos(ang), sa = Math.sin(ang), flat = Math.cos(orbit.pitch), up = Math.sin(orbit.pitch);
    const wantY = (me.air ? Math.max(me.gh, me.z*0.6) : me.z) + 1.2 + dist*up + sp*0.8;
    camY = camPos.lengthSq() === 0 ? wantY : camY + (wantY - camY)*Math.min(1, dt*(me.air ? 2.5 : 6));
    camPos.set(tx - ca*dist*flat, camY, tz - sa*dist*flat);
    const land = (Crawl.on ? Crawl.height(camPos.x/S, camPos.z/S) : terrainH(camPos.x/S, camPos.z/S)) + 1.3; if (camPos.y < land) camPos.y = land;      // never under a hill
    camera.position.copy(camPos);
    const lookAhead = 5*Math.max(0, Math.cos(orbit.yaw));
    camLook.set(tx + ch*lookAhead, me.z + 1.4, tz + sh*lookAhead);
    camera.lookAt(camLook);
  }
  if (shake > 0) { if (!isReducedMotion()) { camera.position.x += (Math.random()-.5)*shake; camera.position.y += (Math.random()-.5)*shake; } shake = Math.max(0, shake - dt*1.8); }
  if (Math.abs(camera.fov - wantFov) > 0.05) { camera.fov += (wantFov - camera.fov)*Math.min(1, dt*(Watch.on ? 9 : camMode === 1 ? 6 : 3)); camera.updateProjectionMatrix(); }
  // the sun's shadow box follows the player
  sunL.target.position.set(tx, 0, tz); sunL.position.copy(SUN_DIR).multiplyScalar(140).add(sunL.target.position);
  if (sky) sky.position.copy(camera.position);
  updateSnow(dt); updateWorld(dt); updateNature(dt); wxFrame(dt);
  const wr = inMenu ? showRect() : null, off = wr ? { x: (wr.left + wr.width*(wr.width > wr.height ? 0.57 : 0.5))/W - 0.5, y: (wr.top + wr.height*0.53)/H - 0.5 } : inMenu ? menuCarOffset() : null;
  if (off && (off.x || off.y)) camera.setViewOffset(W, H, -off.x*W, -off.y*H, W, H); else if (camera.view && camera.view.enabled) camera.clearViewOffset();
  for (const m of carMeshes.values()) if (m.lm) { const d = m.g.position.distanceTo(camera.position); m.lm.opacity = Math.max(0, Math.min(1, (d - 9)/7)); }
  autoResolution();
  if (Post) Post(inMenu || isReducedMotion() ? 0 : Math.min(0.55, Math.max(0, sp - 0.55)*0.9) + rush*0.9); else renderer.render(scene, camera);
  drawMinimap();
}

// ---------- ghost of your best lap ----------
let ghostRec = [], ghostRecT = 0, ghostPlayT = 0, ghostLap0 = 0, ghostMesh = null, ghost = null;
function ghostData() { try { return JSON.parse(lsGet(ghostKey()) || "null"); } catch { return null; } }
function recordGhost(dt) {
  if (state !== "race" || me.finished || ghostRec.length >= 6000) return;
  ghostRecT += dt;
  if (ghostRecT >= 0.1) { ghostRecT -= 0.1; ghostRec.push(Math.round(me.x), Math.round(me.y), Math.round(me.z*10), Math.round(me.a*100), Math.round(me.pitch*100)); }
}
function saveGhost() { if (ghostRec.length > 20) { ghost = ghostRec.slice(); lsSet(ghostKey(), JSON.stringify(ghost)); } }
function poseGhost(dt) {
  const showIt = ghost && wxCounts() && state === "race" && !me.finished;
  if (!showIt) { if (ghostMesh) ghostMesh.g.visible = ghostMesh.blob.visible = false; ghostPlayT = 0; ghostLap0 = 0; return; }
  if (lapStart !== ghostLap0) { ghostLap0 = lapStart; ghostPlayT = 0; } else ghostPlayT += dt;
  if (ghostMesh && ghostMesh.car !== me.car) { ghostMesh.dispose(); ghostMesh = null; }
  if (!ghostMesh) {
    ghostMesh = makeCar("#9fd8ff", null, me.car, me.look);
    ghostMesh.car = me.car;
    const ghostMat = new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.3, depthWrite: false });
    ghostMesh.g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.material = ghostMat; } });
    const oldDispose = ghostMesh.dispose; ghostMesh.dispose = () => { ghostMat.dispose(); oldDispose(); };
  }
  const t = ghostPlayT, k = t/0.1, i = Math.floor(k), f = k - i, L = ghost.length/5;
  if (i < 0 || i >= L - 1) { ghostMesh.g.visible = ghostMesh.blob.visible = false; return; }
  ghostMesh.g.visible = true; ghostMesh.blob.visible = false;
  const g = (j, o) => ghost[j*5 + o];
  const x = g(i,0) + (g(i+1,0) - g(i,0))*f, y = g(i,1) + (g(i+1,1) - g(i,1))*f, z = (g(i,2) + (g(i+1,2) - g(i,2))*f)/10;
  const a = g(i,3)/100 + angDiff(g(i+1,3)/100, g(i,3)/100)*f, p = (g(i,4) + (g(i+1,4) - g(i,4))*f)/100;
  ghostMesh.live = true; poseCar(ghostMesh, x, y, z, a, p, 0, 400, false, z, dt, 0);
}
// ---------- camera modes ----------
let camMode = 0;
const orbit = { yaw: 0, pitch: 0.29, zoom: 1, drag: false, idle: 99 };
const showroom = { yaw: 0, up: 0, zoom: 1, t: 0, idle: 99, drag: false,         // the car on the menu: turned with a mouse or finger, waits a bit, then starts to pan by itself again
  turn(dx, dy) { this.yaw += dx*0.009; this.up = Math.max(-0.16, Math.min(1.15, this.up + dy*0.006)); this.idle = 0; }, scale(k) { this.zoom = Math.max(0.55, Math.min(1.5, this.zoom*k)); this.idle = 0; } };
(() => {
  const ptrs = new Map(); let pinch0 = 0, zoom0 = 1, wasMulti = false, moved = false;
  const resetOrbit = () => { orbit.yaw = 0; orbit.pitch = 0.29; orbit.zoom = 1; };
  cv.addEventListener("pointerdown", e => { ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY }); cv.setPointerCapture(e.pointerId); orbit.drag = true; orbit.idle = 0; moved = false;
    if (ptrs.size === 2) { wasMulti = true; const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); zoom0 = orbit.zoom; } });
  cv.addEventListener("pointermove", e => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    if (Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > 10) moved = true;
    if (state === "menu") { if (ptrs.size === 1) showroom.turn(e.clientX - p.x, e.clientY - p.y); }
    else if (ptrs.size === 1) {
      orbit.yaw -= (e.clientX - p.x)*0.008; orbit.pitch = Math.max(0.05, Math.min(1.25, orbit.pitch + (e.clientY - p.y)*0.006));
    }
    p.x = e.clientX; p.y = e.clientY; orbit.idle = 0;
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (state === "menu") { if (pinch0 > 0 && d > 0) showroom.scale(pinch0/d); pinch0 = d; } else if (pinch0 > 0 && d > 0) orbit.zoom = Math.max(0.45, Math.min(2.6, zoom0*pinch0/d)); }
  });
  let lastTap = 0;
  const up = e => { ptrs.delete(e.pointerId); if (!ptrs.size) { orbit.drag = false; if (!wasMulti && !moved && state !== "menu") { const n = performance.now(); if (n - lastTap < 300) resetOrbit(); lastTap = n; } wasMulti = false; } };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  cv.addEventListener("wheel", e => { e.preventDefault(); if (state === "menu") return showroom.scale(Math.exp(e.deltaY*0.0012)); orbit.zoom = Math.max(0.45, Math.min(2.6, orbit.zoom*Math.exp(e.deltaY*0.0012))); orbit.idle = 0; }, { passive: false });
  cv.addEventListener("dblclick", resetOrbit);
  cv.style.touchAction = "none";
  cv.addEventListener("webglcontextlost", e => { e.preventDefault(); });
  cv.addEventListener("webglcontextrestored", () => { if (typeof resize === "function") resize(); });
  // upright phones: the menu lies over the picture, so sideways swipes on its empty part turn the car and up/down still scrolls
  const mn = $("menu"); let sw = null;
  mn.addEventListener("pointerdown", e => { if (e.target === mn && !sw) { sw = { id: e.pointerId, x: e.clientX }; showroom.drag = true; showroom.idle = 0; } });
  addEventListener("pointermove", e => { if (sw && e.pointerId === sw.id) { showroom.turn(e.clientX - sw.x, 0); sw.x = e.clientX; } });
  const off = e => { if (sw && e.pointerId === sw.id) { sw = null; showroom.drag = false; } }; addEventListener("pointerup", off); addEventListener("pointercancel", off);
  addEventListener("blur", () => { ptrs.clear(); orbit.drag = false; sw = null; showroom.drag = false; });
})();
const CAM_NAMES = ["CHASE CAM", "DRIVER STAND", "BUMPER CAM"];
function cycleCam() { if (Watch.on) return Watch.next(); camMode = (camMode + 1) % 3; if (state !== "menu") flash(CAM_NAMES[camMode], 700); }
function standPos() {
  // a raised driver stand beside the start straight, like at a real RC track
  const t = T[(N - 30) % N], d = TW/2 + 120;
  return { x: (t.x - Math.sin(t.a)*d)*S, y: 16, z: (t.y + Math.cos(t.a)*d)*S };
}
const turner = (on, dx, dy) => { showroom.drag = on; if (dx || dy) showroom.turn(dx, dy); else showroom.idle = 0; };      // for pages that have their own thing called showroom
