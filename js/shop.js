"use strict";
// The Shop on the main menu: buy a crate key with money from races (game money only, never real money).
// Prices are KEY_PRICE in js/career.js. They stay above what a crate pays back on average, so buying keys can never make free money.
const Shop = (() => {
  const IDS = Object.keys(KEY_PRICE), n0 = n => n.toLocaleString("en-US");
  const card = k => `<section class="sp ${k}" data-k="${k}"><img src="assets/ui/key-${k}.webp" alt="" width="144" height="120"><div class="sp-t"><h3>${CRATES[k].key}</h3><p></p></div><button type="button" class="btn" data-b="${k}"></button><button type="button" class="btn hot sp-open" data-o="${k}" hidden></button></section>`;
  // Bundles: only shown for now. They can't be bought until payments are set up and the owner's parent has said yes. Money from a bundle or a pack must never buy crate keys: crates are luck, and nobody should pay real money for luck.
  const BUNDLES = [
    { car: "fang", name: "Nitro Fang Bundle", usd: "$4.99", cash: 10000, has: ["Purple Blade wheels", "Purple Venom paint"] },
    { car: "turbo", name: "Drift Bundle", usd: "$2.99", has: ["Gold wheels and a big wing", "Carbon finish, lightning stripes"] },
    { car: "night", name: "Street Bundle", usd: "$2.99", has: ["Night Glow wheels", "Color Shift paint"] },
    { car: "baja", name: "Dirt Bundle", usd: "$2.99", has: ["Red Line wheels", "Black Gold paint"] },
    { car: "muscle", name: "Muscle Bundle", usd: "$2.99", has: ["Molten wheels", "Lava Core paint"] },
    { car: "volt", name: "Electric Bundle", usd: "$2.99", has: ["Blue Ice wheels and a sport wing", "Metallic finish, lightning stripes"] },
    { car: "monster", name: "Monster Bundle", usd: "$2.99", has: ["Purple Blade wheels", "Metallic finish, lightning stripes"] },
    { car: "bigrig", name: "Big Rig Bundle", usd: "$2.99", has: ["Gold wheels", "Black Gold paint"] },
    { car: "gghost", name: "Rally Bundle", usd: "$4.99", cash: 10000, has: ["Gold wheels", "Metallic finish"] },
    { car: "dhop", name: "Beach Bundle", usd: "$2.99", has: ["Blue Ice wheels", "Metallic finish"] },
    { car: "ratrod", name: "Hot Rod Bundle", usd: "$2.99", has: ["Molten wheels", "Black Gold paint"] },
    { car: "hyper", name: "Supercar Bundle", usd: "$2.99", has: ["Night Glow wheels", "Purple Venom paint"] }];
  const pack = q => `<section class="bd ${q.car}"><img src="assets/ui/bundle-${q.car}.webp" alt="" width="560" height="340" loading="lazy"><h3>${q.name}</h3><ul>${[carById(q.car).name + (/^(monster|bigrig|ratrod)$/.test(q.car) ? "" : " car"), ...q.has].map(x => `<li>${x}</li>`).join("")}<li>+ ${money(q.cash || 5000)} game money</li></ul><p><b>${q.usd}</b> real money<br>Coming soon</p></section>`;
  const CASH = [["s", 15000, "$1.99"], ["m", 25000, "$2.99"], ["l", 50000, "$4.99"], ["l2", 100000, "$6.99"], ["l3", 200000, "$8.99"], ["l4", 300000, "$11.99"], ["l5", 500000, "$14.99"], ["l6", 1000000, "$24.99"]], stack = ([q, n, usd]) => `<section class="bd mny${n >= 1e6 ? " top" : ""}"><img src="assets/ui/cash-${q}.webp" alt="" width="400" height="213" loading="lazy"><h3>${money(n)}</h3><ul><li>Game money</li></ul><p><b>${usd}</b> real money<br>Coming soon</p></section>`;
  const UPS = `<section class="bd ups"><svg viewBox="0 0 120 64" aria-hidden="true">${[0, 1, 2, 3, 4].map(i => `<path d="M${4 + i*23} ${52 - i*7}v-12l10-9 10 9v12l-10-9z" fill="currentColor" opacity="${0.4 + i*0.15}"/>`).join("")}</svg><div><h3>Upgrade Pack</h3><ul><li>5 part upgrades</li><li id="spUp"></li></ul></div><label class="sp-pick"><span>Pick your car</span><select id="spCar"></select></label><p><b>$2.99</b> real money<br>Coming soon</p></section>`;
  const NAME = `<section class="bd ups nm"><svg viewBox="0 0 120 64" aria-hidden="true"><path d="M8 14h104v40H8z" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="17" cy="23" r="2.5" fill="currentColor"/><circle cx="103" cy="23" r="2.5" fill="currentColor"/><path d="M28 34h44M28 43h28" stroke="currentColor" stroke-width="5" opacity=".55"/><path d="M74 46l3-9 17-17 6 6-17 17z" fill="currentColor"/></svg><div><h3>Name Change</h3><ul><li>Pick a new username to log in with</li><li>You keep your cars, money and wins</li><li id="spNm"></li></ul></div><p><b>$1.99</b> real money<br>Coming soon</p></section>`;
  document.body.insertAdjacentHTML("beforeend", `<div class="overlay panel" id="shop" role="dialog" aria-label="Shop"><div class="sheet"><div class="sp-top"><h2>Shop</h2><strong class="sp-cash" id="spCash"></strong></div><p class="hint" id="spSay" aria-live="polite"></p>
    <div class="sp-row">${IDS.map(card).join("")}</div>
    <h3 class="bd-h">Bundles</h3><div class="bd-row">${BUNDLES.map(pack).join("")}${UPS}</div>
    <h3 class="bd-h">Money</h3><p class="hint bd-n">Money from packs and bundles is for cars, parts and looks. It can't buy crate keys.</p><div class="bd-row mn-row">${CASH.map(stack).join("")}</div>
    <h3 class="bd-h">Your name</h3><div class="bd-row">${NAME}</div>
    <div class="acts"><button type="button" class="btn hot" id="spGo">Open crates</button><button type="button" class="btn quiet" id="spBack">${icon("back")}Back</button></div></div></div>`);
  PANELS.push("shop"); const el = $("shop"), btn = $("bShop"); let hold = 0;
  const say = t => { $("spSay").textContent = t; };
  // the Upgrade Pack: pick one of your cars and see what five upgrades would do for it
  function drawUps() {
    const box = $("spCar"), mine = Object.keys(Career.s.cars).filter(Career.exists), key = mine.join(); if (box.dataset.k !== key) { const was = box.value; box.dataset.k = key; box.replaceChildren(...mine.map(id => new Option(carById(id).name, id))); box.value = mine.includes(was) ? was : Career.s.car; }
    const id = box.value, ups = Career.nextUps(5, id), parts = {}; for (const u of ups) parts[u] = (parts[u] ?? Career.s.cars[id].parts[u]) + 1;
    const now = Career.stats(id).rating, then = Career.stats(id, { parts }).rating; $("spUp").textContent = ups.length < 5 ? (PARTS.some(p => Career.s.cars[id].parts[p.id] < PART_MAX) ? "Not enough upgrades are open for this car yet. Keep going in the story." : "This car is already maxed out!") : "Rating " + now + " now, about " + then + " after";
  }
  function draw() {
    drawUps(); $("spNm").textContent = typeof Account !== "undefined" && Account.name ? "Your username now: " + Account.name : "";
    $("spCash").textContent = money(Career.s.money);
    for (const c of el.querySelectorAll(".sp")) { const k = c.dataset.k, n = Career.crateKeys(k), left = KEY_PRICE[k] - Career.s.money, b = c.querySelector("button"); c.querySelector("p").textContent = left > 0 ? "You need " + money(left) + " more" : n ? "You have " + n0(n) : "Opens the " + CRATES[k].name; const o = c.querySelector(".sp-open"); o.hidden = !n; o.textContent = "Open it"; o.setAttribute("aria-label", "Open the " + CRATES[k].name); b.textContent = money(KEY_PRICE[k]); b.setAttribute("aria-label", "Buy a " + CRATES[k].key + " for " + money(KEY_PRICE[k])); b.setAttribute("aria-disabled", left > 0); }
  }
  function buy(k) {
    if (performance.now() < hold) return; hold = performance.now() + 350;      // a double click buys one key, not two
    if (!Career.buyKey(k)) { say("You need " + money(KEY_PRICE[k] - Career.s.money) + " more for that key. Win races to earn money."); return; }
    clack(0.8, 0); bell(784, 0.06, 0.5, 0.1); bell(1046.5, 0.15, 0.6, 0.1); draw(); const n = Career.crateKeys(k); say("You bought a " + CRATES[k].key + "! Now you have " + n0(n) + ".");
  }
  function open() { initAudio(); hold = 0; $("spCar").dataset.k = ""; $("spCar").replaceChildren(); say("Buy a key with the money you win in races."); draw(); show("shop", true); el.querySelector(".sheet").scrollTop = 0; }
  function close() { show("shop", false); if (btn.offsetParent) btn.focus({ preventScroll: true }); }
  btn.onclick = open; $("spBack").onclick = close; $("spCar").onchange = drawUps; $("spGo").onclick = () => { show("shop", false); Crates.open(); };
  el.addEventListener("click", e => { const b = e.target.closest("button[data-b]"); if (b) buy(b.dataset.b); const o = e.target.closest("button[data-o]"); if (o && performance.now() >= hold) { show("shop", false); Crates.open(); Crates.view(o.dataset.o); } });
  el.addEventListener("keydown", e => { if (e.repeat && /^(Space|Enter)$/.test(e.code)) e.preventDefault(); if (e.key !== "Escape" && e.target.closest("button,select")) e.stopPropagation(); });
  addEventListener("keydown", e => { if (e.key === "Escape" && el.classList.contains("show")) { e.stopImmediatePropagation(); close(); } });
  on("career", d => { if (d.why === "save" && el.classList.contains("show")) draw(); });
  return { open, close };
})();
