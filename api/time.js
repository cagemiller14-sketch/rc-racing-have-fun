// Authoritative server UTC time for daily reward anti-clock-manipulation checks.
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET" && req.method !== "HEAD") return res.status(405).json({ error: "Method not allowed" });
  const now = Date.now();
  return res.status(200).json({ ts: now, day: new Date(now).toISOString().slice(0, 10) });
};
