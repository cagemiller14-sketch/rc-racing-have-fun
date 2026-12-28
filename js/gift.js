"use strict";
// Daily reward: a pit case on the main menu. Open it once a day for game money. The amount is always shown first, nothing is random.
// Saved in Career.s.gift = { last: "2026-01-31", n: day 1 to 7, sum: all the money it gave }. Miss a day and it starts again at day 1; after day 7 too.
const Gift = (() => {
  const PAY = [200, 250, 300, 400, 500, 750, 1500];
  document.body.insertAdjacentHTML("beforeend", `<div class="overlay panel" id="gift" role="dialog" aria-label="Daily reward"><div class="sheet"><h2>Daily reward</h2><p class="gf-say" id="gfSay" aria-live="polite"></p>
    <div class="gf-stage" id="gfStage" aria-hidden="true"><div class="gf-glow"></div><div class="gf-case">
      <i class="f floor"></i><i class="f back"></i><i class="f left"></i><i class="f right"></i>
      ${[0, 1, 2, 3, 4, 5].map(i => `<i class="wad" style="--x:${i % 3};--z:${i/3 | 0}"></i>`).join("")}
      <i class="f front"><svg viewBox="0 0 230 84"><use href="#logo" x="65" y="28" width="100" height="25"/></svg></i>
      <div class="gf-lid"><i class="f in"></i><i class="f top"><b></b></i><i class="f lip"><u></u><u></u></i></div></div>
      <div class="gf-bills">${Array.from({ length: 16 }, (_, i) => { const a = (i + 0.5)/16*2 - 1; return `<i style="--dx:${Math.round(a*210)}px;--up:${-110 - (i*47 % 70)}px;--r:${(i*83 % 200) - 100}deg;--t:${(i*29 % 34)/100}s"></i>`; }).join("")}</div>
      <strong id="gfWin"></strong></div>
    <div class="dy-days gf-days" id="gfDays"></div><p class="hint" id="gfNote"></p>
    <div class="acts"><button type="button" class="btn hot" id="gfGo">Open it</button><button type="button" class="btn quiet" id="gfBack">${icon("back")}Back</button></div></div></div>`);
  PANELS.push("gift"); const el = $("gift"), btn = $("bGift"), stage = $("gfStage"); let holdTill = 0, count = 0;
  function info(today = Daily.key()) {      // n: the day you are on now (or opened today)
    const q = Career.s.gift, n = Math.max(0, Math.min(7, Math.round(q.n) || 0)), ago = Daily.dayNo(today) - Daily.dayNo(q.last), done = ago === 0 || ago === -1;      // -1: opened, then flew to a place where it is still yesterday
    return { today, done, n: done ? Math.max(1, n) : ago === 1 ? n % 7 + 1 : 1 };
  }
  function claim() {
    const i = info(); if (i.done) return 0; const pay = PAY[i.n - 1];
    Career.s.gift = { last: i.today, n: i.n, sum: (Career.s.gift.sum || 0) + pay }; return Career.earn(pay);      // earn also saves
  }
  const wait = () => { const d = new Date(), m = Math.max(1, Math.ceil((new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1) - d)/6e4)); return m >= 60 ? (m/60 | 0) + "h " + m % 60 + "m" : m + "m"; };
  function drawBtn() { const i = info(); btn.classList.toggle("ready", !i.done); const t = i.done ? "Next in " + wait() : money(PAY[i.n - 1]) + " inside"; if ($("gfBtnT").textContent !== t) $("gfBtnT").textContent = t; }
  function draw(won) {
    const i = info(); stage.classList.toggle("open", i.done); stage.classList.toggle("burst", !!won);
    $("gfSay").textContent = won ? "You got " + money(won) + "!" : i.done ? "You already opened today's case." : "Day " + i.n + ". There is " + money(PAY[i.n - 1]) + " in the case today.";
    $("gfDays").innerHTML = PAY.map((p, k) => { const got = k + 1 < i.n || i.done && k + 1 === i.n; return `<div class="${got ? "got" : k + 1 === i.n ? "now" : ""}"><small>Day ${k + 1}</small>${got ? icon("check") : `<b>${money(p)}</b>`}</div>`; }).join("");
    $("gfNote").textContent = i.done ? "You have " + money(Career.s.money) + ". Next case in " + wait() + "." : "Come back every day for more money. If you miss a day, it starts again at day 1.";
    $("gfGo").textContent = i.done ? "Done" : "Open it"; $("gfBack").hidden = i.done; if (!won) $("gfWin").textContent = "";
    drawBtn();
  }
  function open() { initAudio(); draw(0); show("gift", true); }
  function close() { cancelAnimationFrame(count); show("gift", false); drawBtn(); }
  function press() {
    if (performance.now() < holdTill) return; if (info().done) { if ($("gfGo").textContent === "Done") close(); else draw(0); return; }
    const won = claim(); if (!won) return; holdTill = performance.now() + 900; draw(won);      // the hold keeps a double tap from closing it
    clack(0.8); clack(0.6, 0.09); hiss(500, 2400, 0.4, 0.2, 0.7, 0.1, "bandpass", 0.1); [523.3, 659.3, 784, 1046.5].forEach((f, k) => bell(f, 0.28 + k*0.1, 0.5, 0.11));
    const t0 = performance.now(), tick = now => { const k = Math.max(0, Math.min(1, (now - t0 - 250)/700)); $("gfWin").textContent = "+" + money(won*(1 - (1 - k)**3)); if (k < 1) count = requestAnimationFrame(tick); }; cancelAnimationFrame(count); tick(t0);
  }
  btn.onclick = open; $("gfGo").onclick = press; $("gfBack").onclick = close;
  el.addEventListener("keydown", e => { if (e.repeat && /^(Space|Enter)$/.test(e.code)) e.preventDefault(); if (e.key !== "Escape" && e.target.closest("button")) e.stopPropagation(); });
  addEventListener("keydown", e => { if (e.key === "Escape" && el.classList.contains("show")) { e.stopImmediatePropagation(); close(); } });
  setInterval(() => { if (state === "menu" && !document.hidden) drawBtn(); }, 15000); document.addEventListener("visibilitychange", () => { if (!document.hidden) drawBtn(); }); drawBtn();
  return { info, claim, open, close, PAY };
})();
