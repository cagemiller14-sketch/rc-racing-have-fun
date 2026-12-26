"use strict";
// Effects: tyre tracks, dust, snow.
// ---------- tyre tracks in the dirt ----------
const MARKS = LOW ? 500 : 1100;
const markGeo = new THREE.PlaneGeometry(0.9, 0.5); markGeo.rotateX(-Math.PI/2);
const marks = new THREE.InstancedMesh(markGeo, new THREE.MeshBasicMaterial({ color: 0x2e1c0e, transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }), MARKS);
marks.frustumCulled = false; scene.add(marks);
let markI = 0; const markD = new THREE.Object3D();
function clearMarks() { markD.scale.set(0, 0, 0); markD.position.set(0, -50, 0); markD.updateMatrix(); for (let i = 0; i < MARKS; i++) marks.setMatrixAt(i, markD.matrix); marks.instanceMatrix.needsUpdate = true; markI = 0; }
function addMark(x, y, h, a) {
  markD.position.set(x*S, h + 0.08, y*S); markD.rotation.set(0, -a, 0); markD.scale.set(1, 1, 1); markD.updateMatrix();
  marks.setMatrixAt(markI++ % MARKS, markD.matrix); marks.instanceMatrix.needsUpdate = true;
}
function trackMarks(c, x, y, a, h, onDirt) {
  if (!onDirt) return;
  const d = Math.hypot(x - (c.mx ?? x), y - (c.my ?? y));
  if (c.mx == null || d > 60) { c.mx = x; c.my = y; return; }
  if (d < 7) return;
  c.mx = x; c.my = y;
  const fx = Math.cos(a), fy = Math.sin(a);
  for (const sd of [-1, 1]) addMark(x - fx*14 - fy*11*sd, y - fy*14 + fx*11*sd, h, a);
}

// ---------- dust ----------
const dustTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.5, "rgba(255,255,255,.5)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const dust = []; let dustI = 0;
for (let i = 0; i < (LOW ? 120 : 220); i++) {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dustTex, color: 0xb38a5f, transparent: true, depthWrite: false, opacity: 0 }));
  sp.visible = false; scene.add(sp); dust.push({ sp, life: 0, max: 1, vx: 0, vy: 0, vz: 0, big: 1 });
}
function puff(x, y, h, vx, vy, big) {
  const d = dust[dustI++ % dust.length];
  d.life = 0; d.max = 0.8 + Math.random()*0.9; d.big = big;
  d.sp.position.set(x*S + (Math.random()-.5)*0.6, h + 0.4, y*S + (Math.random()-.5)*0.6);
  d.vx = -vx*S*0.12 + (Math.random()-.5)*2.5; d.vz = -vy*S*0.12 + (Math.random()-.5)*2.5; d.vy = 0.8 + Math.random()*1.6;
  d.sp.material.rotation = Math.random()*6;
  d.sp.visible = true;
}
function updateDust(dt) {
  for (const d of dust) {
    if (!d.sp.visible) continue;
    d.life += dt; if (d.life >= d.max) { d.sp.visible = false; continue; }
    const k = d.life/d.max;
    d.sp.position.x += d.vx*dt; d.sp.position.y += d.vy*dt; d.sp.position.z += d.vz*dt; d.vx *= 0.95; d.vz *= 0.95; d.vy *= 0.97;
    const s = (1.2 + k*5)*d.big; d.sp.scale.set(s, s, s); d.sp.material.opacity = 0.5*(1-k)*(1-k);
  }
}
function carDust(x, y, h, a, vx, vy, lat, onDirt, drifting) {
  const sp = Math.hypot(vx, vy); if (sp < 90 || !onDirt) return;
  const chance = Math.min(1, (sp - 90)/350)*0.65 + (Math.abs(lat) > 90 || drifting ? 0.6 : 0);
  if (Math.random() > chance*(LOW ? 0.6 : 1)) return;
  const fx = Math.cos(a), fy = Math.sin(a), side = Math.random() < .5 ? -1 : 1;
  puff(x - fx*15 - fy*11*side, y - fy*15 + fx*11*side, h, vx, vy, drifting || Math.abs(lat) > 120 ? 1.5 : 1);
}
function landingDust(x, y, h, vx, vy, n) { for (let i = 0; i < n; i++) puff(x + (Math.random()-.5)*40, y + (Math.random()-.5)*40, h, vx*0.3, vy*0.3, 1.8); }

function updateSnow(dt) {
  if (!snow) return;
  const p = snow.geometry.attributes.position, a = p.array, t = performance.now()*0.001;
  for (let i = 0; i < a.length; i += 3) {
    a[i+1] -= dt*(4 + (i%7)); a[i] += Math.sin(t + i)*dt*0.8;
    if (a[i+1] < 0) { a[i+1] = 45 + Math.random()*8; a[i] = (Math.random()-.5)*120; a[i+2] = (Math.random()-.5)*120; }
  }
  p.needsUpdate = true; snow.position.set(camera.position.x, 0, camera.position.z);
}
