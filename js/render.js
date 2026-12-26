"use strict";
// Cameras, ghost car, frame rendering.
// ---------- camera / render ----------
let camH = 0, camInit = false, camY = 5;
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), camWant = new THREE.Vector3();
function render(dt) {
  if (!myMesh) myMesh = makeCar(me.color, null, me.car);
  myMesh.k = 110 + 130*(1 - setup.susp);
  myMesh.accLat = me.air ? 0 : (me.ay || 0); myMesh.accLong = me.air ? 0 : (me.ax || 0);
  poseCar(myMesh, me.x, me.y, me.z, me.a, me.pitch, me.steer, me.speed || 0, me.air || me.crash > 0, me.gh, dt, me.tumble);
  poseGhost(dt);
  for (const [id, o] of others) {
    let m = carMeshes.get(id);
    if (o.dx == null) { if (m) { m.dispose(); carMeshes.delete(id); } continue; }
    if (!m || m.color !== o.color || m.name !== o.name || m.car !== (o.car || "sct")) { if (m) m.dispose(); m = makeCar(o.color, o.name, o.car); m.color = o.color; m.name = o.name; m.car = o.car || "sct"; carMeshes.set(id, m); }
    const n = nearest(o.dx, o.dy, o.idx ?? -1); o.idx = n.i;
    const gh = groundAt(o.dx, o.dy, n.i, n.d);
    const z = Math.max(gh, o.dz || 0), air = z > gh + 0.12;
    const spd = (o.vx||0)*Math.cos(o.da) + (o.vy||0)*Math.sin(o.da);
    const sNow = sOf(o.dx, o.dy, n.i), slope = n.d <= TW/2 ? (trackH(sNow + 6) - trackH(sNow - 6))/(12*S) : 0;
    o.pitchV = (o.pitchV || 0) + ((air ? (o.dp || 0) : Math.atan(slope*Math.cos(angDiff(o.da, T[n.i].a)))) - (o.pitchV || 0))*Math.min(1, dt*8);
    poseCar(m, o.dx, o.dy, z, o.da, o.pitchV, o.steer || 0, spd, air, gh, dt, o.k || 0);
    if (!air) { carDust(o.dx, o.dy, gh, o.da, o.vx||0, o.vy||0, 0, n.d <= TW/2, false); trackMarks(o, o.dx, o.dy, o.da, gh, n.d <= TW/2); }
  }
  for (const [id, m] of carMeshes) if (!others.has(id)) { m.dispose(); carMeshes.delete(id); }
  if (state !== "menu" && !me.air) { carDust(me.x, me.y, me.gh, me.a, me.vx, me.vy, me.lat, !me.off, me.drifting); trackMarks(me, me.x, me.y, me.a, me.gh, !me.off && Math.hypot(me.vx, me.vy) > 30); }
  updateDust(dt);
  // cameras: chase, driver's stand (like a real RC driver watching from the rostrum), bumper
  if (!camInit) { camH = me.a; camInit = true; }
  camH += angDiff(me.a, camH)*Math.min(1, dt*3.0);
  const sp = Math.min(1, Math.hypot(me.vx, me.vy)/PH.maxF);
  const tx = me.x*S, tz = me.y*S, ch = Math.cos(camH), sh = Math.sin(camH);
  let wantFov = (W < H ? 76 : 60) + sp*7;
  if (camMode === 1) {
    const st = standPos();
    camera.position.set(st.x, st.y, st.z);
    camLook.set(tx, me.z + 0.8, tz); camera.lookAt(camLook);
    const d = camera.position.distanceTo(camLook);
    wantFov = Math.max(14, Math.min(55, 2*Math.atan(16/d)*180/Math.PI)) * (W < H ? 1.25 : 1);
    camPos.set(0, 0, 0);
  } else if (camMode === 2) {
    const fx = Math.cos(me.a), fy = Math.sin(me.a);
    camera.position.set(tx + fx*1.2, me.z + 1.55 + myMesh.sus, tz + fy*1.2);
    camLook.set(tx + fx*14, me.z + 1.3 + Math.tan(me.pitch)*12, tz + fy*14); camera.lookAt(camLook);
    wantFov = (W < H ? 85 : 72) + sp*8;
    camPos.set(0, 0, 0);
  } else {
    // free camera: drag to swing around the car, scroll / pinch to zoom
    if (!orbit.drag && Math.abs(orbit.yaw) > 0.001 && orbit.idle > 2.5) orbit.yaw *= Math.exp(-dt*1.5);   // slowly swings back behind you
    orbit.idle += dt;
    const dist = (10.5 + sp*3)*orbit.zoom, ang = camH + orbit.yaw;
    const ca = Math.cos(ang), sa = Math.sin(ang), flat = Math.cos(orbit.pitch), up = Math.sin(orbit.pitch);
    const high = 1.2 + dist*up + sp*1.0;
    camY += ((me.air ? Math.max(me.gh, me.z*0.6) : me.z) + high - camY)*Math.min(1, dt*(me.air ? 2.5 : 6));
    camWant.set(tx - ca*dist*flat, camY, tz - sa*dist*flat);
    if (camPos.lengthSq() === 0) camPos.copy(camWant);
    camPos.lerp(camWant, Math.min(1, dt*(orbit.drag ? 20 : 7)));
    camera.position.copy(camPos);
    const lookAhead = 5*Math.max(0, Math.cos(orbit.yaw));
    camLook.set(tx + ch*lookAhead, me.z + 1.4, tz + sh*lookAhead);
    camera.lookAt(camLook);
  }
  if (shake > 0) { camera.position.x += (Math.random()-.5)*shake; camera.position.y += (Math.random()-.5)*shake; shake = Math.max(0, shake - dt*1.8); }
  if (Math.abs(camera.fov - wantFov) > 0.05) { camera.fov += (wantFov - camera.fov)*Math.min(1, dt*(camMode === 1 ? 6 : 3)); camera.updateProjectionMatrix(); }
  // the sun's shadow box follows the player
  sunL.target.position.set(tx, 0, tz); sunL.position.copy(SUN_DIR).multiplyScalar(140).add(sunL.target.position);
  if (sky) sky.position.copy(camera.position);
  updateSnow(dt);
  renderer.render(scene, camera);
  drawMinimap();
}

// ---------- ghost of your best lap ----------
let ghostRec = [], ghostRecT = 0, ghostMesh = null, ghost = null;
function ghostData() { try { return JSON.parse(localStorage.getItem("rc_ghost_" + TRACK.id) || "null"); } catch { return null; } }
function recordGhost(dt) {
  if (state !== "race" || me.finished) return;
  ghostRecT += dt;
  if (ghostRecT >= 0.1) { ghostRecT -= 0.1; ghostRec.push(Math.round(me.x), Math.round(me.y), Math.round(me.z*10), Math.round(me.a*100), Math.round(me.pitch*100)); }
}
function saveGhost() { if (ghostRec.length > 20) { ghost = ghostRec.slice(); try { localStorage.setItem("rc_ghost_" + TRACK.id, JSON.stringify(ghost)); } catch {} } }
function poseGhost(dt) {
  const showIt = ghost && state === "race" && !me.finished;
  if (!showIt) { if (ghostMesh) ghostMesh.g.visible = ghostMesh.blob.visible = false; return; }
  if (!ghostMesh) {
    ghostMesh = makeCar("#9fd8ff", null, me.car);
    const ghostMat = new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.3, depthWrite: false });
    ghostMesh.g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.material = ghostMat; } });
  }
  const t = (performance.now() - lapStart)/1000, k = t/0.1, i = Math.floor(k), f = k - i, L = ghost.length/5;
  if (i < 0 || i >= L - 1) { ghostMesh.g.visible = ghostMesh.blob.visible = false; return; }
  ghostMesh.g.visible = true; ghostMesh.blob.visible = false;
  const g = (j, o) => ghost[j*5 + o];
  const x = g(i,0) + (g(i+1,0) - g(i,0))*f, y = g(i,1) + (g(i+1,1) - g(i,1))*f, z = (g(i,2) + (g(i+1,2) - g(i,2))*f)/10;
  const a = g(i,3)/100 + angDiff(g(i+1,3)/100, g(i,3)/100)*f, p = (g(i,4) + (g(i+1,4) - g(i,4))*f)/100;
  poseCar(ghostMesh, x, y, z, a, p, 0, 400, false, z, dt, 0);
}
// ---------- camera modes ----------
let camMode = 0;
const orbit = { yaw: 0, pitch: 0.29, zoom: 1, drag: false, idle: 99 };
(() => {
  const ptrs = new Map(); let pinch0 = 0, zoom0 = 1;
  const resetOrbit = () => { orbit.yaw = 0; orbit.pitch = 0.29; orbit.zoom = 1; };
  cv.addEventListener("pointerdown", e => { ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); cv.setPointerCapture(e.pointerId); orbit.drag = true; orbit.idle = 0;
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); zoom0 = orbit.zoom; } });
  cv.addEventListener("pointermove", e => {
    const p = ptrs.get(e.pointerId); if (!p) return;
    if (ptrs.size === 1) {
      orbit.yaw -= (e.clientX - p.x)*0.008; orbit.pitch = Math.max(0.05, Math.min(1.25, orbit.pitch + (e.clientY - p.y)*0.006));
    }
    p.x = e.clientX; p.y = e.clientY; orbit.idle = 0;
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch0 > 0) orbit.zoom = Math.max(0.45, Math.min(2.6, zoom0*pinch0/d)); }
  });
  const up = e => { ptrs.delete(e.pointerId); if (!ptrs.size) orbit.drag = false; };
  cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
  cv.addEventListener("wheel", e => { e.preventDefault(); orbit.zoom = Math.max(0.45, Math.min(2.6, orbit.zoom*Math.exp(e.deltaY*0.0012))); orbit.idle = 0; }, { passive: false });
  cv.addEventListener("dblclick", resetOrbit);
  let lastTap = 0; cv.addEventListener("pointerup", () => { const n = performance.now(); if (n - lastTap < 300) resetOrbit(); lastTap = n; });
  cv.style.touchAction = "none";
})();
const CAM_NAMES = ["CHASE CAM", "DRIVER STAND", "BUMPER CAM"];
function cycleCam() { camMode = (camMode + 1) % 3; if (state !== "menu") flash(CAM_NAMES[camMode], 700); }
function standPos() {
  // a raised driver stand beside the start straight, like at a real RC track
  const t = T[(N - 30) % N], d = TW/2 + 120;
  return { x: (t.x - Math.sin(t.a)*d)*S, y: 16, z: (t.y + Math.cos(t.a)*d)*S };
}
