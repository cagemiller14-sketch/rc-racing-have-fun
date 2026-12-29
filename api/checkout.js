const { CATALOG } = require("./_catalog");

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return res.status(503).json({ error: "Stripe checkout is not configured yet." });

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
    const itemId = String(body.itemId || "");
    const item = CATALOG[itemId];
    if (!item) return res.status(400).json({ error: "Unknown shop item." });

    const account = String(body.account || "Player").trim().slice(0, 40) || "Player";
    const carId = String(body.carId || "").replace(/[^a-z0-9_]/gi, "").slice(0, 24);
    const proto = req.headers["x-forwarded-proto"] || "https";
    const host = req.headers["x-forwarded-host"] || req.headers.host || "rc-racing-have-fun.vercel.app";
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
