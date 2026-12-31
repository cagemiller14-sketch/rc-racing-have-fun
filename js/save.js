"use strict";
// Move my save: a player's progress goes to another device with an 8 letter code (database functions rc_save_put and rc_save_get).
const SAVE_MAX = 60000, SAVE_KEYS = ["rc_name", "rc_color", "rc_car", "rc_assist", "rc_setup", "rc_plate", "rc_num", "rc_parts", "rc_smoke"], BEST_KEY = /^rc_best_[A-Za-z0-9_-]{1,24}$/;
const plainObj = o => !!o && typeof o === "object" && !Array.isArray(o);
function careerOk(s) {                                                  // text that holds one JSON object, with no odd keys and only normal numbers
  if (typeof s !== "string" || s.length > SAVE_MAX - 4000) return false;
  let ok = true, o; try { o = JSON.parse(s, (k, v) => { if (k === "__proto__" || k === "constructor" || k === "prototype" || typeof v === "number" && !Number.isFinite(v)) ok = false; return v; }); } catch { return false; }
  return ok && plainObj(o);
}
function prefOk(k, v) {
  if (typeof v !== "string") return false;
  if (k === "rc_name") return v.length > 0 && v.length <= 12 && v === v.trim() && !/[\u0000-\u001f\u007f]/.test(v);
  if (k === "rc_color") return /^#[0-9a-f]{6}$/i.test(v);
  if (k === "rc_car") return /^[A-Za-z0-9_-]{1,24}$/.test(v);
  if (k === "rc_plate") return /^[A-Z0-9 ]{1,8}$/.test(v) && v === cleanPlate(v);
  if (k === "rc_num") return /^\d{1,2}$/.test(v);
  if (k === "rc_assist") return ["easy", "normal", "pro"].includes(v);
  if (k === "rc_parts") return v === "0" || v === "1";
  if (k === "rc_smoke") return /^[a-z0-9_-]{1,16}$/i.test(v);
  if (k === "rc_setup") { if (v.length > 500) return false; try { const o = JSON.parse(v); return plainObj(o) && Object.entries(o).every(([n, x]) => Object.hasOwn(SETUP_DEF, n) && typeof x === "number" && x >= 0 && x <= 1); } catch { return false; } }
  return BEST_KEY.test(k) && /^\d{1,4}(\.\d{1,20})?$/.test(v) && +v >= 0.4 && +v <= 3600;
}
const bestKeys = () => { try { return Object.keys(localStorage).filter(k => BEST_KEY.test(k)).slice(0, 100); } catch { return []; } };
const CAREER_KEYS = ["rc_career2", "rc_career"], careerText = () => lsGet(CAREER_KEYS[0]) ?? lsGet(CAREER_KEYS[1]);      // the second one is from before the new chapters
function saveCollect() {
  const c = careerText(), prefs = {};
  for (const k of [...SAVE_KEYS, ...bestKeys()]) { const v = lsGet(k); if (v != null && prefOk(k, v)) prefs[k] = v; }
  return { v: 2, career: c != null && careerOk(c) ? c : null, prefs };
}
function saveCheck(o) {                                                 // throws when anything at all looks wrong
  const bad = () => { throw new Error("This save is broken, so nothing was changed. Make a new code and try again."); };
  if (!plainObj(o) || Object.keys(o).some(k => !["v", "career", "prefs"].includes(k)) || !plainObj(o.prefs)) bad();
  if (o.v !== 1 && o.v !== 2) throw new Error("This save comes from a newer game. Refresh this page and try again.");
  if (o.career !== null && !careerOk(o.career)) bad();
  const ks = Object.keys(o.prefs); if (ks.length > 110 || ks.some(k => !SAVE_KEYS.includes(k) && !BEST_KEY.test(k) || !prefOk(k, o.prefs[k]))) bad();
  return o;
}
function saveApply(obj) {                                               // this device becomes exactly what is in the save, then the game reloads
  saveCheck(obj);
  const next = { ...obj.prefs }; if (obj.career !== null) next[CAREER_KEYS[0]] = obj.career;
  const ghosts = bestKeys().concat(Object.keys(obj.prefs).filter(k => BEST_KEY.test(k))).filter(k => lsGet(k) !== (next[k] ?? null)).map(k => k.replace("rc_best_", "rc_ghost_"));     // a ghost car belongs to its best lap
  const old = {}; for (const k of new Set([...SAVE_KEYS, ...CAREER_KEYS, ...bestKeys(), ...ghosts, ...Object.keys(next)])) old[k] = lsGet(k);
  const write = o => { for (const k of Object.keys(o)) o[k] == null ? localStorage.removeItem(k) : localStorage.setItem(k, o[k]); };
  try { write({ ...Object.fromEntries(Object.keys(old).map(k => [k, null])), ...next }); }
  catch { try { write(old); } catch {} throw new Error("There is no room on this device, so nothing was changed."); }
  try { Storage.prototype.setItem = Storage.prototype.removeItem = () => {}; } catch {}          // until the reload nothing may write the old progress back
  location.reload(); return true;
}
// money and cars for the "which save" question. The career part may offer its own careerSummary(careerObject) -> { money, cars }
function saveSummary(s) {
  let c = null; try { c = s.career && JSON.parse(s.career); } catch {}
  let money = null, cars = null, keys = 0, vip = [];
  if (c) {
    const count = v => Array.isArray(v) ? new Set(v.map(x => plainObj(x) ? x.id ?? JSON.stringify(x) : x)).size : plainObj(v) ? Object.values(v).filter(Boolean).length : null;
    if (typeof careerSummary === "function") { try { ({ money = null, cars = null } = careerSummary(c) || {}); } catch {} }
    for (const o of [c, ...Object.values(c).filter(plainObj)]) {
      for (const k of ["money", "cash", "coins", "bucks"]) if (money == null && Number.isFinite(o[k])) money = o[k];
      for (const k of ["owned", "ownedCars", "cars", "garage"]) if (cars == null && o[k] != null) cars = count(o[k]);
    }
    if (plainObj(c.crate) && plainObj(c.crate.b)) keys = Object.values(c.crate.b).reduce((a, v) => a + (Number.isFinite(+v) && +v > 0 ? Math.floor(+v) : 0), 0);
    if (plainObj(c.story)) {
      if (c.story.vip_pass) vip.push("VIP Pass");
      else if (c.story.gold_paint) vip.push("24K Gold");
      if (c.story.starter_pack) vip.push("Starter Pack");
    }
  }
  const bests = Object.keys(s.prefs).filter(k => BEST_KEY.test(k)).length;
  const rows = [["Money", c && Number.isFinite(money) ? "$" + Math.round(money).toLocaleString("en-US") : c ? "–" : "$0"], ["Cars owned", c ? cars ?? "–" : "0"], ["Crate keys", String(keys)], ["Best laps", bests]];
  if (vip.length) rows.push(["VIP / Packs", vip.join(", ")]);
  return { name: s.prefs.rc_name || "No name yet", rows };
}

function saveDownload() {
  try {
    const data = saveCollect();
    const day = new Date().toISOString().slice(0, 10);
    const who = (data.prefs.rc_name || "player").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 16) || "player";
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `rc-rush-save-${who}-${day}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    return true;
  } catch {
    return false;
  }
}

async function saveReadFile(file) {
  if (!file) throw new Error("No backup file picked.");
  if (file.size > SAVE_MAX * 2) throw new Error("That backup file is too big.");
  const text = await file.text();
  let o = null;
  if (typeof text === "string" && text.length <= SAVE_MAX * 2) {
    try { o = JSON.parse(text); } catch {}
  }
  saveCheck(o);
  return o;
}

// ---------- the panel ----------
addPanel("moveSave", "Move my save", `<h2>Move my save</h2>
  <div id="mvPick"><p class="hint">Take your money, cars and best laps to another phone or computer.</p>
    <section><h3>On the old device</h3><button class="btn" id="mvMake" type="button">Make a code</button> <button class="btn" id="mvDl" type="button">Download save backup</button>
      <div id="mvOut" hidden><div class="code" id="mvCode"></div><button class="btn sm" id="mvCopy" type="button" aria-label="Copy save code">Copy</button><p class="hint">Write it down. It works for 90 days. Anyone with this code can copy your save, so keep it to yourself.</p></div></section>
    <section><h3>On the new device</h3><div class="join"><input type="text" id="mvIn" maxlength="12" placeholder="ABCD-EFGH" aria-label="Your save code" autocomplete="off" spellcheck="false" autocapitalize="characters" enterkeyhint="go"><button class="btn" id="mvUse" type="button">Use a code</button></div>
      <div style="margin-top:8px"><button class="btn" id="mvUp" type="button">Restore from backup</button><input type="file" id="mvFile" accept=".json,application/json" hidden></div></section></div>
  <div id="mvAsk" hidden><p class="hint">Which save do you want on this device?</p><div class="mvCmp"><div><h3>On this device</h3><dl id="mvHere"></dl></div><div class="new"><h3 id="mvThereH">In the code</h3><dl id="mvThere"></dl></div></div><p class="note">The save on this device will be replaced. You can't undo this.</p></div>
  <p class="err" id="mvErr" role="alert"></p>
  <div class="acts" id="mvActs1"><button class="btn hot" id="mvDone" type="button">Done</button></div>
  <div class="acts" id="mvActs2" hidden><button class="btn hot" id="mvYes" type="button">Use the save in the code</button><button class="btn" id="mvNo" type="button">Keep what is here</button></div>`);
let mvFound = null;
const mvSay = (t, busy) => { $("mvErr").textContent = t || ""; $("mvErr").classList.toggle("busy", !!busy); for (const id of ["mvMake", "mvUse", "mvUp"]) $(id).disabled = !!busy; };
function mvStep(ask) { $("mvPick").hidden = $("mvActs1").hidden = ask; $("mvAsk").hidden = $("mvActs2").hidden = !ask; if (!ask) mvFound = null; document.querySelector("#moveSave .sheet").scrollTop = 0; }
function openMove() { mvStep(false); mvSay(""); $("mvOut").hidden = true; $("mvIn").value = ""; show("setup", false); show("moveSave", true); }
async function mvCall(fn, args) {
  if (navigator.onLine === false || !window.supabase) throw new Error("You need internet for this. Check your connection and try again.");
  let t; const late = new Promise((_, no) => { t = setTimeout(() => no(new Error("That took too long. Check your internet and try again.")), 12000); });
  try { const { data, error } = await Promise.race([getSb().rpc(fn, args), late]); if (error) { console.warn(fn, error.message); throw new Error(/fetch|network|load failed/i.test(error.message) ? "No answer. Check your internet and try again." : "That didn't work. Wait a minute and try again."); } return data; } finally { clearTimeout(t); }
}
$("mvMake").onclick = async () => {
  mvSay("Making your code…", true); $("mvOut").hidden = true;
  try {
    const typed = $("name").value.trim().slice(0, 12); if (typed) lsSet("rc_name", typed);
    const c = careerText(); if (c != null && !careerOk(c)) throw new Error("The save on this device can't be read, so no code was made.");
    const text = JSON.stringify(saveCollect()); if (text.length > SAVE_MAX) throw new Error("Your save is too big for a code.");
    const code = String(await mvCall("rc_save_put", { p_data: text }) ?? "").toUpperCase();
    if (!/^[A-Z0-9]{8}$/.test(code)) throw new Error("That didn't work. Try again in a minute.");
    $("mvCode").textContent = code.slice(0, 4) + "-" + code.slice(4); $("mvOut").hidden = false; mvSay("");
  } catch (e) { mvSay(e.message); }
};
$("mvCopy").onclick = async () => {
  let ok = true; try { await navigator.clipboard.writeText($("mvCode").textContent); } catch { ok = false; const sel = getSelection(); if (sel) sel.selectAllChildren($("mvCode")); }
  $("mvCopy").textContent = ok ? "Copied" : "Now copy the marked code"; setTimeout(() => $("mvCopy").textContent = "Copy", 2000);
};
$("mvUse").onclick = async () => {
  const code = $("mvIn").value.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (code.length !== 8) { mvSay("A save code has 8 letters, like ABCD-EFGH."); return; }
  mvSay("Looking for your save…", true);
  try {
    const text = await mvCall("rc_save_get", { p_code: code });
    if (text == null) throw new Error("We can't find that code. Check every letter. Codes stop working after 90 days.");
    let o = null; if (typeof text === "string" && text.length <= SAVE_MAX) try { o = JSON.parse(text); } catch {}
    saveCheck(o); mvSay("");
    if (!$("moveSave").classList.contains("show")) return;
    if (state !== "menu") { mvSay("Go to the main menu to load a save."); return; }
    saveRestorePrompt(o, false);
  } catch (e) { mvSay(e.message); }
};
function saveRestorePrompt(o, fromBackup) {
  saveCheck(o);
  if (state !== "menu") throw new Error("Go to the main menu to restore a save.");
  show("account", false); show("setup", false); show("moveSave", true);
  $("mvThereH").textContent = fromBackup ? "In the backup" : "In the code";
  $("mvYes").textContent = fromBackup ? "Restore this backup" : "Use the save in the code";
  for (const [id, s] of [["mvHere", saveSummary(saveCollect())], ["mvThere", saveSummary(o)]]) $(id).innerHTML = [["Driver", s.name], ...s.rows].map(([a, b]) => "<div><dt>" + a + "</dt><dd>" + esc(b) + "</dd></div>").join("");
  mvSay(""); mvStep(true); mvFound = o; $("mvNo").focus({ preventScroll: true });
}
$("mvIn").addEventListener("keydown", e => { if (e.key === "Enter") $("mvUse").click(); });
$("mvYes").onclick = () => { if (mvFound) try { saveApply(mvFound); } catch (e) { mvStep(false); mvSay(e.message); } };
$("mvNo").onclick = () => { mvStep(false); mvSay(""); };
$("mvDl").onclick = () => { mvSay(saveDownload() ? "Save backup downloaded." : "Could not download backup."); };
$("mvUp").onclick = () => { $("mvFile").value = ""; $("mvFile").click(); };
$("mvFile").onchange = async e => {
  const f = e.target.files && e.target.files[0]; if (!f) return;
  try { saveRestorePrompt(await saveReadFile(f), true); } catch (err) { mvSay(err.message || "Could not read that backup file."); }
};
$("mvDone").onclick = () => show("moveSave", false);
document.querySelector("#setup .acts").insertAdjacentHTML("beforebegin", '<section id="mvSec"><h3>Your progress</h3><button class="btn" id="bMoveSave" type="button">Move my save</button><p class="hint">Bring your money, cars and best laps to another device.</p></section>');
$("bMoveSave").onclick = openMove;
