"use strict";
// Friends: everybody with an account has a secret friend code. You type a friend's code, they say yes, and then you can invite each other to a room.
// Database functions rc_fr_*. There is no chat and no search on purpose: only people you gave your code to can ask you.
const Friends = (() => {
  let d = null, busy = false, loadSeq = 0, lastTok = "", at = 0, said = new Set(), blocked = new Set(), sure = "", sent = {}, sentLog = [], addAt = 0, crew = 0, dnd = lsGet("rc_dnd") === "1";
  const INV_CD = 45000, INV_BURST = 5, INV_WIN = 60000;
  const TXT = { out: "Log in again to see your friends.", code: "Nobody has that code. Check the letters.", self: "That's your own code. Type your friend's code.", already: "You are already friends!", full: "Your friends list is full.", wait: "Too many tries. Wait an hour and try again.", soon: "You just invited them. Give them a moment.", gone: "You are not friends anymore.", room: "Make a new room first." };
  const inRoom = () => !!channel && !solo && !isPublic && /^[A-Z]{4}$/.test(roomCode), up = id => $(id).classList.contains("show");
  async function call(fn, args = {}) { if (!Account.token) throw new Error(TXT.out); const r = await mvCall(fn, { p_token: Account.token, ...args }); if (!plainObj(r)) throw new Error("That didn't work. Try again in a minute."); if (r.err) throw new Error(TXT[r.err] || "That didn't work. Try again in a minute."); return r; }
  const say = (t, good) => { for (const id of ["frErr", "fiErr"]) { $(id).textContent = t || ""; $(id).classList.toggle("busy", !!good); } };
  const codeText = c => { c = String(c || ""); return c ? c.slice(0, 3) + " " + c.slice(3) : "--- ---"; }, n0 = n => Math.round(n || 0).toLocaleString("en-US"), many = (n, w) => n0(n) + " " + w + (n === 1 ? "" : "s");
  function syncTok() { const tok = Account.token || ""; if (tok !== lastTok) { lastTok = tok; d = null; said.clear(); blocked.clear(); sent = {}; sentLog = []; sure = ""; } }

  async function load(force) {
    syncTok();
    if ((!force && busy) || !Account.token || navigator.onLine === false) return; busy = true; const who = Account.token, seq = ++loadSeq; at = performance.now();
    try { const r = await call("rc_fr_list"); if (who === Account.token && seq === loadSeq) d = r; } catch (e) { if (seq === loadSeq && (up("friends") || up("frInvite"))) say(e.message); }
    if (seq === loadSeq) { busy = false; draw(); }
  }
  const row = (f, btns) => `<li><i class="${f.on ? "on" : ""}" aria-hidden="true"></i><div><b>${esc(boardName(f.name))}</b>${f.wins == null ? "" : `<small>${f.on ? "Online now" : "Not online"} · ${many(f.wins, "win")} · ${many(f.jumps, "jump")}</small>`}</div>${btns}</li>`;
  const btn = (k, f, text, hot, off) => `<button type="button" class="btn sm${hot ? " hot" : ""}" data-do="${k}" data-id="${esc(f.id)}" aria-label="${esc(text + " " + boardName(f.name))}"${off ? " disabled" : ""}>${text}</button>`;
  const put = (el, html) => { if (el.dataset.h === html) return; const a = document.activeElement, k = el.contains(a) && a.dataset.id && [a.dataset.do, a.dataset.id]; el.dataset.h = html; el.innerHTML = html; if (k) for (const b of el.querySelectorAll("button")) if (b.dataset.do === k[0] && b.dataset.id === k[1]) b.focus({ preventScroll: true }); };
  function draw() {
    syncTok();
    const asks = d && Array.isArray(d.asks) ? d.asks : [], fr = d && Array.isArray(d.friends) ? d.friends : [], b = $("bFriends");
    b.innerHTML = "Friends" + (asks.length ? `<em>${asks.length}</em>` : ""); b.setAttribute("aria-label", asks.length ? "Friends, " + many(asks.length, "new ask") : "Friends");
    $("frCode").textContent = d && d.code ? codeText(d.code) : "--- ---"; $("frCopy").disabled = !(d && d.code);
    $("frAskBox").hidden = !asks.length; put($("frAsks"), asks.map(f => row(f, btn("yes", f, "Yes", true) + btn("no", f, "No"))).join(""));
    put($("frList"), fr.length ? fr.map(f => row(f, btn("remove", f, sure === f.id ? "Sure?" : "Remove"))).join("") : `<li class="none">${d ? "No friends yet. Trade codes with someone you know!" : "Loading…"}</li>`);
    $("frSent").textContent = d && d.sent ? (d.sent === 1 ? "1 friend hasn't said yes yet." : d.sent + " friends haven't said yes yet.") : "";
    put($("fiList"), fr.length ? fr.map(f => { const s = sent[f.id]?.room === roomCode && performance.now() - sent[f.id].at < INV_CD; return row(f, btn("invite", f, s ? "Invited!" : "Invite", !s && f.on, s)); }).join("") : `<li class="none">${d ? "You have no friends on your list yet. Add them on the Friends page in the main menu." : "Loading…"}</li>`);
    const on2 = d ? Math.max(0, (d.online | 0) - 1) : 0; $("onNow").classList.toggle("none", !on2); $("onNow").hidden = !d || d.online == null; $("onNow").textContent = n0(on2) + " online";      // everybody else with the game open right now: the server counts you too, so take one off
    const dndBtn = $("frDnd"); if (dndBtn) { dndBtn.setAttribute("aria-pressed", dnd ? "true" : "false"); dndBtn.classList.toggle("on", dnd); dndBtn.textContent = dnd ? "Do Not Disturb: ON" : "Do Not Disturb: OFF"; }
    pop();
  }
  // the invite: deferred while actively racing/countdown, or muted via Do Not Disturb
  function pop() {
    const midRace = state === "race" && !me.finished || state === "countdown";
    const v = d && Array.isArray(d.invites) && !dnd && !midRace && !document.body.classList.contains("must-login") && !$("bCreate").disabled ? d.invites.find(v => !blocked.has(v.id) && !said.has(v.id + v.room) && /^[A-Z]{4}$/.test(v.room) && !(channel && !solo && roomCode === v.room)) : null, el = $("frPop"); el.classList.toggle("race", state === "race" || state === "countdown");
    if (!v) { el.hidden = true; el.dataset.id = ""; return; }
    if (el.dataset.id === v.id + v.room) return; el.dataset.id = v.id + v.room; el.dataset.f = v.id; el.dataset.room = v.room; $("frPopT").textContent = boardName(v.name) + " wants to race you!"; el.hidden = false; bell(784, 0.05, 0.4, 0.1);
  }
  async function answer(join, watch) {
    const el = $("frPop"), id = el.dataset.f, room = el.dataset.room;
    if (el.hidden || !id || !/^[A-Z]{4}$/.test(room || "")) return;
    said.add(id + room); if (said.size > 200) said.delete(said.values().next().value); el.hidden = true; el.dataset.id = ""; call("rc_fr_do", { p_id: id, p_do: "seen" }).catch(() => {});
    if (!join) return pop();
    initAudio(); openGarage.shut(); Story.shut(); Crates.close(); Prize3.stop(); if (state !== "menu" || channel) leaveAll(); for (const p of PANELS) show(p, false); show("menu", true); watch ? Watch.go(room, false) : goOnline(room, true);
  }
  async function press(b) {
    const k = b.dataset.do, id = b.dataset.id; if (k === "remove" && sure !== id) { sure = id; say("Press again to remove them."); draw(); setTimeout(() => { if (sure === id) { sure = ""; draw(); } }, 4000); return; }
    const rowBtns = b.closest("li") ? [...b.closest("li").querySelectorAll("button")] : [b];
    for (const x of rowBtns) x.disabled = true;
    say("");
    try {
      if (k === "invite") {
        if (!inRoom()) throw new Error(TXT.room);
        const now = performance.now();
        if (sent[id]?.room === roomCode && now - sent[id].at < INV_CD) { draw(); return; }
        sentLog = sentLog.filter(t => now - t < INV_WIN);
        if (sentLog.length >= INV_BURST) throw new Error("Slow down — wait a moment before sending more invites.");
        const room = roomCode; await call("rc_fr_invite", { p_id: id, p_room: room }); sent[id] = { room, at: now }; sentLog.push(now);
        const f = d && d.friends ? d.friends.find(f => f.id === id) : null; say(f && f.on ? "Invite sent! They have 3 minutes to join." : "Invite sent, but they are not online right now.", true); draw(); setTimeout(draw, INV_CD + 500); return;
      }
      await call("rc_fr_do", { p_id: id, p_do: k }); if (k === "remove" || k === "no") blocked.add(id); sure = ""; const f = d ? (d.asks || []).concat(d.friends || []).find(f => f.id === id) : null; say(k === "yes" ? "You and " + boardName(f && f.name) + " are friends now!" : "", true); await load(true);
    } catch (e) { say(e.message); for (const x of rowBtns) x.disabled = false; }
  }
  async function add() {
    if (performance.now() - addAt < 2000) return say("Wait a second before trying again.");
    const c = $("frIn").value.toUpperCase().replace(/[^A-Z]/g, ""); if (c.length !== 6) return say("Friend codes are 6 letters."); addAt = performance.now(); $("frAdd").disabled = true; say("Asking…", true);
    try { const r = await call("rc_fr_add", { p_code: c }); $("frIn").value = ""; say(r.ok === "friends" ? "You are friends now!" : "Sent! They have to say yes first.", true); await load(true); } catch (e) { say(e.message); }
    $("frAdd").disabled = false;
  }
  let fromLobby = false;
  function open() { initAudio(); sure = ""; say(""); draw(); show("friends", true); load(); }
  function invite() { fromLobby = up("lobby"); crew = members.length; say(""); draw(); show("lobby", false); show("frInvite", true); load(); }
  function back() { show("frInvite", false); if (fromLobby && inRoom() && state === "free") { show("lobby", true); updateLobby(); } fromLobby = false; }

  addPanel("friends", "Friends", `<h2>Friends</h2>
    <div class="frTop"><div><span class="lbl">Your friend code</span><div class="frMe"><b id="frCode">--- ---</b><button class="btn sm" id="frCopy" type="button" aria-label="Copy your friend code">Copy</button></div></div>
    <form id="frForm"><label class="lbl" for="frIn">Add a friend</label><div class="join"><input type="text" id="frIn" maxlength="8" placeholder="THEIR CODE" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="send"><button class="btn" id="frAdd" type="submit">Add</button></div></form></div>
    <p class="hint">Only give your code to people you know in real life.</p><p class="err" id="frErr" role="status"></p>
    <div id="frAskBox"><h3>Wants to be your friend</h3><ul class="frs" id="frAsks"></ul></div>
    <h3>Your friends</h3><ul class="frs" id="frList"></ul><p class="hint" id="frSent"></p>
    <div class="acts"><button class="btn" id="frDnd" type="button" aria-pressed="false">Do Not Disturb: OFF</button><button class="btn hot" id="frDone" type="button">Done</button></div>`);
  addPanel("frInvite", "Invite friends", `<h2>Invite friends</h2><p class="hint">Pick who you want in your room. They see it wherever they are in the game.</p><p class="err" id="fiErr" role="status"></p><ul class="frs" id="fiList"></ul><div class="acts"><button class="btn hot" id="fiBack" type="button">Back to the room</button></div>`);
  document.body.insertAdjacentHTML("beforeend", '<div id="frPop" role="alert" hidden><b id="frPopT"></b><div><button class="btn sm hot" id="frJoin" type="button">Yes, join</button><button class="btn sm" id="frWatch" type="button">Just watch</button><button class="btn sm" id="frNo" type="button">Not now</button></div></div>');
  $("bFriends").onclick = open; $("frDone").onclick = () => show("friends", false); $("bInvite").onclick = invite; $("fiBack").onclick = back; $("frJoin").onclick = () => answer(true); $("frWatch").onclick = () => answer(true, true); $("frNo").onclick = () => answer(false);
  $("frDnd").onclick = () => { dnd = !dnd; lsSet("rc_dnd", dnd ? "1" : "0"); say(dnd ? "Race invite popups muted." : "Race invite popups unmuted.", true); draw(); };
  addEventListener("keydown", e => { if (e.key !== "Escape") return; if (up("frInvite")) { e.stopImmediatePropagation(); back(); } else if (up("friends")) { e.stopImmediatePropagation(); show("friends", false); } }, true);
  $("frForm").onsubmit = e => { e.preventDefault(); if (!$("frAdd").disabled) add(); };
  for (const id of ["friends", "frInvite"]) $(id).addEventListener("click", e => { const b = e.target.closest("button[data-do]"); if (b && !b.disabled) press(b); });
  $("frCopy").onclick = async () => { if (!d) return; try { await navigator.clipboard.writeText(d.code); say("Copied! Send it to your friend.", true); } catch { say("Your code is " + codeText(d.code), true); } };
  // look for asks and invites every 10s when panel is open, 20s in background (cuts Supabase RPC load in half)
  setInterval(() => { if (document.visibilityState === "hidden") return;
    if (up("frInvite") && members.length > crew) back();      // somebody came in: show the room
    const gap = up("friends") || up("frInvite") ? 10000 : 20000;
    if (performance.now() - at > gap) load(); else pop(); }, 1500);
  draw(); setTimeout(load, 1500);
  return { open, load };
})();
