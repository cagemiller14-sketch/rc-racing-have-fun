// Server-side promo code validation for RC Rush (keeps codes out of client JS + basic per-IP rate limiting).
const DEFAULT_CODES = {
  LAYERUP3D: { cash: 10000, label: "$10,000 LayerUpPrints.com Bonus" },
  RCRUSHVIP: { cash: 15000, label: "$15,000 RC Rush VIP Welcome Bonus" },
};

function loadCodes() {
  const map = Object.assign(Object.create(null), DEFAULT_CODES);
  if (process.env.PROMO_CODES_JSON) {
    try {
      const parsed = JSON.parse(process.env.PROMO_CODES_JSON);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        for (const [k, v] of Object.entries(parsed)) {
          const code = String(k || "").trim().toUpperCase();
          if (/^[A-Z0-9_-]{3,24}$/.test(code) && v && Number.isFinite(+v.cash) && +v.cash > 0) {
            map[code] = { cash: Math.round(+v.cash), label: String(v.label || "Bonus").slice(0, 80) };
          }
        }
      }
    } catch (e) {
      console.error("PROMO_CODES_JSON parse error:", e && e.message);
    }
  }
  return map;
}

// Per-instance sliding window rate limit: max 10 tries per 5 minutes per IP
const hits = new Map();
const WINDOW_MS = 5 * 60 * 1000;
const MAX_HITS = 10;

function rateLimited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter(t => now - t < WINDOW_MS);
  if (list.length >= MAX_HITS) {
    hits.set(ip, list);
    return true;
  }
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 500) {
    for (const [k, v] of hits) if (!v.length || now - v[v.length - 1] >= WINDOW_MS) hits.delete(k);
    while (hits.size > 500) {
      const oldest = hits.keys().next().value;
      if (oldest === undefined) break;
      hits.delete(oldest);
    }
  }
  return false;
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const ip = String(req.headers["x-real-ip"] || req.headers["x-vercel-forwarded-for"] || req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "unknown").split(",")[0].trim();
  if (rateLimited(ip)) {
    return res.status(429).json({ error: "Too many code tries. Wait a few minutes and try again." });
  }

  let body;
  try {
    body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  } catch {
    return res.status(400).json({ error: "Invalid request." });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return res.status(400).json({ error: "Invalid request." });
  }

  const code = String(body.code || "").trim().toUpperCase();
  if (!/^[A-Z0-9_-]{3,24}$/.test(code)) {
    return res.status(400).json({ error: "That code isn't valid. Check your LayerUpPrints.com order card." });
  }

  const codes = loadCodes();
  const hit = Object.prototype.hasOwnProperty.call(codes, code) ? codes[code] : null;
  if (!hit) {
    return res.status(400).json({ error: "That code isn't valid. Check your LayerUpPrints.com order card." });
  }

  return res.status(200).json({
    ok: true,
    code,
    label: hit.label,
    grant: { orderId: "code_" + code, cash: hit.cash },
  });
};
