"use strict";
// RC Rush offline helper. Rule number one: a player with internet always gets the newest game.
//  - the page, js and css: always asked from the server first, the saved copy is only for when there is no internet
//  - assets/: saved copy first. When you REPLACE a picture but keep its name, raise ASSETS below (saved copies also refresh by themselves after a day)
//  - three.js, supabase-js and fonts from their public hosts: kept for offline
//  - everything else (online rooms, records, save codes) is never touched
const ASSETS = "rcrush-assets-1", PAGES = "rcrush-pages-1", LIBS = "rcrush-libs-1", KEEP = [ASSETS, PAGES, LIBS];
const SCOPE = self.registration.scope, LIB_HOSTS = ["cdn.jsdelivr.net", "fonts.googleapis.com", "fonts.gstatic.com"], DAY = 864e5;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("rcrush-") && !KEEP.includes(k)) await caches.delete(k);
  await self.clients.claim();
})()));

function kind(url) {
  let u; try { u = new URL(url); } catch { return ""; }
  if (u.protocol === "https:" && LIB_HOSTS.includes(u.hostname)) return "lib";
  if (!u.href.startsWith(SCOPE)) return "";
  const p = u.href.slice(SCOPE.length).split(/[?#]/)[0];
  if (p.startsWith("admin/") || p.startsWith("api/")) return "";
  return p.startsWith("assets/") ? "asset" : p === "sw.js" ? "" : p === "" || p === "index.html" ? "home" : /\.(js|css|webmanifest)$/.test(p) ? "page" : "";
}
async function put(name, key, res) {
  if (!res.ok || res.status !== 200) return;
  try {
    const c = await caches.open(name);
    await c.put(key, res);
    if (name === PAGES) {
      const base = key.split(/[?#]/)[0];
      for (const r of await c.keys()) if (r.url !== key && r.url.split(/[?#]/)[0] === base) await c.delete(r);
    }
  } catch {}        // a full disk must never break the game
}
async function netFirst(req, key, wait) {
  try {
    const res = await fetch(req, { cache: "no-cache" });               // ask the server, not the browser's own cache
    if (res.status < 500) { wait(put(PAGES, key, res.clone())); return res; }
    return await caches.match(key, { cacheName: PAGES, ignoreSearch: true }) || res;
  } catch (err) { const old = await caches.match(key, { cacheName: PAGES, ignoreSearch: true }); if (old) return old; throw err; }
}
async function savedFirst(req, name, wait) {
  const get = mode => fetch(name === LIBS ? new Request(req.url, { mode: "cors", credentials: "omit" }) : req, mode ? { cache: mode } : {});
  const old = await caches.match(req.url, { cacheName: name });
  if (!old) { const res = await get(); wait(put(name, req.url, res.clone())); return res; }
  const fixed = /@\d+\.\d+\.\d+/.test(req.url), d = old.headers.get("date"), age = d ? Date.now() - Date.parse(d) : 0;
  if (!fixed && age > DAY) wait(get("no-cache").then(res => put(name, req.url, res)).catch(() => {}));
  return old;
}
self.addEventListener("fetch", e => {
  const req = e.request, k = req.method === "GET" && !req.headers.has("range") ? kind(req.url) : ""; if (!k) return;
  const wait = p => e.waitUntil(p);
  e.respondWith(k === "home" ? netFirst(req, SCOPE, wait) : k === "page" ? netFirst(req, req.url, wait) : savedFirst(req, k === "asset" ? ASSETS : LIBS, wait));
});
self.addEventListener("message", e => {
  if (!e.data || !Array.isArray(e.data.keep)) return;
  e.waitUntil((async () => {
    for (const url of e.data.keep.slice(0, 400)) {
      const k = kind(String(url)); if (!k) continue;
      const name = k === "asset" ? ASSETS : k === "lib" ? LIBS : PAGES, key = k === "home" ? SCOPE : url;
      if (await caches.match(key, { cacheName: name })) continue;
      try { await put(name, key, await fetch(url, k === "lib" ? { mode: "cors", credentials: "omit" } : {})); } catch {}
    }
  })());
});
