"use strict";
// Daily reward: a pit case on the main menu. Open it once a day for game money. The amount is always shown first, nothing is random.
// Saved in Career.s.gift = { last: "2026-01-31", n: day 1 to 7, sum: all the money it gave }. Miss a day and it starts again at day 1; after day 7 too.
const Gift = (() => {
  const PAY = [200, 250, 300, 400, 500, 750, 1500], KEYS = { 4: "street" }, plus = n => KEYS[n] ? " and a " + CRATES[KEYS[n]].key : "";      // KEYS: that day's case also has a crate key
  document.body.insertAdjacentHTML("beforeend", `<div class="overlay panel" id="gift" role="dialog" aria-modal="true" aria-label="Daily reward"><div class="sheet"><h2>Daily reward</h2><p class="gf-say" id="gfSay" aria-live="polite"></p>
    <div class="gf-stage" aria-hidden="true"><canvas id="gfCase" width="440" height="500"></canvas><strong id="gfWin"></strong></div>
    <div class="dy-days gf-days" id="gfDays"></div><p class="hint" id="gfNote"></p>
    <div class="acts"><button type="button" class="btn hot" id="gfGo">Open it</button><button type="button" class="btn quiet" id="gfBack">${icon("back")}Back</button></div></div></div>`);
  PANELS.push("gift"); const el = $("gift"), btn = $("bGift"), cx = $("gfCase").getContext("2d"); let holdTill = 0, count = 0, swing = 0, at = 0, strip = null, serverOffset = null, busyClaim = false;
  // Server UTC clock anchor prevents forward/backward device clock cheating on daily rewards
  async function syncTime() {
    if (navigator.onLine === false) return false;
    try {
      const r = await fetch("/api/time", { cache: "no-store", signal: AbortSignal.timeout(5000) });
      if (!r.ok) return false;
      const d = await r.json();
      if (d && Number.isFinite(d.ts)) { serverOffset = d.ts - Date.now(); return true; }
    } catch {}
    return false;
  }
  const nowMs = () => serverOffset !== null ? Date.now() + serverOffset : Date.now();
  const todayKey = () => serverOffset !== null ? new Date(nowMs()).toISOString().slice(0, 10) : Daily.key();
  // the case: 16 rendered pictures of it opening, 4 in a row (assets/ui/case.webp)
  const FR = 16, FW = 640, FH = 580;
  function pic(n) { at = n; if (!strip) { strip = new Image(); strip.onload = () => pic(at); strip.src = "assets/ui/case.webp"; } if (!strip.complete || !strip.naturalWidth) return; cx.clearRect(0, 0, 440, 500); cx.drawImage(strip, n % 4*FW + 110, (n >> 2)*FH + 30, 440, 500, 0, 0, 440, 500); }
  function swingOpen() { cancelAnimationFrame(swing); if (typeof isCalm === "function" ? isCalm() : matchMedia("(prefers-reduced-motion: reduce)").matches) return pic(FR - 1); const t0 = performance.now(), go = now => { const n = Math.min(FR - 1, Math.max(0, (now - t0)/50 | 0)); if (n !== at) pic(n); if (n < FR - 1) swing = requestAnimationFrame(go); }; swing = requestAnimationFrame(go); }
  function info(today = todayKey()) {      // n: the day you are on now (or opened today)
    const q = Career.s.gift, n = Math.max(0, Math.min(7, Math.round(q.n) || 0)), ago = Daily.dayNo(today) - Daily.dayNo(q.last);
    const clockBack = Number.isFinite(q.ts) && nowMs() < q.ts;
    const done = ago <= 0 || clockBack;      // ago <= 0 blocks same-day and backward clock manipulation
    return { today, done, n: done ? Math.max(1, n) : ago === 1 ? n % 7 + 1 : 1 };
  }
  function claim() {
    const i = info(); if (i.done) return 0; const pay = PAY[i.n - 1];
    Career.s.gift = { last: i.today, n: i.n, sum: (Career.s.gift.sum || 0) + pay, ts: nowMs() }; if (KEYS[i.n]) Career.s.crate.b[KEYS[i.n]]++; return Career.earn(pay);      // earn also saves
  }
  const wait = () => {
    const t = nowMs();
    const nextMid = serverOffset !== null ? Date.UTC(new Date(t).getUTCFullYear(), new Date(t).getUTCMonth(), new Date(t).getUTCDate() + 1) : new Date(new Date(t).getFullYear(), new Date(t).getMonth(), new Date(t).getDate() + 1).getTime();
    const m = Math.max(1, Math.ceil((nextMid - t)/6e4));
    return m >= 60 ? (m/60 | 0) + "h " + m % 60 + "m" : m + "m";
  };
  function drawBtn() { const i = info(); btn.classList.toggle("ready", !i.done); const t = i.done ? "Next in " + wait() : money(PAY[i.n - 1]) + (KEYS[i.n] ? " + a key" : "") + " inside"; if ($("gfBtnT").textContent !== t) $("gfBtnT").textContent = t; }
  function draw(won) {
    const i = info(); if (won) swingOpen(); else { cancelAnimationFrame(swing); pic(i.done ? FR - 1 : 0); }
    $("gfSay").textContent = won ? "You got " + money(won) + plus(i.n) + "!" : i.done ? "You already opened today's case." : "Day " + i.n + ". There is " + money(PAY[i.n - 1]) + plus(i.n) + " in the case today.";
    $("gfDays").innerHTML = PAY.map((p, k) => { const got = k + 1 < i.n || i.done && k + 1 === i.n; return `<div class="${got ? "got" : k + 1 === i.n ? "now" : ""}"><small>Day ${k + 1}</small>${got ? icon("check") : `<b>${money(p)}</b>`}${KEYS[k + 1] ? `<img src="assets/ui/key-${KEYS[k + 1]}.webp" alt="and a ${CRATES[KEYS[k + 1]].key}" width="30" height="25">` : ""}</div>`; }).join("");
    $("gfNote").textContent = i.done ? "You have " + money(Career.s.money) + ". Next case in " + wait() + "." : "Come back every day for more money. If you miss a day, it starts again at day 1.";
    $("gfGo").textContent = i.done ? "Done" : "Open it"; $("gfBack").hidden = i.done; if (!won) $("gfWin").textContent = "";
    drawBtn();
  }
  function open() { initAudio(); draw(0); show("gift", true); $("gfGo").focus({ preventScroll: true }); syncTime().then(() => { if (el.classList.contains("show") && !busyClaim && !$("gfWin").textContent) draw(0); }); }
  function close() { cancelAnimationFrame(count); cancelAnimationFrame(swing); show("gift", false); drawBtn(); if (btn && btn.offsetParent) btn.focus({ preventScroll: true }); }
  async function press() {
    if (busyClaim || performance.now() < holdTill) return;
    if (info().done) { if ($("gfGo").textContent === "Done") close(); else draw(0); return; }
    busyClaim = true;
    try {
      await syncTime();
      if (!el.classList.contains("show") || info().done) { if (el.classList.contains("show")) draw(0); return; }
      const won = claim(); if (!won) return; holdTill = performance.now() + 900; draw(won);      // the hold keeps a double tap from closing it
      clack(0.8); clack(0.6, 0.09); hiss(300, 900, 0.5, 0.16, 0.7, 0.16, "bandpass", 0.15); [523.3, 659.3, 784, 1046.5].forEach((f, k) => bell(f, 0.28 + k*0.1, 0.5, 0.11));
      const t0 = performance.now(), tick = now => { const k = Math.max(0, Math.min(1, (now - t0 - 350)/700)); $("gfWin").textContent = "+" + money(won*(1 - (1 - k)**3)); if (k < 1) count = requestAnimationFrame(tick); }; cancelAnimationFrame(count); tick(t0);
    } finally { busyClaim = false; }
  }
  btn.onclick = open; $("gfGo").onclick = press; $("gfBack").onclick = close;
  el.addEventListener("keydown", e => { if (e.repeat && /^(Space|Enter)$/.test(e.code)) e.preventDefault(); if (e.key !== "Escape" && e.target.closest("button")) e.stopPropagation(); });
  addEventListener("keydown", e => { if (e.key === "Escape" && el.classList.contains("show")) { e.stopImmediatePropagation(); close(); } });
  setInterval(() => { if (state === "menu" && !document.hidden) drawBtn(); }, 15000); document.addEventListener("visibilitychange", () => { if (!document.hidden) syncTime().then(drawBtn); }); syncTime().then(drawBtn); drawBtn(); setTimeout(() => { if (!strip) pic(0); }, 5000);
  return { info, claim, open, close, PAY };
})();
