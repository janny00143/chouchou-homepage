/* 產生簡體中文版頁面（-cn.html）。先跑 node generate-pages.cjs，再跑 node build-cn.cjs。
   作法：OpenCC 繁→簡，保護中文圖檔名，內部連結改為 -cn，調整 canonical/lang/og，並更新 sitemap。 */
const fs = require("fs");
const OpenCC = require("opencc-js");
const conv = OpenCC.Converter({ from: "tw", to: "cn" });
const ROOT = __dirname;
const BASE = "https://chouchouinjapan.com/";

// 從 index.html 取出文章 slug
const idx = fs.readFileSync(ROOT + "/index.html", "utf8");
const slugMatch = idx.match(/SLUG=\{([^}]*)\}/);
const slugs = [...slugMatch[1].matchAll(/"a\d+":"([^"]+)"/g)].map(m => m[1]);

// 需要產生 -cn 的內部頁面（會被互相連結的都要做，否則 404）
const staticPages = ["index.html","properties.html","property.html","jisha.html","minpaku.html","translate.html","feedback.html","member.html","tokyo-home-match.html","tokyo-price-map.html","rental.html","videos.html","tools.html","partners.html","quiz.html","property-types.html","tokyo-area-guide.html",
  "about.html","privacy.html","buy-property-in-japan.html","japan-real-estate-agent-for-taiwanese.html","faq.html","tokyo-apartment-rental.html","tokyo-garbage-pdf.html","tokyo-oversized-garbage.html",
  "threads-japan-property-qa.html","threads-agent-diary.html","threads-japan-life.html","tool-loan.html","tool-cost.html","tool-agent.html","tool-yield.html","tool-fx.html","tool-area.html","tool-convert.html"];
/* 物件獨立頁 prop-<id>.html（提案 2・2026-10-03）：由 generate-pages.cjs 產出，
   數量會隨在售物件增減，所以用掃目錄的方式抓，不另外維護清單。
   （-cn／-ja 要排除，否則會把產物再轉一次） */
const propPages = fs.readdirSync(ROOT)
  .filter(f => /^prop-[A-Za-z0-9_-]+\.html$/.test(f) && !/-(cn|ja)\.html$/.test(f))
  .sort()
  /* 2026-12-18 起新物件的頁面在子資料夾 p/（properties.js 的 propPage） */
  .concat(fs.existsSync(ROOT + "/p") ? fs.readdirSync(ROOT + "/p").filter(f => /^[A-Za-z0-9_-]+\.html$/.test(f) && !/-(cn|ja)\.html$/.test(f) && !/^rent-/.test(f)).sort().map(f => "p/" + f) : []);
const internal = [...staticPages, ...slugs.map(s => s + ".html"), ...propPages].filter(f => fs.existsSync(ROOT + "/" + f));
const cn = f => f.replace(/\.html$/, "-cn.html");

/* 法定登記資訊與專名：CLAUDE.md §7 的例外，必須與正式文件一致，不可簡體化。
   （頁面與 llms 純文字檔共用同一份） */
const KEEP = [
  "東京都知事 (2) 第102938号",
  "株式会社アンドプラス 住宅営業部",
  "株式会社アンドプラス",
  "宅地建物取引業者免許番号",
  "〒150-0032 東京都渋谷区鶯谷町3-1 ＳＵビル301号",
  "鶯谷町3-1 ＳＵビル301号",
  "東京都知事",
  "シュウ シンユウ",
  // 站名／專名：簡體化之後讀者就搜不到了（「大岛てる」查不到東西）
  "大島てる"
];

function convertFile(file) {
  let s = fs.readFileSync(ROOT + "/" + file, "utf8");

  // 1) 保護圖檔/資產檔名（含中文檔名），避免被簡轉破壞
  const store = [];
  s = s.replace(/[^\s"'`()<>]+\.(?:jpg|jpeg|png|gif|svg|webp|ico|mp4)/gi, m => {
    store.push(m); return "@@A" + (store.length - 1) + "@@";
  });

  // 1b) 保護法定登記資訊（KEEP 定義在檔案上方，頁面與純文字檔共用）
  const keep = [];
  for (const K of KEEP) {
    s = s.split(K).join("@@K" + keep.length + "@@");
    keep.push(K);
  }

  // 1c) 保護 hreflang 的 <link rel="alternate">：這些網址是「刻意」指向繁中／日文版的，
  //     下面第 4b 步會把站內絕對網址一律改成 -cn，會誤傷 hreflang，所以先收起來。
  const hre = [];
  s = s.replace(/<link[^>]+rel=["']alternate["'][^>]*>/gi, m => {
    hre.push(m); return "@@H" + (hre.length - 1) + "@@";
  });

  // 2) 繁→簡
  s = conv(s);

  // 3) 還原檔名與法定登記資訊
  s = s.replace(/@@A(\d+)@@/g, (_, i) => store[+i]);
  s = s.replace(/@@K(\d+)@@/g, (_, i) => keep[+i]);

  // 4) 內部連結改 -cn（相對連結，ja.html 與外部/資產不動）
  for (const P of internal) {
    s = s.split('="' + P + '"').join('="' + cn(P) + '"');
    s = s.split("='" + P + "'").join("='" + cn(P) + "'");
  }

  // 4-2) 帶查詢字串的站內連結（例如 property.html?id=xxx）——第 4 步比對的是 ="檔名"（含結尾引號），
  //      有 ?query 的連結會被漏掉，簡中訪客點下去會被丟回繁中頁。
  for (const P of internal) {
    s = s.split('="' + P + '?').join('="' + cn(P) + '?');
    s = s.split("='" + P + "?").join("='" + cn(P) + "?");
    // 帶錨點的同理（例如 properties.html#top）
    s = s.split('="' + P + '#').join('="' + cn(P) + '#');
    s = s.split("='" + P + "#").join("='" + cn(P) + "#");
  }

  // 4-3) 寫在 JS 字串裡（ART／REVIEWS 等）的站內連結，引號是跳脫過的：href=\"xxx.html\"。
  //      第 4、4-2 步比對的是沒跳脫的 ="xxx.html"，整批都吃不到。
  //      2026-09-24 發現首頁上被 JS 渲染的文章內文共 104 條連結全部指回繁中頁，
  //      簡中讀者點任何一條「延伸閱讀」都會跳出簡中版。
  for (const P of internal) {
    s = s.split('=\\"' + P + '\\"').join('=\\"' + cn(P) + '\\"');
    s = s.split('=\\"' + P + '?').join('=\\"' + cn(P) + '?');
  }

  // 4a) <meta http-equiv="refresh" content="0;url=xxx.html"> 的轉址目標
  //     （轉址殼頁如 tools.html／tool-convert.html 用的是這個，不是 href，第 4 步吃不到，
  //      沒改的話簡中使用者會被丟到繁中頁）
  for (const P of internal) {
    s = s.split("url=" + P).join("url=" + cn(P));
  }

  // 4b) 站內「絕對網址」一律改成 -cn：canonical 指向別頁、og:url、JSON-LD 裡的 url 都算。
  //     hreflang 已在第 1c 步收起來，不會被誤改。
  for (const P of internal) {
    s = s.split(BASE + P).join(BASE + cn(P));
  }

  // 4c) 分享按鈕（Facebook／Threads／複製連結）裡的網址是 URL-encoded 的，
  //     第 4b 步的字串比對吃不到，沒改的話簡中讀者分享出去的是繁中網址。
  const encBase = encodeURIComponent(BASE);   // https%3A%2F%2Fchouchouinjapan.com%2F
  for (const P of internal) {
    s = s.split(encBase + P).join(encBase + cn(P));
  }

  // 5) canonical / og:url 指向自己的 -cn
  if (file === "index.html") {
    s = s.replace('rel="canonical" href="' + BASE + '"', 'rel="canonical" href="' + BASE + 'index-cn.html"');
    s = s.replace('property="og:url" content="' + BASE + '"', 'property="og:url" content="' + BASE + 'index-cn.html"');
  } else {
    const u = BASE + file, ucn = BASE + cn(file);
    s = s.split('rel="canonical" href="' + u + '"').join('rel="canonical" href="' + ucn + '"');
    s = s.split('property="og:url" content="' + u + '"').join('property="og:url" content="' + ucn + '"');
  }

  // 6b) og:locale zh_TW -> zh_CN
  s = s.split('content="zh_TW"').join('content="zh_CN"');
  // 6) lang 設為簡體
  s = s.replace(/<html lang="zh-Hant-TW">/g, '<html lang="zh-Hans">').replace(/<html lang="zh-Hant">/g, '<html lang="zh-Hans">');

  // 7) 還原 hreflang 標籤
  s = s.replace(/@@H(\d+)@@/g, (_, i) => hre[+i]);
  // 8) 專屬分享圖：繁中版用 img/og-xxx-tw.jpg 的，簡中有對應的 -cn 圖就換過去（2026-11-27 租屋頁）
  s = s.replace(/img\/og-([a-z0-9-]+)-tw\.jpg/g, (m, k) => fs.existsSync(ROOT + "/img/og-" + k + "-cn.jpg") ? "img/og-" + k + "-cn.jpg" : m);

  fs.writeFileSync(ROOT + "/" + cn(file), s);
  return cn(file);
}

/* 成約・下架した物件の -cn ページ掃除：
   繁中與日文版的 prop-*.html 由各自的產生器在重跑時自動刪掉，
   但簡中版是「照著現有繁中檔轉」，來源檔沒了就不會再轉，舊檔會留在原地
   （2026-10-03 大崎2丁目下架時發現 prop-osaki2-cn.html 沒被清掉）。
   這裡依繁中現況反推，清掉沒有對應來源的 prop-*-cn.html。 */
{
  const keepCn = new Set(propPages.map(cn));
  for (const f of fs.readdirSync(ROOT)) {
    if (/^prop-[A-Za-z0-9_-]+-cn\.html$/.test(f) && !keepCn.has(f)) fs.unlinkSync(ROOT + "/" + f);
  }
  if (fs.existsSync(ROOT + "/p")) for (const f of fs.readdirSync(ROOT + "/p")) {
    if (/^[A-Za-z0-9_-]+-cn\.html$/.test(f) && !/^rent-/.test(f) && !keepCn.has("p/" + f)) fs.unlinkSync(ROOT + "/p/" + f);
  }
}

const made = internal.map(convertFile);

// 7) 更新 sitemap：加入 -cn 內容頁
let sm = fs.readFileSync(ROOT + "/sitemap.xml", "utf8");
if (!sm.includes("index-cn.html")) {
  // 帶 noindex 的頁面（例如 property.html 這種要靠 ?id= 才有內容的殼頁）不可放進 sitemap，
  // 否則 sitemap 說「請收錄」、頁面說「不要收錄」，Google Search Console 會報
  // 「遭到 noindex 標記排除」。繁中／日文版本來就沒放，簡中版之前漏掉了。
  const isNoindex = f => {
    try { return /<meta[^>]+name=["']robots["'][^>]*noindex/i.test(fs.readFileSync(ROOT + "/" + f, "utf8")); }
    catch (e) { return false; }
  };
  // 轉址殼頁（tools-cn.html／tool-convert-cn.html 這種 <meta refresh>）同樣不放進 sitemap
  const isStub = f => {
    try { return /<meta[^>]+http-equiv=["']refresh["']/i.test(fs.readFileSync(ROOT + "/" + f, "utf8")); }
    catch (e) { return false; }
  };
  const cnStatic = staticPages.filter(f => f !== "index.html" && !isNoindex(f)).map(cn).filter(f => !isStub(f));
  // -cn 頁的 lastmod 沿用繁中對應檔在 sitemap 裡已算好的日期（不另外編日期）
  const lmOf = u => {
    const tw = u === "index-cn.html" ? "" : u.replace(/-cn\.html$/, ".html");   // 繁中首頁在 sitemap 是根網址
    const m = sm.match(new RegExp("<loc>" + BASE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + tw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "</loc><lastmod>(\\d{4}-\\d{2}-\\d{2})</lastmod>"));
    return m ? m[1] : "";
  };
  const extra = ["index-cn.html", ...slugs.map(s => s + "-cn.html"), ...cnStatic, ...propPages.map(cn)]
    .map(u => { const lm = lmOf(u); return `<url><loc>${BASE}${u}</loc>${lm ? `<lastmod>${lm}</lastmod>` : ""}<priority>0.6</priority></url>`; }).join("\n");
  sm = sm.replace("</urlset>", extra + "\n</urlset>");
  fs.writeFileSync(ROOT + "/sitemap.xml", sm);
}

console.log("產生簡體頁:", made.length, "頁");
console.log(made.join("\n"));

/* ── llms-cn.txt ／ llms-cn-full.txt（周周 2026-09-17）───────────────────
   繁中版的 llms.txt／llms-full.txt 轉成簡體，並把站內網址改成 -cn。
   「繁體中文（正本）」那一行刻意不轉、也不改網址——它就是要指回繁中正本，
   這樣 AI 讀到簡體版時也知道原文在哪、該標誰。⚠️ 產生物，勿手改。 */
function convertPlain(s) {
  const store = [];
  s = s.replace(/[^\s"'`()<>]+\.(?:jpg|jpeg|png|gif|svg|webp|ico|mp4)/gi, m => {
    store.push(m); return "@@A" + (store.length - 1) + "@@";
  });
  const keep = [];
  for (const K of KEEP) { s = s.split(K).join("@@K" + keep.length + "@@"); keep.push(K); }
  s = conv(s);
  s = s.replace(/@@A(\d+)@@/g, (_, i) => store[+i]).replace(/@@K(\d+)@@/g, (_, i) => keep[+i]);
  return s;
}

function buildCnLlms(srcFile, outFile) {
  if (!fs.existsSync(ROOT + "/" + srcFile)) return null;
  let s = fs.readFileSync(ROOT + "/" + srcFile, "utf8");

  // 這幾行先收起來不轉：①指回繁中正本的那行（要保持繁體、網址也不改 -cn）
  //                     ②日文版的指路（「日本語トップ」被簡轉成「日本语トップ」很怪）
  const pin = [];
  s = s.replace(/^(?:- 繁體中文（正本）：|- 日本語トップ：|  ．日本語インデックス：|- 日本の不動産会社).*$/gm,
    m => { pin.push(m); return "@@P" + (pin.length - 1) + "@@"; });

  s = convertPlain(s);

  for (const P of internal) s = s.split(BASE + P).join(BASE + cn(P));
  s = s.split(BASE + "llms-full.txt").join(BASE + "llms-cn-full.txt");
  s = s.split(BASE + "llms.txt").join(BASE + "llms-cn.txt");
  // 首頁那一行指向簡中首頁（正文其他地方的裸 BASE 不動）
  s = s.split("- 官方网站：" + BASE + "\n").join("- 官方网站：" + BASE + "index-cn.html\n");

  s = s.replace(/@@P(\d+)@@/g, (_, i) => pin[+i]);
  fs.writeFileSync(ROOT + "/" + outFile, s);
  return outFile;
}

const llmsMade = [buildCnLlms("llms.txt", "llms-cn.txt"),
                  buildCnLlms("llms-full.txt", "llms-cn-full.txt")].filter(Boolean);
console.log("產生簡體 llms:", llmsMade.join(" / ") || "（來源檔不存在，略過）");
