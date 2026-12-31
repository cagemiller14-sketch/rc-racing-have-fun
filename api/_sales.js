// Saving real-money sales, keeping them the same as Stripe, and the email to the owner. Only reads Stripe: it can't charge or refund.
// The game shares the print shop's Stripe account, so only orders tagged app = rc-rush are ever looked at.
const { CATALOG } = require("./_catalog");
const SB = process.env.SUPABASE_URL || "https://oajikunohrbmotvmhvml.supabase.co";

async function db(path, method = "GET", body) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY; if (!key) throw new Error("no database key");
  const r = await fetch(SB + "/rest/v1/" + path, { method, headers: { apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json", Prefer: "return=representation" }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(8000) });
  if (!r.ok) { const e = new Error("database " + r.status); e.status = r.status; throw e; } return r.json();
}
async function stripeGet(path, key) { const r = await fetch("https://api.stripe.com/v1/" + path, { headers: { authorization: "Bearer " + key }, signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error("stripe " + r.status); return r.json(); }

const usd = c => "$" + (c/100).toFixed(2);
async function mail(subject, text) {
  const key = process.env.AGENTMAIL_API_KEY, to = ((await db("rc_config?select=alert"))[0] || {}).alert; if (!key || !to) return false;
  const r = await fetch("https://api.agentmail.to/v0/inboxes/layerup%40agentmail.to/messages/send", { method: "POST", headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" }, body: JSON.stringify({ to: [to], subject, text }), signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error("mail " + r.status); return true;
}
// one email for each sale: whoever sets alerted_at first sends it, and it is cleared again if the email did not go out
async function tell(ref) {
  const [s] = await db("rc_sales?ref=eq." + encodeURIComponent(ref) + "&alerted_at=is.null&select=item,cents,account", "PATCH", { alerted_at: new Date().toISOString() }); if (!s) return;
  let ok = false; try {
    const who = s.account ? ((await db("rc_accounts?id=eq." + encodeURIComponent(s.account) + "&select=name"))[0] || {}).name : "";
    ok = await mail("RC Rush sale: " + s.item + ", " + usd(s.cents), (who || "A player") + " bought " + s.item + " for " + usd(s.cents) + ".\n\nSee it in your admin: https://rcrush.app/admin#pay\n\nTo stop these emails, open Settings in your admin.");
  } catch (e) { console.error("sale email", e.message); }
  if (!ok) await db("rc_sales?ref=eq." + encodeURIComponent(ref), "PATCH", { alerted_at: null }).catch(() => {});
}
async function recordSale({ account, item, cents, ref, at }) {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY || !ref) return { ok: false, skipped: true };
  // rc_sales.account is the player's number, not the name: a name there makes the database refuse the whole sale
  let id = null; const name = String(account || "").trim().toLowerCase(); if (/^[a-z0-9_]{3,16}$/.test(name)) id = ((await db("rc_accounts?key=eq." + encodeURIComponent(name) + "&select=id"))[0] || {}).id || null;
  try { await db("rc_sales", "POST", { account: id, item: String(item || "Shop Item").slice(0, 60), cents: Math.round(+cents || 0), at: new Date(at || Date.now()).toISOString(), ref: String(ref).slice(0, 128) }); }
  catch (e) { if (e.status === 409) return { ok: true, existing: true }; console.error("sale not saved", e.message, ref); return { ok: false }; }      // 409: it was saved already
  await tell(ref).catch(e => console.error("sale email", e.message)); return { ok: true };
}

// every paid game order on Stripe, newest first
async function paidOrders(key, pages = 6) {
  const mine = []; let after = "", more = true;
  for (let i = 0; i < pages && more; i++) {      // print shop orders are skipped here and never leave this function
    const l = await stripeGet("checkout/sessions?limit=100&expand[]=data.payment_intent.latest_charge" + (after ? "&starting_after=" + after : ""), key); mine.push(...l.data.filter(s => s.metadata && s.metadata.app === "rc-rush" && s.payment_status === "paid")); more = l.has_more && l.data.length > 0; if (more) after = l.data[l.data.length - 1].id;
  }
  return { mine, more };
}
const charge = s => (s.payment_intent && s.payment_intent.latest_charge) || {};
// saves sales that are missing, and money that was given back
async function sync(mine) {
  const have = new Map(); for (let i = 0; i < mine.length; i += 40) for (const r of await db("rc_sales?select=ref,refunded,cents,alerted_at,at&ref=in.(" + mine.slice(i, i + 40).map(s => encodeURIComponent(s.id)).join(",") + ")")) have.set(r.ref, r);
  let added = 0, back = 0;
  for (const s of mine) {
    let h = have.get(s.id); const cents = s.amount_total || 0, given = Math.min(cents, charge(s).amount_refunded || 0), itemId = String((s.metadata && s.metadata.itemId) || ""), item = Object.prototype.hasOwnProperty.call(CATALOG, itemId) ? CATALOG[itemId] : null;
    if (!h) { const r = await recordSale({ account: s.metadata.account, item: (item && item.name) || s.metadata.itemName, cents, ref: s.id, at: s.created*1000 }); if (!r.ok) continue; added++; h = { refunded: 0, alerted_at: 1 }; }
    if (h.refunded !== given) { await db("rc_sales?ref=eq." + encodeURIComponent(s.id), "PATCH", { refunded: given, refunded_at: given && given >= cents ? new Date().toISOString() : null }); back++; }
    if (!h.alerted_at && Date.now() - s.created*1000 < 1728e5) await tell(s.id);
  }
  return { added, back };
}
module.exports = { db, stripeGet, mail, recordSale, paidOrders, charge, sync };
