const crypto = require("crypto");
const { CATALOG } = require("./_catalog"), { recordSale } = require("./_sales");

function verifySignature(rawBody, sigHeader, secret) {
  if (!sigHeader || !secret) return false;
  const parts = Object.fromEntries(sigHeader.split(",").map(p => p.split("=")));
  if (!parts.t || !parts.v1) return false;
  const expected = crypto.createHmac("sha256", secret).update(`${parts.t}.${rawBody}`).digest("hex");
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(parts.v1, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function readRaw(req) {
  if (typeof req.body === "string") return req.body;
  if (Buffer.isBuffer(req.body)) return req.body.toString("utf8");
  const chunks = [];
  for await (const c of req) chunks.push(c);
  return Buffer.concat(chunks).toString("utf8");
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const raw = await readRaw(req);
  if (!verifySignature(raw, req.headers["stripe-signature"], secret)) {
    return res.status(400).json({ error: "Invalid Stripe signature." });
  }
  try {
    const evt = JSON.parse(raw || "{}");
    if (evt.type === "checkout.session.completed") {
      const s = evt.data && evt.data.object;
      if (s && s.payment_status === "paid" && s.metadata && s.metadata.app === "rc-rush") {
        const item = CATALOG[s.metadata.itemId];
        await recordSale({
          account: s.metadata.account || "Player",
          item: (item && item.name) || s.metadata.itemName || s.metadata.itemId || "Shop Item",
          cents: s.amount_total || (item && item.cents) || 0,
          ref: s.id,
        });
      }
    }
    return res.status(200).json({ received: true });
  } catch (e) {
    return res.status(400).json({ error: "Webhook parse error" });
  }
};

module.exports.config = { api: { bodyParser: false } };
