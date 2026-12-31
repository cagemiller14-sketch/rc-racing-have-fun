const { CATALOG } = require("./_catalog");
const DB = "https://oajikunohrbmotvmhvml.supabase.co", PUBLIC = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9hamlrdW5vaHJibW90dm1odm1sIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3NDcwNTMsImV4cCI6MjExMTMyMzA1M30.HdQz_CNfo9a-ji5BcXRjSNzQOxTejdLLU_AVN4x_KQA";

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return res.status(503).json({ error: "Stripe checkout is not configured yet." });

  try {
    // the owner can close the shop in the admin; no answer means closed too, so nobody pays for something the game can't save
    const news = await fetch(DB + "/rest/v1/rpc/rc_news", { method: "POST", headers: { apikey: PUBLIC, authorization: "Bearer " + PUBLIC, "content-type": "application/json" }, body: "{}", signal: AbortSignal.timeout(8000) }).then(r => r.ok ? r.json() : null).catch(() => null);
    if (!news || news.shop === false) return res.status(503).json({ error: news ? "Buying with real money is closed right now. Try again later." : "The shop is not answering. You did not pay anything. Try again in a minute." });
    let body;
    try {
      body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    } catch {
      return res.status(400).json({ error: "Invalid request." });
    }
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return res.status(400).json({ error: "Invalid request." });
    }
    const itemId = String(body.itemId || "");
    const item = Object.prototype.hasOwnProperty.call(CATALOG, itemId) ? CATALOG[itemId] : null;
    if (!item) return res.status(400).json({ error: "Unknown shop item." });
    if (item.disabled) return res.status(400).json({ error: "This item is not available yet." });

    const account = String(body.account || "").trim();
    if (!/^[A-Za-z0-9_]{3,16}$/.test(account)) {
      return res.status(400).json({ error: "Log in to your RC Rush account before buying." });
    }
    const carId = String(body.carId || "").replace(/[^a-z0-9_]/gi, "").slice(0, 24);
    if (item.needsCar && !carId) return res.status(400).json({ error: "Pick a car first before buying this item." });
    const rawHeaderHost = String(req.headers["x-forwarded-host"] || req.headers.host || "").trim().toLowerCase();
    const rawHost = rawHeaderHost.split(":")[0];
    const ALLOWED_HOSTS = new Set(["rcrush.app", "www.rcrush.app", "rc-racing-have-fun.vercel.app"]);
    const isLocal = /^(localhost|127\.0\.0\.1)(:\d{2,5})?$/.test(rawHeaderHost);
    const host = ALLOWED_HOSTS.has(rawHost) ? rawHost : isLocal ? rawHeaderHost : "rcrush.app";
    const proto = isLocal ? (req.headers["x-forwarded-proto"] === "https" ? "https" : "http") : "https";
    const origin = `${proto}://${host}`;

    const params = new URLSearchParams();
    params.set("mode", "payment");
    params.set("success_url", `${origin}/?paid={CHECKOUT_SESSION_ID}`);
    params.set("cancel_url", `${origin}/?shop_cancel=1`);
    params.set("line_items[0][price_data][currency]", "usd");
    params.set("line_items[0][price_data][unit_amount]", String(item.cents));
    params.set("line_items[0][price_data][product_data][name]", `RC Rush — ${item.name}`);
    params.set("line_items[0][price_data][product_data][description]", "Instant in-game unlock for RC Rush (rcrush.app)");
    params.set("line_items[0][quantity]", "1");
    params.set("metadata[app]", "rc-rush");
    params.set("metadata[itemId]", itemId);
    params.set("metadata[itemName]", item.name);
    params.set("metadata[account]", account);
    if (carId) params.set("metadata[carId]", carId);
    params.set("payment_intent_data[metadata][app]", "rc-rush");
    params.set("payment_intent_data[metadata][itemId]", itemId);
    params.set("payment_intent_data[metadata][account]", account);

    const idemKey = String(body.idempotencyKey || "").trim();
    const stripeHeaders = {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/x-www-form-urlencoded",
    };
    if (/^[A-Za-z0-9_-]{8,64}$/.test(idemKey)) stripeHeaders["Idempotency-Key"] = `rcrush_${idemKey}`;

    const r = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: stripeHeaders,
      body: params.toString(),
      signal: AbortSignal.timeout(8000),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok || !data.url) {
      return res.status(502).json({ error: (data.error && data.error.message) || "Stripe session failed." });
    }
    return res.status(200).json({ url: data.url, id: data.id });
  } catch (e) {
    console.error("checkout error:", e && e.message);
    return res.status(500).json({ error: "Checkout is temporarily unavailable. You were not charged." });
  }
};
