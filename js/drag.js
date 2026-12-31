"use strict";
// RC Drag Strip: 66, 132 and 330 feet, and top-speed runs.
// Starts straight and finishes straight through a 3D finish arch — no U-turn required.

const Drag = (() => {
  // real RC distances: 132 feet is the 1/4 mile at 1/10 size, 66 feet is half of it
  const DIST = {
    half:  { id: "half",  name: "66 Feet",  tag: "66 FEET",  sub: "Half track. All about the launch", dist: 900, ft: 66, prize: 150, first: 100, skill: 1.8 },
    full:  { id: "full",  name: "132 Feet", tag: "132 FEET", sub: "The real RC drag race", dist: 1800, ft: 132, prize: 300, first: 200, skill: 1.8 },
    speed: { id: "speed", name: "330 Feet", tag: "330 FEET", sub: "Long run for top speed", dist: 4500, ft: 330, prize: 400, first: 250, skill: 2.1 },
  };
  const RIVAL = { top: 0.835, accel: 0.755 };      // a real car never quite reaches its top number because of the air
  let level = "", pick = "full", fromCareer = false, gate = null;

  const recKey = id => "rc_drag3_" + id;
  function getRec(id) {
    try { const r = JSON.parse(localStorage.getItem(recKey(id)) || "null"); if (r && typeof r === "object") return r; } catch {}
    return { time: 0, mph: 0, car: "" };
  }
  function saveRec(id, time, mph, carName) {
    const old = getRec(id), next = { ...old }; if (time > 0) Laps.add(time, "drag" + DIST[id].ft);      // the leaderboard has its own list for each distance
    let beatTime = false, beatMph = false;
    if (time > 0 && (!old.time || time < old.time)) { next.time = +time.toFixed(3); next.car = carName; beatTime = true; }
    if (mph > (old.mph || 0)) { next.mph = mph; beatMph = true; }
    if (beatTime || beatMph) try { localStorage.setItem(recKey(id), JSON.stringify(next)); } catch {}
    return { beatTime, beatMph, rec: next };
  }

  function clearGate() {
    if (!gate) return;
    scene.remove(gate);
    gate.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
    gate = null;
  }

  function buildGate(distPx, label) {
    clearGate();
    if (typeof THREE === "undefined" || typeof trackAt !== "function") return;
    const p = trackAt(distPx), g = new THREE.Group();
    const y0 = typeof trackH === "function" ? trackH(distPx) : 0;
    const wx = p.x * S, wz = p.y * S, halfW = (TW * 0.5 + 18) * S;
    g.position.set(wx, y0, wz);
    g.rotation.y = -p.a;

    // Checkered finish stripe across the asphalt
    const stripeTex = canvasTex(64, 512, (c, w, h) => {
      const sq = 16;
      for (let y = 0; y < h; y += sq) for (let x = 0; x < w; x += sq) {
        c.fillStyle = ((x / sq + y / sq) & 1) ? "#111317" : "#f5f3ef";
        c.fillRect(x, y, sq, sq);
      }
    });
    const strip = new THREE.Mesh(
      new THREE.PlaneGeometry(1.8, TW * S * 0.94),
      new THREE.MeshBasicMaterial({ map: stripeTex, polygonOffset: true, polygonOffsetFactor: -2 })
    );
    strip.rotation.x = -Math.PI / 2;
    strip.position.y = 0.06;
    g.add(strip);

    // Finish arch pillars + overhead banner
    const postMat = new THREE.MeshStandardMaterial({ color: 0xff5a1f, roughness: 0.4, metalness: 0.35 });
    for (const s of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.7, 6.6, 0.7), postMat);
      post.position.set(0, 3.3, s * (halfW + 1.2));
      g.add(post);
    }
    const banTex = canvasTex(512, 96, (c, w, h) => {
      c.fillStyle = "#12161e"; c.fillRect(0, 0, w, h);
      c.fillStyle = "#ff5a1f"; c.fillRect(0, 0, w, 10); c.fillRect(0, h - 10, w, 10);
      c.fillStyle = "#ffffff"; c.font = "900 italic 52px sans-serif"; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(label + " FINISH", w / 2, h / 2 + 2);
    });
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 1.7, (halfW + 1.8) * 2),
      new THREE.MeshBasicMaterial({ map: banTex })
    );
    banner.position.set(0, 6.4, 0);
    g.add(banner);

    scene.add(g);
    gate = g;
  }

  // Register straight-line drag event type in events.js
  function register() {
    if (typeof registerEventType !== "function") return;
    registerEventType("drag", {
      name: "Drag Race",
      how: "Launch straight and blast through the finish arch.",
      icon: "flag",
      start(ev) {
        LAPS = 99;
        document.body.classList.add("ev-nolap");
        const cfg = DIST[ev.distId] || DIST.full;
        const p0 = trackAt(0);
        EV.drag = {
          distId: cfg.id,
          dist: cfg.dist,
          tag: cfg.tag,
          startX: p0.x,
          topMph: 0,
          botFin: false,
          botTime: 0,
          done: false,
          rec: null,
        };
        buildGate(cfg.dist, cfg.tag);
        // the rival drives a car about as fast as yours. How fast exactly depends on the level and on how often you win (js/levels.js). It keeps to its own lane
        if (ev.mode !== "duel") return; const R = Levels.dragRival(ev.level, me.car), pace = R.pace;
        for (const o of others.values()) if (o.bot && o.lvl) { o.hold = R.hold; o.keep = o.lane; o.lvl = { ...o.lvl, top: TIRE.vMax*RIVAL.top*pace, accel: Math.min(TIRE.drive*1.12, TIRE.mu*2000)*RIVAL.accel*(TIRE.slick ? 0.92 : 1)*pace, ceil: TIRE.vMax*1.17, wobble: 2, mistakes: 0, band: 0 }; }
      },
      tick(dt, ev) {
        const d = EV.drag;
        if (!d || me.finished) return;
        const mph = Math.round(Math.abs(me.speed || 0) / PH.maxF * 35);
        if (mph > d.topMph) d.topMph = mph;

        // Track rival bot crossing the straightaway finish line
        for (const o of others.values()) {
          if (!o.bot || o.fin) continue;
          const bd = Math.max(0, (o.dx || 0) - d.startX);
          if (bd >= d.dist) {
            o.fin = true;
            o.finOrder = ++finSeq;
            o.time = EV.t;
            d.botFin = true;
            d.botTime = EV.t;
          }
        }

        // Player crosses straightaway finish line (no U-turn!)
        const myDist = Math.max(0, me.x - d.startX);
        if (myDist >= d.dist && !d.done) {
          d.done = true; const o = [...others.values()].find(q => q.bot); d.left = o && !d.botFin ? Math.max(0, d.dist - Math.max(0, (o.dx || 0) - d.startX))/Math.max(200, o.v || 0) : 0;      // how many seconds the rival is behind you
          const t = (performance.now() - raceStart) / 1000;
          d.rec = saveRec(d.distId, t, d.topMph, carById(me.car).name);
          finishRace();
        }
      },
      hud(ev) {
        const d = EV.drag;
        if (!d) return null;
        const myDist = Math.max(0, me.x - d.startX);
        const pct = Math.min(1, myDist / d.dist);
        const leftFt = Math.max(0, Math.round((1 - pct) * DIST[d.distId].ft));
        let sub = leftFt > 0 ? leftFt.toLocaleString("en-US") + " ft left" : "FINISH!";
        let tone = "gold";
        if (ev.mode === "duel") {
          const bot = [...others.values()].find(o => o.bot);
          if (bot) {
            const gap = myDist - Math.max(0, (bot.dx || 0) - d.startX);
            tone = gap >= 0 ? "good" : "bad";
            sub = (gap >= 0 ? "Lead " : "Behind ") + Math.abs(gap/13.64).toFixed(0) + " ft · " + leftFt + " ft left";
          }
        }
        return { label: d.tag + " · TOP SPEED", big: d.topMph + " MPH", sub, tone, bar: pct };
      },
      result(ev) {
        const d = EV.drag || { topMph: 0, botFin: false, botTime: 0, rec: null };
        const lines = [];
        if (d.rec && d.rec.beatMph) lines.push(["New top speed (" + d.topMph + " MPH)", d.topMph * 2]);
        if (d.rec && d.rec.beatTime) lines.push(["New best time!", 100]);
        if (ev.mode === "solo") {
          return { won: true, place: 1, of: 1, share: 0.5, lines };
        }
        const won = !d.botFin || me.time <= d.botTime;
        const left = d.left || 0;
        Levels.learn("drag", ev.level, won, d.botFin ? 1 - me.time/Math.max(0.1, d.botTime) : left/Math.max(1, me.time + left)); const n = Levels.run("drag", ev.level), extra = Math.round(Levels.bonus(n)*Levels.L[ev.level].pay);
        if (won && extra) lines.push([n + " wins in a row", extra]);
        return { won, place: won ? 1 : 2, of: 2, share: won ? 1 : 0.35, lines };
      },
    });
  }
  if (typeof registerEventType === "function") register();
  else addEventListener("DOMContentLoaded", register);

  if (typeof Career !== "undefined") {
    on("career", d => { if (d.why === "stop") clearGate(); });
  }

  // ---------- Drag Strip Picker Screen ----------
  const style = document.createElement("style");
  style.textContent = `
    #dragScreen .sheet { width:min(540px,94vw); gap:14px; }
    #dragScreen .dg-head { display:flex; align-items:center; gap:12px; }
    #dragScreen .dg-head h2 { flex:1; font-size:44px; }
    #dragScreen .dg-cards { display:grid; grid-template-columns:repeat(3,1fr); gap:8px; }
    #dragScreen .dg-card { display:grid; gap:4px; text-align:left; padding:14px 14px 12px; background:var(--ink2); border-top:4px solid var(--line); transition:background .12s, border-color .12s; }
    #dragScreen .dg-card.on { background:var(--ink3); border-color:var(--hot); }
    #dragScreen .dg-card b { font:italic 900 32px/1 var(--display); text-transform:uppercase; }
    #dragScreen .dg-card small { font-size:14px; color:var(--dim); line-height:1.2; }
    #dragScreen .dg-card em { font-style:normal; font-size:14px; font-weight:700; color:var(--gold); margin-top:4px; }
    #dragScreen .dg-car { display:flex; align-items:center; justify-content:space-between; gap:10px; padding:10px 14px; background:var(--ink2); border-left:4px solid var(--hot); }
    #dragScreen .dg-car b { display:block; font-size:18px; }
    #dragScreen .dg-car small { display:block; font-size:14px; color:var(--dim); }
    #dragScreen .dg-acts { display:grid; gap:8px; }
    #dragScreen .dg-acts .btn.hot { min-height:60px; font-size:28px; justify-content:space-between; padding:0 20px; }
    #dragScreen .dg-acts .mode { min-height:60px; }
    @media (max-width:480px), (max-height:500px) { #dragScreen .sheet { gap:8px; width:min(520px,100%); } #dragScreen .cash { font-size:22px; } #dragScreen .hint, #dragScreen .dg-card small { display:none; } #dragScreen .dg-head h2 { font-size:32px; white-space:nowrap; } #dragScreen .dg-card { padding:8px 10px; } #dragScreen .dg-card b { font-size:25px; } #dragScreen .dg-acts .btn.hot, #dragScreen .dg-acts .mode { min-height:50px; font-size:25px; } #dragScreen .dg-acts .mode b { font-size:22px; } #dragScreen .dg-acts .mode small { display:none; } }
    @media (max-height:500px) { #dragScreen .dg-car { padding:4px 12px; } #dragScreen .dg-car small { display:none; } #dragScreen .dg-acts { grid-template-columns:1fr 1fr; } #dragScreen .dg-lv button { min-height:44px; padding:3px 8px; } }
  `;
  document.head.appendChild(style);

  const el = document.createElement("div");
  el.className = "overlay panel";
  el.id = "dragScreen";
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-label", "Drag Strip");
  el.innerHTML = `<div class="sheet">
    <div class="dg-head">
      <button type="button" class="ib" id="dgBack" aria-label="Back"><svg class="ic" aria-hidden="true"><use href="#i-back"/></svg></button>
      <h2>Drag Strip</h2>
      <span class="cash plate" id="dgCash"></span>
    </div>
    <p class="hint">RC cars race 132 feet. That is a quarter mile at their size.</p>
    <div class="dg-cards" id="dgCards" role="group" aria-label="Distance"></div>
    <div class="seg dg-lv" id="dgLevel" role="group" aria-label="Level"></div>
    <div class="dg-car" id="dgCar"></div>
    <div class="dg-acts">
      <button type="button" class="btn hot" id="dgRace"><span id="dgRaceT">Drag Race (1v1)</span><b id="dgRaceP"></b></button>
      <button type="button" class="mode" id="dgSolo"><svg class="ic" aria-hidden="true"><use href="#i-watch"/></svg><span><b id="dgSoloT">Top Speed Test (Solo)</b><small>No rival · Measure your elapsed time &amp; top MPH</small></span></button>
    </div>
  </div>`;
  document.body.appendChild(el);
  PANELS.push("dragScreen");

  const prizeOf = cfg => Math.round(cfg.prize*Levels.L[level].pay/10)*10, raceId = (cfg, mode) => "drag_" + cfg.id + "_" + mode + (mode === "duel" && level !== "easy" ? "_" + level : "");
  function render() {
    const cfg = DIST[pick];
    const hasCareer = typeof Career !== "undefined";
    const carId = hasCareer && Career.has(me.car) ? me.car : (hasCareer ? Career.s.car : me.car);
    const car = carById(carId);
    const mine = hasCareer ? Career.mine(carId) : null;
    const tireName = mine && TIRE_TYPES[mine.tire] ? TIRE_TYPES[mine.tire].name : "Stock";
    $("dgCash").textContent = hasCareer ? money(Career.s.money) : "";
    $("dgCards").innerHTML = Object.values(DIST).map(d => {
      const r = getRec(d.id);
      const recTxt = r.time ? `Best ${r.time.toFixed(2)}s · ${r.mph} MPH` : "No runs yet";
      return `<button type="button" class="dg-card${d.id === pick ? " on" : ""}" data-d="${d.id}" aria-pressed="${d.id === pick}">
        <b>${d.name}</b><small>${d.sub}</small><em>${recTxt}</em>
      </button>`;
    }).join("");
    const rate = Levels.rating("drag", carId); if (!Levels.L[level] || !Levels.ok("drag", level, carId)) level = Levels.first("drag", carId);
    $("dgLevel").innerHTML = Levels.IDS.map(k => { const yes = Levels.ok("drag", k, carId); return `<button type="button" data-l="${k}" class="${k === level ? "on" : ""}" aria-pressed="${k === level}" ${yes ? "" : "disabled"}>${yes ? "" : icon("lock")}${Levels.L[k].name}<small>${Levels.say(k)}</small></button>`; }).join("");
    const wins = Levels.run("drag", level);
    $("dgCar").innerHTML = `<div><b>${esc(car.name)} · ${rate}</b><small>Tires: ${esc(tireName)}${mine && mine.tire !== "drag" ? " · Put on Drag Slicks in the Garage to go much faster" : mine && mine.springs !== "low" ? " · Low springs would make it even faster" : " · Built for the drag strip!"}</small></div>` +
      (typeof openGarage === "function" ? `<button type="button" class="btn sm" id="dgGar">Garage</button>` : "");
    const gb = $("dgGar");
    if (gb) gb.onclick = () => { show("dragScreen", false); openGarage(); };
    $("dgRaceT").innerHTML = Levels.L[level].name + " Drag Race" + (wins > 1 ? `<small>${wins} wins in a row</small>` : "");
    $("dgRaceP").textContent = money(prizeOf(cfg));
    $("dgSoloT").textContent = cfg.name + " Top Speed Test (Solo)";
  }

  function open(fromC = false) {
    fromCareer = !!fromC;
    show("menu", false);
    render();
    show("dragScreen", true);
    setTimeout(() => { if ($("dragScreen").classList.contains("show")) $("dgRace").focus({ preventScroll: true }); }, 40);
  }

  function close() {
    show("dragScreen", false);
    if (fromCareer && typeof openCareer === "function") openCareer();
    else show("menu", true);
  }

  function launch(mode) {
    const cfg = DIST[pick];
    const carId = Career.has(me.car) ? me.car : Career.s.car;
    if (mode === "duel" && !Levels.ok("drag", level, carId)) return render();
    show("dragScreen", false);
    Career.start({
      id: raceId(cfg, mode), level,
      name: cfg.name + (mode === "solo" ? " Speed Test" : " Drag"),
      track: "drag",
      laps: 99,
      type: "drag",
      mode,
      distId: cfg.id,
      wx: "clear",
      prize: mode === "duel" ? prizeOf(cfg) : cfg.prize,
      first: mode === "duel" ? cfg.first : 0,
      cap: 3,
      car: carId,
      rivals: mode === "duel" ? [{ name: pick === "speed" ? "Nitro Boss" : "Quick Launch", color: "#ff5a26", car: carId, skill: cfg.skill, boss: pick === "speed" }] : [],
      done: () => open(fromCareer),
      back: () => open(fromCareer),
    });
  }

  $("dgBack").onclick = close;
  $("dgRace").onclick = () => launch("duel");
  $("dgSolo").onclick = () => launch("solo");
  if ($("bDrag")) $("bDrag").onclick = () => { initAudio(); open(false); };
  $("dgCards").addEventListener("click", e => {
    const b = e.target.closest("[data-d]");
    if (!b) return;
    pick = b.dataset.d;
    render();
  });
  $("dgLevel").addEventListener("click", e => { const b = e.target.closest("[data-l]"); if (!b || b.disabled) return; level = b.dataset.l; render(); const q = $("dgLevel").querySelector(".on"); if (q) q.focus({ preventScroll: true }); });
  addEventListener("keydown", e => { if (e.key === "Escape" && [...document.querySelectorAll(".panel.show")].pop() === $("dragScreen")) { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true);
  if (typeof Career !== "undefined") on("career", d => { if (d.why === "save" && $("dragScreen").classList.contains("show")) render(); });

  return { open, close, DIST, RIVAL };
})();

function openDrag(fromCareer = false) { Drag.open(fromCareer); }
