// Authoritative server-side Shop catalog for RC Rush (prices in USD cents).
// 100% Stripe-compliant: guaranteed items & win-rate boosters only (never randomized loot-box keys).
const CATALOG = Object.assign(Object.create(null), {
  // Featured VIP Passes & Starter
  starter:    { name: "One-Time Starter Pack", cents: 299, grant: { starter: 1, cars: ["turbo"], selectCar: "turbo", body: 2, ups: 3, cash: 30000 } },
  vip_pass:   { name: "Pro Racer VIP Pass (Lifetime)", cents: 999, grant: { vipPass: 1, goldPaint: 1 } },
  max_car:    { name: "Max-Out Car Token", cents: 499, needsCar: true, grant: { maxCar: true } },
  up_5:       { name: "Upgrade Pack (5 Parts)", cents: 299, needsCar: true, grant: { ups: 5 } },
  gold_paint: { name: "24K Gold Chrome Paint Pack", cents: 299, grant: { goldPaint: 1 } },
  name_change:{ name: "Name Change", cents: 199, disabled: true, grant: { nameChange: 1 } },

  // VIP Exclusive Hypercars, Drift & Dirt Beasts (real-money only, faster & higher-grip)
  vip_all:     { name: "All-13 VIP Hypercar, Drift & Dirt Pack", cents: 2999, grant: { cars: ["apollo", "tuatara", "daytona", "p918", "gt3rs", "spyker", "thunder", "viper", "hellcat", "safari911", "g63", "broncor", "rubicon"], selectCar: "apollo", goldPaint: 1, cash: 150000 } },
  vip_apollo:  { name: "Apogee Platinum (VIP)", cents: 999, grant: { cars: ["apollo"], selectCar: "apollo", cash: 25000 } },
  vip_tuatara: { name: "Tarantula Platinum (VIP)", cents: 999, grant: { cars: ["tuatara"], selectCar: "tuatara", cash: 25000 } },
  vip_daytona: { name: "Daystar V12 (VIP)", cents: 899, grant: { cars: ["daytona"], selectCar: "daytona", cash: 25000 } },
  vip_p918:    { name: "819 Platinum (VIP)", cents: 899, grant: { cars: ["p918"], selectCar: "p918", cash: 25000 } },
  vip_gt3rs:   { name: "RT3 Sport (VIP)", cents: 899, grant: { cars: ["gt3rs"], selectCar: "gt3rs", cash: 25000 } },
  vip_spyker:  { name: "Striker Platinum (VIP)", cents: 799, grant: { cars: ["spyker"], selectCar: "spyker", cash: 20000 } },
  vip_thunder: { name: "Thunder McCallister #95 (VIP)", cents: 699, grant: { cars: ["thunder"], selectCar: "thunder", cash: 20000 } },
  vip_viper:   { name: "Anaconda V10 Drift Bundle (VIP)", cents: 899, grant: { cars: ["viper"], selectCar: "viper", body: 2, ups: 3, cash: 30000 } },
  vip_hellcat: { name: "Wildcat Widebody Drift (VIP)", cents: 899, grant: { cars: ["hellcat"], selectCar: "hellcat", cash: 25000 } },

  // VIP Exclusive Dirt Beasts
  vip_safari911:{ name: "Safari 119 Turbo Rally Bundle (VIP)", cents: 899, grant: { cars: ["safari911"], selectCar: "safari911", body: 2, ups: 3, cash: 30000 } },
  vip_g63:      { name: "K63 6x6 Raid Monster SUV (VIP)", cents: 999, grant: { cars: ["g63"], selectCar: "g63", cash: 25000 } },
  vip_broncor:  { name: "Bronto R Desert SUV (VIP)", cents: 899, grant: { cars: ["broncor"], selectCar: "broncor", cash: 25000 } },
  vip_rubicon:  { name: "Rubble V8 Trail Crawler (VIP)", cents: 899, grant: { cars: ["rubicon"], selectCar: "rubicon", cash: 25000 } },

  // Flagship & Classic Car Bundles
  bd_chiron:  { name: "LayerUp Charon Bundle", cents: 699, grant: { cars: ["chiron"], selectCar: "chiron", cash: 25000 } },
  bd_jesko:   { name: "LayerUp Jexo Bundle", cents: 699, grant: { cars: ["jesko"], selectCar: "jesko", cash: 25000 } },
  bd_layerup: { name: "LayerUp Race Car Bundle", cents: 699, grant: { cars: ["layerup"], selectCar: "layerup", cash: 25000 } },
  bd_fang:    { name: "Nitro Fang Bundle", cents: 499, grant: { cars: ["fang"], selectCar: "fang", wheel: 7, paint: 21, cash: 10000 } },
  bd_gghost:  { name: "Gravel Ghost Bundle", cents: 499, grant: { cars: ["gghost"], selectCar: "gghost", wheel: 3, body: 2, cash: 10000 } },
  bd_turbo:   { name: "Drift Bundle", cents: 299, grant: { cars: ["turbo"], selectCar: "turbo", wheel: 3, wing: 2, body: 3, stripe: 3, cash: 5000 } },
  bd_night:   { name: "Street Bundle", cents: 299, grant: { cars: ["night"], selectCar: "night", wheel: 6, paint: 20, cash: 5000 } },
  bd_baja:    { name: "Dirt Bundle", cents: 299, grant: { cars: ["baja"], selectCar: "baja", wheel: 4, paint: 19, cash: 5000 } },
  bd_muscle:  { name: "Muscle Bundle", cents: 299, grant: { cars: ["muscle"], selectCar: "muscle", wheel: 8, paint: 22, cash: 5000 } },
  bd_volt:    { name: "Electric Bundle", cents: 299, grant: { cars: ["volt"], selectCar: "volt", wheel: 5, wing: 1, body: 2, stripe: 3, cash: 5000 } },
  bd_monster: { name: "Monster Bundle", cents: 299, grant: { cars: ["monster"], selectCar: "monster", wheel: 7, body: 2, stripe: 3, cash: 5000 } },
  bd_bigrig:  { name: "Big Rig Bundle", cents: 299, grant: { cars: ["bigrig"], selectCar: "bigrig", wheel: 3, paint: 19, cash: 5000 } },
  bd_dhop:    { name: "Beach Bundle", cents: 299, grant: { cars: ["dhop"], selectCar: "dhop", wheel: 5, body: 2, cash: 5000 } },
  bd_ratrod:  { name: "Hot Rod Bundle", cents: 299, grant: { cars: ["ratrod"], selectCar: "ratrod", wheel: 8, paint: 19, cash: 5000 } },
  bd_hyper:   { name: "Supercar Bundle", cents: 299, grant: { cars: ["hyper"], selectCar: "hyper", wheel: 6, paint: 21, cash: 5000 } },

  // Cash Packs (for cars, parts & looks only — never crate keys)
  cash_25k:   { name: "$25,000 Game Cash", cents: 299, grant: { cash: 25000 } },
  cash_50k:   { name: "$50,000 Game Cash", cents: 499, grant: { cash: 50000 } },
  cash_100k:  { name: "$100,000 Game Cash", cents: 699, grant: { cash: 100000 } },
  cash_250k:  { name: "$250,000 Game Cash", cents: 999, grant: { cash: 250000 } },
  cash_500k:  { name: "$500,000 Game Cash", cents: 1499, grant: { cash: 500000 } },
  cash_1m:    { name: "$1,000,000 Game Cash", cents: 2499, grant: { cash: 1000000 } },
});

module.exports = { CATALOG };
