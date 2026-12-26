"use strict";
// Nature: trees, bushes, rocks, cacti, grass.
function scatter(count, minDist, spread) {
  const out = [];
  for (let k = 0; k < count*4 && out.length < count; k++) {
    const x = -spread + rand()*(WORLD.w + spread*2), y = -spread + rand()*(WORLD.h + spread*2);
    if (farFromTrack(x, y, minDist)) out.push([x, y, rand()]);
  }
  return out;
}
function buildTrees(list, snowy) {
  const trunk = inst(new THREE.CylinderGeometry(0.4, 0.65, 4, 7), new THREE.MeshLambertMaterial({ color: 0x5b3f26 }), list.length, true);
  const leafA = inst(new THREE.ConeGeometry(3.6, 9.5, 9), new THREE.MeshLambertMaterial({ color: 0xffffff }), list.length, true);
  const leafB = inst(new THREE.ConeGeometry(2.7, 6.5, 9), new THREE.MeshLambertMaterial({ color: 0xffffff }), list.length, true);
  const bush = inst(new THREE.IcosahedronGeometry(3.4, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), list.length, true);
  const cap = snowy ? inst(new THREE.ConeGeometry(1.9, 3.6, 9), new THREE.MeshLambertMaterial({ color: 0xf4f8fb }), list.length, false) : null;
  list.forEach(([x, y, kind], i) => {
    const s = 0.8 + rand()*0.8, ry = rand()*6;
    setInst(trunk, i, x*S, 2*s, y*S, ry, s);
    const tint = col.setHSL(0.27 + rand()*0.06, snowy ? 0.3 : 0.45 + rand()*0.2, snowy ? 0.17 + rand()*0.05 : 0.2 + rand()*0.08);
    if (snowy || kind < 0.62) {
      setInst(leafA, i, x*S, 7.2*s, y*S, ry, s); leafA.setColorAt(i, tint);
      setInst(leafB, i, x*S, 10.6*s, y*S, ry, s); leafB.setColorAt(i, tint.clone().offsetHSL(0, 0, 0.04));
      setInst(bush, i, 0, -99, 0, 0, 0); bush.setColorAt(i, tint);
      if (cap) setInst(cap, i, x*S, 12.6*s, y*S, ry, s);
    } else {
      setInst(bush, i, x*S, 6.2*s, y*S, ry, s*1.1, s*0.95, s*1.1); bush.setColorAt(i, tint.offsetHSL(-0.02, 0, 0.05));
      setInst(leafA, i, 0, -99, 0, 0, 0); setInst(leafB, i, 0, -99, 0, 0, 0); leafA.setColorAt(i, tint); leafB.setColorAt(i, tint);
    }
  });
}
function buildFarm() { buildTrees(scatter(LOW ? 170 : 240, TW/2 + 120, 450), false); }
function buildSnow() {
  buildTrees(scatter(LOW ? 190 : 270, TW/2 + 120, 450), true);
  const rocks = scatter(40, TW/2 + 90, 200);
  const rock = inst(new THREE.DodecahedronGeometry(1.5, 0), new THREE.MeshLambertMaterial({ color: 0x8b8f94 }), rocks.length, true);
  rocks.forEach(([x, y], i) => setInst(rock, i, x*S, 0.5, y*S, rand()*6, 0.6 + rand()*1.4, 0.4 + rand()*0.8, 0.6 + rand()*1.4));
  // a few snowmen
  const white = new THREE.MeshLambertMaterial({ color: 0xffffff }), carrot = new THREE.MeshLambertMaterial({ color: 0xff7a1a }), coal = new THREE.MeshLambertMaterial({ color: 0x111111 });
  for (const [x, y] of scatter(8, TW/2 + 80, 0)) {
    const g = new THREE.Group();
    [[1.3, 1.2], [0.95, 3.1], [0.65, 4.5]].forEach(([r, h]) => { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), white); b.position.y = h; b.castShadow = true; g.add(b); });
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.6, 6), carrot); nose.rotation.z = -Math.PI/2; nose.position.set(0.85, 4.5, 0); g.add(nose);
    for (const z of [-0.22, 0.22]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), coal); e.position.set(0.58, 4.7, z); g.add(e); }
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.7, 10), coal); hat.position.y = 5.3; g.add(hat);
    g.position.set(x*S, 0, y*S); g.rotation.y = rand()*6; world.add(g);
  }
}
function buildDesert() {
  const cacti = scatter(LOW ? 110 : 160, TW/2 + 100, 450);
  const cm = new THREE.MeshLambertMaterial({ color: 0x4f7a3a });
  const trunk = inst(new THREE.CylinderGeometry(0.55, 0.65, 7, 8), cm, cacti.length, true);
  const armA = inst(new THREE.CylinderGeometry(0.38, 0.38, 3, 7), cm, cacti.length, true);
  const armB = inst(new THREE.CylinderGeometry(0.38, 0.38, 2.4, 7), cm, cacti.length, true);
  const top = inst(new THREE.SphereGeometry(0.58, 8, 6), cm, cacti.length, true);
  cacti.forEach(([x, y], i) => {
    const s = 0.7 + rand()*0.7, ry = rand()*6, c = Math.cos(ry), sn = Math.sin(ry);
    setInst(trunk, i, x*S, 3.5*s, y*S, ry, s); setInst(top, i, x*S, 7*s, y*S, ry, s);
    setInst(armA, i, x*S + c*1.2*s, 4.6*s, y*S - sn*1.2*s, ry, s);
    setInst(armB, i, x*S - c*1.1*s, 3.8*s, y*S + sn*1.1*s, ry, s);
  });
  const rocks = scatter(LOW ? 70 : 110, TW/2 + 80, 400);
  const rock = inst(new THREE.DodecahedronGeometry(2, 0), new THREE.MeshLambertMaterial({ color: 0xffffff }), rocks.length, true);
  rocks.forEach(([x, y], i) => { setInst(rock, i, x*S, 0.6, y*S, rand()*6, 0.5 + rand()*2.2, 0.4 + rand()*1.4, 0.5 + rand()*2.2); rock.setColorAt(i, col.setHSL(0.05 + rand()*0.03, 0.45, 0.32 + rand()*0.12)); });
  const bushes = scatter(80, TW/2 + 60, 300);
  const db = inst(new THREE.IcosahedronGeometry(0.9, 0), new THREE.MeshLambertMaterial({ color: 0x8a8a4a }), bushes.length, false);
  bushes.forEach(([x, y], i) => setInst(db, i, x*S, 0.5, y*S, rand()*6, 0.8 + rand(), 0.6, 0.8 + rand()));
}
