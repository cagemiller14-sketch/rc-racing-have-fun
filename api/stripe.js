// The Stripe part of the admin website: reads the balance, the last payments and the payouts. It can't charge, refund or change anything.
// Only answers somebody who is signed in to the admin website (the database checks the key). The Stripe key is RCRUSH_STRIPE_READ_KEY
// on Vercel: a restricted, read-only key of the GAME's own Stripe account. Never put the print shop's key here.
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
  const key = process.env.RCRUSH_STRIPE_READ_KEY; if (!key) return send(200, { connected: false });
  const base = process.env.RCRUSH_STRIPE_BASE || "https://api.stripe.com", get = async p => { const r = await fetch(base + "/v1/" + p, { headers: { authorization: "Bearer " + key }, signal: AbortSignal.timeout(8000) }); if (!r.ok) throw new Error("stripe " + r.status); return r.json(); };
  try {
    const [b, c, p, d] = await Promise.all([get("balance"), get("charges?limit=25"), get("payouts?limit=10"), get("disputes?limit=10")]), sum = l => (l || []).filter(x => x.currency === "usd").reduce((a, x) => a + x.amount, 0);
    send(200, { connected: true, live: /_live_/.test(key), ready: sum(b.available), soon: sum(b.pending),
      payments: c.data.map(x => ({ id: x.id, cents: x.amount, back: x.amount_refunded, ok: x.status === "succeeded", state: x.status, what: x.description || "", at: x.created*1000 })),
      payouts: p.data.map(x => ({ cents: x.amount, state: x.status, at: x.arrival_date*1000 })), disputes: d.data.map(x => ({ cents: x.amount, state: x.status, at: x.created*1000 })) });
  } catch (e) { console.error(e.message); send(502, { err: "stripe" }); }
};
