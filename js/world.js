"use strict";
// World: ground, track surface, gate, signs, stands, stadium.
function buildWorld(def) {
  disposeWorld();
  rnd = 7 + TRACKS.indexOf(def)*101;
  TRACK = def; computeTrack(def); treeCols = [];
  const th = THEMES[def.theme];
  // lighting & atmosphere
  scene.fog.color.set(th.fog); scene.fog.far = th.fogFar; scene.fog.near = th.fogFar*0.25;
  hemi.color.set(th.hemi[0]); hemi.groundColor.set(th.hemi[1]); hemi.intensity = th.hemi[2];
  sunL.color.set(th.sun[0]); sunL.intensity = th.sun[1]; SUN_DIR.set(...th.sunDir).normalize();
  renderer.toneMappingExposure = th.exposure;
  const cx = WORLD.w*S/2, cz = WORLD.h*S/2;
  // sky dome + clouds
  const skyTex = canvasTex(4, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, th.sky[0]); gr.addColorStop(0.32, th.sky[1]); gr.addColorStop(0.47, th.sky[2]); gr.addColorStop(0.5, th.sky[3]); gr.addColorStop(1, th.sky[4]);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 24, 16), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -1; world.add(sky);
  {
    const myWorld = world, ph = PHOTO[def.theme];
    loadPhoto("assets/sky/" + ph.sky + ".jpg", true).then(t => {
      if (!t || world !== myWorld) return;
      const st = t.clone(); st.needsUpdate = true; st.wrapS = THREE.RepeatWrapping; st.repeat.x = -1;   // inside of the sphere
      sky.material.map = st; sky.material.toneMapped = false; sky.material.needsUpdate = true;
      for (const c of [...sky.children]) sky.remove(c);           // real clouds now, drop the sprite ones
      if (!LOW) {
        if (!pmrem) pmrem = new THREE.PMREMGenerator(renderer);
        const et = t.clone(); et.needsUpdate = true; et.mapping = THREE.EquirectangularReflectionMapping;
        if (scene.environment) scene.environment.dispose();
        scene.environment = pmrem.fromEquirectangular(et).texture;
      }
    });
  }
  if (th.clouds) {
    const cloudTex = canvasTex(128, 64, (g) => { for (let i = 0; i < 9; i++) { const x = 20 + rand()*88, y = 22 + rand()*20, r = 14 + rand()*16; const gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, "rgba(255,255,255,.95)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 64); } });
    const cMat = new THREE.SpriteMaterial({ map: cloudTex, fog: false, transparent: true, depthWrite: false, opacity: def.theme === "stadium" ? 0.55 : 0.85, color: def.theme === "stadium" ? 0xffc4a0 : 0xffffff });
    for (let i = 0; i < th.clouds; i++) {
      const sp = new THREE.Sprite(cMat); const an = rand()*Math.PI*2, r = 500 + rand()*350;
      sp.position.set(Math.cos(an)*r, 150 + rand()*120, Math.sin(an)*r); const s = 160 + rand()*160; sp.scale.set(s, s*0.45, 1); sky.add(sp);
    }
  }
  // ground
  const gTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = th.ground; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26000; i++) { g.fillStyle = th.gShades[i%6]; g.fillRect(rand()*w, rand()*h, 1 + rand()*2, 2 + rand()*3); }
    for (let i = 0; i < 40; i++) { g.fillStyle = th.patch; g.beginPath(); g.arc(rand()*w, rand()*h, 10 + rand()*30, 0, 7); g.fill(); }
  }, true);
  const groundSize = 1900; gTex.repeat.set(groundSize/18, groundSize/18);
  const groundMat = new THREE.MeshLambertMaterial({ map: gTex });
  usePhoto(groundMat, PHOTO[def.theme].ground, groundSize/14, groundSize/14, 0xffffff);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(groundSize, groundSize), groundMat);
  ground.rotation.x = -Math.PI/2; ground.position.set(cx, 0, cz); ground.receiveShadow = true; world.add(ground);
  // far scenery: hills, mesas or nothing (stadium has stands)
  if (!th.stands) {
    const hillMat = new THREE.MeshLambertMaterial({ color: th.hills });
    for (let i = 0; i < 26; i++) {
      const an = i/26*Math.PI*2 + rand()*0.2, r = 540 + rand()*140;
      let hill;
      if (def.theme === "desert") { hill = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.25, 1, 9), hillMat); hill.scale.set(60 + rand()*90, 40 + rand()*70, 60 + rand()*90); hill.position.y = hill.scale.y/2 - 2; }
      else { hill = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8, 0, Math.PI*2, 0, Math.PI/2), hillMat); hill.scale.set(90 + rand()*120, 30 + rand()*55, 90 + rand()*120); hill.position.y = -2; }
      hill.position.x = cx + Math.cos(an)*r; hill.position.z = cz + Math.sin(an)*r; world.add(hill);
    }
  }
  // dirt track
  const dirtTex = canvasTex(512, 1024, (g, w, h) => {
    g.fillStyle = th.dirt; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { g.fillStyle = rand() < .5 ? "rgba(40,25,12,.10)" : "rgba(200,160,110,.08)"; g.beginPath(); g.ellipse(rand()*w, rand()*h, 20 + rand()*60, 10 + rand()*40, rand()*3, 0, 7); g.fill(); }
    for (let i = 0; i < 40000; i++) { g.fillStyle = th.dShades[i%6]; const s = 1 + rand()*2.5; g.fillRect(rand()*w, rand()*h, s, s); }
    for (const cxr of [0.32, 0.68]) {
      for (let y = 0; y < h; y += 2) { const x = cxr*w + Math.sin(y*0.03)*6; g.fillStyle = "rgba(40,24,10,.10)"; g.fillRect(x - 30, y, 60, 2); g.fillStyle = "rgba(35,20,8,.14)"; g.fillRect(x - 12, y, 24, 2); }
    }
    for (let i = 0; i < 500; i++) { const r = 1 + rand()*2.4; g.fillStyle = ["#c8bba8","#8e857a","#5e564c"][i%3]; g.beginPath(); g.arc(rand()*w, rand()*h, r, 0, 7); g.fill(); }
    const eg = g.createLinearGradient(0, 0, w, 0); eg.addColorStop(0, "rgba(50,32,15,.5)"); eg.addColorStop(.07, "rgba(50,32,15,0)"); eg.addColorStop(.93, "rgba(50,32,15,0)"); eg.addColorStop(1, "rgba(50,32,15,.5)");
    g.fillStyle = eg; g.fillRect(0, 0, w, h);
  }, true);
  const bermTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = th.berm; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 9000; i++) { g.fillStyle = th.bShades[i%4]; g.fillRect(rand()*w, rand()*h, 2, 2); }
    for (let i = 0; i < 40; i++) { g.fillStyle = th.bermFleck; g.fillRect(rand()*w, rand()*h, 2, 6); }
  }, true);
  const dirtMat = LOW ? new THREE.MeshLambertMaterial({ map: dirtTex, bumpMap: dirtTex, bumpScale: 1.2, side: THREE.DoubleSide })
                      : new THREE.MeshStandardMaterial({ map: dirtTex, bumpMap: dirtTex, bumpScale: 1.6, roughness: 0.93, metalness: 0, side: THREE.DoubleSide });
  usePhoto(dirtMat, PHOTO[def.theme].track, 2, 3, 0xffffff); if (dirtMat.isMeshStandardMaterial) dirtMat.envMapIntensity = 0.35;
  ribbon(t => edge(t, TW/2, 0.06 + t.h), t => edge(t, -TW/2, 0.06 + t.h), dirtMat, 300, true);
  const bermMat = new THREE.MeshLambertMaterial({ map: bermTex, side: THREE.DoubleSide });
  usePhoto(bermMat, PHOTO[def.theme].berm, 0.6, 1, def.theme === "snow" ? 0xffffff : 0xb8a89a);
  for (const s of [1, -1]) {
    ribbon(t => edge(t, s*TW/2, 0.06 + t.h), t => edge(t, s*(TW/2 + 3 + t.h*2.2), 0.02), bermMat, 90, true);
    ribbon(t => edge(t, s*(TW/2 + 3 + t.h*2.2), 0.04), t => edge(t, s*(TW/2 + 20 + t.h*2.2), 1.2), bermMat, 120, true);
    ribbon(t => edge(t, s*(TW/2 + 20 + t.h*2.2), 1.2), t => edge(t, s*(TW/2 + 40 + t.h*2.2), 0.02), bermMat, 120, true);
  }
  buildGate(); buildSigns(); buildTrackside(th); buildPipes(); buildDriverStand();
  if (def.theme === "farm") buildFarm();
  if (def.theme === "desert") buildDesert();
  if (def.theme === "snow") buildSnow();
  if (th.stands) buildStadium();
  if (!th.stands) buildFence(def.theme === "snow" ? 0x6b5a4a : 0x7d5f3e);
  // falling snow
  snow = null;
  if (th.snowfall) {
    const cnt = LOW ? 700 : 1600, pos = new Float32Array(cnt*3);
    for (let i = 0; i < cnt; i++) { pos[i*3] = (Math.random()-.5)*120; pos[i*3+1] = Math.random()*50; pos[i*3+2] = (Math.random()-.5)*120; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    snow = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.35, transparent: true, opacity: 0.9, depthWrite: false }));
    snow.frustumCulled = false; world.add(snow);
  }
  clearMarks();
  resize();
}

function buildGate() {
  const s0 = T[0];
  const chk = canvasTex(256, 32, (g) => { for (let x = 0; x < 16; x++) for (let y = 0; y < 2; y++) { g.fillStyle = (x+y)%2 ? "#151515" : "#ececec"; g.fillRect(x*16, y*16, 16, 16); } });
  const line = new THREE.Mesh(new THREE.PlaneGeometry(TW*S, 2.4), new THREE.MeshLambertMaterial({ map: chk, transparent: true, opacity: .8 }));
  line.rotation.x = -Math.PI/2; line.rotation.z = -s0.a + Math.PI/2; line.position.set(s0.x*S, 0.09, s0.y*S); line.receiveShadow = true; world.add(line);
  const gate = new THREE.Group();
  const postM = new THREE.MeshStandardMaterial({ color: 0x2b2d31, roughness: 0.6, metalness: 0.4 });
  for (const sd of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.9, 9, 0.9), postM); p.position.set(0, 4.5, sd*(TW*S/2 + 4.5)); p.castShadow = true; gate.add(p); }
  const paintBanner = (g) => {
    for (let x = 0; x < 32; x++) for (let y = 0; y < 4; y++) { g.fillStyle = (x+y)%2 ? "#151515" : "#f2f2f2"; g.fillRect(x*32, y*32, 32, 32); }
    g.fillStyle = "#ff6a1f"; g.fillRect(300, 14, 424, 100); g.strokeStyle = "#151515"; g.lineWidth = 8; g.strokeRect(300, 14, 424, 100);
    g.fillStyle = "#fff"; g.font = "78px 'Russo One', Impact, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("RC RUSH", 512, 68);
  };
  const ban = canvasTex(1024, 128, paintBanner);
  const banMat = new THREE.MeshLambertMaterial({ map: ban });
  const banner = new THREE.Mesh(new THREE.BoxGeometry(0.5, 2.6, TW*S + 10), [postM, postM, postM, postM, banMat, banMat]);
  banner.position.y = 8.2; banner.castShadow = true; gate.add(banner);
  gate.position.set(s0.x*S, 0, s0.y*S); gate.rotation.y = -s0.a; world.add(gate);
  if (document.fonts) document.fonts.ready.then(() => { if (ban.image) { paintBanner(ban.image.getContext("2d")); ban.needsUpdate = true; } });
}
// white PVC pipe lining both edges of the racing surface, like a real RC club track
function buildPipes() {
  const mat = new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.45, metalness: 0 });
  const stakeM = new THREE.MeshLambertMaterial({ color: 0x3a3a3a });
  for (const sd of [1, -1]) {
    const pts = [];
    for (let i = 0; i < TS.length; i += 6) { const t = TS[i], p = edge(t, sd*(TW/2 + 1.5), t.h + 0.32); pts.push(new THREE.Vector3(p[0]*S, p[1], p[2]*S)); }
    const curve = new THREE.CatmullRomCurve3(pts, true);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.min(1400, pts.length*3), 0.3, LOW ? 6 : 8, true), mat);
    tube.castShadow = !LOW; tube.receiveShadow = true; world.add(tube);
    // stakes holding the pipe down
    const cnt = Math.floor(pts.length/3), st = inst(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 4), stakeM, cnt, false);
    for (let k = 0; k < cnt; k++) { const q = pts[k*3]; setInst(st, k, q.x, q.y - 0.2, q.z, 0, 1); }
  }
}
// raised driver stand where the racers stand with their radios
function buildDriverStand() {
  const sp = standPos(), g = new THREE.Group();
  const wood = new THREE.MeshLambertMaterial({ color: 0x8a6a45 }), steel = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, roughness: 0.5, metalness: 0.6 });
  const roofM = new THREE.MeshLambertMaterial({ color: 0x2f5d8a });
  const W = 34, D = 7, H = sp.y - 1.7;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(W, 0.5, D), wood); deck.position.y = H; g.add(deck);
  for (const x of [-W/2 + 0.5, -W/4, 0, W/4, W/2 - 0.5]) for (const z of [-D/2 + 0.4, D/2 - 0.4]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.4, H, 0.4), steel); leg.position.set(x, H/2, z); g.add(leg);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.25, 7, 0.25), steel); post.position.set(x, H + 3.5, z); g.add(post);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(W, 0.15, 0.15), steel); rail.position.set(0, H + 1.1, D/2 - 0.3); g.add(rail);
  const banner = canvasTex(512, 64, (c) => { c.fillStyle = "#ff6a1f"; c.fillRect(0, 0, 512, 64); c.fillStyle = "#fff"; c.font = "bold 40px 'Russo One', Impact, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("DRIVER STAND", 256, 34); });
  const front = new THREE.Mesh(new THREE.PlaneGeometry(W, 1.1), new THREE.MeshLambertMaterial({ map: banner, side: THREE.DoubleSide })); front.position.set(0, H + 0.55, D/2 - 0.25); g.add(front);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(W + 2, 0.3, D + 2), roofM); roof.position.y = H + 7; g.add(roof);
  for (let s = 0; s < 10; s++) { const step = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, 1.2), wood); step.position.set(W/2 + 1.4, H - s*H/10, -D/2 + 1 + s*0.9*0); step.position.x = W/2 + 1.4 + s*1.1; g.add(step); }
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  g.position.set(sp.x, 0, sp.z);
  const t = T[(N - 30) % N]; g.lookAt(t.x*S, 0, t.y*S);
  world.add(g);
}
function buildSigns() {
  const signTex = (txt) => canvasTex(256, 128, (g) => { g.fillStyle = "#ffcc00"; g.fillRect(0, 0, 256, 128); g.strokeStyle = "#111"; g.lineWidth = 10; g.strokeRect(5, 5, 246, 118); g.fillStyle = "#111"; g.font = "bold 62px 'Russo One', Impact, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(txt, 128, 68); });
  const jumpM = new THREE.MeshLambertMaterial({ map: signTex("JUMP!") }), bumpM = new THREE.MeshLambertMaterial({ map: signTex("BUMPS") });
  const tableM = new THREE.MeshLambertMaterial({ map: signTex("TABLE") }), dblM = new THREE.MeshLambertMaterial({ map: signTex("DOUBLE") });
  const postMat = new THREE.MeshLambertMaterial({ color: 0x555555 });
  for (const f of FEAT) {
    const t = T[(f.i - 6 + N) % N];
    for (const sd of [1, -1]) {
      const p = edge(t, sd*(TW/2 + 52), 0);
      const sg = new THREE.Group();
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.4, 0.25), postMat); post.position.y = 1.7; sg.add(post);
      const fm = f.type === "ramp" ? jumpM : f.type === "table" ? tableM : f.type === "double" ? dblM : bumpM;
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.6, 3.2), [postMat, postMat, postMat, postMat, fm, fm]);
      board.position.y = 3.6; sg.add(board);
      sg.traverse(o => o.castShadow = true);
      sg.position.set(p[0]*S, 0, p[2]*S); sg.rotation.y = -t.a + Math.PI/2; world.add(sg);
    }
  }
}

function buildTrackside(th) {
  // tyre stacks on the outside of corners, hay bales on straights
  const tyres = [];
  for (let i = 0; i < N; i += 7) {
    const t = T[i], nx = T[(i+12)%N], turn = angDiff(nx.a, t.a);
    if (Math.abs(turn) < 0.3) continue;
    const side = turn > 0 ? -1 : 1, p = edge(t, side*(TW/2 + 54), 0);
    if (!farFromTrack(p[0], p[2], TW/2 + 44)) continue;
    tyres.push(p);
  }
  const tyreGeo = new THREE.TorusGeometry(0.9, 0.42, 8, 16); tyreGeo.rotateX(Math.PI/2);
  const tyre = inst(tyreGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }), tyres.length*3, true);
  tyres.forEach((p, i) => { for (let h = 0; h < 3; h++) { setInst(tyre, i*3+h, p[0]*S, 0.42 + h*0.8, p[2]*S, rand(), 1); tyre.setColorAt(i*3+h, col.set(h === 1 ? (i%2 ? 0xc8261b : 0xdddddd) : 0x1a1a1a)); } });
  const baleTex = canvasTex(128, 64, (g) => { g.fillStyle = "#c9a24f"; g.fillRect(0, 0, 128, 64); for (let i = 0; i < 900; i++) { g.strokeStyle = ["#b38c3e","#dfbc6a","#a07a33"][i%3]; g.beginPath(); const x = rand()*128, y = rand()*64; g.moveTo(x, y); g.lineTo(x + rand()*10 - 5, y + rand()*4); g.stroke(); } g.fillStyle = "#6b5a3a"; g.fillRect(40, 0, 3, 64); g.fillRect(86, 0, 3, 64); });
  const bales = [];
  for (let i = 3; i < N; i += 16) {
    const t = T[i], nx = T[(i+12)%N];
    if (Math.abs(angDiff(nx.a, t.a)) > 0.2) continue;
    for (const sd of [1, -1]) { const p = edge(t, sd*(TW/2 + 50), 0); if (farFromTrack(p[0], p[2], TW/2 + 44)) bales.push([p[0], p[2], t.a]); }
  }
  const bale = inst(new THREE.BoxGeometry(3.4, 1.6, 1.7), new THREE.MeshLambertMaterial({ map: baleTex }), bales.length, true);
  bales.forEach(([x, y, a], i) => setInst(bale, i, x*S, 0.8, y*S, -a, 1));
}

function buildFence(color) {
  const fence = [], step = 60;
  for (let x = step/2; x < WORLD.w; x += step) fence.push([x, 0, 0], [x, WORLD.h, 0]);
  for (let y = step/2; y < WORLD.h; y += step) fence.push([0, y, Math.PI/2], [WORLD.w, y, Math.PI/2]);
  const wood = new THREE.MeshLambertMaterial({ color });
  const rail = inst(new THREE.BoxGeometry(step*S, 0.3, 0.22), wood, fence.length*2, false);
  const post = inst(new THREE.BoxGeometry(0.35, 2.4, 0.35), wood, fence.length, false);
  fence.forEach(([x, y, r], i) => {
    for (let h = 0; h < 2; h++) setInst(rail, i*2+h, x*S, 0.9 + h*0.9, y*S, r, 1);
    setInst(post, i, x*S - (r ? 0 : step*S/2), 1.2, y*S - (r ? step*S/2 : 0), 0, 1);
  });
}
function buildStadium() {
  // concrete wall + grandstands full of fans + light towers
  const crowdTex = canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = "#3a3f4a"; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 4; r++) for (let i = 0; i < 64; i++) { g.fillStyle = `hsl(${rand()*360},60%,${45 + rand()*25}%)`; g.beginPath(); g.arc(i*8 + 4 + rand()*2, r*32 + 14, 3.2, 0, 7); g.fill(); g.fillStyle = "#e9c3a0"; g.beginPath(); g.arc(i*8 + 4, r*32 + 8, 2.2, 0, 7); g.fill(); }
    for (let r = 0; r < 4; r++) { g.fillStyle = "#2a2e36"; g.fillRect(0, r*32 + 26, w, 6); }
  }, true);
  const standMat = new THREE.MeshLambertMaterial({ map: crowdTex });
  const concrete = new THREE.MeshLambertMaterial({ color: 0x9c9a96 });
  const sides = [
    { x: WORLD.w*S/2, z: -6, len: WORLD.w*S + 40, ry: 0 }, { x: WORLD.w*S/2, z: WORLD.h*S + 6, len: WORLD.w*S + 40, ry: Math.PI },
    { x: -6, z: WORLD.h*S/2, len: WORLD.h*S + 40, ry: Math.PI/2 }, { x: WORLD.w*S + 6, z: WORLD.h*S/2, len: WORLD.h*S + 40, ry: -Math.PI/2 },
  ];
  for (const sd of sides) {
    const g = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.BoxGeometry(sd.len, 2.2, 1), concrete); wall.position.set(0, 1.1, 4); wall.castShadow = true; g.add(wall);
    for (let r = 0; r < 6; r++) {
      const tex = crowdTex.clone(); tex.needsUpdate = true; tex.repeat.set(sd.len/40, 1);
      const m = new THREE.Mesh(new THREE.BoxGeometry(sd.len, 2.6, 4), [concrete, concrete, concrete, concrete, new THREE.MeshLambertMaterial({ map: tex }), concrete]);
      m.position.set(0, 2.2 + r*2.6, -r*4); g.add(m);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(sd.len, 0.6, 18), new THREE.MeshLambertMaterial({ color: 0xd9d9d9 })); roof.position.set(0, 21, -10); g.add(roof);
    g.position.set(sd.x, 0, sd.z); g.rotation.y = sd.ry; world.add(g);
  }
  standMat.dispose();
  const poleMat = new THREE.MeshLambertMaterial({ color: 0x777777 }), lampMat = new THREE.MeshBasicMaterial({ color: 0xfff6d8 });
  for (const [x, z] of [[8, 8], [WORLD.w*S - 8, 8], [8, WORLD.h*S - 8], [WORLD.w*S - 8, WORLD.h*S - 8], [WORLD.w*S/2, 8], [WORLD.w*S/2, WORLD.h*S - 8]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 40, 8), poleMat); pole.position.set(x, 20, z); pole.castShadow = true; world.add(pole);
    const head = new THREE.Mesh(new THREE.BoxGeometry(6, 3, 1.2), lampMat); head.position.set(x, 41, z); head.lookAt(WORLD.w*S/2, 0, WORLD.h*S/2); world.add(head);
  }
  // tyre walls lining the inside of the arena
  const flags = scatter(30, TW/2 + 70, 0);
  const flagM = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const fl = inst(new THREE.PlaneGeometry(1.6, 1), flagM, flags.length, false), fp = inst(new THREE.CylinderGeometry(0.06, 0.06, 4, 4), poleMat, flags.length, false);
  flags.forEach(([x, y], i) => { setInst(fp, i, x*S, 2, y*S, 0, 1); setInst(fl, i, x*S + 0.8, 3.4, y*S, rand()*6, 1); fl.setColorAt(i, col.setHSL(rand(), 0.8, 0.55)); });
}
