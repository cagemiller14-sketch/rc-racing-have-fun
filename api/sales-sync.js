// The database calls this every 10 minutes, so a sale is saved and emailed even if the player closed the page after paying.
const { db, paidOrders, sync } = require("./_sales"), { timingSafeEqual } = require("crypto");
module.exports = async (req, res) => {
  res.setHeader("cache-control", "no-store"); const send = (code, o) => { res.statusCode = code; res.setHeader("content-type", "application/json"); res.end(JSON.stringify(o)); };
  if (req.method !== "POST") return send(405, { err: "method" });
  try {
    const got = Buffer.from(String(req.headers["x-cron-key"] || "")); if (got.length !== 48) return send(401, { err: "key" });
    const want = Buffer.from(((await db("rc_config?select=cron"))[0] || {}).cron || ""); if (want.length !== 48 || !timingSafeEqual(got, want)) return send(401, { err: "key" });
    const key = process.env.RCRUSH_STRIPE_READ_KEY || process.env.STRIPE_SECRET_KEY; if (!key) return send(200, { connected: false });
    send(200, await sync((await paidOrders(key, 3)).mine));
  } catch (e) { console.error(e.message); send(502, { err: "sync" }); }
};
