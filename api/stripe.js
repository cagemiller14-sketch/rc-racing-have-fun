// The Stripe part of the admin website: reads the payments of the game. It can't charge, refund or change anything.
// Only answers somebody who is signed in to the admin website (the database checks the key). The game shares the print shop's Stripe account, so only orders tagged app = rc-rush are sent.
const DB = "https://oajikunohrbmotvmhvml.supabase.co", PUBLIC = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9hamlrdW5vaHJibW90dm1odm1sIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3NDcwNTMsImV4cCI6MjExMTMyMzA1M30.HdQz_CNfo9a-ji5BcXRjSNzQOxTejdLLU_AVN4x_KQA";
const signedIn = async key => {
  if (!/^[0-9a-f]{48}$/.test(key || "")) return false;
  const r = await fetch(DB + "/rest/v1/rpc/rc_adm_me", { method: "POST", headers: { apikey: PUBLIC, authorization: "Bearer " + PUBLIC, "content-type": "application/json" }, body: JSON.stringify({ p_key: key }) });
  return r.ok && !!(await r.json()).name;
};
module.exports = async (req, res) => {
  res.setHeader("cache-control", "no-store");
  const send = (code, o) => { res.statusCode = code; res.setHeader("content-type", "application/json"); res.end(JSON.stringify(o)); };
  if (req.method !== "GET") return send(405, { err: "method" });
  try { if (!(await signedIn(req.headers["x-admin-key"]))) return send(401, { err: "key" }); } catch { return send(502, { err: "db" }); }
  const key = process.env.RCRUSH_STRIPE_READ_KEY || process.env.STRIPE_SECRET_KEY; if (!key) return send(200, { connected: false });
  const get = async p => { const r = await fetch("https://api.stripe.com/v1/" + p, { headers: { authorization: "Bearer " + key }, signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error("stripe " + r.status); return r.json(); };
  try {
    const mine = []; let after = "", more = true;
    for (let i = 0; i < 6 && more; i++) {      // print shop orders are skipped here and never leave this function
      const l = await get("checkout/sessions?limit=100&expand[]=data.payment_intent.latest_charge" + (after ? "&starting_after=" + after : "")); mine.push(...l.data.filter(s => s.metadata && s.metadata.app === "rc-rush" && s.payment_status === "paid")); more = l.has_more && l.data.length > 0; if (more) after = l.data[l.data.length - 1].id;
    }
    const list = mine.map(s => { const c = (s.payment_intent && s.payment_intent.latest_charge) || {}; return { what: s.metadata.itemName || "", who: s.metadata.account || "", cents: s.amount_total || 0, back: c.amount_refunded || 0, fight: !!c.disputed, at: s.created*1000 }; }), sum = k => list.reduce((a, x) => a + x[k], 0);
    send(200, { connected: true, live: /_live_/.test(key), n: list.length, paid: sum("cents"), back: sum("back"), fights: list.filter(x => x.fight).length, more, payments: list.slice(0, 50) });
  } catch (e) { console.error(e.message); send(502, { err: "stripe" }); }
};
