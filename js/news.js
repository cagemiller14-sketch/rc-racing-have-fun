"use strict";
// What the owner sets on the admin website (rcrush.app/admin) reaches the game here: the message on the main menu, money events and switches.
// Also "Report a problem" in Settings, and a short note to the owner when the game itself breaks (no names, only what broke).
const Live = (() => {
  const L = { boost: 1, online: true, shop: true }; let msg = null, looked = -1e9;
  document.body.insertAdjacentHTML("beforeend", '<div id="news" role="status" hidden><p></p><button type="button" aria-label="Close message">OK</button></div>'); const N = $("news");
  const free = () => state === "menu" && $("menu").classList.contains("show") && !Career.ev && !document.body.classList.contains("must-login") && !PANELS.some(p => $(p)?.classList.contains("show")), place = () => { N.hidden = !(msg && lsGet("rc_news") !== msg.id && free()); };
  async function look() {
    looked = performance.now();
    try {
      const r = await mvCall("rc_news", {}); if (!plainObj(r)) return; L.online = r.online !== false; L.shop = r.shop !== false; L.boost = r.boost === 2 || r.boost === 3 ? r.boost : 1;
      msg = r.id && typeof r.body === "string" ? { id: String(r.id), body: r.body.slice(0, 160) } : L.boost > 1 ? { id: "boost" + L.boost + new Date().toDateString(), body: "Money event! Career races pay " + L.boost + " times the money." } : null; if (msg) N.firstChild.textContent = msg.body;
    } catch {} place();
  }
  N.lastChild.onclick = () => { if (msg) lsSet("rc_news", msg.id); place(); };
  setInterval(() => { if (document.hidden) return; place(); if (state === "menu" && navigator.onLine !== false && performance.now() - looked > 3e5) look(); }, 1000);
  addEventListener("click", e => { if (L.online || !e.target.closest || !e.target.closest("#bPublic,#bCreate,#bJoin,#frJoin")) return; e.preventDefault(); e.stopImmediatePropagation(); if ($("frInvite")) show("frInvite", false); $("menuErr").textContent = "Playing online is closed for a little while. Try again later."; looked = Math.min(looked, performance.now() - 285e3); }, true);

  // ---------- report a problem ----------
  const TXT = { out: "Log in first.", long: "Write a little more. 5 to 500 letters.", many: "You sent 5 today already. Try again tomorrow." };
  addPanel("report", "Report a problem", `<h2>Report a problem</h2><p class="hint">The owner of RC Rush reads this. Don't write your real name, phone number or address.</p><form id="rpF"><label>What is it about?<select id="rpK"><option value="bug">Something is broken</option><option value="player">A player was mean or cheated</option><option value="idea">I have an idea</option></select></label><label>What happened?<textarea id="rpT" maxlength="500" rows="5"></textarea></label><button class="btn hot" type="submit" id="rpGo">Send</button></form><p class="err" id="rpErr" role="status"></p><div class="acts"><button class="btn" id="rpX" type="button">Close</button></div>`);
  $("setup").querySelector(".acts").insertAdjacentHTML("beforebegin", '<section><h3>Need help?</h3><button class="btn" type="button" id="bReport">Report a problem</button></section>');
  if ($("bSetup")) $("bSetup").insertAdjacentHTML("beforebegin", '<button type="button" id="bReportMenu" title="Report a bug or player"><span style="font-size:15px;line-height:1">⚑</span><span>Report</span></button>');
  const say = (t, ok) => { $("rpErr").textContent = t; $("rpErr").classList.toggle("busy", !!ok); };
  const openReport = () => { say(""); show("setup", false); show("report", true); $("rpK").focus({ preventScroll: true }); };
  $("bReport").onclick = openReport; if ($("bReportMenu")) $("bReportMenu").onclick = openReport; $("rpX").onclick = () => show("report", false); $("rpF").addEventListener("keydown", e => { if (e.key !== "Escape") e.stopPropagation(); });
  $("rpF").onsubmit = async e => { e.preventDefault(); if ($("rpGo").disabled) return; const b = $("rpT").value.trim(); if (b.length < 5) return say(TXT.long); $("rpGo").disabled = true; say("Sending…", true); try { const r = await mvCall("rc_report", { p_token: Account.token, p_kind: $("rpK").value, p_body: b }); if (!plainObj(r)) throw new Error("That didn't work. Try again in a minute."); if (r.err) throw new Error(TXT[r.err] || "That didn't work. Try again in a minute."); $("rpT").value = ""; say("Sent. Thank you!", true); } catch (x) { say(x.message); } finally { $("rpGo").disabled = false; } };

  // ---------- the game broke: tell the owner, at most 3 times ----------
  let sent = 0; const v = (/v=(\d+)/.exec((document.querySelector('script[src*="js/news.js"]') || {}).src || "") || [])[1] || "", seen = {};
  const broke = (m, src) => { const f = /\/js\/([\w-]+\.js)[^:]*(?::(\d+))?/.exec(src || ""); m = String(m || "").replace(/https?:\/\/\S+/g, "").slice(0, 200); if (!f || !m || seen[m] || sent >= 3 || /[?&]debug/.test(location.search)) return; seen[m] = 1; sent++; mvCall("rc_err", { p_msg: m, p_place: f[1] + (f[2] ? " line " + f[2] : ""), p_v: v }).catch(() => {}); };
  addEventListener("error", e => { if (e.message) broke(e.message, (e.filename || "") + ":" + e.lineno); }); addEventListener("unhandledrejection", e => { const r = e.reason; if (r && r.stack && !(r instanceof DOMException)) broke(r.message, (/https?:\S+\/js\/\S+?:\d+/.exec(r.stack) || [""])[0]); });
  return L;
})();
