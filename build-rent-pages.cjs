/* build-rent-pages.cjs ─ 租屋分享頁 p/rent-<id>.html（＋-ja／-cn）
   周周 2026-12-18（核准提案 2「租屋都做」）：租屋常靠 LINE 轉傳，原本 rental.html?id= 不管哪一間，
   分享預覽都是網站通用圖＋「東京租屋物件｜周周」。這裡每一間產一頁，帶自己的照片、租金、格局當分享預覽。
   ・畫面跟 rental.html 同一套（rental-ui.js 會先看 window.RENT_ID），版面要改就改 rental.html／rental-ja.html。
   ・放在子資料夾 p/（<base href="../">，圖片與站內連結照根目錄算），不增加根目錄的檔案數。
   ・照舊 noindex、不進 sitemap（租屋流動快，租掉就沒了）。物件專區的租屋卡片連到這裡。
   ・rentals.js 拿掉的租屋，這裡會自動把頁面刪掉；「已出租」的頁面保留（轉傳出去的連結還能打開）。
   ・由 build-prop-seo.cjs 結尾呼叫（第 9 節的六支照跑就會更新），也可以單獨 node build-rent-pages.cjs。
   ⚠️ 產生物，p/rent-*.html 勿手改。 */
const fs = require("fs");
const vm = require("vm");
const ROOT = __dirname;
const BASE = "https://chouchouinjapan.com/";
const OpenCC = require("opencc-js");
const toCn = OpenCC.Converter({ from: "tw", to: "cn" });

const ctx = {}; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(ROOT + "/rentals.js", "utf8"), ctx);
const RENT = ctx.RENTALS || [];

const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const L = (o, k) => o == null ? "" : (typeof o === "object" && !Array.isArray(o) ? (o[k] != null ? o[k] : o.tw) : o);
const yen = n => Number(n || 0).toLocaleString("en-US");
const abs = p => BASE + String(p).split("/").map(encodeURIComponent).join("/");

function page(r, lang) {
  const suf = lang === "ja" ? "-ja" : (lang === "cn" ? "-cn" : "");
  const tplFile = ROOT + "/rental" + suf + ".html";
  if (!fs.existsSync(tplFile)) throw new Error("build-rent-pages: 缺模板 " + tplFile);
  let s = fs.readFileSync(tplFile, "utf8");
  const k = lang === "ja" ? "ja" : "tw";
  const c = lang === "cn" ? toCn : (x => x);
  const st = (L(r.station, k) || [])[0] || "";
  const ward = L(r.ward, k);
  const head = c(L(r.title, k));
  const rented = r.status !== "招租中";
  let title, desc;
  if (lang === "ja") {
    title = (rented ? "【成約済】" : "") + head + "｜賃料" + yen(r.rent) + "円｜周周・日本の不動産";
    desc = "賃料 " + yen(r.rent) + "円（管理費 " + yen(r.fee) + "円）｜" + r.layout + " " + r.size + "㎡｜" + st + "｜" + ward + "。中国語・日本語で内見から契約までサポートします。";
  } else {
    title = (rented ? c("【已出租】") : "") + head + c("｜月租 ") + yen(r.rent) + c("円｜周周・日本房仲");
    desc = c("月租 " + yen(r.rent) + "円（管理費 " + yen(r.fee) + "円）｜" + r.layout + " " + r.size + "㎡｜" + st + "｜" + ward + "。空房狀況請直接私訊周周確認，全程中文帶你看房、簽約。");
  }
  const url = BASE + "p/" + r.id + suf + ".html";
  const img = (r.photos || [])[0] ? abs(r.photos[0]) : BASE + "og-image.jpg";
  const rep = (re, v) => { if (!re.test(s)) throw new Error("build-rent-pages: 模板改了（" + re + "）"); s = s.replace(re, v); };
  rep(/<meta charset="utf-8">/, '<meta charset="utf-8">\n<base href="../">');
  rep(/<title>[^<]*<\/title>/, () => "<title>" + esc(title) + "</title>");
  rep(/<meta name="description" content="[^"]*">/, () => '<meta name="description" content="' + esc(desc) + '">');
  rep(/<meta property="og:title" content="[^"]*">/, () => '<meta property="og:title" content="' + esc(title) + '">');
  rep(/<meta property="og:description" content="[^"]*">/, () => '<meta property="og:description" content="' + esc(desc) + '">');
  rep(/<meta property="og:image" content="[^"]*">/, () => '<meta property="og:image" content="' + esc(img) + '"><meta property="og:url" content="' + esc(url) + '"><meta name="twitter:card" content="summary_large_image">');
  rep(/<script src="rentals\.js"><\/script>/, () => '<script>window.RENT_ID=' + JSON.stringify(r.id) + ';</script>\n<script src="rentals.js"></script>');
  return s.replace(/^(<!DOCTYPE html>\n)<!--[^\n]*-->\n/, "$1");
}

const dir = ROOT + "/p";
if (!fs.existsSync(dir)) fs.mkdirSync(dir);
const keep = new Set();
let n = 0;
for (const r of RENT) {
  if (!r || !/^rent-[A-Za-z0-9_-]+$/.test(r.id || "")) continue;
  for (const lang of ["tw", "ja", "cn"]) {
    const f = r.id + (lang === "tw" ? "" : "-" + lang) + ".html";
    fs.writeFileSync(dir + "/" + f, page(r, lang)); keep.add(f); n++;
  }
}
for (const f of fs.readdirSync(dir)) if (/^rent-.*\.html$/.test(f) && !keep.has(f)) fs.unlinkSync(dir + "/" + f);
console.log("租屋分享頁 p/rent-*.html 已產生 " + n + " 頁");
