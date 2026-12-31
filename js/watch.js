"use strict";
// Watching: a real player joins a room to look, not to race. They stand beside the track as a person, walk around, cheer, and can look through the cameras.
// A watcher never takes a seat in the race: they are not in the list of racers, so they can't be host, vote or be waited for. No chat, on purpose.
const Watch = (() => {
  const MAX = 6, EYE = 5.55, people = new Map();                 // people: the watchers this player can see
  let on = false, x = 0, y = 0, yaw = 0, pitch = 0, walk = 0, cheerT = 0, view = 0, idle = 9, sentAt = 0, sentS = "", fov = 60, place = null, ids = [], laps = 0, barAt = 0, alone = 0, cam = null, fresh = true, touchT = performance.now();
  const h = (a, b) => typeof Crawl !== "undefined" && Crawl.on ? Crawl.height(a, b) : terrainH(a, b), hash = s => { let n = 7; for (const c of String(s)) n = (n*31 + c.charCodeAt(0)) >>> 0; return n; };
  const racersNow = () => [...others.entries()].filter(([, o]) => !o.bot && o.dx != null).map(([id, o]) => ({ id, o }));
  const ranked = () => racersNow().sort((a, b) => (b.o.fin ? 1 : 0) - (a.o.fin ? 1 : 0) || (a.o.fin ? a.o.finOrder - b.o.finOrder : (b.o.prog ?? -1e9) - (a.o.prog ?? -1e9)));

  // ---------- where you can stand ----------
  const gap = () => TW/2 + (typeof Crawl !== "undefined" && Crawl.on ? 16 : 34);
  function free(a, b) {
    if (a < 24 || b < 24 || a > WORLD.w - 24 || b > WORLD.h - 24 || trackDist(a, b) < gap()) return false;
    if (THEMES[TRACK.theme].sea != null && terrainH(a, b) < -0.3) return false;
    return !treeCols.some(t => Math.hypot(t.x - a, t.y - b) < t.r + 9);
  }
  function stand() {                                               // a good place close to the start, facing the track
    place = TRACK; const seed = hash(myId) % 7; let best = null;
    for (let i = 0; i < 60 && !best; i++) for (const sd of [1, -1]) { const p = trackAt(LEN*0.02 + (i + seed)*46), l = sd*(gap() + 26 + (i%3)*14), a = p.x - Math.sin(p.a)*l, b = p.y + Math.cos(p.a)*l; if (free(a, b) && ![...people.values()].some(q => Math.hypot(q.x - a, q.y - b) < 26)) { best = [a, b, Math.atan2(p.y - b, p.x - a)]; break; } }
    [x, y, yaw] = best || [T[0].x, T[0].y - TW, Math.PI/2]; pitch = -0.12; cam = null; fresh = true; view = Math.min(view, 1);
  }

  // ---------- going in and out ----------
  async function go(code, pub) {
    if (matching || !readName()) return; initAudio(); lockMenu(true); $("menuErr").textContent = pub && !code ? "Looking for a race…" : "Connecting…"; matching = true;
    try {
      solo = false;
      if (pub && !code) { await openLobby(); await findRooms(); const r = [...rooms.values()].sort((a, b) => b.n - a.n)[0]; if (!r) throw new Error("Nobody is racing online right now. Try again later, or type a friend's room code."); code = r.code; }
      await joinRoom(code, !!pub, true); $("menuErr").textContent = ""; enter();
    } catch (e) { leaveRoom(); closeLobby(); isPublic = false; $("menuErr").textContent = e.message || "Couldn't connect. Try again."; }
    finally { matching = false; lockMenu(false); }
  }
  function begin() { on = true; }
  function enter() {
    view = 0; alone = 0; ids = []; laps = roomLaps; stand(); touchT = performance.now(); for (const p of PANELS) show(p, false); show("menu", false); state = "free"; raceIds = []; setPlayingUI(true); show("hud", false); show("lobbyBar", false); document.body.classList.add("watching"); followHostTrack(); bar(); draw(true);
    flash("YOU ARE WATCHING", 1500);
  }
  function left() {                                                // called whenever a room is left
    if (on && channel) send("wbye", {}); on = false; document.body.classList.remove("watching"); const b = $("watchBar"); if (b) b.hidden = true; clear();
  }
  const clear = () => { for (const p of people.values()) drop(p); people.clear(); };
  async function race() {                                          // stop watching and take a seat
    if (matching) return;
    const code = roomCode, pub = isPublic; leaveRoom(); setPlayingUI(false); show("menu", true); state = "menu"; if (!/^[A-Z]{4}$/.test(code || "")) return; if (!pub) return goOnline(code, true);
    lockMenu(true); matching = true; try { await openLobby(); await joinRoom(code, true); enterPublic(); } catch (e) { leaveRoom(); closeLobby(); isPublic = false; $("menuErr").textContent = e.message || "Couldn't connect. Try again."; } finally { matching = false; lockMenu(false); }
  }
  function fromRoom() { const code = roomCode; leaveAll(); go(code, false); }      // "Just watch" on the room page
  function started(p) { raceId = typeof p.r === "string" ? p.r.slice(0, 12) : ""; ids = Array.isArray(p.ids) ? p.ids : []; laps = Number.isInteger(p.laps) && p.laps >= 0 && p.laps <= 10 ? p.laps : 0; firstFin = 0; finSeq = 0; for (const o of others.values()) { o.fin = false; o.finOrder = 0; o.time = 0; o.prog = -1e9; } if (Array.isArray(p.ids)) flash("THE RACE IS STARTING", 1600); draw(true); }

  // ---------- messages from other watchers ----------
  function hear(p) {
    if (typeof p.id !== "string" || !p.id || p.id.length > 64 || p.id === myId || ![p.x, p.y, p.a].every(Number.isFinite)) return;
    const px = Math.max(-5000, Math.min(WORLD.w + 5000, p.x)), py = Math.max(-5000, Math.min(WORLD.h + 5000, p.y));
    let q = people.get(p.id);
    if (!q) { if (people.size >= MAX) return; q = { id: p.id, x: px, y: py, a: p.a, dx: px, dy: py, da: p.a, walk: 0, amp: 0, cheer: 0 }; people.set(p.id, q); q.name = cleanName(p.n); if ((joinedAt || on) && state !== "menu") flash(q.name.toUpperCase() + " IS WATCHING", 1500); sentAt = 0; updateLobby(); }
    q.at = performance.now(); q.tk = p.tk; q.x = px; q.y = py; q.a = p.a; q.cheer = p.c ? 1 : 0; const c = cleanColor(p.k); if (c !== q.color) { q.color = c; drop(q); }
  }
  function bye(id) { const q = people.get(id); if (q) { drop(q); people.delete(id); updateLobby(); } }

  // ---------- the people ----------
  const WALK = `{ float am = uWalk.y, sw = sin(uWalk.x), cw = cos(uWalk.x), sd = clamp(position.x*7., -1., 1.), y0 = transformed.y;
      float kb = am*.85*max(0., cw*sd)*(1. - smoothstep(1.35, 1.95, y0)), d1 = 1.65 - y0; if (y0 < 1.95) { transformed.z -= max(d1, 0.)*sin(kb); transformed.y += max(d1, 0.)*(1. - cos(kb)); }
      float an = am*.50*sw*sd*(1. - smoothstep(2.6, 3.3, y0)), d2 = 3.1 - transformed.y; if (y0 < 3.3) { transformed.z += max(d2, 0.)*sin(an); transformed.y += max(d2, 0.)*(1. - cos(an)); }
      float ar = smoothstep(.66, .86, abs(position.x))*smoothstep(2.2, 2.6, y0)*(1. - smoothstep(4.3, 4.9, y0)); transformed.z -= am*.42*sw*sd*ar*max(0., 4.8 - y0); transformed.y += am*.07*abs(cw); }`;
  function body(q) {
    const ci = PPL_WHO.all[hash(q.id) % 14], g = new THREE.Group(), u = { value: new THREE.Vector2() }; q.g = g; q.u = u; q.track = TRACK; col.set(q.color);
    const mk = pose => {
      const r = peoplePosed(ci, pose), b = new THREE.BufferGeometry(), n = r.nv, D = new Float32Array(n*4), Cc = new Float32Array(n*4), Ss = new Float32Array(n*4), lum = r.lum || 0;
      for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) D[i*4+k] = (r.Q[i*3+k] - r.P[i*3+k])/6; D[i*4+3] = r.P[i*3+1]/16; Cc.set([col.r, col.g, col.b, lum && r.body[i] ? 1 : 0], i*4); Ss.set([(hash(q.id) % 97)/97, PPL_MODE[pose]/255, 0, Math.min(1, lum*2)], i*4); }
      const A = (k, a, s, nm) => b.setAttribute(k, new THREE.BufferAttribute(a, s, nm)); A("position", r.P, 3); A("normal", r.N, 3); A("aD", D, 4); A("aU", r.uv, 2, true); A("aC", Cc, 4); A("aS", Ss, 4); b.setIndex(new THREE.BufferAttribute(r.idx, 1));
      const m = new THREE.Mesh(b, q.mat); m.castShadow = Q > 0; m.receiveShadow = true; m.frustumCulled = false; g.add(m); return m; };
    q.mat = peopleMat("pplwalk", { ...PPL_NEAR, vDecl: PPL_NEAR.vDecl + " uniform vec2 uWalk;", vMain: PPL_NEAR.vMain + WALK }, false); const old = q.mat.onBeforeCompile; q.mat.onBeforeCompile = s => { s.uniforms.uWalk = u; old(s); };
    q.idle = mk("idle"); q.yay = mk("cheer");
    const lt = canvasTex(512, 96, (c, w, hh) => { c.clearRect(0, 0, w, hh); c.font = "800 52px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; const wd = Math.min(480, c.measureText(q.name).width + 90); c.fillStyle = "rgba(16,18,21,.82)"; c.fillRect((w - wd)/2, 8, wd, 80); c.fillStyle = q.color; c.fillRect((w - wd)/2, 8, 12, 80); c.fillStyle = "#f5f3ef"; c.fillText(q.name, w/2 + 6, 50, 440); });
    q.lt = lt; q.lm = new THREE.SpriteMaterial({ map: lt, transparent: true, fog: false, toneMapped: false, depthTest: false }); const spr = new THREE.Sprite(q.lm); spr.scale.set(5.2, 0.975, 1); spr.position.y = 7.4; spr.renderOrder = 10; g.add(spr);
    scene.add(g);
  }
  function drop(q) { if (!q.g) return; scene.remove(q.g); q.idle.geometry.dispose(); q.yay.geometry.dispose(); q.mat.dispose(); q.lt.dispose(); q.lm.dispose(); q.g = q.idle = q.yay = q.mat = q.lt = q.lm = q.u = null; }
  function draw3(dt, now) {
    for (const q of people.values()) {
      if (online() && now - q.at > 9000) { bye(q.id); continue; }
      const here = q.tk === curTrack && state !== "menu"; if (!here) { if (q.g) q.g.visible = false; continue; }
      if (!PPL.bin || !PPL.tex) continue; if (q.g && q.track !== TRACK) drop(q); if (!q.g) body(q);
      const k = 1 - Math.exp(-dt*7), ox = q.dx, oy = q.dy; if (Math.hypot(q.x - q.dx, q.y - q.dy) > 260) { q.dx = q.x; q.dy = q.y; } else { q.dx += (q.x - q.dx)*k; q.dy += (q.y - q.dy)*k; } q.da += angDiff(q.a, q.da)*k;
      const v = dt > 0 ? Math.hypot(q.dx - ox, q.dy - oy)/dt : 0; q.walk += v*dt*0.105; q.amp += (Math.min(1, v/70) - q.amp)*Math.min(1, dt*8); q.u.value.set(q.walk, q.amp);
      const yay = q.cheer && q.amp < 0.3; q.idle.visible = !yay; q.yay.visible = !!yay; q.g.visible = true; q.g.position.set(q.dx*S, h(q.dx, q.dy), q.dy*S); q.g.rotation.y = Math.PI/2 - q.da; q.lm.opacity = Math.max(0, Math.min(1, (camera.position.distanceTo(q.g.position) - 5)/4));
    }
  }

  // ---------- every frame ----------
  function tick(dt, now) {
    draw3(dt, now); if (!on || state === "menu") return;
    if (place !== TRACK) stand();
    if (now - touchT > 1200000) { leaveAll(); $("menuErr").textContent = "You stopped watching because you were away."; return; }
    if (members.length || !online()) alone = 0; else if (!alone) alone = now; else if (now - alone > 9000) { leaveAll(); $("menuErr").textContent = "Everybody left the room."; return; }
    const typing = !!document.querySelector(".panel.show"), f = typing ? 0 : (key.up ? 1 : 0) - (key.down ? 1 : 0), t = typing ? 0 : (key.right ? 1 : 0) - (key.left ? 1 : 0);
    if (orbit.yaw || Math.abs(orbit.pitch - 0.29) > 1e-4) { yaw += orbit.yaw*0.55; pitch = Math.max(-1.1, Math.min(0.7, pitch - (orbit.pitch - 0.29)*0.7)); orbit.yaw = 0; orbit.pitch = 0.29; idle = 0; touchT = now; }
    if (f || t) { touchT = now; if (view) { view = 0; cam = null; draw(true); } }
    if (t) { yaw += t*1.9*dt; idle = 0; } else if (!orbit.drag && !f) idle += dt;
    if (f) { const v = (f > 0 ? 150 : -80)*dt, a = x + Math.cos(yaw)*v, b = y + Math.sin(yaw)*v; if (free(a, b)) { x = a; y = b; } else if (free(a, y)) x = a; else if (free(x, b)) y = b; walk += Math.abs(v)*0.105; }
    if (key.drift && !typing) { if (cheerT <= 0) cheer(); }
    if (cheerT > 0) cheerT -= dt;
    const near = lookAt(); if (idle > 1.6 && near && !view) { const k = 1 - Math.exp(-dt*3.2), dx = near.dx - x, dy = near.dy - y, d = Math.hypot(dx, dy)*S; yaw += angDiff(Math.atan2(dy, dx), yaw)*k; pitch += (Math.atan2((near.dz || 0) + 1 - h(x, y) - EYE, Math.max(3, d)) - pitch)*k; }
    const p = { n: me.name, k: me.color, tk: curTrack, x: Math.round(x), y: Math.round(y), a: +yaw.toFixed(2), c: cheerT > 0 ? 1 : 0 }, js = JSON.stringify(p), g = now - sentAt; if (js !== sentS ? g > 130 : g > 2000) { sentAt = now; sentS = js; send("wt", p); }
    if (now - barAt > 400) draw();
  }
  function lookAt() { let b = null, bd = 1e9; for (const { o } of racersNow()) { const d = Math.hypot(o.dx - x, o.dy - y); if (d < bd) { bd = d; b = o; } } return b; }
  function cheer() { cheerT = 2.6; touchT = performance.now(); if (typeof crowdCheer === "function") crowdCheer(); }
  // the camera of a watcher. Gives back how wide the picture is
  function look(dt) {
    const list = ranked(), wide = W < H ? 1.25 : 1; if (view > list.length + 1) view = 0;
    if (view === 0) {
      const bob = key.up || key.down ? Math.abs(Math.sin(walk))*0.10 : 0, e = h(x, y) + EYE + bob, near = idle > 1.6 ? lookAt() : null; camera.position.set(x*S, e, y*S); camLook.set(x*S + Math.cos(yaw)*Math.cos(pitch)*20, e + Math.sin(pitch)*20, y*S + Math.sin(yaw)*Math.cos(pitch)*20); camera.lookAt(camLook);
      const d = near ? Math.hypot(near.dx - x, near.dy - y)*S : 0; me.x = x; me.y = y; me.z = me.gh = h(x, y); me.a = yaw; fov += ((near ? Math.max(20, Math.min(62, 2*Math.atan(9/Math.max(4, d))*57.3)) : 62) - fov)*Math.min(1, dt*2.5); return fov*wide;
    }
    const o = view === 1 ? list[0] && list[0].o : list[view - 2] && list[view - 2].o; if (!o) { view = 0; return 60; }
    const ox = o.dx*S, oz = o.dy*S, oy = Math.max(o.dz || 0, h(o.dx, o.dy)); me.x = o.dx; me.y = o.dy; me.z = me.gh = oy; me.a = o.da;
    if (view === 1) {                                              // TV camera: stands beside the track and pans, then the next one takes over
      const d0 = cam ? Math.hypot(cam.x - ox, cam.z - oz) : 1e9; if (d0 > 62 || cam.t !== TRACK) { const q = nearest(o.dx, o.dy, -1), s = sOf(o.dx, o.dy, q.i); let c = null; for (const a of [330, 260, 400, 180, 90]) { for (const sd of [1, -1]) { const p = trackAt(s + a*(typeof Crawl !== "undefined" && Crawl.on ? 0.5 : 1)), l = sd*(gap() + 14), px = p.x - Math.sin(p.a)*l, py = p.y + Math.cos(p.a)*l; if (free(px, py)) { c = { x: px*S, z: py*S, y: h(px, py) + 6.5, t: TRACK }; break; } } if (c) break; } cam = c || { x: ox + 8, y: oy + 9, z: oz + 8, t: TRACK }; }
      camera.position.set(cam.x, cam.y, cam.z); camLook.set(ox, oy + 1, oz); camera.lookAt(camLook); return Math.max(13, Math.min(58, 2*Math.atan(7.5/Math.max(5, camera.position.distanceTo(camLook)))*57.3))*wide;
    }
    if (!cam || cam.o !== o) cam = { o, a: o.da, y: oy }; cam.a += angDiff(o.da, cam.a)*(1 - Math.exp(-dt*4)); cam.y += (oy - cam.y)*Math.min(1, dt*6); const cx = ox - Math.cos(cam.a)*11.5, cz = oz - Math.sin(cam.a)*11.5; camera.position.set(cx, Math.max(cam.y + 4.6, h(cx/S, cz/S) + 1.3), cz); camLook.set(ox + Math.cos(cam.a)*4, cam.y + 1.4, oz + Math.sin(cam.a)*4); camera.lookAt(camLook); return 60*wide;
  }
  function next() { const l = ranked(); view = l.length ? (view + 1) % (l.length + 2) : 0; cam = null; idle = 9; touchT = performance.now(); flash(view === 0 ? "YOUR OWN EYES" : view === 1 ? "TV CAMERA" : "WITH " + l[view - 2].o.name.toUpperCase(), 900); draw(true); }

  // ---------- the bar at the bottom ----------
  function bar() {
    let b = $("watchBar"); if (!b) {
      document.body.insertAdjacentHTML("beforeend", '<div id="watchBar" role="region" aria-label="Watching" hidden><div class="wbT"><b id="wbRoom"></b><small id="wbInfo" aria-live="polite"></small></div><ol id="wbList"></ol><div class="wbB"><button class="btn sm" id="wbCam" type="button">Camera</button><button class="btn sm" id="wbCheer" type="button">Cheer</button><button class="btn sm hot" id="wbRace" type="button">Race too</button><button class="btn sm" id="wbOut" type="button">Leave</button></div></div>');
      b = $("watchBar"); $("wbCam").onclick = next; $("wbCheer").onclick = cheer; $("wbRace").onclick = race; $("wbOut").onclick = () => leaveAll(); b.addEventListener("click", e => { const t = e.target.closest("button"); if (t && e.detail) t.blur(); });
    }
    b.hidden = false; return b;
  }
  function draw() {
    if (!on || !$("watchBar")) return; barAt = performance.now(); const l = ranked(), racing = l.some(q => q.o.ph === 1), put = (id, t) => { const e = $(id); if (e.textContent !== t) e.textContent = t; };
    put("wbRoom", isPublic ? "Watching online racers" : "Watching room " + roomCode);
    const n = people.size, say = !online() ? "Reconnecting…" : racing ? "Race on" + (laps > 1 ? " · " + laps + " laps" : "") : l.length < 2 ? "Waiting for more racers" : "Waiting for the race to start"; put("wbInfo", say + (n ? " · " + n + (n === 1 ? " other watching" : " others watching") : ""));
    const html = l.slice(0, 5).map(({ o }, i) => `<li><i style="background:${esc(o.color)}"></i>${racing || o.fin ? i + 1 + ". " : ""}${esc(o.name)}<small>${o.fin ? fmt(o.time) : racing && o.ph === 1 ? "Lap " + (Math.max(0, o.laps || 0) + 1) : ""}</small></li>`).join(""), e = $("wbList"); if (e.dataset.h !== html) { e.dataset.h = html; e.innerHTML = html; }
  }
  addEventListener("pagehide", () => { if (on) send("wbye", {}); });
  return { get on() { return on; }, get people() { return people; }, MAX, count: () => people.size, go, begin, left, race, fromRoom, started, hear, bye, tick, look, next, names: () => [...people.values()].map(q => q.name), get at() { return { x, y, yaw, view }; } };
})();
$("bWatch").onclick = () => { const c = $("joinCode").value.trim().toUpperCase(); if (c && !/^[A-Z]{4}$/.test(c)) { $("menuErr").textContent = "Room codes are 4 letters. Leave it empty to watch anybody."; $("joinCode").focus(); return; } Watch.go(c, !c); };
$("bJustWatch").onclick = () => Watch.fromRoom();
