#!/usr/bin/env node
// Zero-dependency smoke & audit runner for RC Rush.
// Run: node scripts/check.mjs
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { execFileSync } from "node:child_process";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const read = rel => fs.readFileSync(path.join(ROOT, rel), "utf8");
let failures = 0;
const fail = msg => { console.error("FAIL:", msg); failures++; };
const ok = msg => console.log("OK:", msg);

// 1. node --check on all js/*.js, api/*.js, admin/*.js, sw.js
const jsDirs = ["js", "api", "admin"];
const jsFiles = ["sw.js"];
for (const dir of jsDirs) {
  const full = path.join(ROOT, dir);
  if (!fs.existsSync(full)) continue;
  for (const name of fs.readdirSync(full).sort()) {
    if (name.endsWith(".js") || name.endsWith(".mjs")) jsFiles.push(path.join(dir, name));
  }
}
for (const rel of jsFiles) {
  try {
    execFileSync(process.execPath, ["--check", path.join(ROOT, rel)], { stdio: "pipe" });
  } catch (e) {
    fail(`syntax error in ${rel}: ${(e.stderr || e.message).toString().trim()}`);
  }
}
ok(`node --check passed on ${jsFiles.length} JS files`);

// 2. index.html checks: no duplicate </script>, valid JSON-LD, valid manifest & vercel.json
const html = read("index.html");
if (/<\/script>\s*<\/script>/i.test(html)) fail("index.html has duplicate </script> tag");
else ok("index.html has no duplicate </script> tags");

const ldMatch = html.match(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/i);
if (!ldMatch) fail("index.html missing JSON-LD structured data");
else {
  try {
    const ld = JSON.parse(ldMatch[1]);
    if (ld["@type"] !== "VideoGame") fail("JSON-LD @type is not VideoGame");
    else ok("index.html VideoGame JSON-LD valid");
  } catch (e) {
    fail("index.html JSON-LD invalid JSON: " + e.message);
  }
}

for (const jf of ["manifest.webmanifest", "vercel.json"]) {
  try { JSON.parse(read(jf)); ok(`${jf} valid JSON`); }
  catch (e) { fail(`${jf} invalid JSON: ${e.message}`); }
}

// 2b. Verify all local CSS/JS assets referenced by index.html exist and share one ?v= version
const assetRefs = [...html.matchAll(/(?:href|src)="((?:css|js)\/[^"?]+)\?v=(\d+)"/g)];
const vers = new Set();
let missingAssets = 0;
for (const [, rel, v] of assetRefs) {
  vers.add(v);
  if (!fs.existsSync(path.join(ROOT, rel))) { fail(`index.html references missing file: ${rel}`); missingAssets++; }
}
if (!missingAssets) {
  if (vers.size !== 1) fail(`index.html has mixed ?v= versions: ${[...vers].join(", ")}`);
  else ok(`index.html local assets verified (${assetRefs.length} files, unified ?v=${[...vers][0]})`);
}

// 2c. Verify static legal & SEO files exist and are linked from index.html
const reqStatic = ["privacy.html", "terms.html", "robots.txt", "sitemap.xml"];
const missStatic = reqStatic.filter(f => !fs.existsSync(path.join(ROOT, f)));
if (missStatic.length) fail("missing static legal/SEO files: " + missStatic.join(", "));
else if (!html.includes("privacy.html") || !html.includes("terms.html")) fail("index.html missing links to privacy.html or terms.html");
else ok("legal & SEO files present and linked (privacy.html, terms.html, robots.txt, sitemap.xml)");

// 3. No plaintext promo codes in public js/*.js
const leaked = [];
for (const rel of jsFiles.filter(f => f.startsWith("js" + path.sep) || f.startsWith("js/"))) {
  const src = read(rel);
  if (/\b(LAYERUP3D|RCRUSHVIP)\b/.test(src)) leaked.push(rel);
}
if (leaked.length) fail("plaintext promo code found in: " + leaked.join(", "));
else ok("0 plaintext promo codes in js/*.js");

// Helper: extract a balanced brace/bracket JS literal starting right after `marker`
function extractBalanced(src, marker) {
  const idx = src.indexOf(marker);
  if (idx < 0) return null;
  let i = idx + marker.length;
  while (i < src.length && /\s/.test(src[i])) i++;
  const open = src[i], close = open === "[" ? "]" : open === "{" ? "}" : null;
  if (!close) return null;
  let depth = 0, str = null, esc = false, lineC = false, blockC = false;
  for (let j = i; j < src.length; j++) {
    const ch = src[j], nx = src[j + 1];
    if (lineC) { if (ch === "\n") lineC = false; continue; }
    if (blockC) { if (ch === "*" && nx === "/") { blockC = false; j++; } continue; }
    if (str) { if (esc) esc = false; else if (ch === "\\") esc = true; else if (ch === str) str = null; continue; }
    if (ch === "/" && nx === "/") { lineC = true; j++; continue; }
    if (ch === "/" && nx === "*") { blockC = true; j++; continue; }
    if (ch === '"' || ch === "'" || ch === "`") { str = ch; continue; }
    if (ch === open) depth++;
    else if (ch === close) { depth--; if (depth === 0) return src.slice(i, j + 1); }
  }
  return null;
}

// 4. Verify CRATES.spin weights all sum to 1000
const careerSrc = read("js/career.js");
const cratesLit = extractBalanced(careerSrc, "const CRATES =");
if (!cratesLit) fail("could not locate CRATES in js/career.js");
else {
  const CRATES = vm.runInNewContext("(" + cratesLit + ")");
  let crateBad = false;
  for (const [k, def] of Object.entries(CRATES)) {
    const sum = (def.spin || []).reduce((a, row) => a + (Array.isArray(row) ? row[1] : row.w || 0), 0);
    if (sum !== 1000) { fail(`CRATES.${k}.spin weights sum to ${sum} (expected 1000)`); crateBad = true; }
  }
  if (!crateBad) ok(`CRATES.spin weights verified (${Object.keys(CRATES).length} crates all sum to 1000)`);
}

// 5. Verify all CARS exist in SHOP, CAR_SVG, BUILD, and LAY
const carsSrc = read("js/cars.js");
const menuSrc = read("js/menu.js");
const carsLit = extractBalanced(carsSrc, "const CARS =");
const shopLit = extractBalanced(careerSrc, "const SHOP =");
const svgLit = extractBalanced(menuSrc, "const D =");
const buildLit = extractBalanced(carsSrc, "const BUILD =");
const buildBlocks = [];
if (buildLit) buildBlocks.push(buildLit);
for (let pos = 0; ;) {
  const m = carsSrc.indexOf("Object.assign(BUILD,", pos);
  if (m < 0) break;
  const blk = extractBalanced(carsSrc.slice(m), "Object.assign(BUILD,");
  if (blk) buildBlocks.push(blk);
  pos = m + 20;
}
const allBuild = buildBlocks.join("\n");
const layLit = extractBalanced(carsSrc, "const LAY =");

if (!carsLit || !shopLit || !svgLit || !allBuild || !layLit) {
  fail("could not parse one of CARS/SHOP/CAR_SVG/BUILD/LAY");
} else {
  const carIds = [...carsLit.matchAll(/\{\s*id:\s*"([a-z0-9_]+)"/g)].map(m => m[1]);
  const SHOP = vm.runInNewContext("(" + shopLit + ")");
  const SVG_D = vm.runInNewContext("(" + svgLit + ")");
  const hasKey = (lit, id) => new RegExp(`(?:^|[,{\\s])${id}\\s*(?::|\\()`).test(lit);

  const missShop = [], missSvg = [], missBuild = [], missLay = [];
  for (const id of carIds) {
    if (!Object.prototype.hasOwnProperty.call(SHOP, id)) missShop.push(id);
    if (!Object.prototype.hasOwnProperty.call(SVG_D, id)) missSvg.push(id);
    if (!hasKey(allBuild, id)) missBuild.push(id);
    if (!hasKey(layLit, id)) missLay.push(id);
  }
  if (missShop.length) fail("CARS missing from SHOP: " + missShop.join(", "));
  if (missSvg.length) fail("CARS missing from CAR_SVG: " + missSvg.join(", "));
  if (missBuild.length) fail("CARS missing from BUILD: " + missBuild.join(", "));
  if (missLay.length) fail("CARS missing from LAY: " + missLay.join(", "));
  if (!missShop.length && !missSvg.length && !missBuild.length && !missLay.length) {
    ok(`All ${carIds.length} CARS verified in SHOP, CAR_SVG, BUILD, and LAY`);
  }
}

if (failures > 0) {
  console.error(`\n${failures} check(s) failed.`);
  process.exit(1);
}
console.log("\nAll RC Rush checks passed!");
