"use strict";
// Presents from the owner: game money or a car for one player. The button is behind OWNER in the garage; the database (rc_gift_*) only lets the owner's account send them.
// The player gets it on the main menu. Career.s.story.og = the number of the last present that is in this save, so nobody gets one twice.
const Present = (() => {
  const TXT = { no: "Only the owner can do this.", gone: "That player is not there anymore.", what: "Pick $1 to $100,000,000.", has: "They already have that car, or it is on its way.", full: "They have 20 presents waiting. Let them open those first." }, MAX = 1e8;
  let who = [], kind = "money", sure = "", busy = false, at = 0, asking = false, want = "", then = null;
  const up = id => $(id).classList.contains("show");
  async function call(fn, args = {}) { const r = await mvCall(fn, { p_token: Account.token, ...args }); if (!plainObj(r)) throw new Error("That didn't work. Try again in a minute."); if (r.err) throw new Error(TXT[r.err] || "That didn't work. Try again in a minute."); return r; }

  // ---------- the owner gives ----------
  const say = (t, good) => { $("prErr").textContent = t || ""; $("prErr").classList.toggle("busy", !!good); if (t) $("prErr").scrollIntoView({ block: "center" }); };
  const to = () => who.find(w => String(w.id) === $("prWho").value), amount = () => { const n = +$("prMoney").value.replace(/[$,\s]/g, ""); return Number.isInteger(n) && n >= 1 && n <= MAX ? n : 0; };
  const what = () => kind === "money" ? amount() ? money(amount()) : "" : $("prCar").value ? "the " + carById($("prCar").value).name : "";
  function draw() {
    const w = to(); $("prM").setAttribute("aria-pressed", kind === "money"); $("prC").setAttribute("aria-pressed", kind === "car"); $("prMoneyBox").hidden = kind !== "money"; $("prCarBox").hidden = kind !== "car";
    const t = w && what(), k = w ? w.id + "|" + t : ""; if (sure && sure !== k) sure = ""; $("prGo").disabled = busy || !t; if (up("present")) openGarage.gift(kind === "car" && $("prCar").value || null); $("prGo").textContent = !t ? "Give it" : sure ? "Yes, give it!" : "Give " + t;
  }
  function sent() {      // everything you gave this player, newest first
    const w = to(), l = w && w.sent || [], n = l.filter(g => g.car).length, sum = [+(w && w.cash) > 0 ? money(+w.cash) : "", n ? n + (n === 1 ? " car" : " cars") : ""].filter(Boolean).join(" and "), day = t => { const d = new Date(t); return isNaN(d) ? "" : d.toLocaleDateString("en-US", { month: "short", day: "numeric" }); };
    $("prSent").hidden = !w; if (!w) return; $("prSentT").textContent = "You gave " + w.name; $("prSentN").textContent = l.length ? sum : "Nothing yet";
    $("prSentL").innerHTML = l.map(g => `<li><b>${g.car ? esc(Career.exists(g.car) ? carById(g.car).name : g.car) : money(+g.money || 0)}</b><small>${day(g.at)}</small><span class="${g.got ? "got" : ""}">${g.got ? icon("check") + "Got it" : "Waiting"}</span></li>`).join("");
  }
  function cars() {      // every car they don't have, crate cars at the end
    const w = to(), had = $("prCar").value, no = w ? [...w.cars, ...w.coming] : [], l = Object.keys(SHOP).filter(id => Career.exists(id) && !no.includes(id)).sort((a, b) => !!SHOP[a].crate - !!SHOP[b].crate || SHOP[a].price - SHOP[b].price);
    $("prCar").innerHTML = l.length ? l.map(id => `<option value="${id}">${esc(carById(id).name)} (${SHOP[id].crate ? "crate car" : money(SHOP[id].price)})</option>`).join("") : '<option value="">They have every car</option>'; if (l.includes(had)) $("prCar").value = had;
  }
  async function load() {
    busy = true; draw(); try { const had = want || $("prWho").value; want = ""; const res = await call("rc_gift_who"); who = Array.isArray(res.who) ? res.who : []; $("prWho").innerHTML = who.length ? who.map(w => `<option value="${+w.id}">${esc(w.name)}${w.driver && w.driver.toLowerCase() !== w.name.toLowerCase() ? " (driver " + esc(w.driver) + ")" : ""}</option>`).join("") : '<option value="">No other players yet</option>'; if (who.some(w => String(w.id) === had)) $("prWho").value = had; } catch (e) { say(e.message); }
    busy = false; cars(); sent(); draw();
  }
  function shut() { show("present", false); openGarage.gift(null); const f = then; then = null; if (f) f(); }
  function open(id, after) { want = id ? String(id) : ""; then = after || null; sure = ""; say(""); show("present", true); load(); }
  async function give() {
    const w = to(), t = what(); if (busy || !w || !t) return; const k = w.id + "|" + t; if (sure !== k) { sure = k; say("Give " + t + " to " + w.name + "? You can't take it back."); draw(); return; }
    busy = true; draw(); say("Sending…", true);
    try { await call("rc_gift_send", { p_to: w.id, p_money: kind === "money" ? amount() : null, p_car: kind === "car" ? $("prCar").value : null }); sure = ""; await load(); say("Sent! " + w.name + " gets " + t + " on the main menu.", true); }
    catch (e) { say(e.message); } busy = false; sure = ""; draw();
  }

  // ---------- the player gets ----------
  const free = () => state === "menu" && up("menu") && !Career.ev && !document.hidden && !document.body.classList.contains("must-login") && !PANELS.some(up);
  async function check() {
    if (asking || !Account.token || navigator.onLine === false || !free()) return; asking = true; at = performance.now(); const key = Account.token;
    try {
      const l = (await call("rc_gift_list", { p_v: 3 })).gifts, last = () => Math.max(0, Math.round(+Career.s.story.og) || 0); if (key !== Account.token || !Array.isArray(l) || !l.length || !free()) return;
      if (!Account.same) { Account.sync(); at -= 55000; return; }      // only into a save that is the account's own, and safely sent up
      if (l.some(g => g.id <= last())) await call("rc_gift_done", { p_upto: last() });
      if (key !== Account.token || !free() || !Account.same) return;
      const got = []; let cash = 0;
      for (const g of l) {
        if (g.id <= last()) continue; if (g.car && !Career.exists(g.car)) break;      // a car this version doesn't know yet: next time
        Career.s.story.og = g.id; if (g.car) { if (Career.giveCar(g.car)) got.push(carById(g.car).name); else if (SHOP[g.car]) cash += SHOP[g.car].price || 0; } else cash += Math.max(0, Math.min(MAX, Math.round(+g.money) || 0));
      }
      cash = Math.min(cash, 999999999 - Career.s.money); if (cash > 0) { Career.earn(cash); got.unshift(money(cash)); } if (!got.length) return Career.save();
      $("pgWhat").textContent = got.join(" + "); show("presentGot", true); [523.3, 659.3, 784, 1046.5].forEach((f, k) => bell(f, 0.1 + k*0.1, 0.5, 0.1)); setTimeout(Account.sync, 250); at -= 50000;
    } catch (e) { console.warn("present", e.message); } finally { asking = false; }
  }

  addPanel("present", "Give a gift", `<h2>Give a gift</h2><label>Who gets it?<select id="prWho"></select></label>
    <div class="acTabs"><button type="button" id="prM">Money</button><button type="button" id="prC">A car</button></div>
    <div id="prMoneyBox"><div class="prAmt">${[1e4, 1e5, 1e6, 1e7, 5e7, 1e8].map(n => `<button type="button" data-n="${n}">${money(n)}</button>`).join("")}</div><label>Or type how much<input type="text" id="prMoney" inputmode="numeric" maxlength="12" autocomplete="off" value="1,000"></label></div>
    <label id="prCarBox" hidden>Which car?<select id="prCar"></select></label>
    <section id="prSent" hidden><h3 id="prSentT"></h3><p id="prSentN"></p><ul id="prSentL"></ul></section>
    <p class="err" id="prErr" role="status"></p><div class="acts"><button class="btn hot" id="prGo" type="button">Give it</button><button class="btn" id="prX" type="button">Done</button></div>`);
  addPanel("presentGot", "You got a gift", `<h2>You got a gift!</h2><p class="hint">From the owner of RC Rush</p><p id="pgWhat"></p><div class="acts"><button class="btn hot" id="pgOk" type="button">Thanks!</button></div>`);
  $("prM").onclick = () => { kind = "money"; say(""); draw(); }; $("prC").onclick = () => { kind = "car"; say(""); draw(); }; $("prWho").onchange = () => { say(""); cars(); sent(); draw(); }; $("prCar").onchange = $("prMoney").oninput = () => { say(""); draw(); };
  $("prMoneyBox").querySelector(".prAmt").onclick = e => { const n = +e.target.dataset.n; if (n) { $("prMoney").value = n.toLocaleString("en-US"); say(""); draw(); } }; $("prGo").onclick = give; $("prX").onclick = shut; $("pgOk").onclick = () => show("presentGot", false);
  addEventListener("keydown", e => { if (!up("present")) return; if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); shut(); } }, true);
  setInterval(() => { if (performance.now() - at > 60000) check(); }, 3000); at = performance.now() - 56000;
  return { open, check };
})();
