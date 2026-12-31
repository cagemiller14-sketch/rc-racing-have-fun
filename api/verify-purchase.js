const { CATALOG } = require("./_catalog"), { recordSale, charge } = require("./_sales");

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET" && req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return res.status(503).json({ error: "Stripe is not configured." });

  let bodyObj = req.body;
  if (typeof bodyObj === "string") { try { bodyObj = JSON.parse(bodyObj || "{}"); } catch { bodyObj = {}; } }
  if (!bodyObj || typeof bodyObj !== "object" || Array.isArray(bodyObj)) bodyObj = {};
  const sessionId = String((req.query && req.query.session_id) || (bodyObj && bodyObj.session_id) || "").trim();
  if (!/^cs_(live|test)_[A-Za-z0-9_]+$/.test(sessionId)) {
    return res.status(400).json({ error: "Invalid session ID." });
  }

  try {
    const r = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}?expand[]=payment_intent.latest_charge`, {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(8000),
    });
    const session = await r.json().catch(() => ({}));
    if (!r.ok) return res.status(502).json({ error: (session.error && session.error.message) || "Could not verify session." });
    if (session.payment_status !== "paid") {
      return res.status(402).json({ error: "Payment not completed yet.", status: session.payment_status, expired: session.status === "expired" });
    }

    const meta = session.metadata || {};
    if (meta.app !== "rc-rush") return res.status(400).json({ error: "Not a game order." });
    const ch = charge(session);
    if (ch.refunded) return res.status(400).json({ error: "This order was refunded." });
    if (ch.disputed) return res.status(400).json({ error: "This order is disputed." });
    const itemId = String(meta.itemId || "");
    const item = Object.prototype.hasOwnProperty.call(CATALOG, itemId) ? CATALOG[itemId] : null;
    if (!item) return res.status(400).json({ error: "Unknown purchased item." });
    if (session.currency && session.currency.toLowerCase() !== "usd") return res.status(400).json({ error: "Invalid payment currency." });
    if (typeof session.amount_total === "number" && session.amount_total < item.cents) return res.status(400).json({ error: "Payment amount mismatch." });

    const account = meta.account || "Player";
    const carId = meta.carId || "";
    const grant = { ...item.grant, orderId: session.id };
    if (grant.maxCar && carId) grant.maxCar = carId;
    if (grant.ups) grant.upsCar = carId || grant.selectCar || (grant.cars && grant.cars[0]) || "";

    const saleRes = await recordSale({
      account,
      item: item.name,
      cents: session.amount_total || item.cents,
      ref: session.id,
      at: session.created*1000,
    }).catch(err => { console.error("verify-purchase recordSale error:", err && err.message); return { ok: false }; });
    if (saleRes && !saleRes.ok) console.error("verify-purchase sale not persisted:", session.id, saleRes);

    return res.status(200).json({ ok: true, account, itemId, itemName: item.name, cents: session.amount_total || item.cents, grant });
  } catch (e) {
    console.error("verify-purchase error:", e && e.message);
    return res.status(500).json({ error: "Could not verify payment right now. Try again in a moment." });
  }
};
