"use strict";
// Player accounts: a player name and a password, no email (database functions rc_acc_*). Loaded after save.js and uses its checks.
// The device keeps working without internet; progress is sent up when the menu is open or the page is left, and picked up on the next device.
const Account = (() => {
  const KEY = "rc_account"; let acc = null, busy = false, found = null, mode = lsGet("rc_known") ? "in" : "new";
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (plainObj(o) && /^[0-9a-f]{48}$/.test(o.token) && /^[A-Za-z0-9_]{3,16}$/.test(o.name) && Number.isInteger(o.ver)) acc = { name: o.name, token: o.token, ver: o.ver, sum: String(o.sum || "") }; } catch {}
  const keep = () => { if (acc) { lsSet("rc_known", "1"); lsSet("rc_last", acc.name); } try { acc ? localStorage.setItem(KEY, JSON.stringify(acc)) : localStorage.removeItem(KEY); } catch {} draw(); };
  const pack = (o, v = 2) => JSON.stringify({ v, career: o.career, prefs: Object.fromEntries(Object.keys(o.prefs).sort().map(k => [k, o.prefs[k]])) });
  const mine = () => pack(saveCollect()), sum = t => { let a = 5381, b = 52711; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = (a*33 ^ c) >>> 0; b = (b*31 + c) >>> 0; } return a.toString(36) + b.toString(36) + t.length; };
  // the career was just changed over to the new chapters and nothing was played since: then this device has nothing new to ask about
  const only = (() => { const m = acc && typeof Career !== "undefined" && Career.moved; if (!m) return ""; const o = saveCollect(); return o.career === m.to && sum(pack({ ...o, career: m.from }, 1)) === acc.sum ? sum(pack(o)) : ""; })();
  const read = t => { let o = null; if (typeof t === "string" && t.length <= SAVE_MAX) try { o = JSON.parse(t); } catch {} return saveCheck(o); };
  // is there anything on this device worth asking about? a name or a color alone is not progress
  const gift = c => [c.gift, c.crate].reduce((a, q) => a + (plainObj(q) && q.sum > 0 ? q.sum : 0), 0);      // the daily reward and the free crate alone are not progress
  const played = o => { let c = null; try { c = o.career && JSON.parse(o.career); } catch {} return Object.keys(o.prefs).some(k => BEST_KEY.test(k)) || !!c && (c.earned > gift(c) || c.money !== START_MONEY + gift(c) || (plainObj(c.stats) && c.stats.races > 0) || ["cars", "story", "done"].some((k, i) => plainObj(c[k]) && Object.keys(c[k]).length > (i ? 0 : 1))); };
  // a made-up player name, so nobody has to think of one (or use their real name)
  const pickOf = a => a[Math.random()*a.length | 0], madeUp = () => pickOf(["Turbo", "Dusty", "Rocket", "Mud", "Drift", "Nitro", "Flash", "Sandy", "Jumpy", "Zippy"]) + pickOf(["Fox", "Tiger", "Shark", "Eagle", "Rhino", "Wolf", "Gecko", "Bear", "Hawk", "Cobra"]) + (10 + (Math.random()*990 | 0));
  const tidy = v => v.trim().replace(/[\s-]+/g, "_").replace(/[^A-Za-z0-9_]/g, "");      // "Turbo Fox!" becomes Turbo_Fox
  const TXT = { name: "Your player name needs 3 to 16 letters or numbers.", badname: "Please pick a different player name.", pass: "Your password needs 8 to 64 characters, and it can't be your player name.", taken: "Someone already has that name. Try another one.", wrong: "That name and password don't match. Check both, or tap \"I'm new\".", wait: "Too many wrong tries. Wait 2 minutes and try again.", busy: "Too many new players right now. Try again later.", data: "Your save is too big to send.", out: "You were logged out. Log in again.", closed: "New accounts are closed right now. Try again later." }; let np = false, gated = "";      // np: this account still has to make its new password (8 to 64); it keeps everything
  async function call(fn, args) { const r = await mvCall(fn, args); if (!plainObj(r)) throw new Error("That didn't work. Try again in a minute."); return r; }
  const need = r => { if (r.err === "ban") { const d = new Date(r.until); throw new Error("This account is paused until " + (isNaN(d) ? "later" : d.toLocaleDateString("en-US", { month: "long", day: "numeric" })) + "." + (r.why ? " Why: " + r.why : "")); } if (r.err) throw new Error(TXT[r.err] || "That didn't work. Try again in a minute."); return r; };
  function use(o, ver) { const t = pack(o), prev = acc ? { ver: acc.ver, sum: acc.sum } : null; acc.ver = ver; acc.sum = sum(t); keep(); try { saveApply(o); } catch (e) { if (prev && acc) { acc.ver = prev.ver; acc.sum = prev.sum; keep(); } throw e; } }                 // the game reloads with this save
  async function put(text, over) {
    const r = await call("rc_acc_put", { p_token: acc.token, p_ver: over ?? acc.ver, p_data: text });
    if (r.err === "out") { acc = null; keep(); } if (r.err === "newer") return r;
    need(r); acc.ver = r.ver; acc.sum = sum(text); keep(); return r;
  }
  const say = (t, wait) => { $("acErr").textContent = t || ""; $("acErr").classList.toggle("busy", !!wait); for (const b of $("account").querySelectorAll("button:not(#acClose)")) b.disabled = !!wait; };
  const step = id => { for (const k of ["acForm", "acMe", "acAsk", "acNp"]) $(k).hidden = k !== id; };
  const onMenu = () => state === "menu" && $("menu").classList.contains("show") && !(typeof Career !== "undefined" && Career.ev);
  // both devices were used: the player picks which save to go on with
  function ask(o, ver) { found = { o, ver }; for (const [id, s] of [["acHere", saveSummary(saveCollect())], ["acThere", saveSummary(o)]]) $(id).innerHTML = [["Driver", s.name], ...s.rows].map(([a, b]) => "<div><dt>" + a + "</dt><dd>" + esc(b) + "</dd></div>").join(""); step("acAsk"); say(""); show("account", true); }
  function meet(r) {                                                     // the account has another save than the one we last saw
    const o = read(r.data), here = mine(); if (pack(o) === here) { acc.ver = r.ver; acc.sum = sum(here); keep(); return; }
    if (sum(here) === acc.sum || sum(here) === only || !played(saveCollect())) use(o, r.ver); else ask(o, r.ver);
  }
  async function sync() {
    if (!acc || busy || found || navigator.onLine === false || !(onMenu() || document.visibilityState === "hidden")) return; busy = true;
    try { const t = mine(); if (sum(t) !== acc.sum) { const r = await put(t); if (r.err === "newer" && onMenu()) meet(r); } } catch (e) { console.warn("account", e.message); }
    busy = false; draw();
  }
  let kaSent = "", kaAt = 0;
  function syncKeepalive() {
    if (!acc || busy || found || navigator.onLine === false) return;
    const t = mine(), h = sum(t); if (h === acc.sum || (h === kaSent && performance.now() - kaAt < 5000)) return;
    if (typeof SB_URL === "string" && typeof SB_KEY === "string") {
      const body = JSON.stringify({ p_token: acc.token, p_ver: acc.ver, p_data: t });
      if (body.length <= 62000) {
        const snap = acc; kaSent = h; kaAt = performance.now();
        fetch(SB_URL + "/rest/v1/rpc/rc_acc_put", {
          method: "POST", keepalive: true,
          headers: { apikey: SB_KEY, Authorization: "Bearer " + SB_KEY, "Content-Type": "application/json" },
          body,
        }).then(r => r.ok ? r.json() : null).then(r => {
          if (r && !r.err && Number.isInteger(r.ver) && acc && acc.token === snap.token) { acc.ver = r.ver; acc.sum = h; keep(); }
        }).catch(() => {});
        return;
      }
    }
    sync();
  }
  async function look() {                                                // when the game opens: did another device play on?
    if (!acc || busy || navigator.onLine === false) return; busy = true;
    try { const r = await call("rc_acc_get", { p_token: acc.token, p_ver: acc.ver }); if (r.err === "out") { acc = null; keep(); } else { np = !!r.np; if (acc && /^[A-Za-z0-9_]{3,16}$/.test(r.name) && r.name !== acc.name) { acc.name = r.name; keep(); } if (r.data != null && onMenu()) meet(r); } } catch (e) { console.warn("account", e.message); }
    busy = false; sync();
  }
  function draw(force) {
    const b = $("bAccount"); b.lastChild.textContent = acc ? "My account" : "Log in"; b.setAttribute("aria-label", b.lastChild.textContent); b.classList.toggle("on", !!acc);
    if (acc && (force || $("account").classList.contains("show"))) {
      $("acName").textContent = acc.name; $("acState").textContent = sum(mine()) === acc.sum ? "Everything is saved to your account." : "Saving your last changes…";
    }
  }
  // Everybody needs an account to play. Until then the log in page is open and the menu behind it does nothing. What was played before goes into the new account.
  function gate() {
    let w = !acc ? "in" : np && !found ? "pw" : ""; if (w && !(onMenu() || document.body.classList.contains("must-login"))) w = ""; if (w === gated || (w === "pw" && busy)) return; const on = !!w, was = gated; gated = w;
    document.body.classList.toggle("must-login", on); $("menu").inert = on; $("acClose").hidden = on; $("account").querySelector("h2").textContent = w === "pw" ? "Make your new password" : on ? (typeof inviteCode === "string" && inviteCode ? "Log in to join room " + inviteCode : "Log in to play") : "Account"; if (was === "pw" && !on) show("account", false);
    if (!on && acc && !$("name").value.trim()) { const nm = acc.name.slice(0, 12); $("name").value = nm; lsSet("rc_name", nm); if (typeof firstRun === "function") firstRun(false); }
    if (!on && acc && typeof tryAutoInvite === "function") tryAutoInvite();
    if (on) { for (const p of PANELS) if (p !== "account") show(p, false); if (w === "in") { busy = false; found = null; np = false; } open(); }
  }
  function eye(on2) { $("acPass").type = on2 ? "text" : "password"; $("acShow").textContent = on2 ? "Hide" : "Show"; $("acShow").setAttribute("aria-label", on2 ? "Hide password" : "Show password"); $("acShow").setAttribute("aria-pressed", on2 ? "true" : "false"); }      // new players see what they type, so they only type it once
  function tab(m) { mode = m; const j = m === "new"; $("acIn").setAttribute("aria-pressed", !j); $("acNew").setAttribute("aria-pressed", j); $("acGo").textContent = j ? "Make my account" : "Log in"; $("acPass").autocomplete = j ? "new-password" : "current-password"; $("acTip").textContent = j ? "Don't use your real name, or a password you use somewhere else. Write your password down: nobody can get it back for you." : "Your money, cars and best laps come with you."; $("acForgot").hidden = j; $("acDice").hidden = !j; $("acPassL").textContent = j ? "Password (8 to 64 characters)" : "Password"; eye(j); if (!j && !$("acUser").value) $("acUser").value = lsGet("rc_last") || ""; say(""); }
  function open() { if (busy) return; draw(true); if (found) { step("acAsk"); say(""); show("setup", false); show("account", true); return; } if (acc && np) { step("acNp"); $("npWho").textContent = "Hi " + acc.name + "! You keep everything:"; $("npHave").innerHTML = saveSummary(saveCollect()).rows.map(([a, b]) => "<div><dt>" + a + "</dt><dd>" + esc(b) + "</dd></div>").join(""); $("npPass").value = ""; } else if (acc) step("acMe"); else { step("acForm"); tab(mode); $("acPass").value = ""; if (!document.body.classList.contains("touch")) setTimeout(() => { if (!$("acForm").hidden && $("account").classList.contains("show")) $($("acUser").value ? "acPass" : "acUser").focus(); }, 60); } say(""); $("acDel").textContent = "Delete my account"; $("acDel").dataset.sure = ""; show("setup", false); show("account", true); }
  async function go() {
    if (busy) return;
    const n = $("acUser").value = tidy($("acUser").value), p = $("acPass").value; let j = mode === "new"; if (!/^[A-Za-z0-9_]{3,16}$/.test(n)) return say(TXT.name); if (j && typeof nameBad === "function" && nameBad(n)) return say(TXT.badname); if (j && (p.length < 8 || p.length > 64 || p.toLowerCase() === n.toLowerCase())) return say(TXT.pass); if (!p) return say("Type your password."); eye(false);      // hidden again, so the browser offers to remember it
    say(j ? "Making your account…" : "Logging in…", true); busy = true;
    try {
      const typed = $("name").value.trim().slice(0, 12); if (typed) lsSet("rc_name", typed); const t = mine(); if (j && t.length > SAVE_MAX) throw new Error(TXT.data);
      let r = await call(j ? "rc_acc_join" : "rc_acc_login", j ? { p_name: n, p_pass: p, p_data: t } : { p_name: n, p_pass: p });
      if (j && r.err === "taken") { const q = await call("rc_acc_login", { p_name: n, p_pass: p }); if (!q.err) { r = q; j = false; } else { const nn = n.slice(0, 13) + (10 + (Math.random()*990 | 0)); $("acUser").value = nn; eye(true); throw new Error("Someone already has the name " + n + ". You can be " + nn + ": press the button again."); } }      // it was their own account all along: just log in
      need(r);
      const o = j ? null : (r.data ? read(r.data) : { v: 2, career: null, prefs: {} }); acc = { name: r.name, token: r.token, ver: r.ver, sum: j ? sum(t) : "" }; np = !!r.np; keep(); $("acPass").value = ""; $("acDel").dataset.sure = ""; $("acDel").textContent = "Delete my account"; say(""); gate(); if (j) { step("acMe"); show("account", false); } else { step("acMe"); meet({ data: pack(o), ver: r.ver }); if (!found) show("account", false); }
    } catch (e) { say(e.message); if (mode === "new") eye(true); }
    busy = false; draw();
  }
  async function out() {                                                 // send the last changes first, then clear this device for the next player
    if (!acc || busy) return;
    say("Saving, then logging out…", true); busy = true;
    try { const t = mine(); if (sum(t) !== acc.sum) { const r = await put(t); if (r.err === "newer") { busy = false; return meet(r); } } await mvCall("rc_acc_logout", { p_token: acc.token }); acc = null; keep(); saveApply({ v: 2, career: null, prefs: {} }); }
    catch (e) { say(acc ? "You are still logged in, because your progress could not be saved. " + e.message : TXT.out); if (!acc) step("acForm"); }
    busy = false;
  }
  async function del() {
    if (!acc || busy) return;
    const b = $("acDel"); if (!b.dataset.sure) { b.dataset.sure = "1"; b.textContent = "Really delete it?"; return say("This deletes your account and clears this device's saved progress for good."); }
    say("Deleting…", true); busy = true; try { need(await call("rc_acc_delete", { p_token: acc.token })); acc = null; found = null; b.dataset.sure = ""; b.textContent = "Delete my account"; keep(); for (const k of ["rc_last", "rc_known", "rc_lapq", "rc_paid"]) { try { localStorage.removeItem(k); } catch {} } saveApply({ v: 2, career: null, prefs: {} }); } catch (e) { say(e.message); } busy = false;
  }

  addPanel("account", "Account", `<h2>Account</h2>
    <form id="acForm" autocomplete="on"><div class="acTabs"><button type="button" id="acIn">I have an account</button><button type="button" id="acNew">I'm new</button></div>
      <label><span>Player name</span><div class="acPw"><input type="text" id="acUser" name="username" maxlength="16" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="next"><button type="button" id="acDice">Pick for me</button></div></label>
      <label><span id="acPassL">Password</span><div class="acPw"><input type="password" id="acPass" name="password" maxlength="64" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go"><button type="button" id="acShow" aria-label="Show password">Show</button></div></label>
      <p class="hint" id="acTip"></p><p class="hint" id="acForgot" hidden>Forgot your password? Accounts have no email — see <a href="terms.html#refunds" target="_blank" rel="noopener">Terms &amp; Support</a> for help.</p><button class="btn hot" id="acGo" type="submit"></button></form>
    <form id="acNp" autocomplete="on" hidden><p class="acWho" id="npWho"></p><dl id="npHave"></dl><label><span>New password (8 to 64 characters)</span><input type="text" id="npPass" name="new-password" maxlength="64" autocomplete="new-password" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go"></label><p class="hint">Write it down. Don't use your real name, or a password you use somewhere else.</p><button class="btn hot" id="npGo" type="submit">Save and play</button></form>
    <div id="acMe" hidden><p class="acWho">Logged in as <b id="acName"></b></p><p class="hint" id="acState"></p><p class="hint">Log in with the same name on another phone or computer to play on there.</p><div class="acts"><button class="btn hot" id="acSync" type="button">Sync now</button><button class="btn" id="acDl" type="button">Download save backup</button><button class="btn" id="acUp" type="button">Restore from backup</button><input type="file" id="acFile" accept=".json,application/json" hidden><button class="btn" id="acOut" type="button">Log out</button><button class="btn" id="acDel" type="button">Delete my account</button></div></div>
    <div id="acAsk" hidden><p class="hint">You played on two devices. Which save do you want to keep?</p><div class="mvCmp"><div><h3>On this device</h3><dl id="acHere"></dl></div><div class="new"><h3>In your account</h3><dl id="acThere"></dl></div></div><p class="note">The other one is gone after this. You can't undo it.</p><div class="acts"><button class="btn hot" id="acUseAcc" type="button">Use my account</button><button class="btn" id="acUseHere" type="button">Use this device</button></div></div>
    <p class="err" id="acErr" role="alert"></p><div class="acts"><button class="btn" id="acClose" type="button">Close</button></div>`);
  document.querySelector(".driver").insertAdjacentHTML("beforeend", '<button type="button" id="bAccount"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4.5"/><path d="M3.5 21c0-5 3.5-7.5 8.5-7.5s8.5 2.5 8.5 7.5z"/></svg><span></span></button>');
  $("bAccount").onclick = e => { e.preventDefault(); e.stopPropagation(); $("name").blur(); open(); }; $("acIn").onclick = () => tab("in"); $("acNew").onclick = () => tab("new"); $("acForm").onsubmit = e => { e.preventDefault(); go(); }; $("acOut").onclick = out; $("acDel").onclick = del;
  $("acShow").onclick = () => eye($("acPass").type === "password"); $("acDice").onclick = () => { $("acUser").value = madeUp(); say(""); if (!document.body.classList.contains("touch")) $("acPass").focus(); };
  $("acSync").onclick = async () => { if (!acc || busy) return; say("Syncing…", true); await look(); say(!acc ? TXT.out : found ? "" : sum(mine()) === acc.sum ? "Synced!" : "Could not sync right now. Check your internet."); };
  $("acDl").onclick = () => { if (typeof saveDownload === "function" && saveDownload()) say("Save backup downloaded."); else say("Could not download backup."); };
  $("acUp").onclick = () => { if (busy) return; $("acFile").value = ""; $("acFile").click(); };
  $("acFile").onchange = async e => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    try { if (typeof saveReadFile === "function" && typeof saveRestorePrompt === "function") saveRestorePrompt(await saveReadFile(f), true); } catch (err) { say(err.message || "Could not read that backup file."); }
  };
  $("acNp").onsubmit = async e => {
    e.preventDefault(); if (!acc || busy) return; const p = $("npPass").value; if (p.length < 8 || p.length > 64 || p.toLowerCase() === acc.name.toLowerCase()) return say(TXT.pass); say("Saving…", true); busy = true;
    try { const r = await call("rc_acc_newpass", { p_token: acc.token, p_pass: p }); if (r.err === "out") { acc = null; keep(); gate(); } need(r); np = false; $("npPass").value = ""; say(""); gate(); } catch (x) { say(x.message); } finally { busy = false; }
  };
  $("acClose").onclick = () => show("account", false);
  $("acUseAcc").onclick = () => { if (!acc || !found || busy) return; try { use(found.o, found.ver); } catch (e) { say(e.message); } };
  $("acUseHere").onclick = async () => { if (!acc || !found || busy) return; say("Saving…", true); busy = true; try { const r = await put(mine(), found.ver); if (r.err === "newer") { busy = false; return ask(read(r.data), r.ver); } found = null; step("acMe"); say(""); } catch (e) { if (!acc) { found = null; gate(); } say(e.message); } busy = false; draw(); };
  addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") syncKeepalive(); else look(); });
  addEventListener("pagehide", syncKeepalive);
  addEventListener("storage", e => { if (e.key !== null && e.key !== KEY) return; const prevTok = acc ? acc.token : ""; try { const o = JSON.parse(e.newValue); acc = plainObj(o) && /^[0-9a-f]{48}$/.test(o.token) && /^[A-Za-z0-9_]{3,16}$/.test(o.name) && Number.isInteger(o.ver) ? { name: o.name, token: o.token, ver: o.ver, sum: String(o.sum || "") } : null; } catch { acc = null; } if ((acc ? acc.token : "") !== prevTok) { found = null; np = false; } draw(); gate(); });
  on("career", d => { if (d && d.why === "result") setTimeout(sync, 200); });
  addEventListener("online", look); setInterval(sync, 15000); setInterval(gate, 1000);
  draw(); gate(); setTimeout(look, 1200);
  return { open, sync, get same() { return !!acc && !busy && !found && sum(mine()) === acc.sum; }, get name() { return acc && acc.name; }, get token() { return acc && acc.token; } };
})();
