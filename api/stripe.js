// The Stripe part of the admin website: reads the payments of the game and keeps the sales list the same (POST sends a test email). It can't charge or refund.
const { mail, paidOrders, charge, sync } = require("./_sales");
// Only answers somebody who is signed in to the admin website (the database checks the key). The game shares the print shop's Stripe account, so only orders tagged app = rc-rush are sent.
const DB = "https://oajikunohrbmotvmhvml.supabase.co", PUBLIC = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9hamlrdW5vaHJibW90dm1odm1sIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3NDcwNTMsImV4cCI6MjExMTMyMzA1M30.HdQz_CNfo9a-ji5BcXRjSNzQOxTejdLLU_AVN4x_KQA";
const signedIn = async key => {
  if (!/^[0-9a-f]{48}$/.test(key || "")) return false;
  const r = await fetch(DB + "/rest/v1/rpc/rc_adm_me", { method: "POST", headers: { apikey: PUBLIC, authorization: "Bearer " + PUBLIC, "content-type": "application/json" }, body: JSON.stringify({ p_key: key }), signal: AbortSignal.timeout(8000) });
  const j = r.ok ? await r.json().catch(() => null) : null;
  return !!(j && j.name);
};
module.exports = async (req, res) => {
  res.setHeader("cache-control", "no-store");
  const send = (code, o) => { res.statusCode = code; res.setHeader("content-type", "application/json"); res.end(JSON.stringify(o)); };
  if (req.method !== "GET" && req.method !== "POST") return send(405, { err: "method" });
  try { if (!(await signedIn(req.headers["x-admin-key"]))) return send(401, { err: "key" }); } catch { return send(502, { err: "db" }); }
  if (req.method === "POST") { try { return send(200, await mail("RC Rush test email", "It works! You get an email like this for every sale in RC Rush.\n\nhttps://rcrush.app/admin") ? { ok: true } : { err: "nomail" }); } catch (e) { console.error(e.message); return send(502, { err: "mail" }); } }
  const key = process.env.RCRUSH_STRIPE_READ_KEY || process.env.STRIPE_SECRET_KEY; if (!key) return send(200, { connected: false });
  try {
    const { mine, more } = await paidOrders(key); let saved = true; try { await sync(mine); } catch (e) { console.error(e.message); saved = false; }
    const list = mine.map(s => { const c = charge(s); return { what: s.metadata.itemName || "", who: s.metadata.account || "", cents: s.amount_total || 0, back: c.amount_refunded || 0, fight: !!c.disputed, at: s.created*1000 }; }), sum = k => list.reduce((a, x) => a + x[k], 0);
    send(200, { connected: true, saved, live: /_live_/.test(key), n: list.length, paid: sum("cents"), back: sum("back"), fights: list.filter(x => x.fight).length, more, payments: list.slice(0, 50) });
  } catch (e) { console.error(e.message); send(502, { err: "stripe" }); }
};
