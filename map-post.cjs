/* 每天一則「東京房價地圖」短貼文草稿（周周 2026-12-03：「我也想宣傳…在每天的回報內也給我」）
   ・每天依日期輪流挑一個町（中古公寓近 1 年成交 10 筆以上），寫一段 Threads／IG 可以直接貼的文字＋帶 utm 的地圖連結。
   ・同一天跑幾次都是同一個町；輪完一圈再從頭。
   ・⚠️ 成交價是國交省每季公布的資料，不是每天變。宣傳時寫「每週更新」，不要寫「每天更新」。
   ・用法：node map-post.cjs [YYYY-MM-DD]（不給日期＝今天，日本時間） */
global.window = {};
require("./pricemap.js");
const D = window.PRICEMAP;
const day = process.argv[2] || new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const WARD_TW = { "千代田区": "千代田區", "中央区": "中央區", "港区": "港區", "新宿区": "新宿區", "文京区": "文京區", "台東区": "台東區", "墨田区": "墨田區", "江東区": "江東區", "品川区": "品川區", "目黒区": "目黑區", "大田区": "大田區", "世田谷区": "世田谷區", "渋谷区": "澀谷區", "中野区": "中野區", "杉並区": "杉並區", "豊島区": "豐島區", "北区": "北區", "荒川区": "荒川區", "板橋区": "板橋區", "練馬区": "練馬區", "足立区": "足立區", "葛飾区": "葛飾區", "江戸川区": "江戶川區" };
const pool = [];
for (const w of D.wards) for (const d of w.d) {
  const s = d.s && d.s.ms; if (!s || s[1] < 10 || s[0] == null) continue;
  pool.push({ w, d, y1: s[0], n1: s[1], c1: s[2], y5: s[3], c5: s[5] });
}
pool.sort((a, b) => (a.w.code + a.d.name).localeCompare(b.w.code + b.d.name));
// 打散順序（固定種子），避免連續好幾天都在同一區
const rnd = (i) => { let x = Math.sin(i * 9301 + 49297) * 233280; return x - Math.floor(x); };
const order = pool.map((p, i) => [rnd(i + 1), p]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
const idx = Math.floor(Date.parse(day + "T00:00:00Z") / 864e5) % order.length;
const p = order[idx];
const ward = WARD_TW[p.w.name] || p.w.name;
const total30 = Math.round(p.y1 * 30 / 3.30579);   // 萬円
const fmt = v => v >= 10000 ? (Math.floor(v / 10000) + "億" + (v % 10000 ? (v % 10000).toLocaleString() + "萬" : "")) : v.toLocaleString() + "萬";
const chg = p.c1 == null ? "" : (Math.abs(p.c1) < 0.5 ? "跟前一年差不多持平" : p.c1 > 0 ? `比前一年漲了 ${p.c1.toFixed(1)}%` : `比前一年跌了 ${Math.abs(p.c1).toFixed(1)}%`);
const url = `https://chouchouinjapan.com/tokyo-price-map.html?w=${p.w.code}&d=${encodeURIComponent(p.d.name)}&utm_source=threads&utm_medium=social&utm_campaign=pricemap&utm_content=${day}`;
const lines = [
  `📍 東京房價地圖｜${ward}・${p.d.name}`,
  `${p.d.name}的中古公寓，近 1 年實際成交的每坪價格（中位數）約 ${p.y1.toFixed(1)} 萬日圓${chg ? "，" + chg : ""}（近 1 年成交 ${p.n1} 筆）。`,
  `換算一下，30㎡ 左右的一房大約 ${fmt(total30)}日圓上下。`,
  `資料是國土交通省公開的成交價、不是開價，地圖每週更新。想看這一帶 5 年走勢、每一筆成交明細，點地圖就看得到👇`,
  url,
  `想知道你的預算在這附近買得到什麼，直接私訊周周 🙌`
];
console.log(lines.join("\n"));
