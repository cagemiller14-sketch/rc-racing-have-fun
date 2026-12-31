"use strict";
// The Shop: buy crate keys with race-earned money only, OR unlock guaranteed VIP hypercars,
// bundles, upgrades, Pro Racer VIP Pass, and game cash with real money via Stripe Checkout.
// Money from real-money packs/bundles can NEVER buy crate keys (100% Stripe-compliant).
const Shop = (() => {
  const IDS = Object.keys(KEY_PRICE), n0 = n => n.toLocaleString("en-US");
  const card = k => `<section class="sp ${k}" data-k="${k}"><img src="assets/ui/key-${k}.webp" alt="" width="144" height="120"><div class="sp-t"><h3>${CRATES[k].key}</h3><p></p></div><button type="button" class="btn" data-b="${k}"></button></section>`;

  const VIP_CARS = [
    { id: "vip_apollo",  car: "apollo",  name: "Apogee Platinum",     usd: "$9.99", cash: 25000, tag: "PLATINUM", has: ["Diamond-platinum track hypercar", "Cyan aero, shark-fin & triple exhaust"] },
    { id: "vip_tuatara", car: "tuatara", name: "Tarantula Platinum",    usd: "$9.99", cash: 25000, tag: "TOP SPEED",  has: ["Pearl-platinum 300mph speed king", "Twin jet fins & crimson rims"] },
    { id: "vip_daytona", car: "daytona", name: "Daystar V12",         usd: "$8.99", cash: 25000, tag: "V12 TARGA",has: ["Open-top Racing-red V12 targa", "Blue racing seats & straked rear"] },
    { id: "vip_p918",    car: "p918",    name: "819 Platinum",        usd: "$8.99", cash: 25000, tag: "OPEN TOP",   has: ["Open-top platinum hybrid roadster", "Top-exit pipes & Acid-Lime aero"] },
    { id: "vip_gt3rs",   car: "gt3rs",   name: "RT3 Sport",              usd: "$8.99", cash: 25000, tag: "TRACK PRO",has: ["Motorsport track weapon", "Swan-neck DRS wing & crimson rims"] },
    { id: "vip_spyker",  car: "spyker",  name: "Striker Platinum",     usd: "$7.99", cash: 20000, tag: "AVIATION", has: ["Champagne-titanium aviation exotic", "Amber jet turbines & aeroblade rims"] },
    { id: "vip_thunder", car: "thunder", name: "Thunder McCallister", usd: "$6.99", cash: 20000, tag: "#95 LEGEND",has: ["Crimson #95 lightning stock-car", "Big smile, ducktail & top grip"] },
    { id: "vip_viper",   car: "viper",   name: "Anaconda V10 Drift Bundle", usd: "$8.99", cash: 30000, tag: "VIP BUNDLE", has: ["V10 pro-drift coupe + Metallic", "+ 3 instant part upgrades & side pipes"] },
    { id: "vip_hellcat", car: "hellcat", name: "Wildcat Widebody Drift", usd: "$8.99", cash: 25000, tag: "BLOWN V8",   has: ["Toxic-purple supercharged drift beast", "Hood blower, quad halos & glow rims"] },
  ];

  const VIP_DIRT = [
    { id: "vip_g63",       car: "g63",       name: "K63 6×6 Raid",           usd: "$9.99", cash: 25000, tag: "6×6 BEAST",  has: ["True 6-wheel armored desert SUV", "Bull bar, snorkel, roof LED rack & 6×6 grip"] },
    { id: "vip_rubicon",   car: "rubicon",   name: "Rubble V8 Trail",      usd: "$8.99", cash: 25000, tag: "OPEN-TOP V8",has: ["Toxic-lime open-top V8 4×4 crawler", "Slotted grille, winch bumper, cage & spare"] },
    { id: "vip_broncor",   car: "broncor",   name: "Bronto R Desert",        usd: "$8.99", cash: 25000, tag: "DESERT RACE",  has: ["Widebody desert race SUV", "Glowing halo LEDs, roof bar & upright spare"] },
    { id: "vip_safari911", car: "safari911", name: "Safari 119 Rally Bundle", usd: "$8.99", cash: 30000, tag: "VIP BUNDLE", has: ["Lifted Safari 119 + Metallic finish", "+ 3 instant part upgrades & roof spare"] },
  ];

  const BUNDLES = [
    { id: "bd_chiron",  car: "chiron",  name: "LayerUp Charon Bundle", usd: "$6.99", cash: 25000, has: ["16-cylinder hypercar in obsidian & cyan", "Exclusive LayerUp livery"] },
    { id: "bd_jesko",   car: "jesko",   name: "LayerUp Jexo Bundle",  usd: "$6.99", cash: 25000, has: ["Teardrop hypercar & coral aero", "Exclusive LayerUp livery"] },
    { id: "bd_layerup", car: "layerup", name: "LayerUp Race Car Bundle",     usd: "$6.99", cash: 25000, has: ["Open-wheel track rocket", "Exclusive LayerUp livery"] },
    { id: "bd_fang",    car: "fang",    name: "Nitro Fang Bundle",     usd: "$4.99", cash: 10000, has: ["Purple Blade wheels", "Purple Venom paint"] },
    { id: "bd_gghost",  car: "gghost",  name: "Gravel Ghost Bundle",   usd: "$4.99", cash: 10000, has: ["Gold wheels", "Metallic finish"] },
    { id: "bd_turbo",   car: "turbo",   name: "Drift Bundle",          usd: "$2.99", cash: 5000,  has: ["Gold wheels and a big wing", "Carbon finish, lightning stripes"] },
    { id: "bd_night",   car: "night",   name: "Street Bundle",         usd: "$2.99", cash: 5000,  has: ["Night Glow wheels", "Color Shift paint"] },
    { id: "bd_baja",    car: "baja",    name: "Dirt Bundle",           usd: "$2.99", cash: 5000,  has: ["Red Line wheels", "Black Gold paint"] },
    { id: "bd_muscle",  car: "muscle",  name: "Muscle Bundle",         usd: "$2.99", cash: 5000,  has: ["Molten wheels", "Lava Core paint"] },
    { id: "bd_volt",    car: "volt",    name: "Electric Bundle",       usd: "$2.99", cash: 5000,  has: ["Blue Ice wheels and a sport wing", "Metallic finish, lightning stripes"] },
    { id: "bd_monster", car: "monster", name: "Monster Bundle",        usd: "$2.99", cash: 5000,  has: ["Purple Blade wheels", "Metallic finish, lightning stripes"] },
    { id: "bd_bigrig",  car: "bigrig",  name: "Big Rig Bundle",        usd: "$2.99", cash: 5000,  has: ["Gold wheels", "Black Gold paint"] },
    { id: "bd_dhop",    car: "dhop",    name: "Beach Bundle",          usd: "$2.99", cash: 5000,  has: ["Blue Ice wheels", "Metallic finish"] },
    { id: "bd_ratrod",  car: "ratrod",  name: "Hot Rod Bundle",        usd: "$2.99", cash: 5000,  has: ["Molten wheels", "Black Gold paint"] },
    { id: "bd_hyper",   car: "hyper",   name: "Supercar Bundle",       usd: "$2.99", cash: 5000,  has: ["Night Glow wheels", "Purple Venom paint"] },
  ];

  const CASH = [
    ["cash_25k",  "m",  25000,   "$2.99"],
    ["cash_50k",  "l",  50000,   "$4.99"],
    ["cash_100k", "l2", 100000,  "$6.99"],
    ["cash_250k", "l3", 250000,  "$9.99"],
    ["cash_500k", "l5", 500000,  "$14.99"],
    ["cash_1m",   "l6", 1000000, "$24.99"],
  ];

  const vipCard = q => `<section class="bd vip-card" data-car="${q.car}">
    <div class="vip-top"><span class="vip-tag">${q.tag}</span></div>
    <img class="sp-snap" data-snap="${q.car}" alt="${q.name}" width="560" height="340">
    <h3>${q.name}</h3>
    <ul>${q.has.map(x => `<li>${x}</li>`).join("")}<li>+ ${money(q.cash)} game money</li></ul>
    <button type="button" class="btn hot sp-buy" data-pay="${q.id}" data-label="Buy ${q.usd}">Buy ${q.usd}</button>
  </section>`;

  const pack = q => {
    const hasImg = !/^(chiron|jesko|layerup)$/.test(q.car);
    return `<section class="bd ${q.car}" data-car="${q.car}">
      ${hasImg ? `<img src="assets/ui/bundle-${q.car}.webp" alt="" width="560" height="340" loading="lazy">` : `<div class="vip-top"><span class="vip-tag">FLAGSHIP</span></div><img class="sp-snap" data-snap="${q.car}" alt="${q.name}" width="560" height="340">`}
      <h3>${q.name}</h3>
      <ul>${[carById(q.car).name + (/^(monster|bigrig|ratrod)$/.test(q.car) ? "" : " car"), ...q.has].map(x => `<li>${x}</li>`).join("")}<li>+ ${money(q.cash || 5000)} game money</li></ul>
      <button type="button" class="btn hot sp-buy" data-pay="${q.id}" data-label="Buy ${q.usd}">Buy ${q.usd}</button>
    </section>`;
  };

  const stack = ([id, q, n, usd]) => `<section class="bd mny${n >= 1e6 ? " top" : ""}">
    <img src="assets/ui/cash-${q}.webp" alt="" width="400" height="213" loading="lazy">
    <h3>${money(n)}</h3>
    <ul><li>For cars, parts &amp; looks</li></ul>
    <button type="button" class="btn hot sp-buy" data-pay="${id}" data-label="Buy ${usd}">Buy ${usd}</button>
  </section>`;

  const ALL_VIP = [...VIP_CARS, ...VIP_DIRT];
  const FEATURED = `<div class="sp-feat" id="spS0">
    <section class="bd feat starter" id="spStarter">
      <div class="vip-top"><span class="vip-tag">ONE-TIME OFFER</span></div>
      <h3>Starter Pack</h3>
      <ul><li>Turbo 94 car + Metallic finish</li><li>+ $30,000 game money</li><li>+ 3 instant part upgrades</li></ul>
      <button type="button" class="btn hot sp-buy" data-pay="starter" data-label="Buy $2.99">Buy $2.99</button>
    </section>
    <section class="bd feat vippass" id="spVipPass">
      <div class="vip-top"><span class="vip-tag">LIFETIME VIP</span></div>
      <h3>Pro Racer VIP Pass</h3>
      <ul><li>2&times; race cash on every race forever</li><li>2&times; faster crate key progress from wins</li><li>24K Gold Chrome paint for every car</li></ul>
      <button type="button" class="btn hot sp-buy" data-pay="vip_pass" data-label="Unlock $9.99">Unlock $9.99</button>
    </section>
    <section class="bd feat mega" id="spMega">
      <div class="vip-top"><span class="vip-tag">BEST VALUE &middot; SAVE 65%</span></div>
      <h3>All-${ALL_VIP.length} VIP Hypercar &amp; Dirt Pack</h3>
      <ul><li>All ${VIP_CARS.length} VIP Hypercars + all ${VIP_DIRT.length} VIP Dirt Beasts unlocked</li><li>+ $150,000 game money</li><li>+ 24K Gold Chrome paint unlocked</li></ul>
      <button type="button" class="btn hot sp-buy" data-pay="vip_all" data-label="Unlock All $29.99">Unlock All $29.99</button>
    </section>
  </div>`;

  // one car picker for both upgrades, with your car in 3D
  const CAR3 = `<section class="bd car3">
    <div class="c3-view"><canvas id="spCar3" aria-hidden="true"></canvas><button type="button" class="c3-go" data-step="-1" aria-label="Car before">&#8249;</button><button type="button" class="c3-go nx" data-step="1" aria-label="Next car">&#8250;</button></div>
    <div class="c3-side">
      <label class="sp-pick"><span>Pick your car</span><select id="spCar"></select></label>
      <p class="c3-rate" id="spRate" aria-live="polite"></p>
      <div class="c3-deal"><div><h3>Upgrade Pack</h3><small id="spUp"></small></div><button type="button" class="btn sp-buy" id="spUpBuy" data-pay="up_5" data-car-from="spCar" data-label="Buy $2.99">Buy $2.99</button></div>
      <div class="c3-deal"><div><h3>Max-Out Token</h3><small id="spMaxInfo"></small></div><button type="button" class="btn hot sp-buy" id="spMaxBuy" data-pay="max_car" data-car-from="spCar" data-label="Buy $4.99">Buy $4.99</button></div>
    </div>
  </section>`;

  const GOLD = `<section class="bd ups gold">
    <div><h3>24K Gold Chrome Paint</h3><ul><li>Mirror 24K Gold finish for every car</li><li>Works in Garage &rarr; Looks &rarr; Paint job</li></ul></div>
    <button type="button" class="btn hot sp-buy" data-pay="gold_paint" data-label="Buy $2.99">Buy $2.99</button>
  </section>`;

  const NAME = `<section class="bd ups nm">
    <div><h3>Name Change</h3><ul><li>Pick a new username to log in with</li><li>You keep your cars, money and wins</li><li id="spNm"></li></ul></div>
    <button type="button" class="btn sp-buy" disabled data-label="Coming soon">Coming soon</button>
  </section>`;

  const PROMO = `<div class="sp-promo">
    <div class="sp-promo-l">
      <strong>Want a REAL 3D-printed RC car?</strong>
      <span>Every order at LayerUpPrints.com includes a free RC Rush bonus code!</span>
    </div>
    <div class="sp-promo-r">
      <a class="btn" href="https://layerupprints.com" target="_blank" rel="noopener">Visit LayerUpPrints.com</a>
      <div class="sp-code"><input id="spCode" type="text" maxlength="24" placeholder="Enter code" aria-label="Promo code" autocomplete="off"><button type="button" class="btn hot" id="spRedeem">Redeem</button></div>
    </div>
  </div>`;

  document.body.insertAdjacentHTML("beforeend", `<div class="overlay panel" id="shop" role="dialog" aria-modal="true" aria-label="Shop"><div class="sheet">
    <div class="sp-top"><h2>Shop</h2><strong class="sp-cash" id="spCash"></strong></div>
    <p class="hint" id="spSay" aria-live="polite"></p>
    <nav class="sp-nav" aria-label="Shop sections">${[["spS0", "Deals"], ["spS1", "VIP"], ["spS2", "Upgrades"], ["spS3", "Bundles"], ["spS4", "Money"], ["spS5", "Keys"]].map(q => `<button type="button" data-go="${q[0]}">${q[1]}</button>`).join("")}</nav>
    ${FEATURED}
    <h3 class="bd-h" id="spS1">VIP Exclusive Hypercars <small>Real money only</small></h3>
    <div class="bd-row vip-row">${VIP_CARS.map(vipCard).join("")}</div>
    <h3 class="bd-h" id="spS1d">VIP Exclusive Dirt Beasts <small>Fastest on dirt, sand, snow &amp; mud</small></h3>
    <div class="bd-row vip-row">${VIP_DIRT.map(vipCard).join("")}</div>
    <h3 class="bd-h" id="spS2">Upgrade your car</h3>
    ${CAR3}
    <div class="bd-row">${GOLD}${NAME}</div>
    <h3 class="bd-h" id="spS3">Car Bundles</h3>
    <div class="bd-row">${BUNDLES.map(pack).join("")}</div>
    <h3 class="bd-h" id="spS4">Game Cash Packs</h3>
    <p class="hint bd-n">Real-money cash is for cars, parts and looks. It cannot buy crate keys.</p>
    <div class="bd-row mn-row">${CASH.map(stack).join("")}</div>
    <h3 class="bd-h" id="spS5">Crate Keys <small>Race-earned game money only</small></h3>
    <div class="sp-row">${IDS.map(card).join("")}</div>
    ${PROMO}
    <div id="spGate" hidden role="alertdialog" aria-modal="true" aria-label="Parent or guardian confirmation" style="position:fixed;inset:0;z-index:20;display:none;align-items:center;justify-content:center;background:rgba(8,10,16,.82);padding:16px">
      <div style="max-width:400px;width:100%;background:#151924;border:1px solid rgba(255,255,255,.16);border-radius:14px;padding:18px;box-shadow:0 18px 48px rgba(0,0,0,.55);color:#eef2ff">
        <h3 style="margin:0 0 8px;font-size:1.15rem">Before you buy</h3>
        <p id="spGateItem" style="margin:0 0 8px;font-weight:700"></p>
        <p style="margin:0 0 12px;font-size:.9rem;line-height:1.45;opacity:.9">This uses real money via Stripe Checkout. If you are under 18, ask a parent or guardian before buying. <a href="terms.html#refunds" target="_blank" rel="noopener" style="color:#6ee7ff;text-decoration:underline">Refund &amp; purchase terms</a>.</p>
        <div class="acts" style="margin-top:8px"><button type="button" class="btn hot" id="spGateGo">Continue to Stripe</button><button type="button" class="btn quiet" id="spGateNo">Cancel</button></div>
      </div>
    </div>
    <div class="acts"><button type="button" class="btn quiet" id="spBack">${icon("back")}Back</button></div>
  </div></div>`);

  PANELS.push("shop");
  const el = $("shop"), btn = $("bShop");
  let hold = 0, busyPay = false;
  const CLOSED = "Buying with real money is closed right now. You can still use your race money.";
  const say = t => { $("spSay").textContent = t; };

  function fillCarSelect(selId) {
    const box = $(selId), mine = Object.keys(Career.s.cars).filter(Career.exists), key = mine.join();
    if (box.dataset.k !== key) {
      const was = box.value;
      box.dataset.k = key;
      box.replaceChildren(...mine.map(id => new Option(carById(id).name, id)));
      box.value = mine.includes(was) ? was : Career.s.car;
    }
    return box.value;
  }

  function drawUps() {
    const id = fillCarSelect("spCar"), c = Career.s.cars[id], now = Career.stats(id).rating, ups = Career.nextUps(5, id), parts = {};
    for (const u of ups) parts[u] = (parts[u] ?? c.parts[u]) + 1;
    const full = PARTS.every(p => c.parts[p.id] >= PART_MAX), rate = q => Career.stats(id, { parts: q }).rating, lv = PARTS.reduce((n, p) => n + c.parts[p.id], 0);
    $("spRate").innerHTML = "Rating <b>" + now + "</b> Parts <b>" + (full ? "MAX" : lv + "/" + PARTS.length*PART_MAX) + "</b>";
    $("spUp").textContent = full ? "Nothing left to upgrade" : ups.length ? (ups.length < 5 ? "The last " + ups.length + " part upgrade" + (ups.length > 1 ? "s" : "") : "5 part upgrades") + ", rating about " + rate(parts) : "5 part upgrades";
    $("spMaxInfo").textContent = full ? "Every part is Factory" : "Every part to Factory, rating " + rate(Object.fromEntries(PARTS.map(p => [p.id, PART_MAX])));
    if (!busyPay) for (const b of [$("spUpBuy"), $("spMaxBuy")]) { b.disabled = full; b.textContent = full ? "Maxed \u2713" : b.dataset.label; }      // never sell upgrades to a car that cannot use them
    const many = $("spCar").options.length > 1; for (const b of el.querySelectorAll(".c3-go")) b.hidden = !many;
    if (el.classList.contains("show")) Prize3.show($("spCar3"), id);
  }
  function step(n) { const q = $("spCar"), l = q.options.length; q.selectedIndex = (q.selectedIndex + n + l) % l; drawUps(); }

  function draw() {
    drawUps();
    $("spNm").textContent = typeof Account !== "undefined" && Account.name ? "Your username now: " + Account.name : "";
    $("spCash").textContent = money(Career.s.money);
    const raceCash = Career.raceMoney ? Career.raceMoney() : Career.s.money;
    for (const c of el.querySelectorAll(".sp")) {
      const k = c.dataset.k, n = Career.crateKeys(k), left = KEY_PRICE[k] - raceCash, b = c.querySelector("button");
      c.querySelector("p").textContent = left > 0 ? "Need " + money(left) + " more race cash" : n ? "You have " + n0(n) : "Opens the " + CRATES[k].name;
      b.textContent = money(KEY_PRICE[k]);
      b.setAttribute("aria-label", "Buy a " + CRATES[k].key + " for " + money(KEY_PRICE[k]));
      b.setAttribute("aria-disabled", left > 0);
    }
    // Mark owned VIP cars / passes / bundles
    if (!busyPay) {
      for (const sec of el.querySelectorAll(".bd[data-car]")) {
        const cid = sec.dataset.car, b = sec.querySelector(".sp-buy");
        if (!b) continue;
        const owned = Career.has(cid);
        b.disabled = owned;
        b.textContent = owned ? "Owned \u2713" : b.dataset.label;
      }
      const st = Career.s.story || {};
      const stBtn = $("spStarter").querySelector(".sp-buy");
      stBtn.disabled = !!st.starter_pack; stBtn.textContent = st.starter_pack ? "Owned \u2713" : stBtn.dataset.label;
      const vpBtn = $("spVipPass").querySelector(".sp-buy");
      vpBtn.disabled = !!st.vip_pass; vpBtn.textContent = st.vip_pass ? "Active VIP \u2713" : vpBtn.dataset.label;
      const gpBtn = el.querySelector('[data-pay="gold_paint"]');
      if (gpBtn) { const hg = !!(st.vip_pass || st.gold_paint); gpBtn.disabled = hg; gpBtn.textContent = hg ? "Owned \u2713" : gpBtn.dataset.label; }
      const allVipOwned = ALL_VIP.every(v => Career.has(v.car));
      const mgBtn = $("spMega").querySelector(".sp-buy");
      mgBtn.disabled = allVipOwned; mgBtn.textContent = allVipOwned ? `All ${ALL_VIP.length} Owned \u2713` : mgBtn.dataset.label;
    }
  }

  function buyKey(k) {
    if (performance.now() < hold) return;
    hold = performance.now() + 350;
    if (!Career.buyKey(k)) {
      const raceCash = Career.raceMoney ? Career.raceMoney() : Career.s.money;
      say("You need " + money(KEY_PRICE[k] - raceCash) + " more race-earned money for that key. Win races to earn it!");
      return;
    }
    clack(0.8, 0); bell(784, 0.06, 0.5, 0.1); bell(1046.5, 0.15, 0.6, 0.1); draw();
    say("You bought a " + CRATES[k].key + "! Now you have " + n0(Career.crateKeys(k)) + ".");
  }

  function alreadyOwned(itemId, carId) {
    const st = Career.s.story || {};
    if (itemId === "starter") return !!st.starter_pack;
    if (itemId === "vip_pass") return !!st.vip_pass;
    if (itemId === "gold_paint") return !!(st.vip_pass || st.gold_paint);
    if (itemId === "vip_all") return ALL_VIP.every(v => Career.has(v.car));
    const vCar = ALL_VIP.find(v => v.id === itemId);
    if (vCar) return Career.has(vCar.car);
    const bCar = BUNDLES.find(b => b.id === itemId);
    if (bCar) return Career.has(bCar.car);
    if ((itemId === "up_5" || itemId === "max_car") && carId && Career.s.cars[carId]) {
      return PARTS.every(p => Career.s.cars[carId].parts[p.id] >= PART_MAX);
    }
    return false;
  }

  let pendingPay = null;
  function askParentGate(itemId, carId, btnEl) {
    if (busyPay) return;
    if (typeof Live !== "undefined" && !Live.shop) return say(CLOSED);
    if (alreadyOwned(itemId, carId)) { draw(); return say("You already own this item!"); }
    const account = (typeof Account !== "undefined" && Account.name) || "";
    if (!account) {
      say("Log in to your account first so your purchase is saved safely.");
      if (typeof Account !== "undefined" && typeof Account.open === "function") Account.open();
      return;
    }
    const cardSec = btnEl && btnEl.closest(".bd");
    const title = (cardSec && cardSec.querySelector("h3") && cardSec.querySelector("h3").textContent) || itemId;
    const price = (btnEl && btnEl.dataset.label) || "";
    $("spGateItem").textContent = title + (price ? " — " + price : "");
    pendingPay = { itemId, carId, btnEl };
    $("spGate").hidden = false;
    $("spGate").style.display = "flex";
    $("spGateGo").focus({ preventScroll: true });
  }
  function closeParentGate() { const prev = pendingPay && pendingPay.btnEl; $("spGate").hidden = true; $("spGate").style.display = "none"; pendingPay = null; if (prev && prev.offsetParent) prev.focus({ preventScroll: true }); }
  $("spGateNo").onclick = closeParentGate;
  $("spGateGo").onclick = () => { const p = pendingPay; closeParentGate(); if (p) startStripeCheckout(p.itemId, p.carId, p.btnEl); };
  $("spGate").addEventListener("click", e => { if (e.target === $("spGate")) closeParentGate(); });

  async function startStripeCheckout(itemId, carId, btnEl) {
    if (busyPay) return;
    if (typeof Live !== "undefined" && !Live.shop) return say(CLOSED);
    if (alreadyOwned(itemId, carId)) { draw(); return say("You already own this item!"); }
    const account = (typeof Account !== "undefined" && Account.name) || "";
    if (!account) {
      say("Log in to your account first so your purchase is saved safely.");
      if (typeof Account !== "undefined" && typeof Account.open === "function") Account.open();
      return;
    }
    busyPay = true;
    const prev = btnEl ? btnEl.textContent : "";
    if (btnEl) { btnEl.disabled = true; btnEl.textContent = "Opening Stripe…"; }
    say("Connecting to secure Stripe Checkout…");
    try {
      const idempotencyKey = (typeof crypto !== "undefined" && crypto.randomUUID) ? crypto.randomUUID() : (Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 12));
      const r = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId, account, carId: carId || "", idempotencyKey }),
      });
      const data = await r.json();
      if (!r.ok || !data.url) throw new Error(data.error || "Could not start checkout.");
      keepPaid([...paidIds(), data.id]);      // remembered before leaving: the item still comes if the page is closed after paying
      try { sessionStorage.setItem("rc_last_sid", data.id); } catch {}
      location.href = data.url;
    } catch (e) {
      say(e.message || "Checkout unavailable right now. Try again in a moment.");
      if (btnEl) { btnEl.disabled = false; btnEl.textContent = prev; }
      busyPay = false;
    }
  }

  // orders that are not handed over yet (rc_paid). They wait for the right account and a finished sync, then each one is checked with Stripe
  const paidIds = () => (lsGet("rc_paid") || "").split(",").filter(x => /^cs_(live|test)_\w+$/.test(x));
  function keepPaid(l) { l = [...new Set(l)].slice(-6); try { l.length ? localStorage.setItem("rc_paid", l.join(",")) : localStorage.removeItem("rc_paid"); } catch {} }
  let handing = false, askedAt = -1e9, owedAt = -1e9, owedTok = ""; const owed = new Map();      // owed: paid orders of this account the server still waits for (another device, a closed page, or sent again by the owner)
  async function askOwed() { const tok = Account.token; owedAt = performance.now(); if (tok !== owedTok) { owed.clear(); owedTok = tok || ""; } if (!tok) return; try { const r = await mvCall("rc_orders", { p_token: tok }); if (Account.token !== tok) return; owed.clear(); for (const o of plainObj(r) && Array.isArray(r.list) ? r.list : []) if (/^cs_(live|test)_\w+$/.test(o.ref)) owed.set(o.ref, Math.max(0, Math.floor(+o.n) || 0)); if (owed.size) askedAt = -1e9; } catch {} }
  function checkStripeReturn() {
    const q = new URLSearchParams(location.search), back = q.get("paid");
    if (back) keepPaid([...paidIds(), back]);
    const cancelled = q.get("shop_cancel");
    if (back || cancelled) history.replaceState({}, "", location.pathname);
    if (back) { try { sessionStorage.removeItem("rc_last_sid"); } catch {} flash("Checking your payment…", 3000); }
    else if (cancelled) {
      try { const lastSid = sessionStorage.getItem("rc_last_sid"); sessionStorage.removeItem("rc_last_sid"); if (lastSid) keepPaid(paidIds().filter(x => x !== lastSid)); } catch {}
      flash("Checkout cancelled. You were not charged.", 4000);
    }
    setInterval(() => {
      if (Account.token !== owedTok) { owed.clear(); owedTok = Account.token || ""; owedAt = -1e9; }
      if (document.hidden || state !== "menu" || Career.ev || handing || !Account.same) return;
      const now = performance.now();
      if (Account.token && now - owedAt > 3e5) askOwed();
      if ((paidIds().length || owed.size) && now - askedAt > 60000) handOver(back);
    }, 1000);
  }
  async function handOver(back) {
    handing = true; askedAt = performance.now(); const tok = Account.token;
    for (const sid of new Set([...paidIds(), ...owed.keys()])) {
      if (Account.token !== tok) break;
      try {
        const r = await fetch("/api/verify-purchase?session_id=" + encodeURIComponent(sid)), d = await r.json().catch(() => ({})), again = owed.get(sid), done = () => { owed.delete(sid); keepPaid(paidIds().filter(x => x !== sid)); };
        if (Account.token !== tok) break;
        if (r.status === 402) { if (d.expired) done(); continue; }      // not paid (yet)
        if (r.status === 400) { done(); continue; }
        if (!r.ok || !d.ok || !d.grant) { if (sid === back) flash("We could not check your payment yet. It tries again by itself.", 5000); continue; }
        if (d.account && Account.name && d.account.toLowerCase() !== Account.name.toLowerCase()) { if (sid === back) flash("This was bought by " + d.account + ". Log in as " + d.account + " to get it.", 6000); continue; }
        const fresh = Career.grantBundle(again ? { ...d.grant, orderId: d.grant.orderId + "_r" + again } : d.grant); done(); Account.sync();
        if (!fresh) continue;
        bell(523.25, 0.05, 0.5, 0.1); bell(659.25, 0.14, 0.5, 0.1); bell(784, 0.24, 0.6, 0.12); bell(1046.5, 0.36, 0.7, 0.16);
        flash("Unlocked: " + d.itemName + "!", 5500); draw();
      } catch { if (sid === back) flash("We could not check your payment yet. It tries again by itself.", 5000); }
    }
    handing = false;
  }

  let busyRedeem = false;
  async function redeemCode() {
    if (busyRedeem) return;
    const raw = ($("spCode").value || "").trim().toUpperCase();
    if (!raw) { say("Type a LayerUpPrints.com code first."); return; }
    if (!/^[A-Z0-9_-]{3,24}$/.test(raw)) { say("That code isn't valid. Check your LayerUpPrints.com order card."); return; }
    if (Career.s.story && Career.s.story["ord_code_" + raw]) { say("You already redeemed " + raw + "!"); return; }
    const redeemBtn = $("spRedeem"), tok = typeof Account !== "undefined" ? Account.token : "";
    busyRedeem = true;
    if (redeemBtn) { redeemBtn.disabled = true; redeemBtn.textContent = "Checking…"; }
    say("Checking code…");
    try {
      const r = await fetch("/api/redeem-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: raw }),
      });
      const data = await r.json().catch(() => ({}));
      if (typeof Account !== "undefined" && Account.token !== tok) return;
      if (!r.ok || !data.ok || !data.grant) {
        say(data.error || "That code isn't valid. Check your LayerUpPrints.com order card.");
        return;
      }
      if (!Career.grantBundle(data.grant)) { say("You already redeemed " + raw + "!"); return; }
      if (typeof Account !== "undefined" && typeof Account.sync === "function") Account.sync();
      $("spCode").value = "";
      bell(784, 0.05, 0.5, 0.1); bell(1046.5, 0.16, 0.6, 0.12);
      draw();
      say("Redeemed " + (data.label || raw) + "!");
    } catch {
      say("Could not check your code right now. Check your internet and try again.");
    } finally {
      busyRedeem = false;
      if (redeemBtn) { redeemBtn.disabled = false; redeemBtn.textContent = "Redeem"; }
    }
  }

  let snapping = false;
  function fillSnaps() {
    if (snapping || typeof Prize3 === "undefined" || !Prize3.snap) return;
    const todo = [...el.querySelectorAll("img[data-snap]")].filter(im => !im.dataset.done);
    if (!todo.length) return;
    snapping = true;
    const next = () => {
      if (!el.classList.contains("show")) { snapping = false; if (typeof Prize3 !== "undefined" && Prize3.freeSnap) Prize3.freeSnap(); return; }
      const im = todo.shift();
      if (!im) { snapping = false; return; }
      const url = Prize3.snap(im.dataset.snap, im.dataset.snap === "safari911" ? { body: 2 } : null);
      if (url) { im.src = url; im.dataset.done = "1"; }
      requestAnimationFrame(next);
    };
    requestAnimationFrame(next);
  }
  function open(focusCar) {
    initAudio(); hold = 0;
    $("spCar").dataset.k = ""; $("spCar").replaceChildren();
    say(typeof Live !== "undefined" && !Live.shop ? CLOSED : "Instant unlocks powered by Stripe, or earn keys by winning races.");
    draw();
    show("shop", true); drawUps(); fillSnaps();
    const firstNav = el.querySelector(".sp-nav button") || $("spBack");
    if (firstNav) firstNav.focus({ preventScroll: true });
    const sheet = el.querySelector(".sheet");
    sheet.scrollTop = 0;
    if (typeof focusCar === "string" && /^[a-z0-9_-]+$/i.test(focusCar)) {
      const cardEl = el.querySelector(`.bd[data-car="${focusCar}"]`);
      if (cardEl) setTimeout(() => cardEl.scrollIntoView({ behavior: "smooth", block: "center" }), 60);
    }
  }
  function close() { closeParentGate(); Prize3.hide($("spCar3")); if (typeof Prize3 !== "undefined" && Prize3.freeSnap) Prize3.freeSnap(); show("shop", false); if (btn.offsetParent) btn.focus({ preventScroll: true }); }

  btn.onclick = open;
  $("spBack").onclick = close;
  $("spCar").onchange = drawUps;
  Prize3.hand($("spCar3"));
  $("spRedeem").onclick = redeemCode;
  $("spCode").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); redeemCode(); } });
  el.addEventListener("click", e => {
    const go = e.target.closest("[data-go]"), st = e.target.closest("[data-step]");
    if (st) return step(+st.dataset.step);
    if (go) { $(go.dataset.go).scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); return; }
    const b = e.target.closest("button[data-b]");
    if (b) { buyKey(b.dataset.b); return; }
    const p = e.target.closest("button[data-pay]");
    if (p && !p.disabled) {
      const carSel = p.dataset.carFrom ? $(p.dataset.carFrom).value : "";
      askParentGate(p.dataset.pay, carSel, p);
    }
  });
  el.addEventListener("keydown", e => {
    if (e.repeat && /^(Space|Enter)$/.test(e.code)) e.preventDefault();
    if (e.key !== "Escape" && e.target.closest("button,select,input")) e.stopPropagation();
  });
  addEventListener("keydown", e => { if (e.key === "Escape" && el.classList.contains("show")) { e.stopImmediatePropagation(); if (!$("spGate").hidden) closeParentGate(); else close(); } });
  on("career", d => { if (d.why === "save" && el.classList.contains("show")) draw(); });
  window.addEventListener("pageshow", e => { if (e.persisted && busyPay) { busyPay = false; draw(); } });
  window.addEventListener("load", () => setTimeout(checkStripeReturn, 500));

  return { open, close };
})();
