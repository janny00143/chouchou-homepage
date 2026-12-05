#!/usr/bin/env node
/* ============================================================
   文章點閱數 → 每日回報用的分類統計（周周 2026-12-05）
   ------------------------------------------------------------
   用法：node views-report.cjs <點閱數檔案>
     檔案＝周周 Apps Script（admin-tools/members-sheet.gs 的 syncViews）
     每天 8 點寫到雲端的「周周網站點閱數（給Claude讀）」，
     內容 { updated, days: { "YYYY-MM-DD": { 文章id: { n, base } } } }。
     Claude 用 Drive 連接器下載後丟給這支。

   數字都是「真實點閱」：base（GA 歷史，Firestore 沒有就用 views-base.json）＋ n（新累計）。
   ⚠️ 文章頁上顯示的數字另外 +20（views.js 的 DISPLAY_BONUS），這裡不加。
   ============================================================ */
const fs = require("fs");
const path = require("path");
const file = process.argv[2];
if (!file) { console.error("用法：node views-report.cjs <點閱數檔案>"); process.exit(1); }

const raw = JSON.parse(fs.readFileSync(file, "utf8"));
const days = Object.keys(raw.days || {}).sort();
if (!days.length) { console.error("檔案裡沒有資料"); process.exit(1); }

const src = fs.readFileSync(path.join(__dirname, "index.html"), "utf8");
const ART = eval("[" + src.match(/const ART=\[([\s\S]*?)\n\];/)[1] + "]");
const CATS = eval(src.match(/const CATS=(\[[\s\S]*?\]);/)[1]);
const CATNAME = Object.fromEntries(CATS.map(c => [c.id, c.name]));
let gaBase = {};
try { gaBase = JSON.parse(fs.readFileSync(path.join(__dirname, "views-base.json"), "utf8")); } catch (e) {}

const total = (snap, id) => {
  const v = snap && snap[id];
  if (!v) return gaBase[id] || 0;
  return (v.base != null ? v.base : (gaBase[id] || 0)) + (v.n || 0);
};
// 找「大約 N 天前」最接近的那一天（排程偶爾漏一天也算得出來）
const back = n => {
  const t = new Date(days[days.length - 1] + "T00:00:00Z");
  t.setUTCDate(t.getUTCDate() - n);
  const want = t.toISOString().slice(0, 10);
  const older = days.filter(d => d <= want);
  return older.length ? older[older.length - 1] : null;
};

const today = days[days.length - 1];
const snapT = raw.days[today];
const dY = back(1), dW = back(7);
const snapY = dY && raw.days[dY], snapW = dW && raw.days[dW];
const fmt = n => Number(n).toLocaleString("en-US");
const sign = n => (n > 0 ? "+" + fmt(n) : n < 0 ? "−" + fmt(-n) : "±0");

const byCat = {};
const rows = [];
for (const a of ART) {
  const t = total(snapT, a.id);
  const y = snapY ? t - total(snapY, a.id) : null;
  const w = snapW ? t - total(snapW, a.id) : null;
  rows.push({ a, t, y, w });
  const c = (byCat[a.cat] = byCat[a.cat] || { t: 0, y: 0, w: 0, k: 0 });
  c.t += t; c.y += y || 0; c.w += w || 0; c.k++;
}

const all = rows.reduce((s, r) => s + r.t, 0);
const allY = rows.reduce((s, r) => s + (r.y || 0), 0);
const allW = rows.reduce((s, r) => s + (r.w || 0), 0);

const out = [];
out.push(`📊 文章點閱（真實數字，不含頁面上的 +20｜資料 ${today}）`);
out.push(`・全站文章合計 ${fmt(all)}` + (snapY ? `｜比昨天 ${sign(allY)}` : "") + (snapW ? `｜近 7 天 ${sign(allW)}` : ""));
const cats = Object.entries(byCat).sort((x, y) => (snapW ? y[1].w - x[1].w : y[1].t - x[1].t) || y[1].t - x[1].t);
for (const [id, c] of cats) {
  out.push(`・${CATNAME[id] || id}（${c.k} 篇）${fmt(c.t)}` + (snapY ? `｜昨天 ${sign(c.y)}` : "") + (snapW ? `｜7 天 ${sign(c.w)}` : ""));
}
const key = snapW ? "w" : (snapY ? "y" : "t");
const label = snapW ? "近 7 天" : (snapY ? "昨天" : "累計");
out.push(`・${label}最多人看：`);
rows.filter(r => (r[key] || 0) > 0).sort((x, y) => y[key] - x[key]).slice(0, 3)
  .forEach((r, i) => out.push(`　${i + 1}. ${r.a.title.slice(0, 28)}${r.a.title.length > 28 ? "…" : ""}（${key === "t" ? fmt(r.t) : sign(r[key])}）`));
if (!snapY) out.push("・（明天起才有「比昨天」的變化，7 天後才有週變化）");
console.log(out.join("\n"));
