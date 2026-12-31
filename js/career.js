"use strict";
// Career core: money, cars, parts, saving, and running one career event. No screens in here:
//   js/garage.js = shop and garage, js/story.js = story map, js/leagues.js = cups, js/events.js = race types and the pay-out screen.
// Practice and bot races use your parts when you pick them on the main menu (every lap counts for the leaderboard). Online never uses upgraded parts. Everything is game money, saved in localStorage "rc_career2" ("rc_career" was the save before the new chapters).

// ---------- the shop ----------
// a car that isn't in SHOP (or whose model isn't in CARS yet) simply isn't sold
const SHOP = {      // price, class (for leagues), how much its parts cost compared with the first truck
  sct: { price: 0, cls: "dirt", k: 1 }, buggy: { price: 10000, cls: "dirt", k: 1.1 }, stadium: { price: 5000, cls: "dirt", k: 1.2 }, rally: { price: 7500, cls: "dirt", k: 1.3 }, truggy: { price: 4000, cls: "dirt", k: 1.4 }, monster: { price: 8000, cls: "dirt", k: 1.4 }, layerup: { price: 250000, cls: "super", k: 2.5 }, supra: { price: 120000, cls: "drift", k: 2.5 }, jesko: { price: 220000, cls: "super", k: 2.8 }, chiron: { price: 200000, cls: "super", k: 3.0 },
  apollo: { price: 350000, cls: "super", k: 3.6, vip: "$9.99" }, tuatara: { price: 360000, cls: "super", k: 3.6, vip: "$9.99" }, daytona: { price: 340000, cls: "super", k: 3.6, vip: "$8.99" }, p918: { price: 330000, cls: "super", k: 3.6, vip: "$8.99" }, gt3rs: { price: 320000, cls: "super", k: 3.6, vip: "$8.99" }, spyker: { price: 310000, cls: "super", k: 3.5, vip: "$7.99" }, thunder: { price: 300000, cls: "super", k: 3.5, vip: "$6.99" },
  baja: { price: 17000, cls: "dirt", k: 1.8 }, rail: { price: 35000, cls: "dirt", k: 2 }, muscle: { price: 30000, cls: "super", k: 2.3 }, hyper: { price: 50000, cls: "super", k: 2.7 }, formula: { price: 120000, cls: "super", k: 3.1 }, volt: { price: 160000, cls: "super", k: 3.6 }, night: { price: 100000, cls: "super", k: 3.3 },
  dbug: { price: 13000, cls: "dirt", k: 1.5, crate: "street" }, mdog: { price: 14000, cls: "dirt", k: 1.6 }, tcat: { price: 22000, cls: "dirt", k: 1.8 }, dhop: { price: 18000, cls: "dirt", k: 1.7 }, falcon: { price: 45000, cls: "dirt", k: 2.2 }, ridge: { price: 20000, cls: "dirt", k: 1.7 }, outlaw: { price: 28000, cls: "dirt", k: 1.9 }, gghost: { price: 100000, cls: "dirt", k: 2.9 },
  safari911: { price: 300000, cls: "dirt", k: 3.4, vip: "$8.99" }, g63: { price: 340000, cls: "dirt", k: 3.5, vip: "$9.99" }, broncor: { price: 320000, cls: "dirt", k: 3.45, vip: "$8.99" }, rubicon: { price: 325000, cls: "dirt", k: 3.48, vip: "$8.99" }, viper: { price: 320000, cls: "drift", k: 3.5, vip: "$8.99" }, hellcat: { price: 325000, cls: "drift", k: 3.5, vip: "$8.99" },
  slide: { price: 12000, cls: "drift", k: 1.5 }, roadster: { price: 26000, cls: "drift", k: 1.6 }, wagon: { price: 6000, cls: "drift", k: 1.7 }, burnout: { price: 22000, cls: "drift", k: 2 }, hauler: { price: 14000, cls: "drift", k: 1.9 }, ratrod: { price: 16000, cls: "drift", k: 2.1 }, bigrig: { price: 20000, cls: "drift", k: 2.4 }, slayer: { price: 75000, cls: "drift", k: 2.9 }, midnight: { price: 42000, cls: "drift", k: 2.3 }, viking: { price: 150000, cls: "super", k: 3.4 }, turbo: { price: 55000, cls: "drift", k: 2.6 }, copper: { price: 34000, cls: "drift", k: 2.5 }, wedge: { price: 40000, cls: "drift", k: 2.5 },
  fang: { price: 150000, cls: "super", k: 3.4, crate: "elite" }, phantom: { price: 200000, cls: "super", k: 3.5, crate: "legend" },      // crate: not for sale, only a prize in that crate
  rboss: { price: 60000, cls: "dirt", k: 2.8, crate: "pro" },
};
const PARTS = [      // six steps each: 0 = the part the car comes with. Every step costs a bit more than double the last one
  { id: "motor", name: "Motor", does: "Speeds up faster", lv: ["Stock 21.5", "Sport 17.5", "Race 13.5", "Pro 8.5", "Mod 6.5", "Factory 4.5"], base: 300 },
  { id: "battery", name: "Battery", does: "More top speed", lv: ["2S basic", "2S race", "3S sport", "3S race", "4S pro", "4S factory"], base: 250 },
  { id: "gears", name: "Gears", does: "Less power lost. Sets quick start or top speed", lv: ["Plastic", "Nylon", "Steel", "Titanium", "Helical", "Factory"], base: 200 },
  { id: "shocks", name: "Shocks", does: "Softer landings, flatter in turns", lv: ["Basic", "Oil", "Alloy", "Big bore", "Threaded", "Factory"], base: 200 },
  { id: "tires", name: "Tires", does: "More grip", lv: ["Worn", "New", "Soft", "Pro soft", "Ultra soft", "Factory"], base: 250 },
  { id: "servo", name: "Steering servo", short: "Servo", does: "Turns in quicker and sharper", lv: ["Plastic", "Metal", "Digital", "Brushless", "Titanium", "Factory"], base: 200 },
  { id: "brakes", name: "Brakes", does: "Stops shorter, so you can brake later", lv: ["Drag", "Steel", "Vented", "Carbon", "Ceramic", "Factory"], base: 250 },
  { id: "diff", name: "Differential", short: "Diff", does: "Pulls out of turns without spinning", lv: ["Open", "Oil", "Ball", "Limited", "Active", "Factory"], base: 300 },
  { id: "esc", name: "Speed control", short: "Control", does: "Sends more power to the motor", lv: ["Basic", "Sport", "Turbo", "Race", "Pro", "Factory"], base: 350 },
  { id: "shell", name: "Light body", does: "Less weight, so everything gets better", lv: ["Thick", "Slim", "Thin", "Kevlar", "Carbon", "Factory"], base: 450 },
  { id: "charger", name: "Charger", does: "Stronger launch off the line and faster acceleration", lv: ["Wall plug", "Fast 4A", "Dual balance", "Pro turbo", "Mega", "Factory"], base: 250 },
];
const PART_MAX = 5, PART_COST = [0, 1, 2.6, 6.4, 14, 31], PART_FX = [0, 1, 2, 3, 3.5, 4];      // PART_FX: how much each step does. The last two do half as much each, so a full car can still be driven
const partById = id => PARTS.find(p => p.id === id);
// Grip on each kind of ground, compared with the right tire. Small pins bite into loose ground, a smooth slick needs a clean hard road: on dirt a slick keeps about 2/3 of its grip
// (measured road tires: 0.85 on dry asphalt, 0.65 on dry earth, 0.2 on packed snow). mud = rain on dirt, wet = rain on a road, slush = snow on a road
const TIRE_TYPES = {      // bought once per car, swapped for free
  dirt: { name: "Dirt pins", best: "Best for dirt racing", price: 0, on: { dirt: 1.02, sand: 0.94, snow: 0.86, mud: 0.95, wet: 0.86, slush: 0.86, road: 0.84 } },
  sand: { name: "Sand paddles", best: "Best on sand", price: 400, on: { dirt: 0.88, sand: 1.09, snow: 0.84, mud: 0.86, wet: 0.74, slush: 0.84, road: 0.7 } },
  snow: { name: "Snow King", best: "Best on snow", price: 500, on: { dirt: 0.88, sand: 0.86, snow: 1.14, mud: 0.93, wet: 0.88, slush: 1.14, road: 0.8 } },
  rain: { name: "Rain King", best: "Best in the rain", price: 500, on: { dirt: 0.88, sand: 0.82, snow: 0.84, mud: 1.11, wet: 1.11, slush: 0.84, road: 0.93 } },
  road: { name: "Road slicks", best: "Best for street racing", price: 500, on: { dirt: 0.68, sand: 0.6, snow: 0.52, mud: 0.55, wet: 0.76, slush: 0.52, road: 1.07 } },
  drag: { name: "Drag Slicks", best: "Best for drag racing and top speed", price: 500, on: { dirt: 0.6, sand: 0.54, snow: 0.45, mud: 0.48, wet: 0.66, slush: 0.45, road: 1.02 } },
  drift: { name: "Drift King", best: "Best for drifting", price: 500, slide: 1.16, on: { dirt: 0.66, sand: 0.6, snow: 0.52, mud: 0.55, wet: 0.78, slush: 0.52, road: 0.97 } },      // slide: bigger angle for the same speed. Drift cars come with them
};
// How high the car sits. A real 1/10 road car has about 5 mm under it, a dirt buggy 20 to 26 mm and long springs. Low cars scrape and bounce on rough ground, tall cars only lean more on a road
const SPRINGS = {
  low: { name: "Low springs", best: "Best on roads" }, mid: { name: "Rally springs", best: "Good on both" }, tall: { name: "Tall springs", best: "Best on dirt and jumps" },
};
const SPRING_FX = {      // [grip, top speed, pull]
  rough: { low: [0.78, 0.78, 0.82], mid: [0.95, 0.96, 1], tall: [1, 1, 1] }, road: { low: [1, 1, 1], mid: [0.985, 0.99, 1], tall: [0.96, 0.98, 1] },
}, SPRING_H = { low: 0, mid: 1, tall: 2 }, ROUGH = { dirt: 1, sand: 1, snow: 1, mud: 1 };
const homeSprings = id => id === "rally" ? "mid" : SHOP[id].cls === "dirt" || id === "baja" || id === "rail" ? "tall" : "low";
const homeTire = id => SHOP[id].cls === "drift" ? "drift" : homeSprings(id) === "low" ? "road" : "dirt";      // what the car comes with
const tirePrice = (id, t) => t === "dirt" && homeTire(id) !== "dirt" ? 500 : TIRE_TYPES[t].price, springPrice = id => Math.round(40*SHOP[id].k)*10;
const springLift = (id, k) => { const d = SPRING_H[k ?? homeSprings(id)] - SPRING_H[homeSprings(id)]; return d > 0 ? d*0.14 : d*0.06; };      // how much higher the body sits
const bestSprings = (list, rough) => (rough ? ["tall", "mid", "low"] : ["low", "mid", "tall"]).find(k => list.includes(k));
// what tires and springs do to one car on this ground
function groundFx(id, tire, springs, gnd) {
  const home = homeSprings(id), rough = !!ROUGH[gnd], f = springs ? SPRING_FX[rough ? "rough" : "road"][springs].slice() : [1, 1, 1];
  if (springs && rough && home === "low" && springs !== "low") { f[0] *= 0.9; f[1] *= 0.88; f[2] *= 0.9; }      // a road car on tall springs can race on dirt, but it is still wide, flat and heavy at the bottom
  if (rough && TOPS.includes(id)) { f[0] *= 0.88; f[1] *= 0.945; f[2] *= 0.93; }      // hypercars are built for paved roads; dedicated dirt cars stay faster on dirt
  if (springs && !rough && home === "tall" && springs !== "tall") f[0] *= 0.985;
  return { grip: f[0]*TIRE_TYPES[tire].on[gnd], top: f[1], pull: f[2], h: springs ? 1 + 0.1*(SPRING_H[springs] - SPRING_H[home]) : 1, scrape: rough && springs === "low" };
}
// Top speed on paved roads with every part, in MPH (hypercars 65–75, next tier 50–64). Dirt cars and cars on dirt are not changed.
// Top hypercars share crisp road handling, with Daytona SP3 and 918 Platinum included. More speed also brings more pull, grip and brakes, so the bends can still be driven
const TOPS = ["phantom", "apollo", "tuatara", "layerup", "gt3rs", "jesko", "volt", "p918", "daytona", "spyker", "thunder"];
const FAST = { tuatara: 75, apollo: 74, gt3rs: 73, phantom: 72, jesko: 72, daytona: 71, p918: 70, layerup: 70, volt: 69, chiron: 69, spyker: 68, thunder: 67, fang: 66, viking: 66, hyper: 65,
  formula: 64, viper: 63, hellcat: 63, night: 62, slayer: 61, supra: 60, muscle: 59, turbo: 58, midnight: 57, copper: 56, wedge: 56, burnout: 55, roadster: 54, hauler: 52, wagon: 52, slide: 51, ratrod: 51, bigrig: 50 };
function zip(t, id, gnd, slides) {
  const w = { road: 1, wet: 0.75, slush: 0.4 }[gnd]; if (!w || !FAST[id] || slides || TRACK.kind === "drift") return t;
  const v0 = t.vMax, mine = carById(id).phys, like = TOPS.includes(id) ? carById("phantom").phys : mine; if (like !== mine) for (const k of ["mu", "muOff", "drive", "vMax", "I", "h"]) t[k] *= like[k]/mine[k];
  const z = t.zip = 1 + Math.max(0, FAST[id]/(like.vMax*0.0605) - 1)*w, g = 1 + (z - 1)*0.5; t.vMax *= z; t.drive *= z; t.brake *= z; t.mu *= g; t.muOff *= g;
  if (w === 1) t.vMax = Math.max(v0, Math.min(t.vMax, FAST[id]/0.0436));
  return t;
}
const SETUPS = {      // one press in the garage: the tires and gearing that suit it, and the best parts you own
  drift: { name: "Drifting", tire: "drift", gear: 0.75 }, dirt: { name: "Dirt racing", tire: "dirt", gear: 0.75 }, street: { name: "Street racing", tire: "road", gear: 1 }, drag: { name: "Drag racing", tire: "drag", gear: 1 },
};
const bestFor = id => { const c = SHOP[id].cls; return "Best for " + (c === "drift" ? "drifting" : c === "dirt" || id === "baja" || id === "rail" ? "dirt racing" : "street racing"); };
const LOOKS = {      // never changes how the car drives. index = the number given to makeCar's `look`
  wheels: { name: "Wheels", price: [0, 250, 400, 700, null, null, null, null, null, 550, 750, 850, 900, 950, 1100, 1200], lv: ["Stock", "Style 1", "Style 2", "Style 3", "Red Line", "Blue Ice", "Night Glow", "Purple Blade", "Molten", "Chrome Star", "Cyan Drift", "Gold Mesh", "Crimson Dish", "Acid Blade", "Platinum Aero", "USA Star"] },      // null: not for sale, only from a crate
  body: { name: "Paint", price: [0, 300, 500, 800, 1200, 1500], lv: ["Stock", "Style 1", "Style 2", "Style 3", "Chrome", "Pearlescent"] },
  wing: { name: "Wing", price: [0, 350, 600], lv: ["Stock", "Sport", "Big"] },
  stripe: { name: "Stripes", price: [0, 150, 250, 350, 450, 600, 650], lv: ["None", "One", "Two", "Flames", "Center", "USA", "Cyber"] },
  glow: { name: "Underglow", price: [0, 350, 350, 350, 400, 400, 450, 450, 600, 900], lv: ["None", "Ice Cyan", "Neon Pink", "Acid Lime", "Solar Gold", "Crimson Fire", "Hyper Violet", "Arctic White", "USA Glow", "Rainbow"] },
};
const PAY = [1, 0.62, 0.45, 0.32, 0.26, 0.22, 0.2, 0.2];      // share of the prize for each place: even last place pays
const START_MONEY = 500, AGAIN = [1, 0.25, 0.1];      // a race you already won pays a quarter once, and then a tenth
// what the boss of each chapter hands over: a paint job and a body kit for all your cars, and from chapter 9 on a special part that makes that part better on every car you own
const REWARDS = [null,
  { paint: "Mud Splash", kit: "Mud Boss" }, { paint: "Canyon Sunset", kit: "Trail Rack" }, { paint: "Snowstorm", kit: "Snow Plow" }, { paint: "Loud Lights", kit: "Sound Truck" }, { paint: "Shark Bite", kit: "Pirate Cannons" }, { paint: "Hazard", kit: "Digger" }, { paint: "Neon Street", kit: "Street Drift" }, { paint: "Champion Check", kit: "Twin Fins" },
  { paint: "Rewind", kit: "Tape Deck", part: "gears", name: "Rewind Gears" }, { paint: "Thunderhead", kit: "Storm Chaser", part: "battery", name: "Lightning Battery" }, { paint: "Ice Crystal", kit: "Yeti Horns", part: "tires", name: "Yeti Claws" }, { paint: "Big Top", kit: "Circus Cannon", part: "shocks", name: "Cannon Shocks" }, { paint: "Skeleton", kit: "Ghost Ship", part: "shell", name: "Ghost Shell" },
  { paint: "Stealth", kit: "Spy Gadgets", part: "motor", name: "Silent Motor" }, { paint: "Alien Glow", kit: "Flying Saucer", part: "esc", name: "UFO Control" }, { paint: "Dragon Scales", kit: "Dragon", part: "diff", name: "Dragon Diff" }, { paint: "Circuit Board", kit: "Robot", part: "servo", name: "Robot Servo" }, { paint: "Galaxy", kit: "Rocket", part: "brakes", name: "Golden Brakes" }];
const SPECIAL_FX = 0.6;      // steps

// Crates (js/crates.js). Every crate has its own key: one for every `wins` career wins, and `free` keys to start with. Keys are won, or bought in the Shop with race money (KEY_PRICE), never with real money.
// `spin` is the prize wheel in order: [prize, chance out of 1000, ...]. The chances add up to 1000 and the crate page shows them. `sub`: money instead of a prize you already have. `goal`: a bonus every n crates opened
const CRATE_CAR = "wedge", CRATE_CAR_PAY = 5000, CRATE_COLOR = { phantom: "#8a3df0", fang: "#1fae5a", rboss: "#f08a1f", dbug: "#f2c418" };      // `car` in CRATES: a crate with its own car
// paint jobs that only come out of a crate (look.paint, after the 18 of the story bosses; drawn in js/cars.js). They fit every car
const CRATE_PAINT = { 19: { name: "Black Gold", crate: "pro" }, 20: { name: "Color Shift", crate: "champ" }, 21: { name: "Purple Venom", crate: "elite" }, 22: { name: "Lava Core", crate: "legend" }, 23: { name: "24K Gold Chrome", shop: 1 }, 24: { name: "Stars & Stripes", free: 1 }, 25: { name: "Miami Nights", free: 1 }, 26: { name: "Coast Heritage", free: 1 }, 27: { name: "Emerald Gold", free: 1 }, 28: { name: "Cyber Grid", free: 1 }, 29: { name: "Sakura Drift", free: 1 }, 30: { name: "Stealth Carbon", free: 1 } }, PAINT_MAX = 30;
const PRO_KITS = { 19: { name: "True Widebody", free: 1 }, 20: { name: "Race Rear Diffuser", free: 1 }, 21: { name: "Drag Blower", free: 1 }, 22: { name: "Endurance Roof Fin", free: 1 } }, KIT_MAX = 22;
const CRATES = {
  street: { name: "Street Crate", key: "Street Key", wins: 5, was: [3, 3], free: 1, wheel: 4, sub: 250, car: "dbug", carPay: 1000, goal: { n: 50, key: "pro" }, spin: [["cash", 140, 100], ["look", 130], ["cash", 250, 200], ["wheel", 100], ["cash", 220, 400], ["key", 69], ["cash", 81, 800], ["car", 10]] },
  pro: { name: "Pro Crate", key: "Pro Key", wins: 20, was: [10, 15], free: 0, wheel: 5, paint: 19, sub: 900, car: "rboss", goal: { n: 20, key: "champ" }, spin: [["cash", 271, 400], ["tire", 80], ["cash", 240, 700], ["wheel", 100], ["cash", 120, 1200], ["up", 60, 1], ["key", 50], ["cash", 37, 2500], ["paint", 40], ["car", 2]] },
  champ: { name: "Champion Crate", key: "Champion Key", wins: 40, was: [25, 30], free: 0, wheel: 6, paint: 20, sub: 3000, car: "wedge", goal: { n: 10, key: "elite" }, spin: [["cash", 260, 1500], ["springs", 70], ["cash", 225, 2500], ["wheel", 130], ["cash", 120, 4000], ["up", 70, 3], ["key", 40], ["cash", 30, 8000], ["paint", 50], ["car", 5]] },
  elite: { name: "Elite Crate", key: "Elite Key", wins: 60, free: 0, wheel: 7, paint: 21, sub: 6000, car: "fang", carPay: 15000, goal: { n: 10, key: "legend" }, spin: [["cash", 260, 4000], ["springs", 62], ["cash", 220, 7000], ["wheel", 130], ["cash", 110, 12000], ["up", 80, 5], ["key", 40], ["cash", 28, 25000], ["paint", 60], ["car", 10]] },
  legend: { name: "Legend Crate", key: "Legend Key", wins: 100, free: 0, wheel: 8, paint: 22, sub: 15000, car: "phantom", carPay: 40000, goal: { n: 5, pay: 50000 }, spin: [["cash", 270, 10000], ["wheel", 140], ["cash", 210, 18000], ["up", 90, 8], ["cash", 110, 30000], ["key", 50], ["cash", 30, 75000], ["paint", 80], ["car", 20]] },
};
// a key costs more than its crate pays back on average, also when you already have every prize (about 330, 1,020, 3,850, 10,200 and 29,600)
const KEY_PRICE = { street: 500, pro: 2000, champ: 8000, elite: 30000, legend: 100000 };
const Career = (() => {
  // wheels out of a crate fit every car you own
  const crateWheels = d => { for (const k in CRATES) if (d.crate.g[k]) for (const id in d.cars) if (!d.cars[id].looks.wheels.includes(CRATES[k].wheel)) d.cars[id].looks.wheels.push(CRATES[k].wheel); };
  const KEY = "rc_career2", OLD_KEY = "rc_career", clampI = (v, lo, hi, d) => Number.isFinite(+v) ? Math.max(lo, Math.min(hi, Math.round(+v))) : d, own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  // parts = the best level you own. fit = a lower level you put back on; a part that is not in fit has its best level on the car
  const worn = c => Object.fromEntries(PARTS.map(p => [p.id, Math.min(c.parts[p.id], c.fit[p.id] ?? PART_MAX)]));
  const newCar = id => ({ parts: Object.fromEntries(PARTS.map(p => [p.id, 0])), fit: {}, gear: 0.5, tire: homeTire(id), tires: [homeTire(id)], springs: homeSprings(id), springSets: [homeSprings(id)], useParts: true, color: COLORS[0], look: { wheels: 0, body: 0, wing: 0, stripe: 0, glow: 0, paint: 0, kit: 0 }, looks: { wheels: [0], body: [0], wing: [0], stripe: [0], glow: [0] } });
  // w: career wins, n: opened, b: bonus keys, g: 1 when its wheels are won, p: 1 when its paint job is won, sum: money it gave. Saves from before the prize wheel got the wheels with their first crate
  const crateSave = q => { const each = (o, max, f) => Object.fromEntries(Object.keys(CRATES).map(k => [k, clampI(plain(o)[k], 0, max, f ? f(k) : 0)])), n = each(q.n, 1e6), w = clampI(q.w, 0, 1e6, 0), b = each(q.b, 1e6);
    if (q.v !== 3) for (const k in CRATES) if (CRATES[k].was) b[k] += Math.floor(w/CRATES[k].was[q.v === 2 ? 1 : 0]) - Math.floor(w/CRATES[k].wins);      // keys took fewer wins before (`was`, in saves of version 1 and 2): the ones already earned stay
    return { w, n, b, g: each(q.g, 1, k => !q.g && n[k] ? 1 : 0), p: each(q.p, 1), sum: clampI(q.sum, 0, 9999999, 0), v: 3 }; };
  const fresh = () => ({ v: 2, slk: 1, got: {}, size: SIZE_TAG, team: "Team Rush", money: START_MONEY, earned: 0, car: "sct", cars: { sct: newCar("sct") }, done: {}, cups: {}, story: {}, daily: {}, gift: {}, crate: crateSave({}), stats: { races: 0, wins: 0, jumps: 0 } });
  const plain = o => o && typeof o === "object" && !Array.isArray(o) ? o : {};
  function clean(raw) {                                  // never trust a save: wrong values turn into sensible ones
    const r = plain(raw), d = fresh(); if (r.v !== 1 && r.v !== 2) return d;
    const rawTeam = String(r.team || d.team).replace(/\s+/g, " ").trim().slice(0, 18);
    d.team = !rawTeam || (typeof nameBad === "function" && nameBad(rawTeam)) ? "Team Rush" : rawTeam; d.money = clampI(r.money, 0, 999999999, START_MONEY); d.earned = clampI(r.earned, 0, 99999999999, 0);
    d.crate = crateSave(plain(r.crate));
    for (const id of Object.keys(plain(r.cars))) {
      if (!own(SHOP, id)) continue; const q = plain(r.cars[id]), c = newCar(id);
      for (const p of PARTS) { const lv = c.parts[p.id] = clampI(plain(q.parts)[p.id], 0, PART_MAX, 0), f = plain(q.fit)[p.id]; if (Number.isInteger(f) && f >= 0 && f < lv) c.fit[p.id] = f; }
      c.gear = Number.isFinite(q.gear) ? Math.max(0, Math.min(1, q.gear)) : 0.5;
      c.tires = Object.keys(TIRE_TYPES).filter(t => c.tires.includes(t) || Array.isArray(q.tires) && q.tires.includes(t)); c.tire = c.tires.includes(q.tire) ? q.tire : homeTire(id); if (!r.slk && (id === "viking" ? c.tire === "drift" || c.tire === "dirt" : SHOP[id].cls === "drift" && c.tire === "dirt")) c.tire = homeTire(id);      // once: drift cars from old saves still had knobby tires on, and Viking One is a super car now
      if (own(SPRINGS, q.springs)) { c.springSets = Object.keys(SPRINGS).filter(k => c.springSets.includes(k) || Array.isArray(q.springSets) && q.springSets.includes(k)); if (c.springSets.includes(q.springs)) c.springs = q.springs; }
      else {      // a save from before springs: a road car gets its road tires, and a car that already had everything has every set of springs too
        if (homeTire(id) === "road" && c.tire === "dirt") c.tire = "road";
        if (c.tires.length === Object.keys(TIRE_TYPES).length && PARTS.every(p => c.parts[p.id] === PART_MAX)) c.springSets = Object.keys(SPRINGS);
      }
      c.useParts = typeof q.useParts === "boolean" ? q.useParts : lsGet("rc_parts") !== "0";
      c.color = COLORS.includes(q.color) ? q.color : COLORS[0];
      for (const k in LOOKS) { const n = LOOKS[k].price.length, L = plain(q.looks)[k]; c.looks[k] = [0]; if (Array.isArray(L)) for (let i = 1; i < n; i++) if (L.includes(i)) c.looks[k].push(i); const w = plain(q.look)[k]; c.look[k] = c.looks[k].includes(w) ? w : 0; }
      for (const k of ["paint", "kit"]) c.look[k] = clampI(plain(q.look)[k], 0, k === "paint" ? PAINT_MAX : KIT_MAX, 0);
      for (const k of ["main", "trim"]) { const n = clampI(plain(q.look)[k], 0, COLORS.length, 0); if (n) c.look[k] = n; }      // the two colors
      d.cars[id] = c;
    }
    crateWheels(d);
    d.car = own(d.cars, r.car) ? r.car : "sct";
    for (const k of ["cups", "story", "daily", "gift"]) d[k] = { ...plain(r[k]) }; if (d.story.paidCash != null) d.story.paidCash = clampI(d.story.paidCash, 0, 999999999, 0); d.gift.sum = clampI(d.gift.sum, 0, 9999999, 0); if (Number.isFinite(+d.gift.ts) && +d.gift.ts > 0) d.gift.ts = Math.round(+d.gift.ts); else delete d.gift.ts;
    const rawDone = plain(r.done);
    for (const id of Object.keys(rawDone)) {
      const v = plain(rawDone[id]);
      const e = { won: !!v.won, best: clampI(v.best, 0, 99, 99), n: clampI(v.n, 0, 1e6, 0) }; if (e.won) e.w = clampI(v.w, 1, 1e6, 1);
      if (Number.isFinite(+v.score) && +v.score > 0) e.score = Math.round(+v.score);
      if (Number.isFinite(+v.lap) && +v.lap > 0) e.lap = +Number(v.lap).toFixed(3);
      d.done[id] = e;
    }
    d.size = SIZE_TAG; if (r.size !== SIZE_TAG) for (const k in d.done) if (d.done[k] && typeof d.done[k] === "object") delete d.done[k].lap;      // best laps from another track size
    if (r.v === 1 && (d.earned > 0 || clampI(plain(r.stats).races, 0, 1e7, 0) > 0)) d.story = { ...d.story, s2: 1, sea: 2, news: 1 };      // was already playing when the new chapters came: they are open, and the story goes on there
    let maxGot = d.story && d.story.s2 ? 8 : 0;
    for (let i = 1; i < REWARDS.length; i++) if (plain(r.got)["c" + i] || d.done["c" + i + "-b"] && d.done["c" + i + "-b"].won) maxGot = Math.max(maxGot, i);
    for (let i = 1; i <= maxGot; i++) d.got["c" + i] = 1;
    for (const id in d.cars) for (const k of ["paint", "kit"]) { const n = d.cars[id].look[k], q = k === "paint" ? CRATE_PAINT[n] : PRO_KITS[n]; if (n && !(q ? (q.free ? true : q.shop ? (d.story.vip_pass || d.story.gold_paint) : d.crate.p[q.crate]) : d.got["c" + n])) d.cars[id].look[k] = 0; }
    for (const k in d.stats) d.stats[k] = clampI(plain(r.stats)[k], 0, 9999999, 0);
    return d;
  }
  let rev = 0;
  let s, moved = null; { const now = lsGet(KEY), old = now == null ? lsGet(OLD_KEY) : null; let o = null; try { o = JSON.parse(now ?? old ?? "null"); } catch {} try { s = clean(o); } catch { s = fresh(); }
    if (o && o.v === 1 && lsSet(KEY, JSON.stringify(s))) moved = { from: now ?? old, to: lsGet(KEY) }; }      // saves from before the new chapters. js/account.js wants to know that nothing was played since
  let quiet = false, saveWarned = false;      // openCrates saves once at the end, not once for every crate
  function save() {
    if (quiet) return; rev++;
    try { localStorage.setItem(KEY, JSON.stringify(s)); }
    catch { if (!saveWarned) { saveWarned = true; if (typeof flash === "function") flash("STORAGE FULL — SAVE MAY NOT KEEP LOCALLY", 3000); } }
    emit("career", { why: "save" });
  }
  const exists = id => CARS.some(c => c.id === id), has = id => own(s.cars, id), mine = id => s.cars[id || s.car];

  // ---------- money ----------
  function earn(n) { if (!Number.isFinite(n) || n <= 0) return 0; n = Math.max(0, Math.round(n)); s.money = Math.min(999999999, s.money + n); s.earned = Math.min(99999999999, s.earned + n); save(); return n; }
  function pay(n) { if (!(n >= 0) || s.money < n) return false; s.money -= n; if (s.story && s.story.paidCash > 0) s.story.paidCash = Math.max(0, s.story.paidCash - n); save(); emit("ui", { kind: "buy" }); return true; }
  const partPrice = (id, part, lv) => Math.round(partById(part).base*PART_COST[lv]*SHOP[id].k/10)*10;
  // the two best steps come with the story: step 5 at chapter 6, step 6 at chapter 11
  const beat = id => !!plain(s.done[id]).won;
  function hasReward(n) {
    if (n <= 0 || n >= REWARDS.length) return false;
    if (s.got["c" + n] || beat("c" + n + "-b")) return true;
    if (n <= 8 && s.story && s.story.s2) return true;
    for (let k = n + 1; k < REWARDS.length; k++) if (s.got["c" + k] || beat("c" + k + "-b")) return true;
    return false;
  }
  const hasPaint = n => CRATE_PAINT[n] ? (CRATE_PAINT[n].free ? true : CRATE_PAINT[n].shop ? !!(s.story && (s.story.vip_pass || s.story.gold_paint)) : !!s.crate.p[CRATE_PAINT[n].crate]) : hasReward(n);
  const hasKit = n => PRO_KITS[n] ? true : hasReward(n);
  const stepOpen = lv => lv < 4 || hasReward(18) || (lv === 4 ? hasReward(5) || !!s.story.s2 : hasReward(10)), stepWhere = lv => "chapter " + (lv === 4 ? 6 : 11);
  // the special part of a chapter, for one kind of part: { n, name } or null
  const special = part => { const n = REWARDS.findIndex(q => q && q.part === part); return n > 0 && hasReward(n) ? { n, name: REWARDS[n].name } : null; };
  function reward(n) { if (!REWARDS[n] || s.got["c" + n]) return null; s.got["c" + n] = 1; save(); return REWARDS[n]; }
  function wear(id, k, n) { const c = s.cars[id]; if (!c || k !== "paint" && k !== "kit" || !Number.isInteger(n) || n && !(k === "paint" ? hasPaint(n) : hasKit(n))) return false; c.look[k] = n; if (typeof me !== "undefined" && !ev && me.car === id) { me.look = { ...c.look }; if (typeof recolorMine === "function") recolorMine(); } save(); return true; }
  function buyCar(id) { if (!own(SHOP, id) || SHOP[id].crate || SHOP[id].vip || !exists(id) || has(id) || s.money < SHOP[id].price) return false; s.cars[id] = newCar(id); crateWheels(s); s.cars[id].color = COLORS[Object.keys(s.cars).length % FIRST_COLORS]; s.car = id; if (typeof me !== "undefined" && !ev) { me.car = id; me.color = s.cars[id].color; me.look = { ...s.cars[id].look }; lsSet("rc_car", id); lsSet("rc_color", me.color); if (typeof recolorMine === "function") recolorMine(); } return pay(SHOP[id].price); }
  function giveCar(id) { if (!own(SHOP, id) || !exists(id) || has(id)) return false; s.cars[id] = newCar(id); crateWheels(s); s.cars[id].color = CRATE_COLOR[id] || COLORS[Object.keys(s.cars).length % FIRST_COLORS]; save(); return true; }      // a present from the owner: free, crate cars too, and you keep driving the car you had
  function buyPart(id, part) { const c = s.cars[id]; if (!c || !partById(part)) return false; const lv = c.parts[part] + 1; if (lv > PART_MAX || !stepOpen(lv) || s.money < partPrice(id, part, lv)) return false; c.parts[part] = lv; delete c.fit[part]; c.useParts = true; setQuick(true, id); return pay(partPrice(id, part, lv)); }
  function fitPart(id, part, lv) { const c = s.cars[id]; if (!c || !partById(part) || !Number.isInteger(lv) || lv < 0 || lv > c.parts[part]) return false; if (lv === c.parts[part]) delete c.fit[part]; else c.fit[part] = lv; c.useParts = true; setQuick(true, id); save(); return true; }      // swap to any level you own, free
  const setupIs = (id, k) => { const c = s.cars[id], S = SETUPS[k]; return !!c && c.tire === S.tire && c.springs === bestSprings(c.springSets, k === "dirt") && Math.abs(c.gear - S.gear) < 0.01 && !Object.keys(c.fit).length; };
  function setUp(id, k) { const c = s.cars[id], S = own(SETUPS, k) && SETUPS[k]; if (!c || !S) return false; c.fit = {}; c.gear = S.gear; c.useParts = true; setQuick(true, id); const got = c.tires.includes(S.tire); if (got) c.tire = S.tire; c.springs = bestSprings(c.springSets, k === "dirt"); save(); return setUpNeeds(id, k) === ""; }
  // what is still missing for a setup: "tires", "springs" or nothing
  const setUpNeeds = (id, k) => { const c = s.cars[id]; return k === "dirt" && bestSprings(c.springSets, true) === "low" ? "springs" : c.tires.includes(SETUPS[k].tire) ? "" : "tires"; };
  function fitSprings(id, k) { const c = s.cars[id]; if (!c || !own(SPRINGS, k)) return false; const had = c.springSets.includes(k); if (!had && s.money < springPrice(id)) return false; if (!had) c.springSets.push(k); c.springs = k; c.useParts = true; setQuick(true, id); if (!had) return pay(springPrice(id)); save(); return true; }
  function buyTire(id, t) { const c = s.cars[id]; if (!c || !own(TIRE_TYPES, t)) return false; c.useParts = true; setQuick(true, id); if (!c.tires.includes(t)) { if (s.money < tirePrice(id, t)) return false; c.tires.push(t); c.tire = t; return pay(tirePrice(id, t)); } c.tire = t; save(); return true; }
  function buyLook(id, k, i) { const c = s.cars[id]; if (!c || !own(LOOKS, k) || !Number.isInteger(i) || i < 0 || i >= LOOKS[k].price.length) return false; if (!c.looks[k].includes(i)) { if (LOOKS[k].price[i] == null || s.money < LOOKS[k].price[i]) return false; c.looks[k].push(i); c.look[k] = i; if (typeof me !== "undefined" && !ev && me.car === id) { me.look = { ...c.look }; if (typeof recolorMine === "function") recolorMine(); } return pay(LOOKS[k].price[i]); } c.look[k] = i; if (typeof me !== "undefined" && !ev && me.car === id) { me.look = { ...c.look }; if (typeof recolorMine === "function") recolorMine(); } save(); return true; }

  // ---------- parts change the driving ----------
  // what the car is driving on, for tyre choice
  function ground(trackId, wx) { const d = TRACKS.find(t => t.id === trackId) || TRACK, th = THEMES[d.theme]; const road = th.paved || d.kind === "drift"; return wx === "snow" || d.theme === "snow" ? road ? "slush" : "snow" : wx === "rain" ? road ? "wet" : "mud" : road ? "road" : d.theme === "desert" || d.theme === "beach" ? "sand" : "dirt"; }
  function drop(t, f) { t.mu *= f.grip; t.muOff *= f.grip; t.vMax *= f.top; t.drive *= f.pull; t.h *= f.h; t.scrape = f.scrape; return t; }
  // a car just as it comes, on this ground: its own tires and springs. On the ground it is made for nothing changes
  function stock(t, id, gnd) { const f = groundFx(id, homeTire(id), homeSprings(id), gnd); f.grip /= Math.max(...Object.values(TIRE_TYPES[homeTire(id)].on)); return zip(drop(t, f), id, gnd); }
  function tune(t, c, gnd, id) {
    const p = {}; for (const q of PARTS) p[q.id] = (PART_FX[c.parts[q.id]] || 0) + (c.extra && special(q.id) ? SPECIAL_FX : 0);
    t.drive *= (1 + p.motor*0.075 + p.gears*0.02)*(1 + p.esc*0.025)*(1 + p.shell*0.012)*(1 + p.charger*0.032); t.vMax *= (1 + p.battery*0.045 + p.gears*0.012)*(1 + p.shell*0.008)*(1 + p.charger*0.01);
    t.vMax *= 0.93 + 0.14*c.gear; t.drive *= 1.1 - 0.2*c.gear;
    const m = (1 + p.tires*0.04 + p.shocks*0.012)*(1 + p.diff*0.013); t.mu *= m; t.muOff *= m; t.slide = TIRE_TYPES[c.tire].slide || 1;
    t.h *= (1 - p.shocks*0.07)*(1 - p.shell*0.02); t.I *= (1 - p.servo*0.05)*(1 - p.diff*0.015); t.maxDelta *= 1 + p.servo*0.035; t.brake *= (1 + p.tires*0.03)*(1 + p.brakes*0.05);
    t.stop = p.brakes; if (gnd) zip(drop(t, groundFx(id, c.tire, c.springs, gnd)), id, gnd, ev && ev.type === "drift"); return t;
  }
  // parts outside the career: per-car toggle stored in s.cars[id].useParts (synced in rc_career)
  const kindOf = id => Object.keys(SETUPS).find(k => setupIs(id, k)) || "mine";
  function quick(id = me.car) { if (!has(id)) return "basic"; const c = s.cars[id], k = kindOf(id); if (c.useParts === false) return "basic"; const any = Object.values(worn(c)).some(v => v > 0) || c.tire !== homeTire(id) || c.springs !== homeSprings(id) || Math.abs(c.gear - 0.5) > 0.01 || k !== "mine"; return c.useParts && any ? k : "basic"; }
  // how far the car is built up in this race, for the leaderboard: 0 = basic parts, 1 = upgraded, 2 = maxed out. A drag race only counts parts up to its limit, so there a car at the limit is maxed out
  function tuned() {
    if (!has(me.car) || (!ev && quick() === "basic")) return 0; const cap = ev ? ev.cap ?? PART_MAX : PART_MAX, full = ev && ev.type === "drag" ? cap : PART_MAX, lv = Object.values(worn(s.cars[me.car])).map(v => Math.min(v, cap));
    return lv.every(v => v >= full) ? 2 : lv.some(v => v > 0) ? 1 : 0;
  }
  function setQuick(on2, id = me.car) { if (has(id)) { s.cars[id].useParts = !!on2; save(); } lsSet("rc_parts", on2 ? "1" : "0"); }
  const quickOn = () => !ev && quick() !== "basic";      // online too: your car drives the way you built it
  let qKey = "";
  function quickTick() { const k = ev ? "ev" : me.car + "|" + TRACK.id + "|" + WX + (quickOn() ? "|" + rev : ""); if (k === qKey) return; qKey = k; applyCarPhysics(); if (state === "menu" && !ev) renderCarPicker(); if (!ev) { best = recordOf(); ghost = ghostData(); } }  // every frame: the car always has the right parts for the mode, track and weather
  function phys(t) {
    if (quickOn()) { const c = s.cars[me.car]; tune(t, { ...c, parts: worn(c), extra: true }, ground(TRACK.id, WX), me.car); return; }
    if (!ev || !has(me.car)) { stock(t, me.car, ground(TRACK.id, WX)); return; }
    const c = s.cars[me.car], cap = ev.cap ?? PART_MAX;
    if (cap === 0) { const zero = Object.fromEntries(PARTS.map(p => [p.id, 0])); tune(t, { parts: zero, gear: 0.5, tire: homeTire(me.car), springs: homeSprings(me.car) }, ground(ev.track, ev.wx), me.car); return; }
    const eff = { ...c, extra: cap === PART_MAX, parts: Object.fromEntries(Object.entries(worn(c)).map(([k, v]) => [k, Math.min(v, cap)])) };
    if (ev.type === "drift") { eff.tire = "drift"; eff.springs = null; }      // slide shows: everybody gets slide tires, and springs don't count
    tune(t, eff, ground(ev.track, ev.wx), me.car);
    if (ev.type === "drift") t.slide = Math.max(t.slide || 1, TIRE_TYPES.drift.slide);
  }      // ev.cap: a cup's parts limit (0 = stock truck)
  // the bars in the garage. `change` tries something out before buying, e.g. { parts: { motor: 2 } } or { gear: 1 }
  function stats(id, change = {}) {
    const has2 = has(id) && !change.stock, base = has2 ? s.cars[id] : newCar(id), c = { ...base, extra: has2, ...change, parts: { ...worn(base), ...change.parts } }, t = tune({ ...TIRE_BASE, ...carById(id).phys }, c, null), f = (v, lo, hi) => Math.max(0.05, (v - lo)/(hi - lo));
    const r = { speed: f(t.vMax, 560, 1010), power: f(t.drive, 1150, 2450), grip: f(t.mu, 0.86, 1.3), handling: f(1/(t.I*Math.sqrt(t.h)), 0.0014, 0.0042) }, o = {}; for (const k in r) o[k] = Math.min(1, r[k]/1.35);      // bars: full = the best car with every part
    o.rating = Math.round(100 + 900*(r.speed*0.3 + r.power*0.25 + r.grip*0.3 + Math.min(1.1, r.handling)*0.15) + 5*t.stop); return o;
  }
  // the numbers of your car for this race with the right tires and middle gears: what story rivals are measured against
  function refPhys(id, gnd) { const c = s.cars[id], tire = Object.keys(TIRE_TYPES).filter(k => k !== "drift" && k !== "drag").sort((a, b) => TIRE_TYPES[b].on[gnd] - TIRE_TYPES[a].on[gnd])[0]; const springs = bestSprings(ROUGH[gnd] ? ["tall"] : c.springSets, !!ROUGH[gnd]); return tune({ ...TIRE_BASE, ...carById(id).phys }, { gear: 0.5, tire, springs, parts: worn(c), extra: true }, gnd, id); }
  // is this car right for this ground, the way it is now? { v: 1 = perfect, say: what is wrong, need: "springs" | "tires" | "" }
  function fits(id, gnd, plain) {
    const c = !plain && s.cars[id], tire = c ? c.tire : homeTire(id), sp = c ? c.springs : homeSprings(id), f = groundFx(id, tire, sp, gnd), top = Math.max(...Object.keys(TIRE_TYPES).map(k => TIRE_TYPES[k].on[gnd])), slip = TIRE_TYPES[tire].on[gnd]/top < 0.8, N = { dirt: "dirt", sand: "sand", snow: "snow", mud: "mud", wet: "a wet road", slush: "snow", road: "roads" }[gnd];
    return { v: f.grip/top*f.top, low: f.scrape, slip, say: f.scrape && slip ? "Too low for " + N + ", and the tires slip" : f.scrape ? "Too low for " + N + ", it scrapes" : slip ? "Wrong tires for " + N : "", need: f.scrape ? "springs" : slip ? "tires" : "" };
  }
  const fitWord = v => v > 0.93 ? "great" : v > 0.8 ? "good" : v > 0.66 ? "okay" : "bad";

  // ---------- one event ----------
  // ev: { id, name, track: TRACKS id, laps, type: "race"|"duel"|"clock"|"knock"|"jump"|"drift", wx: "clear"|"rain"|"snow"|"night", prize, first (bonus for the first win), car (force one owned car),
  //       rivals: [{ name, color, car, skill 0..3, look, boss }], goal (seconds or points, for clock/jump/drift), done(res) called when the player presses Continue, back() called when they leave }
  let ev = null, before = null, watch = null, res = null;
  // pick cars matching the TRACK surface (dirt cars on dirt, drift cars on drift, supercars on street) at the player's tier
  function sameTierCars(carId, trackId) {
    const tr = trackId ? TRACKS.find(q => q.id === trackId) : null;
    const cls = tr ? (tr.kind === "drift" ? "drift" : (tr.theme && THEMES[tr.theme].paved ? "super" : "dirt")) : (SHOP[carId] && SHOP[carId].cls || "dirt");
    const k0 = SHOP[carId] && SHOP[carId].k || 1;
    return Object.keys(SHOP).filter(id => exists(id) && SHOP[id].cls === cls && id !== carId).sort((a, b) => Math.abs(SHOP[a].k - k0) - Math.abs(SHOP[b].k - k0)).slice(0, 8);
  }
  // give every Career rival distinct paint, rims, underglow, stripes & finish (never cloning the player's exact look)
  function rivalLook(seed, base, mine, boss) {
    let h = 2166136261; for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
    const pick = n => { h = Math.imul(h ^ (h >>> 15), 2246822507) + 3266489917 | 0; return ((h >>> 0) % n); };
    const diff = (max, avoid, min = 1) => { let v = min + pick(max - min + 1); if (v === avoid) v = min + ((v - min + 1) % (max - min + 1)); return v; };
    const ml = mine || {}, out = { ...(base || {}) };
    if (!out.wheels) out.wheels = diff(15, ml.wheels | 0, 1);
    if (!out.glow) out.glow = pick(5) > 0 ? diff(9, ml.glow | 0, 1) : 0;      // 80% of rivals rock neon underglow
    if (!boss) {
      if (!out.main) out.main = diff(COLORS.length, ml.main | 0, 1);
      if (!out.trim) out.trim = diff(COLORS.length, ml.trim | 0, 1);
      if (!out.body) out.body = pick(6);
      if (!out.stripe) out.stripe = pick(7);
      if (!out.wing) out.wing = pick(3);
      if (!out.paint && pick(10) < 5) {
        const cool = [1, 2, 3, 4, 5, 6, 7, 8, 19, 20, 21, 22, 24, 25, 26, 27, 28, 29, 30];
        let p = cool[pick(cool.length)]; if (p === (ml.paint | 0)) p = cool[(cool.indexOf(p) + 1) % cool.length];
        out.paint = p;
      }
      if (!out.kit && pick(10) < 3) out.kit = [19, 20, 22][pick(3)];
    }
    return out;
  }
  function start(e) {
    const k = TRACKS.findIndex(t => t.id === e.track); if (k < 0) { console.error("no such track", e.track); return false; }
    const id = e.car && has(e.car) ? e.car : s.car; if (!exists(id)) return false;
    initAudio(); if (channel) { leaveRoom(); isPublic = false; }
    if (!before) before = { car: me.car, color: me.color, look: me.look ? { ...me.look } : me.look, track: curTrack, name: me.name };
    ev = e; res = null; LAPS = e.laps || 3; solo = true;
    me.name = me.name || lsGet("rc_name") || "You"; me.car = id; me.color = s.cars[id].color; me.look = { ...s.cars[id].look }; recolorMine();
    setTrack(k, !!e.rev); lsSet("rc_track", String(before.track)); if (typeof setWeather === "function") setWeather(e.wx || "clear", e.storm);
    best = recordOf(); ghost = null; applyCarPhysics();
    for (const q of [...others.keys()]) if (others.get(q).bot) others.delete(q);
    botLevel = (e.rivals || []).length ? "career" : null;
    const onDirt = !(TRACKS[k].theme && THEMES[TRACKS[k].theme].paved);
    const peers = sameTierCars(id, e.track);
    (e.rivals || []).slice(0, 7).forEach((r, i) => {
      let rCar = exists(r.car) ? r.car : "buggy";
      if (!r.boss && peers.length && ((onDirt && SHOP[rCar] && SHOP[rCar].cls !== "dirt") || (rCar === id && i % 2 === 0))) rCar = peers[(i + k) % peers.length];
      const look = rivalLook((e.id || "ev") + ":" + r.name + ":" + i, r.look, me.look, !!r.boss);
      const col = r.color && r.color !== me.color ? r.color : COLORS[(look.main ? look.main - 1 : i) % COLORS.length];
      others.set("bot" + i, { bot: true, lvl: botSkill(r.skill ?? 1), pace: 1, name: r.name, color: col, car: rCar, look, boss: !!r.boss, x: null });
    });
    watch = { clean: 0, dirty: false, jumps: 0, crashes: 0, bestLap: 0 };
    hostStart(); emit("career", { why: "start", ev }); return true;
  }
  on("lap", d => { if (!watch) return; if (!watch.dirty) watch.clean++; watch.dirty = false; watch.bestLap = watch.bestLap ? Math.min(watch.bestLap, d.time) : d.time; });
  on("land", d => { if (watch && d.clean && d.airT > 0.6) watch.jumps++; }); on("crash", () => { if (watch) { watch.crashes++; watch.dirty = true; } }); on("reset", () => { if (watch && state === "race") watch.dirty = true; });
  setInterval(() => { if (watch && state === "race" && me.off && !me.air) watch.dirty = true; }, 150);
  // called by showResults() when you are over the line, or by js/events.js for the other race types: finish({ won, place, of, score })
  function finish(over = {}) {
    if (!ev || res) return res;
    const r = racers(), place = over.place ?? r.findIndex(p => p.id === myId) + 1, of = over.of ?? r.length, won = over.won ?? place === 1, old = plain(s.done[ev.id]), again = !!old.won, cut = again ? AGAIN[Math.min(2, old.w || 1)] : 1, tries = again ? 1 : Math.max(0.4, 1 - 0.12*clampI(old.n, 0, 99, 0));      // losing pays too, but a little less every time
    const base = Math.round((ev.prize || 200)*(over.share ?? PAY[place - 1] ?? 0.2)*(won ? cut : again ? cut*0.5 : tries)/5)*5, w = watch || { clean: 0, jumps: 0 };
    const lines = [[again ? "Prize (you won this before)" : "Prize", base]]; const small = v => Math.max(1, Math.round(v*cut)); if (w.clean) lines.push(["Clean laps x" + w.clean, small(w.clean*15)]); if (w.jumps) lines.push(["Big clean jumps x" + Math.min(8, w.jumps), small(Math.min(8, w.jumps)*5)]); if (won && !again && ev.first) lines.push(["First win bonus", ev.first]);
    for (const l of over.lines || []) lines.push(l); if (typeof Live !== "undefined" && Live.boost > 1) lines.push(["Money event x" + Live.boost, lines.reduce((a, l) => a + l[1], 0)*(Live.boost - 1)]);
    let total = lines.reduce((a, l) => a + l[1], 0);
    if (s.story && s.story.vip_pass && total > 0) { lines.push(["Pro VIP 2× Cash", total]); total *= 2; }
    res = { ev, place, of, won, first: won && !again, time: me.time, laps: myLaps.slice(), bestLap: w.bestLap, clean: w.clean, jumps: w.jumps, score: over.score, order: r, lines, total };
    const d = s.done[ev.id] = { won: !!old.won || won, best: Math.min(old.best || 99, place), n: clampI(old.n, 0, 1e6, 0) + 1 }; if (old.won || won) d.w = (old.won ? old.w || 1 : 0) + (won ? 1 : 0); if (over.score != null) d.score = Math.max(old.score || 0, over.score); else if (old.score) d.score = old.score;
    const bm = won && /^c(\d+)-b$/.exec(ev.id);
    if (bm) { const cn = +bm[1]; for (let m = 1; m <= cn && m < REWARDS.length; m++) s.got["c" + m] = 1; if (cn === 8) { s.story = plain(s.story); s.story.s2 = 1; s.story.sea = 2; } }
    if (w.bestLap) d.lap = Math.min(old.lap || 1e9, +w.bestLap.toFixed(3)); else if (old.lap) d.lap = old.lap;
    s.stats.races++; if (won) { s.stats.wins++; s.crate.w += (s.story && s.story.vip_pass ? 2 : 1); } s.stats.jumps += w.jumps; earn(total);
    if (typeof careerResults === "function") careerResults(res); else { alertless(res); }
    emit("career", { why: "result", res }); return res;
  }
  function alertless(r) { flash((r.won ? "YOU WIN! " : "PLACE " + r.place + "  ") + "+$" + r.total, 3000); }
  const retry = () => { const e = ev; if (e) { show("results", false); start(e); } };
  function stop() {                                      // back to normal: quick race car, laps, weather, records
    if (!ev && !before) return; ev = null; res = null; watch = null; LAPS = 3; botLevel = null;
    for (const q of [...others.keys()]) if (others.get(q).bot) others.delete(q);
    if (before) { me.car = before.car; me.color = before.color; me.look = before.look; const k = before.track; before = null; if (typeof setWeather === "function") setWeather("clear"); setTrack(k); recolorMine(); applyCarPhysics(); best = recordOf(); ghost = ghostData(); renderCarPicker(); }
    emit("career", { why: "stop" });
  }
  // leave the event without a result and go back to the screen it came from
  function quit() { const e = ev; leaveAll(); if (e && e.back) e.back(); }
  function next() { const r = res, e = ev; leaveAll(); if (e && e.done) e.done(r); }
  const cutOf = id => { const d = plain(s.done[id]); return d.won ? AGAIN[Math.min(2, d.w || 1)] : 1; };      // the share of the prize the next win pays
  // ---------- crates: a prize wheel. What you win is picked and saved the moment the key is used; the spinning is only for show ----------
  const crateKeys = k => Math.max(0, CRATES[k].free + Math.floor(s.crate.w/CRATES[k].wins) + s.crate.b[k] - s.crate.n[k]);
  function nextUps(n, id = s.car) {      // the next n part upgrades for a car (the one you drive if you don't say which), lowest part first, only steps the story has opened
    const l = { ...s.cars[id].parts }, r = [];
    while (r.length < n) { const q = PARTS.filter(p => l[p.id] < PART_MAX && stepOpen(l[p.id] + 1)).sort((a, b) => l[a.id] - l[b.id])[0]; if (!q) break; l[q.id]++; r.push(q.id); }
    return r;
  }
  const raceMoney = () => Math.max(0, Math.min(s.money, s.money - Math.max(0, (s.story && +s.story.paidCash) || 0)));
  function buyKey(k) { if (!own(KEY_PRICE, k) || s.money < KEY_PRICE[k] || raceMoney() < KEY_PRICE[k]) return false; s.crate.b[k]++; s.money -= KEY_PRICE[k]; save(); emit("ui", { kind: "buy" }); return true; }
  function grantPaidCash(n) { if (!Number.isFinite(n) || n <= 0) return; n = Math.round(n); s.story = plain(s.story); s.story.paidCash = Math.min(999999999, Math.max(0, (+s.story.paidCash) || 0) + n); s.money = Math.min(999999999, s.money + n); s.earned = Math.min(99999999999, s.earned + n); save(); }
  function maxOutCar(id) { const c = s.cars[id]; if (!c) return false; for (const p of PARTS) c.parts[p.id] = PART_MAX; c.fit = {}; c.useParts = true; setQuick(true, id); save(); return true; }
  function grantUps(id, n) { const c = s.cars[id]; if (!c) return 0; let got = 0; for (let i = 0; i < n; i++) { const q = PARTS.filter(p => c.parts[p.id] < PART_MAX).sort((a, b) => c.parts[a.id] - c.parts[b.id])[0]; if (!q) break; c.parts[q.id]++; delete c.fit[q.id]; got++; } c.useParts = true; setQuick(true, id); save(); return got; }
  function grantBundle(opts = {}) {
    s.story = plain(s.story);
    if (opts.orderId) { if (s.story["ord_" + opts.orderId]) return false; s.story["ord_" + opts.orderId] = 1; }
    for (const cid of opts.cars || []) {
      if (!own(SHOP, cid) || !exists(cid)) continue;
      if (!has(cid)) { s.cars[cid] = newCar(cid); crateWheels(s); s.cars[cid].color = CRATE_COLOR[cid] || COLORS[Object.keys(s.cars).length % FIRST_COLORS]; }
      const c = s.cars[cid];
      if (opts.wheel && !c.looks.wheels.includes(opts.wheel)) { c.looks.wheels.push(opts.wheel); c.look.wheels = opts.wheel; }
      if (opts.body && !c.looks.body.includes(opts.body)) { c.looks.body.push(opts.body); c.look.body = opts.body; }
      if (opts.wing && !c.looks.wing.includes(opts.wing)) { c.looks.wing.push(opts.wing); c.look.wing = opts.wing; }
      if (opts.stripe && !c.looks.stripe.includes(opts.stripe)) { c.looks.stripe.push(opts.stripe); c.look.stripe = opts.stripe; }
      if (opts.paint) { if (CRATE_PAINT[opts.paint] && CRATE_PAINT[opts.paint].crate) s.crate.p[CRATE_PAINT[opts.paint].crate] = 1; if (opts.paint === 23) s.story.gold_paint = 1; c.look.paint = opts.paint; }
    }
    if (opts.selectCar && has(opts.selectCar)) { s.car = opts.selectCar; if (typeof me !== "undefined" && !ev) { me.car = opts.selectCar; me.look = { ...s.cars[opts.selectCar].look }; lsSet("rc_car", opts.selectCar); if (typeof recolorMine === "function") recolorMine(); } }
    if (opts.vipPass) { s.story.vip_pass = 1; s.story.gold_paint = 1; }
    if (opts.goldPaint) s.story.gold_paint = 1;
    if (opts.starter) s.story.starter_pack = 1;
    if (opts.maxCar && has(opts.maxCar)) maxOutCar(opts.maxCar);
    const upTarget = opts.upsCar || opts.selectCar || (opts.cars && opts.cars[0]);
    if (opts.ups && upTarget && has(upTarget)) grantUps(upTarget, opts.ups);
    if (opts.nameChange) s.story.name_changes = (s.story.name_changes || 0) + 1;
    if (opts.cash) grantPaidCash(opts.cash);
    save(); return true;
  }
  function prizes(k) {      // the slices of the wheel right now; something you already have turns into money
    const Q = CRATES[k], id = s.car, c = s.cars[id];
    return Q.spin.map(([t, p, v]) => {
      const cash = pay => ({ t: "cash", p, pay });
      if (t === "cash") return cash(v);
      if (t === "key") return { t, p, key: k };
      if (t === "car") { const w = Q.car || CRATE_CAR; return has(w) || !exists(w) ? cash(Q.carPay || CRATE_CAR_PAY) : { t, p, id: w }; }
      if (t === "wheel") return s.crate.g[k] ? cash(Q.sub) : { t, p, wheel: Q.wheel };
      if (t === "paint") return s.crate.p[k] ? cash(Q.sub) : { t, p, paint: Q.paint };
      if (t === "look") for (const l of ["stripe", "body", "wing"]) for (let i = 1; i < LOOKS[l].price.length; i++) if (!c.looks[l].includes(i)) return { t, p, car: id, look: l, i };
      if (t === "tire") for (const q of ["rain", "sand", "snow", "road", "drift", "drag", "dirt"]) if (!c.tires.includes(q)) return { t, p, car: id, tire: q };
      if (t === "springs") for (const q of Object.keys(SPRINGS)) if (!c.springSets.includes(q)) return { t, p, car: id, springs: q };
      if (t === "up") { const ups = nextUps(v); if (ups.length === v) return { t, p, car: id, ups }; }
      return cash(Q.sub);
    });
  }
  const roll = () => { try { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0]/4294967296; } catch { return Math.random(); } };
  function openCrate(k, r = roll()) {
    if (!own(CRATES, k) || !crateKeys(k)) return null;
    const all = prizes(k), totalW = all.reduce((a, q) => a + q.p, 0) || 1000; let at = 0, x = r*totalW; while (at < all.length - 1 && x >= all[at].p) x -= all[at++].p;
    const g = all[at], c = s.cars[g.car]; s.crate.n[k]++;
    if (g.t === "key") s.crate.b[k]++;
    if (g.t === "wheel") { s.crate.g[k] = 1; crateWheels(s); }
    if (g.t === "paint") s.crate.p[k] = 1;
    if (g.t === "car") { s.cars[g.id] = newCar(g.id); s.cars[g.id].color = CRATE_COLOR[g.id] || COLORS[Object.keys(s.cars).length % FIRST_COLORS]; crateWheels(s); }
    if (c) { if (g.look) c.looks[g.look].push(g.i); if (g.tire) c.tires.push(g.tire); if (g.springs) c.springSets.push(g.springs); if (g.ups) for (const u of g.ups) { c.parts[u] = Math.min(PART_MAX, c.parts[u] + 1); delete c.fit[u]; } }
    const G = CRATES[k].goal, bonus = s.crate.n[k] % G.n === 0 ? G : null, cash = (g.pay || 0) + (bonus && bonus.pay || 0); if (bonus && bonus.key) s.crate.b[bonus.key]++;
    if (cash) { s.crate.sum += cash; earn(cash); } else save();
    return { ...g, at, all, bonus };
  }
  function openCrates(k) {      // every key you have for this crate, with the same chances as one by one
    const got = []; quiet = true; try { while (got.length < 5000) { const g = openCrate(k); if (!g) break; got.push(g); } } finally { quiet = false; if (got.length) save(); } return got;
  }
  return { tuned, sameTierCars, crateKeys, buyKey, raceMoney, grantPaidCash, maxOutCar, grantUps, grantBundle, nextUps, prizes, openCrate, openCrates, get s() { return s; }, get moved() { return moved; }, KEY, OLD_KEY, hasReward, hasPaint, hasKit, stepOpen, stepWhere, special, reward, wear, refPhys, stock, fits, fitWord, fitSprings, setUpNeeds, cutOf, get ev() { return ev; }, get res() { return res; }, get watch() { return watch; }, save, has, exists, mine, earn, pay, partPrice, buyCar, giveCar, buyPart, fitPart, worn, setUp, setupIs, quick, setQuick, quickOn, quickTick, kindOf, buyTire, buyLook, ground, tune, phys, stats, start, finish, retry, stop, quit, next, reset() { s = fresh(); save(); }, clean };
})();
const money = n => "$" + Math.round(n).toLocaleString("en-US");
function careerSummary(c) { c = Career.clean(typeof c === "string" ? JSON.parse(c) : c); return { money: c.money, cars: Object.keys(c.cars).length }; }      // js/save.js shows this before a save is replaced
on("career", d => { if (d.why === "save" && state === "menu" && !Career.ev) renderCarPicker(); }); renderCarPicker();
