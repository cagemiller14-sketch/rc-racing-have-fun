"use strict";
// Admin: the owner's locked page with the real money the shop made. The button is behind OWNER in the garage.
// The database (rc_admin_*) wants the owner's account AND the admin password every time. The password is never kept on the device, and closing the page locks it again.
const Admin = (() => {
  const TXT = { no: "Only the owner can open this.", short: "Use 8 letters or numbers, or more.", same: "Pick a different password than the one for your account.", made: "There is already an admin password. Type that one.", none: "Make a password first.", wrong: "Wrong password.", wait: "Too many wrong tries. Wait 10 minutes." };
  let mode = "", busy = false, turn = 0;
  const up = () => $("admin").classList.contains("show"), usd = c => "$" + ((+c || 0)/100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }), day = t => { const d = new Date(t); return isNaN(d) ? "" : d.toLocaleDateString("en-US", { month: "short", day: "numeric" }); };
  async function call(fn, args = {}) { const r = await mvCall(fn, { p_token: Account.token, ...args }); if (!plainObj(r)) throw new Error("That didn't work. Try again in a minute."); if (r.err) throw new Error(TXT[r.err] || "That didn't work. Try again in a minute."); return r; }
  const say = (t, good) => { $("adErr").textContent = t || ""; $("adErr").classList.toggle("busy", !!good); };
  function step(m) {
    mode = m; const make = m === "make"; $("adForm").hidden = m !== "make" && m !== "in"; $("adShop").hidden = m !== "shop"; $("adBox2").hidden = !make; $("adPass").value = $("adPass2").value = ""; eye(false);
    $("adL").textContent = make ? "Make an admin password" : "Admin password"; $("adTip").textContent = make ? "At least 8 letters or numbers. Don't tell anyone, and write it down somewhere safe." : "Only you know this one."; $("adGo").textContent = make ? "Save password" : "Sign in"; $("adX").textContent = m === "shop" ? "Lock and close" : "Close";
    if (!$("adForm").hidden && !document.body.classList.contains("touch")) $("adPass").focus();
  }
  function eye(on) { for (const i of ["adPass", "adPass2"]) $(i).type = on ? "text" : "password"; $("adEye").textContent = on ? "Hide" : "Show"; $("adEye").setAttribute("aria-label", on ? "Hide password" : "Show password"); }
  function draw(r) {
    $("adDay").textContent = usd(r.today); $("adMonth").textContent = usd(r.month); $("adAll").textContent = usd(r.all); $("adNone").hidden = r.n > 0; $("adLists").hidden = !(r.n > 0);
    $("adItems").innerHTML = r.items.map(x => `<li><b>${esc(x.item)}</b><small>${+x.n} sold</small><span>${usd(x.cents)}</span></li>`).join("");
    $("adLast").innerHTML = r.last.map(x => `<li><b>${esc(x.item)}</b><small>${esc(x.name)}, ${day(x.at)}</small><span>${usd(x.cents)}</span></li>`).join("");
  }
  async function go() {
    if (busy) return; const p = $("adPass").value, t = turn; if (!p) return say("Type the password.");
    if (mode === "make") { if (p.length < 8) return say(TXT.short); if (p !== $("adPass2").value) return say("The two passwords are not the same."); }
    busy = true; $("adGo").disabled = true; say("Checking…", true);
    try { if (mode === "make") await call("rc_admin_make", { p_pass: p }); const r = await call("rc_admin_shop", { p_pass: p }); if (t !== turn || !up()) return; draw(r); step("shop"); say(""); }
    catch (e) { if (t !== turn) return; if (e.message === TXT.made) step("in"); else if (mode === "in") $("adPass").value = ""; say(e.message); } finally { busy = false; $("adGo").disabled = false; }
  }
  async function open() {
    const t = ++turn; step(""); say("Loading…", true); show("admin", true);
    try { const r = await call("rc_admin_state"); if (t !== turn) return; say(""); step(r.made ? "in" : "make"); } catch (e) { if (t === turn) say(e.message); }
  }
  function shut() {      // locks it: nothing stays on the page
    turn++; step(""); say(""); for (const i of ["adDay", "adMonth", "adAll", "adItems", "adLast"]) $(i).textContent = ""; show("admin", false);
  }

  addPanel("admin", "Admin", `<h2>Admin</h2>
    <form id="adForm" autocomplete="off" hidden><label><span id="adL"></span><div class="acPw"><input type="password" id="adPass" maxlength="64" autocomplete="new-password" autocapitalize="none" autocorrect="off" spellcheck="false"><button type="button" id="adEye">Show</button></div></label>
      <label id="adBox2" hidden><span>Type it again</span><input type="password" id="adPass2" maxlength="64" autocomplete="new-password" autocapitalize="none" autocorrect="off" spellcheck="false"></label><p class="hint" id="adTip"></p><button class="btn hot" id="adGo" type="submit"></button></form>
    <div id="adShop" hidden><h3>Money from the shop</h3><dl class="adSum"><div><dt>Today</dt><dd id="adDay"></dd></div><div><dt>This month</dt><dd id="adMonth"></dd></div><div><dt>All time</dt><dd id="adAll"></dd></div></dl>
      <p class="hint" id="adNone">Nothing sold yet. The shop still says "Coming soon", so nobody can buy with real money.</p><div id="adLists"><h3>What sold</h3><ul class="gl" id="adItems"></ul><h3>Newest</h3><ul class="gl" id="adLast"></ul></div></div>
    <p class="err" id="adErr" role="status"></p><div class="acts"><button class="btn" id="adX" type="button">Close</button></div>`);
  $("adForm").onsubmit = e => { e.preventDefault(); go(); }; $("adEye").onclick = () => eye($("adPass").type === "password"); $("adX").onclick = shut;
  addEventListener("keydown", e => { if (up() && e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); shut(); } }, true);
  document.addEventListener("visibilitychange", () => { if (document.hidden && up() && mode === "shop") shut(); });
  return { open, get on() { return up(); } };
})();
