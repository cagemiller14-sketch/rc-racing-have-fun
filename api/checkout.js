const { CATALOG } = require("./_catalog");
const DB = "https://oajikunohrbmotvmhvml.supabase.co", PUBLIC = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9hamlrdW5vaHJibW90dm1odm1sIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3NDcwNTMsImV4cCI6MjExMTMyMzA1M30.HdQz_CNfo9a-ji5BcXRjSNzQOxTejdLLU_AVN4x_KQA";

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return res.status(503).json({ error: "Stripe checkout is not configured yet." });

  try {
    // the owner can close the shop in the admin; no answer means closed too, so nobody pays for something the game can't save
    const news = await fetch(DB + "/rest/v1/rpc/rc_news", { method: "POST", headers: { apikey: PUBLIC, authorization: "Bearer " + PUBLIC, "content-type": "application/json" }, body: "{}", signal: AbortSignal.timeout(8000) }).then(r => r.ok ? r.json() : null).catch(() => null);
    if (!news || news.shop === false) return res.status(503).json({ error: news ? "Buying with real money is closed right now. Try again later." : "The shop is not answering. You did not pay anything. Try again in a minute." });
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const itemId = String(body.itemId || "");
    const item = CATALOG[itemId];
    if (!item) return res.status(400).json({ error: "Unknown shop item." });

    const account = String(body.account || "Player").trim().slice(0, 40) || "Player";
    const carId = String(body.carId || "").replace(/[^a-z0-9_]/gi, "").slice(0, 24);
    if (item.needsCar && !carId) return res.status(400).json({ error: "Pick a car first before buying this item." });
    const rawHost = String(req.headers["x-forwarded-host"] || req.headers.host || "").toLowerCase().split(":")[0];
    const ALLOWED_HOSTS = new Set(["rcrush.app", "www.rcrush.app", "rc-racing-have-fun.vercel.app"]);
    const isLocal = rawHost === "localhost" || rawHost === "127.0.0.1";
    const host = ALLOWED_HOSTS.has(rawHost) || isLocal ? String(req.headers["x-forwarded-host"] || req.headers.host) : "rcrush.app";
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

    const r = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });
    const data = await r.json();
    if (!r.ok || !data.url) {
      return res.status(502).json({ error: (data.error && data.error.message) || "Stripe session failed." });
    }
    return res.status(200).json({ url: data.url, id: data.id });
  } catch (e) {
    return res.status(500).json({ error: "Checkout error: " + (e.message || "unknown") });
  }
};
