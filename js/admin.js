"use strict";
// Admin: the owner's locked control center. The button is behind OWNER in the garage. Also the owner's message on everybody's main menu (at the end).
// The database (rc_admin_*) wants the owner's account AND a key. The key comes from the admin password, lives only in this open page and stops 30 minutes after the last click.
// Every number is counted by the database. Nothing here is made up, and the owner's own account is left out of the counts.
const Admin = (() => {
  const TXT = { no: "Only the owner can open this.", short: "Use 8 letters or numbers, or more.", short6: "Use 6 letters or numbers, or more.", same: "Pick a different one: not your player name, and not the same as your other password.", made: "There is already an admin password. Type that one.", none: "Make a password first.", wrong: "Wrong admin password.", wait: "Too many wrong tries. Wait 10 minutes.", key: "It locked itself. Type your admin password again.", gone: "That player is not there anymore.", long: "That is too long." }, OOPS = "That didn't work. Try again in a minute.";
  const PAGES = [["home", "Overview"], ["members", "Members"], ["pay", "Payments"], ["stats", "Stats"], ["say", "Messages"], ["log", "History"], ["set", "Settings"]], TAGS = { "": "No label", friend: "Friend", vip: "VIP", watch: "Keep an eye on" };
  const SORTS = { seen: "Last here", new: "Newest", money: "Most game money", cents: "Spent the most", wins: "Most wins", name: "Name" };
  let mode = "", busy = false, turn = 0, key = "", page = "home", who = null, find = { q: "", sort: "seen", from: 0 }, from = 0, span = 30, home = null, last = 0, hid = 0, cache = null;
  const up = () => $("admin").classList.contains("show"), num = n => (+n || 0).toLocaleString("en-US"), usd = c => "$" + ((+c || 0)/100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const at = t => new Date(/^\d{4}-\d\d-\d\d$/.test(t) ? t + "T12:00" : t), day = t => { const d = at(t); return isNaN(d) ? "" : d.toLocaleDateString("en-US", { month: "short", day: "numeric" }); }, clock = t => { const d = at(t); return isNaN(d) ? "" : day(t) + ", " + d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }); };
  const ago = t => { const m = Math.max(0, (Date.now() - at(t))/6e4); return isNaN(m) ? "Never" : m < 3 ? "Just now" : m < 60 ? Math.floor(m) + " min ago" : m < 1440 ? Math.floor(m/60) + (m < 120 ? " hour ago" : " hours ago") : m < 2880 ? "Yesterday" : m < 43200 ? Math.floor(m/1440) + " days ago" : day(t); };
  const carName = id => esc(Career.exists(id) ? carById(id).name : id), n1 = (n, a, b = a + "s") => num(n) + " " + (+n === 1 ? a : b);
  async function call(fn, args = {}) {
    const r = await mvCall(fn, { p_token: Account.token, ...args }); if (!plainObj(r)) throw new Error(OOPS);
    if (r.err) { const e = new Error(TXT[r.err] || OOPS); e.key = r.err === "key"; throw e; } return r;
  }
  const ask = (fn, args) => { last = Date.now(); return call(fn, { p_key: key, ...args }); };

  // ---------- the lock ----------
  const say = (t, good) => { $("adErr").textContent = t || ""; $("adErr").classList.toggle("busy", !!good); };
  function step(m) {
    mode = m; const make = m === "make", app = m === "app"; $("admin").classList.toggle("full", app); $("adApp").hidden = !app; $("adLock").hidden = app; $("adForm").hidden = !make && m !== "in"; $("adBox2").hidden = !make; $("adPass").value = $("adPass2").value = ""; eye(false);
    $("adL").textContent = make ? "Make an admin password" : "Admin password"; $("adTip").textContent = make ? "At least 8 letters or numbers. Don't tell anyone, and write it down somewhere safe." : "Only you know this one."; $("adGo").textContent = make ? "Save password" : "Sign in";
    if (!$("adForm").hidden && !document.body.classList.contains("touch")) $("adPass").focus();
  }
  function eye(on) { for (const i of ["adPass", "adPass2"]) $(i).type = on ? "text" : "password"; $("adEye").textContent = on ? "Hide" : "Show"; $("adEye").setAttribute("aria-label", on ? "Hide password" : "Show password"); }
  async function go() {
    if (busy) return; const p = $("adPass").value, t = turn; if (!p) return say("Type the password.");
    if (mode === "make") { if (p.length < 8) return say(TXT.short); if (p !== $("adPass2").value) return say("The two passwords are not the same."); }
    busy = true; $("adGo").disabled = true; say("Checking…", true);
    try { if (mode === "make") await call("rc_admin_make", { p_pass: p }); const r = await call("rc_admin_in", { p_pass: p }); if (t !== turn || !up()) return; key = r.key; say(""); step("app"); open2("home"); }
    catch (e) { if (t !== turn) return; if (e.message === TXT.made) step("in"); else if (mode === "in") $("adPass").value = ""; say(e.message); } finally { busy = false; $("adGo").disabled = false; }
  }
  async function open() {
    const t = ++turn; wipe(); step(""); say("Loading…", true); show("admin", true);
    try { const r = await call("rc_admin_state"); if (t !== turn) return; say(""); step(r.made ? "in" : "make"); } catch (e) { if (t === turn) say(e.message); }
  }
  function wipe() { if (key) call("rc_admin_out", { p_key: key }).catch(() => {}); key = ""; home = cache = who = null; find = { q: "", sort: "seen", from: 0 }; from = 0; $("adMain").textContent = ""; }      // nothing stays on the page
  function shut() { turn++; wipe(); step(""); say(""); show("admin", false); }
  async function relock(t) { key = ""; wipe(); step("in"); say(t); }

  // ---------- pieces ----------
  const tile = (label, big, small = "") => `<div class="adT"><span>${label}</span><b>${big}</b><small>${small}</small></div>`, tiles = l => `<div class="adTiles">${l.join("")}</div>`;
  const sec = (title, html, more = "") => `<section class="adS"><div class="adH"><h3>${title}</h3>${more}</div>${html}</section>`, none = t => `<p class="adNo">${t}</p>`;
  const table = (head, rows, cls = "") => `<div class="adTab ${cls}"><table><thead><tr>${head.map(h => `<th${h[0] === ">" ? ' class="r"' : ""}>${h.replace(/^>/, "")}</th>`).join("")}</tr></thead><tbody>${rows.join("")}</tbody></table></div>`;
  const vs = (a, b, word) => a === b ? "Same as " + word : num(Math.abs(a - b)) + (a > b ? " more than " : " fewer than ") + word;
  const pager = (n, f) => n > 25 ? `<div class="adPg"><button class="btn" type="button" data-pg="${f - 25}" ${f ? "" : "disabled"}>Back</button><span>${num(f + 1)} to ${num(Math.min(n, f + 25))} of ${num(n)}</span><button class="btn" type="button" data-pg="${f + 25}" ${f + 25 < n ? "" : "disabled"}>Next</button></div>` : "";
  const tag = t => t && TAGS[t] ? `<i class="adTag ${t}">${TAGS[t]}</i>` : "";
  function bars(title, days, k, show2) {      // one bar for each day; point at one (or tab to it) to read it
    const l = days.slice(-span), top = Math.max(1, ...l.map(d => +d[k] || 0)), sum = l.reduce((a, d) => a + (+d[k] || 0), 0), end = l[l.length - 1], read = d => (d === end ? "Today" : day(d.d)) + ": " + show2(d[k]);
    return sec(title, `<p class="adRead" data-was="${read(end)}">${read(end)}</p><div class="adBars" role="group" aria-label="${title}, last ${span} days"><em>${show2(top)}</em>${l.map(d => `<button type="button" class="${d === end ? "now" : ""}" aria-label="${read(d)}" style="--h:${(+d[k] || 0)/top}"></button>`).join("")}</div><div class="adEnds"><span>${day(l[0].d)}</span><span>${sum ? "" : "Nothing yet"}</span><span>Today</span></div>`);
  }
  const ranks = (l, name, val) => { const top = Math.max(1, ...l.map(x => +x.n || 0)); return `<ul class="adRank">${l.map(x => `<li><span>${name(x)}</span><i style="--w:${(+x.n || 0)/top}"></i><b>${val(x)}</b></li>`).join("")}</ul>`; };
  const spans = () => `<div class="adSeg" role="group" aria-label="How many days">${[7, 30].map(n => `<button type="button" data-span="${n}" aria-pressed="${n === span}">${n} days</button>`).join("")}</div>`;
  const person = m => `<tr data-id="${+m.id}"><td><button type="button" class="adWho">${esc(m.name)}</button>${m.me ? '<i class="adTag">You</i>' : tag(m.tag)}</td><td data-l="Last here">${ago(m.seen)}</td><td class="r" data-l="Game money">${money(+m.money || 0)}</td><td class="r" data-l="Cars">${num(m.cars)}</td><td class="r" data-l="Wins">${num(m.wins)}</td><td class="r" data-l="Spent">${usd(m.cents)}</td></tr>`, PEOPLE = ["Player", "Last here", ">Game money", ">Cars", ">Wins", ">Real money spent"];
  const off = '<p class="adNote">Buying with real money is off. The shop says "Coming soon", so this stays at $0.00 until it is turned on.</p>';

  // ---------- pages ----------
  const draw = {
    async home() {
      const [h, m] = await Promise.all([ask("rc_admin_home"), ask("rc_admin_members", { p_q: "", p_sort: "seen", p_from: 0 })]); home = h;
      return tiles([tile("Played today", num(h.today), vs(h.today, h.yest, "yesterday")), tile("Players", num(h.players), n1(h.new7, "new one", "new ones") + " in 7 days"), tile("Races in 7 days", num(h.races7), n1(h.act7, "player") + " raced or looked around"), tile("Real money made", usd(h.cents.all), usd(h.cents.today) + " today")])
        + (h.cents.n ? "" : off) + bars("Players each day", h.days, "act", n => n1(n, "player")) + sec("Last here", table(PEOPLE, m.list.filter(x => !x.me).slice(0, 5).map(person), "ppl"), '<button type="button" class="lnk" data-go="members">See all members</button>') + '<p class="hint">You are not counted in these numbers. Counting races each day started on December 28, 2026.</p>';
    },
    async members() {
      const r = await ask("rc_admin_members", { p_q: find.q, p_sort: find.sort, p_from: find.from });
      return `<div class="adFind"><label>Find a player<input type="search" id="adQ" maxlength="16" autocomplete="off" spellcheck="false" value="${esc(find.q)}"></label><label>Sort by<select id="adSort">${Object.entries(SORTS).map(([k, v]) => `<option value="${k}" ${k === find.sort ? "selected" : ""}>${v}</option>`).join("")}</select></label></div>`
        + sec(find.q ? n1(r.n, "player") + " found" : n1(r.n, "member"), r.list.length ? table(PEOPLE, r.list.map(person), "ppl") + pager(r.n, find.from) : none(`No player has "${esc(find.q)}" in their name.`), find.q ? '<button type="button" class="lnk" data-clear="1">Show everyone</button>' : "");
    },
    async member() {
      const m = cache = await ask("rc_admin_member", { p_id: who }), lv = c => PARTS.reduce((a, p) => a + Math.max(0, Math.min(PART_MAX, +c.parts[p.id] || 0)), 0), full = PARTS.length*PART_MAX, spent = Math.max(0, m.earned - m.money);
      const list = m.cars.map(c => ({ ...c, lv: lv(c) })).sort((a, b) => (b.id === m.car) - (a.id === m.car) || b.lv - a.lv), keys = Object.keys(CRATES);
      return `<button type="button" class="lnk adBack" data-go="members">Back to members</button><div class="adName"><h3>${esc(m.name)}</h3>${m.me ? '<i class="adTag">You</i>' : tag(m.tag)}<p>Joined ${day(m.born)}. Last here: ${ago(m.seen).toLowerCase()}.</p>${m.me ? "" : '<button type="button" class="btn hot" data-gift="1">Give a gift</button>'}</div>`
        + tiles([tile("Real money spent", usd(m.cents), n1(m.sales.filter(s => !s.back).length, "purchase")), tile("Game money", money(m.money), money(spent) + " spent in the game"), tile("Cars", num(m.cars.length), "of " + Object.keys(SHOP).filter(Career.exists).length), tile("Wins", num(m.wins), "in " + n1(m.races, "race"))])
        + '<div class="adTwo"><div>' + sec("Their cars", list.length ? table(["Car", ">Upgrades"], list.map(c => `<tr><td>${carName(c.id)}${c.id === m.car ? '<i class="adTag">Driving</i>' : ""}</td><td class="r">${c.lv >= full ? "Maxed out" : Math.round(c.lv/full*100) + "%"}</td></tr>`), "tall") : none("No cars yet."))
        + "</div><div>" + sec("Your notes", `<form id="adNoteF"><label>Label<select id="adTagS">${Object.entries(TAGS).map(([k, v]) => `<option value="${k}" ${k === m.tag ? "selected" : ""}>${v}</option>`).join("")}</select></label><label>Note (only you see it)<textarea id="adNoteT" maxlength="500" rows="3">${esc(m.note)}</textarea></label><button class="btn" type="submit">Save note</button><p class="adSay" role="status"></p></form>`)
        + sec("What they bought", m.sales.length ? table(["Item", "Day", ">Price"], m.sales.map(s => `<tr><td>${esc(s.item)}</td><td>${day(s.at)}</td><td class="r">${usd(s.cents)}${s.back ? '<i class="adTag watch">Refunded</i>' : ""}</td></tr>`)) : none("Nothing with real money."))
        + sec("Gifts from you", m.gifts.length ? table(["Gift", "Day", ""], m.gifts.map(g => `<tr><td>${g.car ? carName(g.car) : money(+g.money || 0)}</td><td>${day(g.at)}</td><td class="r">${g.got ? "Got it" : "Waiting"}</td></tr>`), "tall") : none("None yet."))
        + sec("Crates", table(["Crate", ">Opened", ">Keys left"], keys.map(k => `<tr><td>${CRATES[k].name}</td><td class="r">${num(m.opened[k])}</td><td class="r">${num(m.keys[k])}</td></tr>`)))
        + sec("More", `<dl class="adDl"><div><dt>Jumps</dt><dd>${num(m.jumps)}</dd></div><div><dt>Story races done</dt><dd>${num(m.done)}</dd></div><div><dt>Friends</dt><dd>${num(m.friends)}</dd></div><div><dt>Logged in on</dt><dd>${n1(m.devices, "device")}</dd></div><div><dt>Days played</dt><dd>${num(m.days)}</dd></div></dl>`) + "</div></div>";
    },
    async pay() {
      const [h, s] = await Promise.all([ask("rc_admin_home"), ask("rc_admin_sales", { p_from: from })]), c = h.cents; home = h;
      return tiles([tile("Today", usd(c.today)), tile("Last 7 days", usd(c.d7)), tile("Last 30 days", usd(c.d30)), tile("All time", usd(c.all), n1(c.n, "sale") + (s.refunds > 0 ? ", " + usd(s.refunds) + " refunded" : ""))])
        + (s.n ? "" : off) + bars("Money each day", h.days, "cents", usd) + (s.n ? '<div class="adTwo"><div>' + sec("What sold", table(["Item", ">Sold", ">Money"], s.items.map(x => `<tr><td>${esc(x.item)}</td><td class="r">${num(x.n)}</td><td class="r">${usd(x.cents)}</td></tr>`))) + "</div><div>" + sec("Who bought the most", table(["Player", ">Bought", ">Money"], s.who.map(x => `<tr data-id="${+x.id}"><td><button type="button" class="adWho">${esc(x.name)}</button></td><td class="r">${num(x.n)}</td><td class="r">${usd(x.cents)}</td></tr>`))) + "</div></div>"
          + sec("Every sale", table(["Item", "Player", "When", ">Price"], s.list.map(x => `<tr><td>${esc(x.item)}</td><td>${esc(x.name)}</td><td>${clock(x.at)}</td><td class="r">${usd(x.cents)}${x.back ? '<i class="adTag watch">Refunded</i>' : ""}</td></tr>`)) + pager(s.n, from)) : "");
    },
    async stats() {
      const h = home = await ask("rc_admin_home"), b = h.back, cr = Object.keys(CRATES).map(k => ({ k, n: +h.crates[k] || 0 })), laps = Object.fromEntries(h.laps.map(l => [l.track, l]));
      return spans() + tiles([tile("Players in 7 days", num(h.act7), vs(h.act7, h.actp, "the week before")), tile("Players in 30 days", num(h.act30)), tile("New in 7 days", num(h.new7), vs(h.new7, h.newp, "the week before")), tile("Came back the next day", b.of ? num(b.n) + " of " + num(b.of) : "0", "new players")])
        + '<div class="adTwo"><div>' + bars("Players each day", h.days, "act", n => n1(n, "player")) + bars("New players each day", h.days, "new", n => n1(n, "new player")) + "</div><div>" + bars("Races each day", h.days, "races", n => n1(n, "race"))
        + sec("All together", `<dl class="adDl"><div><dt>Races</dt><dd>${num(h.total.races)}</dd></div><div><dt>Wins</dt><dd>${num(h.total.wins)}</dd></div><div><dt>Jumps</dt><dd>${num(h.total.jumps)}</dd></div><div><dt>Game money players have</dt><dd>${money(+h.total.money || 0)}</dd></div></dl>`) + "</div></div>"
        + '<div class="adTwo"><div>' + sec("Cars players have", h.cars.length ? ranks(h.cars.slice(0, 12), x => carName(x.id), x => num(x.n)) : none("No cars yet.")) + "</div><div>" + sec("Crates opened", ranks(cr, x => CRATES[x.k].name, x => num(x.n))) + sec("Fastest laps", h.laps.length ? table(["Track", "Player", ">Lap"], TRACKS.filter(t => laps[t.id]).map(t => `<tr><td>${esc(t.name)}</td><td>${esc(laps[t.id].name)}</td><td class="r">${fmt(laps[t.id].ms/1000)}</td></tr>`)) : none("No laps yet.")) + "</div></div>"
        + '<p class="hint">You are not counted in these numbers, only in the fastest laps. Counting races each day started on December 28, 2026.</p>';
    },
    async say() {
      const r = await ask("rc_admin_said"), on = r.list.find(x => x.live);
      return sec("On the main menu now", on ? `<div class="adNow"><p>${esc(on.body)}</p><small>Until ${clock(on.until)}</small><button class="btn" type="button" id="adUnsay">Take it down</button></div>` : none("No message right now."))
        + sec(on ? "Put up a different one" : "Write a message", `<form id="adSayF"><label>Every player sees this on the main menu<textarea id="adSayT" maxlength="160" rows="3"></textarea></label><label>How long?<select id="adSayD"><option value="1">1 day</option><option value="3">3 days</option><option value="7">1 week</option><option value="30">1 month</option></select></label><button class="btn hot" type="submit">Put it up</button><p class="adSay" role="status"></p></form>`)
        + (r.list.some(x => !x.live) ? sec("Before", table(["Message", "Put up"], r.list.filter(x => !x.live).map(x => `<tr><td>${esc(x.body)}</td><td>${day(x.at)}</td></tr>`))) : "");
    },
    async log() {
      const r = await ask("rc_admin_logs", { p_from: from }), T = { in: () => "You signed in to Admin", wrong: () => "Somebody typed a wrong admin password", note: d => "You changed the notes about " + d, say: d => "You put up a message: " + d, unsay: () => "You took the message down", pass: () => "You changed the admin password", game: () => "You changed your game password" };
      return sec("What was done here", r.list.length ? table(["What", "When"], r.list.map(x => `<tr class="${x.what === "wrong" ? "bad" : ""}"><td>${x.what === "gift" ? "You gave " + esc(x.detail) + " " + (x.car ? "the " + carName(x.car) : money(+x.money || 0)) : esc((T[x.what] || (d => d))(x.detail)) + (x.what === "wrong" && x.detail ? ". " + esc(x.detail) : "")}</td><td>${clock(x.at)}</td></tr>`)) + pager(r.n, from) : none("Nothing yet.")) + '<p class="hint">If you see a wrong password and it was not you, change your admin password in Settings.</p>';
    },
    async set() {
      const box = (id, l) => `<label>${l}<input type="password" id="${id}" maxlength="64" autocomplete="new-password" autocapitalize="none" spellcheck="false"></label>`;
      return `<div class="adTwo"><div>${sec("Change your admin password", `<form id="adPwF">${box("adP1", "Admin password now")}${box("adP2", "New admin password")}${box("adP3", "New one again")}<button class="btn hot" type="submit">Change it</button><p class="adSay" role="status"></p></form>`)}</div><div>${sec("Change your game password", `<p class="hint">Forgot the password for ${esc(Account.name || "your account")}? Make a new one here. You stay logged in.</p><form id="adGmF">${box("adG1", "Admin password")}${box("adG2", "New game password")}${box("adG3", "New one again")}<button class="btn hot" type="submit">Change it</button><p class="adSay" role="status"></p></form>`)}</div></div>`
        + sec("How it stays safe", '<ul class="adUl"><li>It only opens on your account, and only with your admin password.</li><li>It locks when you close it, or when nobody touches it for 15 minutes.</li><li>5 wrong passwords lock it for 10 minutes.</li></ul>');
    }
  };
  async function open2(p, id) {
    const t = ++turn, moved = p !== page || id !== undefined; if (moved) { from = 0; } page = p; if (id !== undefined) who = id; const nav = p === "member" ? "members" : p;
    for (const b of $("adNav").children) b.setAttribute("aria-current", b.dataset.go === nav ? "page" : "false"); $("adTitle").textContent = p === "member" ? "Member" : PAGES.find(x => x[0] === p)[1];
    const box = $("adMain"); if (moved || !box.children.length) { box.innerHTML = '<div class="adWait" role="status" aria-label="Loading"><i></i><i></i><i></i><i></i><i></i></div>'; $("admin").querySelector(".sheet").scrollTop = 0; } else box.classList.add("dim");
    try { const h = await draw[p](); if (t !== turn) return; const q = document.activeElement && document.activeElement.id === "adQ" ? $("adQ").selectionStart : null; box.innerHTML = h; if (q !== null) { $("adQ").focus(); $("adQ").setSelectionRange(q, q); } }
    catch (e) { if (t !== turn) return; if (e.key) return relock(e.message); box.innerHTML = `<p class="err">${esc(e.message)}</p><button type="button" class="btn" data-go="${p === "member" ? "members" : p}">Try again</button>`; }
    finally { if (t === turn) box.classList.remove("dim"); }
  }
  async function send(form, fn, args, ok, then) {      // a small form: says what happened under its button
    const b = form.querySelector("[type=submit]"), s = form.querySelector(".adSay"), t = turn; b.disabled = true; s.className = "adSay"; s.textContent = "Saving…";
    try { await ask(fn, args); if (t !== turn) return; s.textContent = ok; s.classList.add("good"); if (then) then(); } catch (e) { if (t !== turn) return; if (e.key) return relock(e.message); s.textContent = e.message; s.classList.add("bad"); } finally { b.disabled = false; }
  }
  const stop = (form, t) => { const s = form.querySelector(".adSay"); s.className = "adSay bad"; s.textContent = t; };

  addPanel("admin", "Admin", `<div id="adLock"><h2>Admin</h2>
    <form id="adForm" autocomplete="off" hidden><label><span id="adL"></span><div class="acPw"><input type="password" id="adPass" maxlength="64" autocomplete="new-password" autocapitalize="none" autocorrect="off" spellcheck="false"><button type="button" id="adEye">Show</button></div></label>
      <label id="adBox2" hidden><span>Type it again</span><input type="password" id="adPass2" maxlength="64" autocomplete="new-password" autocapitalize="none" autocorrect="off" spellcheck="false"></label><p class="hint" id="adTip"></p><button class="btn hot" id="adGo" type="submit"></button></form>
    <p class="err" id="adErr" role="status"></p><div class="acts"><button class="btn" id="adX" type="button">Close</button></div></div>
    <div id="adApp" hidden><aside><h2>Admin</h2><nav id="adNav" aria-label="Admin pages">${PAGES.map(([k, v]) => `<button type="button" data-go="${k}">${v}</button>`).join("")}</nav><button class="btn" id="adOut" type="button">Lock and close</button></aside><div class="adBody"><div class="adTop"><h2 id="adTitle"></h2><button class="lnk" id="adAgain" type="button">Refresh</button></div><div id="adMain"></div></div></div>`);
  $("adForm").onsubmit = e => { e.preventDefault(); go(); }; $("adEye").onclick = () => eye($("adPass").type === "password"); $("adX").onclick = $("adOut").onclick = shut; $("adAgain").onclick = () => open2(page);
  const M = $("adMain"); let wait = 0;
  $("adApp").addEventListener("click", e => {
    const b = e.target.closest("button"), row = e.target.closest("tr[data-id]"); if (row) return open2("member", +row.dataset.id); if (!b) return; const d = b.dataset;
    if (d.go) open2(d.go, d.go === page ? undefined : null); else if (d.pg) { if (page === "members") find.from = +d.pg; else from = +d.pg; open2(page); } else if (d.span) { span = +d.span; open2(page); } else if (d.clear) { find = { ...find, q: "", from: 0 }; open2(page); }
    else if (d.gift && cache) { const id = cache.id; Present.open(id, () => { if (page === "member" && who === id && key) open2("member"); }); } else if (b.id === "adUnsay") { b.disabled = true; ask("rc_admin_say", { p_body: "", p_days: 1 }).then(() => open2("say"), x => x.key ? relock(x.message) : (b.disabled = false, b.textContent = "Try again")); }
  });
  M.addEventListener("input", e => { if (e.target.id === "adQ") { clearTimeout(wait); wait = setTimeout(() => { if (page !== "members" || !key) return; find.q = $("adQ").value.trim(); find.from = 0; open2("members"); }, 350); } });
  M.addEventListener("change", e => { if (e.target.id === "adSort") { find.sort = e.target.value; find.from = 0; open2("members"); } });
  M.addEventListener("submit", e => {
    e.preventDefault(); const f = e.target, v = i => $(i).value, clear = () => f.querySelectorAll("input").forEach(i => { i.value = ""; });
    if (f.id === "adNoteF") send(f, "rc_admin_note", { p_id: who, p_tag: v("adTagS"), p_note: v("adNoteT") }, "Saved.");
    else if (f.id === "adSayF") { const b = v("adSayT").trim(); if (!b) return stop(f, "Write something first."); send(f, "rc_admin_say", { p_body: b, p_days: +v("adSayD") }, "It is up!", () => open2("say")); }
    else if (f.id === "adPwF") { if (v("adP2").length < 8) return stop(f, TXT.short); if (v("adP2") !== v("adP3")) return stop(f, "The two new passwords are not the same."); send(f, "rc_admin_pass", { p_old: v("adP1"), p_new: v("adP2") }, "Changed. Write the new one down.", clear); }
    else if (f.id === "adGmF") { if (v("adG2").length < 6) return stop(f, TXT.short6); if (v("adG2") !== v("adG3")) return stop(f, "The two new passwords are not the same."); send(f, "rc_admin_game", { p_pass: v("adG1"), p_new: v("adG2") }, "Changed. Write the new one down.", clear); }
  });
  const read = e => { const b = e.target.closest && e.target.closest(".adBars button"), all = M.querySelectorAll(".adRead"); for (const r of all) r.textContent = r.dataset.was; if (b && e.type !== "pointerleave") b.closest(".adS").querySelector(".adRead").textContent = b.getAttribute("aria-label"); };
  for (const k of ["pointerover", "pointerleave", "focusin"]) M.addEventListener(k, read);
  addEventListener("keydown", e => { if (!up()) return; last = Date.now(); if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); if (mode === "app" && page === "member") open2("members", null); else shut(); } }, true);
  $("admin").addEventListener("pointerdown", () => { last = Date.now(); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) hid = Date.now(); else if (key && Date.now() - hid > 5*6e4) relock(TXT.key); });
  setInterval(() => { if (key && Date.now() - last > 15*6e4) relock(TXT.key); }, 2e4);

  // ---------- the owner's message on the main menu, for every player ----------
  document.body.insertAdjacentHTML("beforeend", '<div id="news" role="status" hidden><p></p><button type="button" aria-label="Close message">OK</button></div>');
  let news = null, looked = -1e9; const N = $("news");
  const place = () => { N.hidden = !(news && lsGet("rc_news") !== String(news.id) && state === "menu" && $("menu").classList.contains("show") && !Career.ev && !document.body.classList.contains("must-login") && !PANELS.some(p => $(p).classList.contains("show"))); };
  async function look() { looked = performance.now(); try { const r = await mvCall("rc_news", {}); news = plainObj(r) && r.id && typeof r.body === "string" ? { id: +r.id, body: r.body.slice(0, 160) } : null; if (news) N.firstChild.textContent = news.body; } catch {} place(); }
  N.lastChild.onclick = () => { if (news) lsSet("rc_news", String(news.id)); place(); };
  setInterval(() => { place(); if (state === "menu" && !document.hidden && navigator.onLine !== false && performance.now() - looked > 3e5) look(); }, 1000);
  return { open, get on() { return up(); } };
})();
