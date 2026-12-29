// Authoritative server-side Shop catalog for RC Rush (prices in USD cents).
// 100% Stripe-compliant: guaranteed items & win-rate boosters only (never randomized loot-box keys).
const CATALOG = {
  // Featured VIP Passes & Starter
  starter:    { name: "One-Time Starter Pack", cents: 299, grant: { starter: 1, cars: ["turbo"], selectCar: "turbo", body: 2, ups: 3, cash: 30000 } },
  vip_pass:   { name: "Pro Racer VIP Pass (Lifetime)", cents: 999, grant: { vipPass: 1, goldPaint: 1 } },
  max_car:    { name: "Max-Out Car Token", cents: 499, needsCar: true, grant: { maxCar: true } },
  up_5:       { name: "Upgrade Pack (5 Parts)", cents: 299, needsCar: true, grant: { ups: 5 } },
  gold_paint: { name: "24K Gold Chrome Paint Pack", cents: 299, grant: { goldPaint: 1 } },
  name_change:{ name: "Name Change", cents: 199, grant: { nameChange: 1 } },

  // VIP Exclusive Hypercars (real-money only, faster & higher-grip)
  vip_all:     { name: "All-7 VIP Hypercar Mega Pack", cents: 2999, grant: { cars: ["apollo", "tuatara", "daytona", "p918", "gt3rs", "spyker", "thunder"], selectCar: "apollo", goldPaint: 1, cash: 150000 } },
  vip_apollo:  { name: "Apollo Platinum (VIP)", cents: 999, grant: { cars: ["apollo"], selectCar: "apollo", cash: 25000 } },
  vip_tuatara: { name: "Tuatara Platinum (VIP)", cents: 999, grant: { cars: ["tuatara"], selectCar: "tuatara", cash: 25000 } },
  vip_daytona: { name: "Daytona SP3 (VIP)", cents: 899, grant: { cars: ["daytona"], selectCar: "daytona", cash: 25000 } },
  vip_p918:    { name: "918 Platinum (VIP)", cents: 899, grant: { cars: ["p918"], selectCar: "p918", cash: 25000 } },
  vip_gt3rs:   { name: "GT3 RS (VIP)", cents: 899, grant: { cars: ["gt3rs"], selectCar: "gt3rs", cash: 25000 } },
  vip_spyker:  { name: "Spyker Platinum (VIP)", cents: 799, grant: { cars: ["spyker"], selectCar: "spyker", cash: 20000 } },
  vip_thunder: { name: "Thunder McCallister #95 (VIP)", cents: 699, grant: { cars: ["thunder"], selectCar: "thunder", cash: 20000 } },

  // Flagship & Classic Car Bundles
  bd_chiron:  { name: "LayerUp Chiron Bundle", cents: 699, grant: { cars: ["chiron"], selectCar: "chiron", cash: 25000 } },
  bd_jesko:   { name: "LayerUp Jesko Bundle", cents: 699, grant: { cars: ["jesko"], selectCar: "jesko", cash: 25000 } },
  bd_layerup: { name: "LayerUp F1 Bundle", cents: 699, grant: { cars: ["layerup"], selectCar: "layerup", cash: 25000 } },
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
};

const SB_URL = process.env.SUPABASE_URL || "https://oajikunohrbmotvmhvml.supabase.co";

async function recordSale({ account, item, cents, ref }) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key || !ref) return { ok: false, skipped: true };
  // rc_sales.account is the player's number, not the name: a name there makes the database refuse the whole sale
  let id = null; const name = String(account || "").trim().toLowerCase();
  if (/^[a-z0-9_]{3,16}$/.test(name)) { const a = await fetch(`${SB_URL}/rest/v1/rc_accounts?key=eq.${name}&select=id`, { headers: { apikey: key, Authorization: `Bearer ${key}` } }); if (a.ok) id = ((await a.json())[0] || {}).id || null; }
  // Deduplicate by ref (Stripe checkout session ID)
  const check = await fetch(`${SB_URL}/rest/v1/rc_sales?ref=eq.${encodeURIComponent(ref)}&select=id`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  if (check.ok) {
    const rows = await check.json();
    if (Array.isArray(rows) && rows.length > 0) return { ok: true, existing: true };
  }
  const ins = await fetch(`${SB_URL}/rest/v1/rc_sales`, {
    method: "POST",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ account: id, item: String(item || "Shop Item").slice(0, 60), cents: Math.round(+cents || 0), at: new Date().toISOString(), ref: String(ref).slice(0, 128) }),
  });
  if (!ins.ok && ins.status !== 409) console.error("sale not saved", ins.status, ref);      // 409: the other one (webhook or return page) saved it first
  return { ok: ins.ok || ins.status === 409, status: ins.status };
}

module.exports = { CATALOG, recordSale };
