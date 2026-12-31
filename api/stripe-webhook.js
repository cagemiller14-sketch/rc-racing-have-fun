const crypto = require("crypto");
const { CATALOG } = require("./_catalog"), { db, stripeGet, mail, recordSale } = require("./_sales");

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

const MAX_RAW_BYTES = 1048576;
async function readRaw(req) {
  if (typeof req.body === "string") { if (Buffer.byteLength(req.body, "utf8") > MAX_RAW_BYTES) throw new Error("PAYLOAD_TOO_LARGE"); return req.body; }
  if (Buffer.isBuffer(req.body)) { if (req.body.length > MAX_RAW_BYTES) throw new Error("PAYLOAD_TOO_LARGE"); return req.body.toString("utf8"); }
  const chunks = []; let total = 0;
  for await (const c of req) { total += c.length; if (total > MAX_RAW_BYTES) throw new Error("PAYLOAD_TOO_LARGE"); chunks.push(c); }
  return Buffer.concat(chunks).toString("utf8");
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  let raw;
  try { raw = await readRaw(req); } catch (e) { return res.status(e && e.message === "PAYLOAD_TOO_LARGE" ? 413 : 400).json({ error: "Invalid request body." }); }
  if (!verifySignature(raw, req.headers["stripe-signature"], secret)) {
    return res.status(400).json({ error: "Invalid Stripe signature." });
  }
  try {
    const evt = JSON.parse(raw || "{}");
    if (evt.type === "checkout.session.completed") {
      const s = evt.data && evt.data.object;
      if (s && s.payment_status === "paid" && s.metadata && s.metadata.app === "rc-rush") {
        const itemId = String(s.metadata.itemId || "");
        const item = Object.prototype.hasOwnProperty.call(CATALOG, itemId) ? CATALOG[itemId] : null;
        const saved = await recordSale({
          account: s.metadata.account || "Player",
          item: (item && item.name) || s.metadata.itemName || itemId || "Shop Item",
          cents: s.amount_total || (item && item.cents) || 0,
          ref: s.id,
          at: s.created ? s.created * 1000 : Date.now(),
        });
        if (saved && !saved.ok && !saved.skipped) {
          console.error("stripe-webhook sale save failed, requesting Stripe retry:", s.id);
          return res.status(500).json({ error: "Failed to persist sale" });
        }
      }
    } else if (evt.type === "charge.refunded") {
      const ch = evt.data && evt.data.object;
      const stripeKey = process.env.RCRUSH_STRIPE_READ_KEY || process.env.STRIPE_SECRET_KEY;
      if (ch && (!ch.metadata || !ch.metadata.app || ch.metadata.app === "rc-rush") && ch.payment_intent && stripeKey && process.env.SUPABASE_SERVICE_ROLE_KEY) {
        const list = await stripeGet("checkout/sessions?payment_intent=" + encodeURIComponent(ch.payment_intent) + "&limit=1", stripeKey).catch(() => null);
        const s = list && Array.isArray(list.data) ? list.data[0] : null;
        if (s && s.metadata && s.metadata.app === "rc-rush") {
          const cents = s.amount_total || ch.amount || 0;
          const given = Math.min(cents, ch.amount_refunded || 0);
          await db("rc_sales?ref=eq." + encodeURIComponent(s.id), "PATCH", {
            refunded: given,
            refunded_at: given && given >= cents ? new Date().toISOString() : null,
          }).catch(err => console.error("stripe-webhook refund update error:", err && err.message));
        }
      }
    } else if (evt.type === "charge.dispute.created") {
      const disp = evt.data && evt.data.object;
      const stripeKey = process.env.RCRUSH_STRIPE_READ_KEY || process.env.STRIPE_SECRET_KEY;
      if (disp && (!disp.metadata || !disp.metadata.app || disp.metadata.app === "rc-rush") && disp.payment_intent && stripeKey && process.env.SUPABASE_SERVICE_ROLE_KEY) {
        const list = await stripeGet("checkout/sessions?payment_intent=" + encodeURIComponent(disp.payment_intent) + "&limit=1", stripeKey).catch(() => null);
        const s = list && Array.isArray(list.data) ? list.data[0] : null;
        if (s && s.metadata && s.metadata.app === "rc-rush") {
          const cents = disp.amount || s.amount_total || 0;
          const who = s.metadata.account || "A player";
          const what = s.metadata.itemName || s.metadata.itemId || "Shop Item";
          await mail(
            "RC Rush dispute: " + what + ", $" + (cents / 100).toFixed(2),
            who + " disputed " + what + " ($" + (cents / 100).toFixed(2) + ").\n\nCheck Stripe and your admin: https://rcrush.app/admin#pay"
          ).catch(err => console.error("stripe-webhook dispute mail error:", err && err.message));
        }
      }
    }
    return res.status(200).json({ received: true });
  } catch (e) {
    return res.status(400).json({ error: "Webhook parse error" });
  }
};

module.exports.config = { api: { bodyParser: false } };
