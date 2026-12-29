const crypto = require("crypto");
const { CATALOG } = require("./_catalog"), { recordSale } = require("./_sales");

function verifySignature(rawBody, sigHeader, secret) {
  if (!sigHeader || !secret) return false;
  let ts = ""; const v1s = [];
  for (const part of String(sigHeader).split(",")) {
    const eq = part.indexOf("="); if (eq < 1) continue;
    const k = part.slice(0, eq).trim(), v = part.slice(eq + 1).trim();
    if (k === "t") ts = v; else if (k === "v1") v1s.push(v);
  }
  const tNum = Number(ts);
  if (!ts || !Number.isFinite(tNum) || Math.abs(Date.now()/1000 - tNum) > 300 || !v1s.length) return false;
  const expected = crypto.createHmac("sha256", secret).update(`${ts}.${rawBody}`).digest("hex");
  const a = Buffer.from(expected, "hex");
  return v1s.some(sig => { try { const b = Buffer.from(sig, "hex"); return a.length === b.length && crypto.timingSafeEqual(a, b); } catch { return false; } });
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
        const saved = await recordSale({
          account: s.metadata.account || "Player",
          item: (item && item.name) || s.metadata.itemName || s.metadata.itemId || "Shop Item",
          cents: s.amount_total || (item && item.cents) || 0,
          ref: s.id,
        });
        if (saved && !saved.ok && !saved.skipped) {
          console.error("stripe-webhook sale save failed, requesting Stripe retry:", s.id);
          return res.status(500).json({ error: "Failed to persist sale" });
        }
      }
    }
    return res.status(200).json({ received: true });
  } catch (e) {
    return res.status(400).json({ error: "Webhook parse error" });
  }
};

module.exports.config = { api: { bodyParser: false } };
