/* 英文 SEO 入口（周周 2026-12-03：「先做小規模英文入口」「主要是吃 SEO」「首頁做跟引流入口做」）
   產生 3 頁靜態英文頁（內容直接寫在 HTML 裡，搜尋引擎讀得到）：
     en.html                          英文首頁（我是誰、能幫什麼、精選物件、FAQ）
     buy-property-in-japan-en.html    「外國人在日本買房」完整指南（hreflang 跟中日文 hub 配對）
     tokyo-property-prices-en.html    23 區中古公寓實際成交價（國交省資料，每週跟著 pricemap.js 更新）
   ・由 generate-pages.cjs 結尾自動呼叫（所以照第 9 節跑六支就會一起更新），也可以單獨 node build-en.cjs。
   ・sitemap 的英文網址寫在 generate-pages.cjs（EN_PAGES）。
   ・頁首的 GA／防複製守門從 buy-property-in-japan.html 原樣抄過來（不改追蹤碼）；
     刻意不放 langredir（localStorage 記住簡中的人會被導去不存在的 -cn 頁）、不放 tabbar／promo（只有中日文）。
   ・合規：不保證貸款／稅額／簽證；物件標取引態樣（自社＝Seller、其他＝Broker）與不利益事項；不提其他公司。
   ・車站英文名：admin-tools/en-stations.json（Mini Tokyo 3D，MIT License），查不到就顯示日文。 */
const fs = require("fs");
const ROOT = __dirname;
const BASE = "https://chouchouinjapan.com/";
global.window = global.window || {};
require(ROOT + "/properties.js"); require(ROOT + "/properties-ja.js");
delete require.cache[require.resolve(ROOT + "/pricemap.js")]; require(ROOT + "/pricemap.js");
const PROPS = window.PROPERTIES, PJA = window.PROPERTIES_JA || {}, PM = window.PRICEMAP;
const ST = JSON.parse(fs.readFileSync(ROOT + "/admin-tools/en-stations.json", "utf8"));
Object.assign(ST, { "天下茶屋": "Tengachaya", "西天下茶屋": "Nishi-Tengachaya", "岸里": "Kishinosato", "今里": "Imazato", "鶴橋": "Tsuruhashi", "花園町": "Hanazonocho", "桃谷": "Momodani", "鳥羽街道": "Tobakaido", "西九条": "Nishikujo", "弁天町": "Bentencho" });
const LINE = "https://lin.ee/RscRWCp";
const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const IMGSZ = (() => { try { return JSON.parse(fs.readFileSync(ROOT + "/img-size.json", "utf8")); } catch (e) { return {}; } })();
const wh = f => { const s = IMGSZ[f]; return s ? ` width="${s[0] || s.w}" height="${s[1] || s.h}"` : ""; };

// ── 頁首共用：GA＋防複製守門，從既有產生頁抄（不自己寫追蹤碼）
const src = fs.readFileSync(ROOT + "/buy-property-in-japan.html", "utf8");
const guard = (src.match(/<script>\/\* 防複製守門[\s\S]*?<\/script>/) || [""])[0];
const ga = (src.match(/<!-- Google tag \(gtag\.js\) -->[\s\S]*?gtag\("config","G-[A-Z0-9]+"\);<\/script>/) || [""])[0];
if (!guard || !ga) throw new Error("build-en: 抓不到 GA／防複製守門，先跑 generate-pages.cjs");

const WARD = { "千代田区": "Chiyoda", "中央区": "Chuo", "港区": "Minato", "新宿区": "Shinjuku", "文京区": "Bunkyo", "台東区": "Taito", "墨田区": "Sumida", "江東区": "Koto", "品川区": "Shinagawa", "目黒区": "Meguro", "大田区": "Ota", "世田谷区": "Setagaya", "渋谷区": "Shibuya", "中野区": "Nakano", "杉並区": "Suginami", "豊島区": "Toshima", "北区": "Kita", "荒川区": "Arakawa", "板橋区": "Itabashi", "練馬区": "Nerima", "足立区": "Adachi", "葛飾区": "Katsushika", "江戸川区": "Edogawa" };
const CITY = { "横浜市": "Yokohama", "川崎市": "Kawasaki", "大阪市": "Osaka", "京都市": "Kyoto" };
function placeOf(p) {
  const loc = (PJA[p.id] || {}).location || p.location || "";
  for (const k in WARD) if (loc.includes(k) || loc.includes(k.replace("区", "區"))) return WARD[k] + ", Tokyo";
  for (const k in CITY) if (loc.includes(k)) return CITY[k];
  return "Japan";
}
function stationOf(p) {
  const s = (PJA[p.id] || {}).station || p.station || "";
  const m = s.match(/「(.+?)」[^「]*?徒[歩步]\s*約?(\d+)\s*分/);
  if (!m) return null;
  const n = m[1], en = ST[n] || ST[n.replace(/ヶ/g, "ケ")] || ST[n.replace(/ケ/g, "ヶ")] || "";
  return { name: en ? en + " Sta." : n + " Station", min: +m[2] };
}
function priceMan(p) {   // 回傳「萬円」數字
  const s = String(p.price || "").replace(/,/g, "");
  const m = s.match(/(\d+)\s*億(?:\s*(\d+)\s*[万萬])?/);
  if (m) return +m[1] * 10000 + (+m[2] || 0);
  const k = s.match(/(\d+(?:\.\d+)?)\s*[万萬]/);
  return k ? +k[1] : null;
}
const yenM = man => "¥" + (man / 100).toLocaleString("en-US", { maximumFractionDigits: 1 }) + "M";
function sizeOf(p) {
  const s = ((PJA[p.id] || {}).size || "") + " " + (p.size || "");
  const g = re => { const m = s.match(re); return m ? +m[1] : null; };
  const land = g(/土地[^0-9㎡]{0,8}([\d.]+)\s*㎡/), bld = g(/(?:建物|延床|延べ)[^0-9㎡]{0,8}([\d.]+)\s*㎡/), own = g(/(?:専有|專有)[^0-9㎡]{0,8}([\d.]+)\s*㎡/);
  if (p.cat === "land" && land) return `Land ${land} m²`;
  if (land && bld) return `Land ${land} m² · Building ${bld} m²`;
  if (own) return `${own} m²`;
  const any = g(/([\d.]+)\s*㎡/);
  return any ? `${any} m²` : "";
}
function builtOf(p) {
  const a = (p.age || "") + " " + ((PJA[p.id] || {}).age || "");
  if (p.cat === "land") return "";
  if (/新築|未入居|完成予定|建築中|竣工予定/.test(a)) return "New build";
  const m = a.match(/((?:19|20)\d\d)\s*年/);
  return m ? "Built " + m[1] : "";
}
function typeOf(p) {
  const t = (p.title || "") + (p.title_cn || "") + (p.layout || "");
  if (p.cat === "land") return "Land";
  if (p.cat === "house") return /新築/.test((p.age || "") + t) ? "New house" : "House";
  if (p.cat === "invest") return /一棟|棟/.test(t) ? "Whole building" : (/店舗|店鋪|事務所|辦公/.test(t) ? "Retail / office unit" : "Investment apartment");
  return "Apartment";
}
function flagsOf(p) {   // 不利益事項・試算註記（廣告規約要求明示，不可以拿掉）
  const t = [p.title_cn, p.layout, p.age, p.facing, p.mgmt, p.right, p.note, JSON.stringify(PJA[p.id] || {})].join(" ");
  const f = [];
  if (/建築條件|建築条件/.test(t)) f.push("Sold with a building condition (建築条件付)");
  if (/再建築不可/.test(t)) f.push("Cannot be rebuilt (再建築不可)");
  if (/借地/.test(t)) f.push("Leasehold land (借地権)");
  if (/建ぺい率オーバー|建蔽率超|容積率オーバー/.test(t)) f.push("Exceeds the permitted building coverage");
  if (/市街化調整/.test(t)) f.push("Urbanization control area");
  if (p.yield) f.push("Yield is a projection, not guaranteed");
  if ((p.photos || [])[0] && /-pers\./.test(p.photos[0])) f.push("Photo is an architectural rendering");
  return f;
}
const layoutOf = p => p.layoutTag || ((String(p.layout || "").match(/\b\d\s?S?L?D?K\b|\bワンルーム\b/) || [""])[0]);

// 精選物件：跟中文首頁同一套挑法（pin 大的優先、再來最新上架、有照片、自社或沒有分組的）
const listedTs = p => Date.parse(p.listed || "") || 0;
const PICK = PROPS.filter(p => !p.sold && p.status === "在售" && (p.photos || []).length && !/^https?:/i.test(p.photos[0]) && !(p.group && p.group !== "jisha"))
  .sort((a, b) => ((b.pin || 0) - (a.pin || 0)) || (listedTs(b) - listedTs(a))).slice(0, 6);
const NSALE = PROPS.filter(p => !p.sold && p.status === "在售").length;
function card(p) {
  const st = stationOf(p), man = priceMan(p), lay = layoutOf(p), ty = typeOf(p);
  const title = `${ty}${lay ? " · " + lay : ""}${st ? " near " + st.name : ""}`;
  const specs = [placeOf(p), st ? `${st.min} min walk` : "", sizeOf(p), builtOf(p)].filter(Boolean).join(" · ");
  const fl = flagsOf(p);
  const img = p.photos[0];
  return `<article class="pc"><a href="${esc(window.propPage ? window.propPage(p.id, "-ja") : "prop-" + p.id + "-ja.html")}" class="pimg"><img src="${esc(img)}" alt="${esc(title)}" loading="lazy"${wh(img)}></a>
<div class="pb"><h3>${esc(title)}</h3><p class="pp">${man ? esc(yenM(man)) + ' <small>(tax incl.)</small>' : "Price on request"}</p><p class="ps">${esc(specs)}</p>${fl.length ? `<p class="pf">${fl.map(esc).join(" · ")}</p>` : ""}
<p class="pd">${p.group === "jisha" ? "Transaction type: Seller (our own listing)" : "Transaction type: Brokerage"}</p>
<p class="pl"><a href="${esc(window.propPage ? window.propPage(p.id, "-ja") : "prop-" + p.id + "-ja.html")}">Photos &amp; floor plan (Japanese page) ›</a> <a href="${LINE}" target="_blank" rel="noopener">Ask me on LINE ›</a></p></div></article>`;
}

// ── 外殼 ───────────────────────────────────────────────
const CSS = `:root{--ink:#1c1917;--mut:#57534e;--line:#e7e5e4;--rose:#e11d48;--rose2:#fff1f2;--bg:#fafaf9;--green:#06c755}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.75 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,"Noto Sans",sans-serif}
a{color:var(--rose)}img{max-width:100%;height:auto}
.wrap{max-width:980px;margin:0 auto;padding:0 16px}
header{background:#fff;border-bottom:1px solid var(--line);position:sticky;top:0;z-index:50}
header .wrap{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 16px}
.logo{display:inline-flex;align-items:center;gap:8px;font-weight:800;color:var(--ink);text-decoration:none;font-size:17px;white-space:nowrap}.logo img{height:28px;width:auto}
nav{display:flex;align-items:center;gap:14px;font-size:14.5px;flex-wrap:wrap;justify-content:flex-end}nav a{color:var(--mut);text-decoration:none;font-weight:600}nav a.on{color:var(--rose)}
.btn{display:inline-block;padding:11px 20px;border-radius:999px;font-weight:700;text-decoration:none;font-size:15px}.btn-line{background:var(--green);color:#fff}.btn-ghost{border:1.5px solid var(--ink);color:var(--ink)}
nav .btn{padding:7px 14px;font-size:14px;color:#fff}
.langs{font-size:13px;color:var(--mut)}.langs a{color:var(--mut)}
main{padding:28px 0 40px}
h1{font-size:34px;line-height:1.25;margin:0 0 14px;letter-spacing:-.01em}h2{font-size:24px;line-height:1.35;margin:40px 0 12px}h3{font-size:18px;margin:22px 0 6px}
.lead{font-size:18px;color:var(--mut);max-width:720px}
.hero{display:grid;grid-template-columns:1.2fr .8fr;gap:28px;align-items:center;margin-bottom:10px}.hero img{border-radius:16px;display:block}
.cta{display:flex;gap:10px;flex-wrap:wrap;margin:18px 0}
.grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:14px}.box{background:#fff;border:1px solid var(--line);border-radius:14px;padding:16px 18px}.box h3{margin-top:0}
.box p{margin:0;color:var(--mut);font-size:15px}
.go{display:block;text-decoration:none;color:var(--ink)}.go:hover{border-color:var(--rose)}.go b{color:var(--rose)}
.props{display:grid;grid-template-columns:repeat(3,1fr);gap:16px}.pc{background:#fff;border:1px solid var(--line);border-radius:14px;overflow:hidden;display:flex;flex-direction:column}
.pimg img{display:block;width:100%;aspect-ratio:4/3;object-fit:cover}.pb{padding:12px 14px 14px}.pb h3{font-size:16px;margin:0 0 4px;line-height:1.4}
.pp{font-size:20px;font-weight:800;color:var(--rose);margin:0}.pp small{font-size:12px;color:var(--mut);font-weight:400}.ps,.pd,.pf{font-size:13.5px;color:var(--mut);margin:4px 0 0;line-height:1.55}.pf{color:#92400e}.pl{font-size:14px;margin:8px 0 0;display:flex;gap:12px;flex-wrap:wrap}
.steps{counter-reset:s;list-style:none;padding:0;margin:0}.steps li{counter-increment:s;position:relative;padding:0 0 14px 46px}.steps li:before{content:counter(s);position:absolute;left:0;top:2px;width:32px;height:32px;border-radius:50%;background:var(--rose2);color:var(--rose);font-weight:800;text-align:center;line-height:32px}
.note{background:#fff;border-left:4px solid var(--rose);border-radius:10px;padding:12px 16px;margin:16px 0;color:var(--mut);font-size:15px}
table{border-collapse:collapse;width:100%;background:#fff;font-size:14.5px}th,td{border-bottom:1px solid var(--line);padding:8px 10px;text-align:right;white-space:nowrap}th:nth-child(-n+2),td:nth-child(-n+2){text-align:left}th{background:#f5f5f4;font-size:13px}
.tbl{overflow-x:auto;border:1px solid var(--line);border-radius:12px}.up{color:#b91c1c}.dn{color:#1d4ed8}
.bar{display:flex;align-items:center;gap:8px;font-size:13.5px;margin:3px 0}.bar span:first-child{width:92px;text-align:right;color:var(--mut)}.bar i{display:block;height:14px;border-radius:0 4px 4px 0;background:var(--rose)}
details{background:#fff;border:1px solid var(--line);border-radius:12px;padding:12px 16px;margin:8px 0}summary{font-weight:700;cursor:pointer}details p{margin:8px 0 0;color:var(--mut)}
.src{font-size:13px;color:var(--mut)}
footer{background:#fff;border-top:1px solid var(--line);padding:24px 0;font-size:13.5px;color:var(--mut)}footer a{color:var(--mut)}footer .fl{display:flex;gap:14px;flex-wrap:wrap;margin:8px 0}
@media(max-width:820px){h1{font-size:27px}h2{font-size:21px}.hero{grid-template-columns:1fr}.grid3,.props{grid-template-columns:1fr}nav a:not(.btn){display:none}.lead{font-size:16.5px}}`;

function page({ file, title, desc, h1html, body, alt, ld, cur }) {
  const url = BASE + file;
  const hl = alt ? Object.entries(alt).map(([k, v]) => `<link rel="alternate" hreflang="${k}" href="${v}">`).join("\n") + `\n<link rel="alternate" hreflang="en" href="${url}">` : `<link rel="alternate" hreflang="en" href="${url}">`;
  const nav = [["en.html", "Home"], ["buy-property-in-japan-en.html", "Buying guide"], ["tokyo-property-prices-en.html", "Tokyo prices"]]
    .map(([h, t]) => `<a href="${h}"${h === cur ? ' class="on" aria-current="page"' : ""}>${t}</a>`).join("");
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
${guard}
${ga}
<meta name="viewport" content="width=device-width, initial-scale=1"><script src="imgguard.js" defer></script>
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
${hl}
<link rel="alternate" hreflang="x-default" href="${alt && alt["zh-Hant"] ? alt["zh-Hant"] : url}">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<meta name="robots" content="index,follow">
<meta property="og:type" content="website">
<meta property="og:locale" content="en_US">
<meta property="og:site_name" content="ChouChou · Tokyo Real Estate">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${BASE}og-image.jpg">
<meta name="twitter:card" content="summary_large_image">
${(ld || []).map(o => `<script type="application/ld+json">${JSON.stringify(o)}</script>`).join("\n")}
<style>${CSS}</style>
</head>
<body>
<header><div class="wrap"><a class="logo" href="en.html"><img src="logo-mark.webp" alt="" width="420" height="501">ChouChou · Tokyo Real Estate</a>
<nav>${nav}<span class="langs"><a href="index.html" hreflang="zh-Hant">中文</a> · <a href="ja.html" hreflang="ja">日本語</a></span><a class="btn btn-line" href="${LINE}" target="_blank" rel="noopener">LINE</a></nav></div></header>
<main class="wrap">
${h1html}
${body}
</main>
<footer><div class="wrap">
<p><b style="color:var(--ink)">ChouChou (周欣妤) · Tokyo real estate agent</b><br>株式会社アンドプラス, Housing Sales Division · Real estate brokerage license: Tokyo Governor (2) No. 102938<br>SU Bldg. 301, 3-1 Uguisudanicho, Shibuya-ku, Tokyo 150-0032, Japan</p>
<p class="fl"><a href="en.html">Home</a><a href="buy-property-in-japan-en.html">Buying property in Japan</a><a href="tokyo-property-prices-en.html">Tokyo apartment prices</a><a href="index.html">繁體中文</a><a href="index-cn.html">简体中文</a><a href="ja.html">日本語</a><a href="${LINE}" target="_blank" rel="noopener">LINE</a></p>
<p>Information on this site is for general reference. Whether you can get a loan, and how much, depends on each bank's screening. Taxes should be confirmed with a licensed tax accountant (zeirishi); registration and contracts are confirmed by a judicial scrivener (shiho-shoshi) and a licensed real estate transaction specialist (takken-shi). Buying property does not by itself give you a visa or residence status.</p>
<p>© ChouChou · Tokyo Real Estate</p></div></footer>
</body>
</html>
`;
}

const AUTHOR = { "@type": "Person", "name": "ChouChou (周欣妤)", "jobTitle": "Real estate agent", "worksFor": { "@type": "Organization", "name": "株式会社アンドプラス" }, "url": BASE + "en.html" };
const faqLd = qa => ({ "@context": "https://schema.org", "@type": "FAQPage", "mainEntity": qa.map(([q, a]) => ({ "@type": "Question", "name": q, "acceptedAnswer": { "@type": "Answer", "text": a.replace(/<[^>]+>/g, "") } })) });
const faqHtml = qa => qa.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${a}</p></details>`).join("\n");

// ── 1) en.html ────────────────────────────────────────
const FAQ_HOME = [
  ["Can foreigners buy property in Japan?", "Yes. There is no nationality requirement for buying an ordinary home in Japan, and you do not need a Japanese visa to own property. How you pay (cash or a loan) is where conditions differ, so we check that first."],
  ["Do you work with buyers who live outside Japan?", "Yes. I do online video viewings, explain documents in Mandarin Chinese, and coordinate with the bank, the judicial scrivener and the seller's side in Japanese. Some steps, like signing and payment, need to be planned around your schedule."],
  ["Can you help with properties I found on other websites?", "Yes. If you found a listing on SUUMO, at home or anywhere else, send me the link. I can check the details, arrange a viewing and negotiate for you."],
  ["Does buying property give me a visa?", "No. Owning property in Japan does not by itself give you a visa or residence status. If you plan to live here, the visa needs to be planned separately with an immigration specialist (gyoseishoshi)."],
];
const homeBody = `<div class="hero"><div>
<p class="lead">I'm ChouChou, a Taiwanese real estate agent at a licensed Tokyo brokerage. I help international buyers find, finance and close on homes and investment properties in Tokyo. I work in Mandarin Chinese and Japanese — if you write in English, a translation app is perfectly fine.</p>
<div class="cta"><a class="btn btn-line" href="${LINE}" target="_blank" rel="noopener">Message me on LINE</a><a class="btn btn-ghost" href="buy-property-in-japan-en.html">Read the buying guide</a></div>
</div><img src="pexels-jakubzerdzicki-29521542.webp" alt="Tokyo residential street"${wh("pexels-jakubzerdzicki-29521542.webp")}></div>

<h2>What I can help you with</h2>
<div class="grid3">
<div class="box"><h3>Finding the right property</h3><p>Apartments, houses, land and investment properties across Tokyo's 23 wards and nearby — including listings that are not online yet. Found one elsewhere? Send me the link.</p></div>
<div class="box"><h3>Viewings, in person or online</h3><p>I walk you through the property, film the corners you care about and tell you what I'd check before making an offer.</p></div>
<div class="box"><h3>Loans, contracts and closing</h3><p>I check your loan options with banks, explain the contract and disclosure documents line by line, and stay with you through settlement and handover.</p></div>
</div>

<h2>Start here</h2>
<div class="grid3">
<a class="box go" href="buy-property-in-japan-en.html"><h3>Buying property in Japan as a foreigner</h3><p>The full process, mortgages for foreigners, costs and visas. <b>Read the guide ›</b></p></a>
<a class="box go" href="tokyo-property-prices-en.html"><h3>Tokyo apartment prices by ward</h3><p>Actual sale prices from government data, per m² and per tsubo, updated weekly. <b>See the prices ›</b></p></a>
<a class="box go" href="${LINE}" target="_blank" rel="noopener"><h3>Tell me your budget</h3><p>Share your budget, preferred area and timing — I'll suggest what is realistic in Tokyo. <b>Chat on LINE ›</b></p></a>
</div>

<h2>Featured properties</h2>
<p>A few of the ${NSALE} properties I currently have for sale. Prices include tax and may change; ask me for the latest status.</p>
<div class="props">${PICK.map(card).join("\n")}</div>

<h2>Why buyers work with me</h2>
<div class="grid3">
<div class="box"><h3>Someone on your side who speaks both languages</h3><p>I handle the Japanese conversations with banks, sellers and scriveners, then tell you plainly what was said and what it means for you.</p></div>
<div class="box"><h3>No surprises at signing</h3><p>I show you an itemized estimate of purchase costs and monthly costs before you make an offer.</p></div>
<div class="box"><h3>A licensed company behind me</h3><p>株式会社アンドプラス holds a Tokyo Governor real estate license (No. 102938). Disclosure explanations are given by the company's licensed takken-shi, with me translating every point.</p></div>
</div>

<h2>Common questions</h2>
${faqHtml(FAQ_HOME)}
<div class="note">Not sure where to start? Send me a message on LINE with your budget and the area you like — I'll reply with honest options. <a href="${LINE}" target="_blank" rel="noopener">Chat on LINE ›</a></div>`;

const homeLd = [{ "@context": "https://schema.org", "@type": "RealEstateAgent", "name": "ChouChou · Tokyo Real Estate", "url": BASE + "en.html", "image": BASE + "pexels-jakubzerdzicki-29521542.jpg", "description": "Taiwanese real estate agent in Tokyo helping international buyers find, finance and buy homes and investment properties, in Mandarin Chinese and Japanese.", "areaServed": ["Tokyo", "Kanagawa", "Yokohama", "Chiba"], "knowsLanguage": ["zh-Hant", "ja"], "telephone": "+81-3-6451-2540", "address": { "@type": "PostalAddress", "streetAddress": "SU Bldg. 301, 3-1 Uguisudanicho", "addressLocality": "Shibuya-ku, Tokyo", "postalCode": "150-0032", "addressCountry": "JP" }, "founder": AUTHOR, "sameAs": ["https://www.instagram.com/travelfish67/", "https://www.youtube.com/@travelfish67", "https://www.threads.com/@travelfish.jp", LINE] }, faqLd(FAQ_HOME)];

// ── 2) buy-property-in-japan-en.html ───────────────────
const FAQ_GUIDE = [
  ["Can a foreigner buy property in Japan without living there?", "Yes. Non-residents can buy and own property in Japan. Financing is the main difference: fewer banks lend to non-residents and the conditions are stricter, so many non-resident buyers pay in cash or combine savings with a smaller loan. Each case depends on the bank's screening."],
  ["How much can a foreigner borrow for a home in Japan?", "It depends on your residence status, income and the bank. Permanent residents can usually use the same mortgage products as Japanese buyers. For non-residents, loans are often around 65–70% of the purchase price, but this is not guaranteed and is decided by each bank's screening."],
  ["Does buying a property in Japan give me residency or a visa?", "No. Buying property does not give you a visa or residence status. Options such as a work visa, the Business Manager visa, a spouse visa or permanent residency have their own requirements and should be planned with an immigration specialist (gyoseishoshi)."],
  ["What costs are there besides the purchase price?", "Expect registration and judicial scrivener fees, stamp duty, a one-time real estate acquisition tax, fire insurance, loan fees if you borrow, and the brokerage fee. After you buy, there is an annual fixed asset tax and, for apartments, monthly management and repair reserve fees. I give buyers an itemized estimate before they make an offer; tax amounts should be confirmed with a tax accountant."],
  ["How long does it take to buy a property in Japan?", "From the purchase application to the contract is often a matter of weeks; with a mortgage, settlement usually follows after the bank's final approval. Cash purchases can move faster. The schedule depends on the seller, the bank and your own availability for signing."],
  ["Is it safe to buy an older apartment in Tokyo?", "Check whether the building was approved under Japan's new earthquake standard (building permits from June 1, 1981 onward), how well the building is managed, and whether the repair reserve fund is healthy. I check these documents with you before you decide."],
];
const guideBody = `<p class="lead">Yes, foreigners can buy property in Japan — and the process is more straightforward than many people expect. This guide explains how buying works, how mortgages differ for foreigners and non-residents, what it costs, and what owning a home does (and doesn't) mean for your visa.</p>
<p class="src">By ChouChou, real estate agent in Tokyo · Updated December 2026</p>

<h2>Can foreigners buy property in Japan?</h2>
<p>Yes. Japan has no nationality requirement for buying an ordinary home, apartment or piece of land, and you don't need to live in Japan or hold a Japanese visa to own property. Ownership is recorded in the public land registry in the same way as for Japanese buyers.</p>
<p>Two recent changes are worth knowing. Since October 2026, anyone registering ownership must also declare their nationality — this applies to Japanese buyers too, and foreign owners' names are recorded with a romanized spelling. The government is also reviewing rules on foreign acquisition of land near security-sensitive sites; as of December 2026, reports indicate no new restriction on buying ordinary residential apartments. I'll keep this guide updated as rules change.</p>

<h2>Owning property is not the same as a visa</h2>
<p>This is the most common misunderstanding I hear. Buying a home in Japan does not give you a visa, residence status or a path to permanent residency by itself. If you plan to live here, you need a suitable residence status — for example a work visa, a spouse visa, the Highly Skilled Professional visa or permanent residency.</p>
<p>The Business Manager visa is often mentioned together with real estate. Since October 16, 2025, new applicants generally need at least ¥30 million in capital and at least one full-time employee, among other conditions. Simply owning rental property is usually not enough. Please plan your visa with a licensed immigration specialist (gyoseishoshi); I'm happy to introduce one I work with.</p>

<h2>The buying process, step by step</h2>
<ol class="steps">
<li><b>Talk about your goals.</b> Living in it, renting it out, or both? Your budget, preferred areas and timeline shape everything that follows.</li>
<li><b>Check your financing.</b> Cash or loan? If you want a loan, we check which banks can work with your residence status and income before you start viewing.</li>
<li><b>Shortlist properties.</b> I send you options that fit — including listings that aren't online yet. Properties you found yourself are welcome too.</li>
<li><b>Viewings.</b> In person, or by live video call if you're overseas. I point out what matters: sunlight, noise, building management, repairs.</li>
<li><b>Purchase application (kaitsuke shomei).</b> A written offer stating your price and conditions. This is where negotiation happens.</li>
<li><b>Loan pre-approval.</b> If you're borrowing, the bank does a preliminary review before the contract.</li>
<li><b>Disclosure and contract.</b> A licensed takken-shi explains the Important Matters Disclosure (juyo jiko setsumei) — legally required before signing — and you sign the sales contract and pay a deposit (tetsukekin). I translate every point and you can ask questions on the spot.</li>
<li><b>Final loan approval.</b> The bank completes its full review and you sign the loan agreement.</li>
<li><b>Settlement and handover (kessai).</b> On one day, the balance is paid, the judicial scrivener files the ownership registration, and you receive the keys.</li>
<li><b>After you buy.</b> Utilities, the building's management company, fire insurance, tax payments and, if you rent it out, a rental manager — I help you set these up.</li>
</ol>

<h2>Mortgages for foreigners in Japan</h2>
<p>Your residence status matters more than your nationality. Roughly, buyers fall into three groups:</p>
<ul>
<li><b>Permanent residents</b> (and spouses of Japanese nationals) can usually apply for the same mortgages as Japanese buyers.</li>
<li><b>Residents without permanent residency</b> can still borrow from some banks. Years in Japan, type of employment, income and the remaining period of your visa all affect the result.</li>
<li><b>Non-residents</b> have fewer lenders and stricter terms. Loans are often around 65–70% of the price, and banks ask for proof of overseas income, assets and credit history. Existing loans in your home country can also affect the result.</li>
</ul>
<div class="note">Whether you can borrow, and how much, is always decided by each bank's screening — nobody can promise approval in advance. What I can do is a quick check of your situation and point you to the banks most likely to fit, before you fall in love with a property.</div>

<h2>Costs beyond the purchase price</h2>
<p>Budget for these on top of the price. Exact amounts depend on the property and on whether you take a loan, so I prepare an itemized estimate before you make an offer.</p>
<ul>
<li><b>At purchase:</b> registration tax and judicial scrivener fees, stamp duty on the contract, fire (and optional earthquake) insurance, loan fees if you borrow, the brokerage fee, and a pro-rated share of the year's property tax.</li>
<li><b>Once, after purchase:</b> real estate acquisition tax, billed by the prefecture a few months later.</li>
<li><b>Every year:</b> fixed asset tax and city planning tax.</li>
<li><b>Every month (apartments):</b> management fee and repair reserve fund (shuzen tsumitatekin).</li>
</ul>
<p>Tax amounts — including taxes on rental income and when you sell — should be confirmed with a licensed tax accountant (zeirishi).</p>

<h2>What to check before buying an apartment</h2>
<ul>
<li><b>Earthquake standard.</b> Buildings permitted from June 1, 1981 onward follow Japan's "new earthquake standard". Older buildings may have been reinforced — we check the records.</li>
<li><b>Building management.</b> Repair history, the long-term repair plan, the repair reserve balance and any planned fee increases.</li>
<li><b>Rules.</b> Pets, short-term rentals, renovation limits and office use are set by each building's bylaws.</li>
<li><b>Resale and rental demand.</b> Distance to the station, the line, the size and the layout matter as much as the building itself.</li>
</ul>
<p>Want to see what apartments actually sell for in each ward? See <a href="tokyo-property-prices-en.html">Tokyo apartment prices by ward</a>, based on government transaction data.</p>

<h2>Why buy with me</h2>
<p>I'm a Taiwanese agent working at a licensed Tokyo brokerage. I talk to the banks, the sellers' side and the judicial scrivener in Japanese, then explain everything in Mandarin Chinese — so you always know what you're signing.</p>
<div class="cta"><a class="btn btn-line" href="${LINE}" target="_blank" rel="noopener">Ask me a question on LINE</a><a class="btn btn-ghost" href="en.html">About me</a></div>

<h2>Frequently asked questions</h2>
${faqHtml(FAQ_GUIDE)}
<p class="src">Sources: Ministry of Justice (real property registration rule amendment, in effect October 2026); Immigration Services Agency of Japan (Business Manager status criteria, in effect October 16, 2025); Building Standards Act (new earthquake standard, June 1, 1981). Rules change — always check the latest official information.</p>`;
const guideLd = [{ "@context": "https://schema.org", "@type": "Article", "headline": "Buying property in Japan as a foreigner: a plain-English guide", "inLanguage": "en", "author": AUTHOR, "publisher": { "@type": "Organization", "name": "ChouChou · Tokyo Real Estate", "logo": { "@type": "ImageObject", "url": BASE + "logo-mark.webp" } }, "dateModified": "2026-12-03", "mainEntityOfPage": BASE + "buy-property-in-japan-en.html" }, faqLd(FAQ_GUIDE)];

// ── 3) tokyo-property-prices-en.html ───────────────────
const TSUBO = 3.30579;
const [ly, lq] = PM.latest.split("Q").map(Number);
const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const endM = lq * 3, startQ = lq === 4 ? 1 : lq + 1, startY = lq === 4 ? ly : ly - 1;
const PERIOD = `${MON[(startQ - 1) * 3]} ${startY} – ${MON[endM - 1]} ${ly}`;
const rows = PM.wards.filter(w => w.s.ms && w.s.ms[0]).map(w => {
  const [y1, n1, c1, , , c5] = w.s.ms;
  return { name: WARD[w.name] || w.name, ja: w.name, tsubo: y1, m2: y1 * 10000 / TSUBO, n1, c1, c5 };
}).sort((a, b) => b.m2 - a.m2);
const maxM2 = rows[0].m2;
const pct = v => v == null ? "–" : `<span class="${v >= 0 ? "up" : "dn"}">${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(1)}%</span>`;
const yenK = v => "¥" + Math.round(v / 1000).toLocaleString("en-US") + "k";
const rose = rows.filter(r => r.c1 > 0).length;
const top = rows[0], bot = rows[rows.length - 1];
const fast = rows.filter(r => r.c1 != null).sort((a, b) => b.c1 - a.c1)[0];
const priceBody = `<p class="lead">What do apartments really sell for in Tokyo? These are <b>actual closing prices</b> of resale apartments in each of Tokyo's 23 wards, from Japan's Ministry of Land, Infrastructure, Transport and Tourism (MLIT) — not asking prices from listing sites.</p>
<p class="src">Period: ${PERIOD} · Resale apartments (condominiums) · Updated weekly when new data is published</p>

<h2>Key takeaways</h2>
<ul>
<li>The most expensive ward is <b>${top.name}</b>, at a median of about <b>${yenK(top.m2)} per m²</b> (¥${(top.tsubo / 100).toFixed(2)}M per tsubo).</li>
<li>The most affordable is <b>${bot.name}</b>, at about <b>${yenK(bot.m2)} per m²</b>.</li>
<li>Prices rose year-on-year in <b>${rose} of 23 wards</b>; the fastest increase was in ${fast.name} (${fast.c1 >= 0 ? "+" : ""}${fast.c1.toFixed(1)}%).</li>
<li>A 60 m² resale apartment at the median price would be roughly ${yenM(Math.round(bot.m2 * 60 / 10000))} in ${bot.name} and ${yenM(Math.round(top.m2 * 60 / 10000))} in ${top.name}.</li>
</ul>

<h2>Median price per m² by ward</h2>
<div>${rows.map(r => `<div class="bar"><span>${esc(r.name)}</span><i style="width:${Math.round(r.m2 / maxM2 * 62)}%"></i><b>${yenK(r.m2)}</b></div>`).join("")}</div>

<h2>Full table: Tokyo 23 wards</h2>
<div class="tbl"><table><thead><tr><th>#</th><th>Ward</th><th>Median ¥/m²</th><th>Median ¥/tsubo</th><th>60 m² estimate</th><th>1-year change</th><th>Change vs ~5 yrs ago</th><th>Sales (1 yr)</th></tr></thead><tbody>
${rows.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.name)} <small style="color:var(--mut)">${esc(r.ja)}</small></td><td>${yenK(r.m2)}</td><td>¥${(r.tsubo / 100).toFixed(2)}M</td><td>${yenM(Math.round(r.m2 * 60 / 10000))}</td><td>${pct(r.c1)}</td><td>${pct(r.c5)}</td><td>${r.n1.toLocaleString("en-US")}</td></tr>`).join("\n")}
</tbody></table></div>
<p class="src">1 tsubo ≈ 3.31 m². "Median" is the middle price per m² of floor area among recorded sales. "Change vs ~5 yrs ago" compares the latest 12 months with the same-length period about five years earlier.</p>

<h2>How to read these numbers</h2>
<p>Ward averages hide big differences. Within one ward, a new tower near a major station and a 40-year-old walk-up can differ by more than double. Size, building age, floor, distance to the station and the train line all move the price. Use the ward figure as a starting point, then look at the specific neighborhood.</p>
<p>The data covers transactions reported to MLIT. Not every sale is included, and wards with fewer sales can swing more from year to year.</p>
<div class="note">Want the figure for a specific neighborhood, building age or size? My interactive Tokyo price map shows every neighborhood with 5-year trends and individual sales (in Chinese and Japanese): <a href="tokyo-price-map.html">open the price map</a>. Or tell me the area and budget on <a href="${LINE}" target="_blank" rel="noopener">LINE</a> and I'll pull the numbers for you.</div>

<h2>Thinking of buying?</h2>
<p>Read <a href="buy-property-in-japan-en.html">Buying property in Japan as a foreigner</a> for the process, mortgages and costs, or browse a few of <a href="en.html#featured">my current listings</a>.</p>
<div class="cta"><a class="btn btn-line" href="${LINE}" target="_blank" rel="noopener">Ask me about an area</a></div>
<p class="src">Source: MLIT Real Estate Information Library (不動産情報ライブラリ), real estate transaction price information, processed by ChouChou · Tokyo Real Estate. Figures are for reference only.</p>`;
const priceLd = [{ "@context": "https://schema.org", "@type": "Dataset", "name": "Tokyo 23 wards resale apartment prices by ward", "description": `Median actual sale price per square meter of resale apartments in each of Tokyo's 23 wards, ${PERIOD}, with year-on-year change. Based on MLIT transaction price data.`, "inLanguage": "en", "temporalCoverage": `${startY}-${String((startQ - 1) * 3 + 1).padStart(2, "0")}/${ly}-${String(endM).padStart(2, "0")}`, "spatialCoverage": "Tokyo 23 wards, Japan", "creator": AUTHOR, "isBasedOn": "https://www.reinfolib.mlit.go.jp/", "url": BASE + "tokyo-property-prices-en.html", "dateModified": PM.fetched }];

const PAGES = [
  { file: "en.html", cur: "en.html", title: "ChouChou | Tokyo Real Estate Agent for Foreign Buyers (中文 · 日本語)", desc: "Buy a home or investment property in Tokyo with a licensed agent who explains every step in Mandarin Chinese or Japanese — viewings, loans, contracts and closing.",
    h1html: `<h1 id="top">Buy a home in Tokyo with someone who explains every step</h1>`, body: homeBody.replace('<h2>Featured properties</h2>', '<h2 id="featured">Featured properties</h2>'), ld: homeLd,
    alt: { "zh-Hant": BASE, "zh-Hans": BASE + "index-cn.html", "ja": BASE + "ja.html" } },
  { file: "buy-property-in-japan-en.html", cur: "buy-property-in-japan-en.html", title: "Buying Property in Japan as a Foreigner (2026 Guide): Process, Mortgages, Costs", desc: "Can foreigners buy property in Japan? Yes. A Tokyo agent explains the buying process step by step, mortgages for foreigners and non-residents, costs, taxes and visas in plain English.",
    h1html: `<h1>Buying property in Japan as a foreigner: a plain-English guide</h1>`, body: guideBody, ld: guideLd,
    alt: { "zh-Hant": BASE + "buy-property-in-japan.html", "zh-Hans": BASE + "buy-property-in-japan-cn.html", "ja": BASE + "buy-property-in-japan-ja.html" } },
  { file: "tokyo-property-prices-en.html", cur: "tokyo-property-prices-en.html", title: `Tokyo Apartment Prices by Ward (${ly}): Actual Sale Prices per m²`, desc: `Actual sale prices of resale apartments in Tokyo's 23 wards (${PERIOD}), per m² and per tsubo, with 1-year and 5-year changes. Based on MLIT government data, updated weekly.`,
    h1html: `<h1>Tokyo apartment prices by ward: what apartments actually sell for</h1>`, body: priceBody, ld: priceLd },
];
for (const p of PAGES) fs.writeFileSync(ROOT + "/" + p.file, page(p));
if (require.main === module) console.log("英文頁已產生：" + PAGES.map(p => p.file).join("、"));
module.exports = { EN_FILES: PAGES.map(p => p.file) };
