"use strict";
// Crates on the main menu. You win keys in career races and every crate needs its own key. The crate shows what is inside before you open it.
// What they cost and give: CRATES, Career.crateKeys, Career.inside and Career.openCrate in js/career.js. Pictures: assets/ui/crate-*.webp, 12 of each crate opening, 4 in a row.
const Crates = (() => {
  const IDS = Object.keys(CRATES), FR = 12, FW = 354, FH = 378, C = Object.fromEntries(IDS.map(k => [k, { at: 0, img: null, raf: 0, won: null, hold: 0 }]));
  document.body.insertAdjacentHTML("beforeend", `<div class="overlay panel" id="crates" role="dialog" aria-label="Crates"><div class="sheet"><h2>Crates</h2><p class="hint" id="cbSay">Win career races to get keys. Every crate has its own key.</p>
    <div class="cb-row">${IDS.map(k => `<section class="cb ${k}" id="cb-${k}"><canvas width="${FW}" height="${FH}" aria-hidden="true"></canvas><div class="cb-t"><h3>${CRATES[k].name}</h3><p class="cb-in" aria-live="polite"></p><div class="cb-key"><img src="assets/ui/key-${k}.webp" alt="" width="48" height="40"><span><b></b><small></small><i><u></u></i></span></div><button type="button" class="btn" data-c="${k}"></button></div></section>`).join("")}</div>
    <div class="acts"><button type="button" class="btn quiet" id="cbBack">${icon("back")}Back</button></div></div></div>`);
  PANELS.push("crates"); const el = $("crates"), btn = $("bCrates");
  function pic(k, n) { const q = C[k]; q.at = n; if (!q.img) { q.img = new Image(); q.img.onload = () => pic(k, q.at); q.img.src = "assets/ui/crate-" + k + ".webp"; } if (!q.img.complete || !q.img.naturalWidth) return; const cx = $("cb-" + k).querySelector("canvas").getContext("2d"); cx.clearRect(0, 0, FW, FH); cx.drawImage(q.img, n % 4*FW, (n >> 2)*FH, FW, FH, 0, 0, FW, FH); }
  function swing(k) { const q = C[k]; cancelAnimationFrame(q.raf); if (matchMedia("(prefers-reduced-motion: reduce)").matches) return pic(k, FR - 1); const t0 = performance.now(), go = now => { const n = Math.min(FR - 1, Math.max(0, (now - t0)/62 | 0)); if (n !== q.at) pic(k, n); if (n < FR - 1) q.raf = requestAnimationFrame(go); }; q.raf = requestAnimationFrame(go); }
  const SAY = { stripe: ["", "Twin stripes", "Checkers", "Lightning stripes"], body: ["", "Satin finish", "Metallic finish", "Carbon finish"], wing: ["", "Sport wing", "Big wing"] };
  const thing = g => g.wheel ? LOOKS.wheels.lv[g.wheel] + " wheels" : g.look ? SAY[g.look][g.i] : g.tire ? TIRE_TYPES[g.tire].name + (/King$/.test(TIRE_TYPES[g.tire].name) ? " tires" : "") : g.springs ? SPRINGS[g.springs].name : "";
  const what = g => { const t = thing(g); return "<b>" + money(g.pay) + "</b>" + (t ? `<span>${esc(t)}</span><small>${g.wheel ? "For all your cars. Only in this crate." : "For your " + esc(carById(g.car).name)}</small>` : "<span>Cash crate</span>"); };
  function drawBtn() { const n = IDS.reduce((a, k) => a + Career.crateKeys(k), 0), t = n ? n + (n === 1 ? " key to use" : " keys to use") : "Win races to get keys"; btn.classList.toggle("ready", n > 0); if ($("cbBtnT").textContent !== t) $("cbBtnT").textContent = t; }
  function draw(k) {
    const Q = CRATES[k], q = C[k], box = $("cb-" + k), n = Career.crateKeys(k), w = Career.s.crate.w % Q.wins, b = box.querySelector("button"), left = Q.wins - w;
    box.classList.toggle("ready", n > 0); box.classList.toggle("won", !!q.won); box.querySelector(".cb-in").innerHTML = (q.won ? "<em>You got</em>" : "<em>Inside</em>") + what(q.won || Career.inside(k));
    box.querySelector(".cb-key b").textContent = n ? n + " " + Q.key + (n > 1 ? "s" : "") : "No " + Q.key; box.querySelector(".cb-key small").textContent = left + (left === 1 ? " more win" : " more wins") + " for " + (n ? "another" : "a key"); box.querySelector(".cb-key u").style.transform = "scaleX(" + w/Q.wins + ")";
    const on = q.won && q.won.wheel && Career.mine().look.wheels !== q.won.wheel; b.dataset.do = on ? "wear" : q.won ? "again" : "open"; b.disabled = !q.won && !n; b.classList.toggle("hot", !b.disabled); b.textContent = on ? "Put them on" : q.won ? n ? "Next crate" : "Nice!" : n ? "Use key" : "Needs a key";
  }
  function drawAll() { for (const k of IDS) draw(k); drawBtn(); }
  function reset(k) { const q = C[k]; cancelAnimationFrame(q.raf); q.won = null; pic(k, 0); }
  function open() { initAudio(); for (const k of IDS) reset(k); drawAll(); show("crates", true); }
  function close() { show("crates", false); for (const k of IDS) reset(k); drawBtn(); if ($("bCrates").offsetParent) $("bCrates").focus({ preventScroll: true }); }
  function press(k, b) {
    const q = C[k]; if (performance.now() < q.hold) return;
    if (b.dataset.do === "wear") { Career.buyLook(Career.s.car, "wheels", q.won.wheel); hiss(3500, 5200, 0.3, 0.14, 0.8, 0, "bandpass", 0.08); reset(k); renderCarPicker(); return drawAll(); }
    if (b.dataset.do === "again") { reset(k); return drawAll(); }
    const g = Career.openCrate(k); if (!g) return; q.won = g; q.hold = performance.now() + 1000; swing(k); drawAll();      // the hold keeps a double tap from skipping what you got
    tone(1900, 1500, 0.05, 0.08, "triangle"); clack(0.6, 0.07); clack(0.9, 0.2); hiss(300, 900, 0.5, 0.16, 0.7, 0.24, "bandpass", 0.15); [523.3, 659.3, 784, 1046.5].forEach((f, i) => bell(f, 0.4 + i*0.1, 0.5, 0.11));
  }
  btn.onclick = open; $("cbBack").onclick = close; el.addEventListener("click", e => { const b = e.target.closest("button[data-c]"); if (b) press(b.dataset.c, b); });
  el.addEventListener("keydown", e => { if (e.repeat && /^(Space|Enter)$/.test(e.code)) e.preventDefault(); if (e.key !== "Escape" && e.target.closest("button")) e.stopPropagation(); });
  addEventListener("keydown", e => { if (e.key === "Escape" && el.classList.contains("show")) { e.stopImmediatePropagation(); close(); } });
  on("career", () => drawBtn()); drawBtn();
  return { open, close, thing };
})();
