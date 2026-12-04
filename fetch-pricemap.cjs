/* ══════════════════════════════════════════════════════════════════
   東京房價地圖的資料 → pricemap.js（各區・各町均價）＋ pricemap/<區碼>.json（點開才載入的明細）
   （周周 2026-11-30：「行情分析你做得出這種嗎」＋樂居「實價登錄地圖」截圖；「只到町丁目 OK」）

   ・來源：國土交通省「不動産情報ライブラリ」XIT001（成交價），東京 23 區，最近 6 個年度。
     金鑰在環境的 network secret（host www.reinfolib.mlit.go.jp），⚠️ 不可以寫進 repo。
   ・彙整單位：區（23）與「町」（DistrictName，例：下目黒、自由が丘）。日本官方資料不公開大樓名，
     所以最細只到町，沒有「某某大樓成交多少」。
   ・三種類型：ms＝中古公寓（成交價÷專有面積）、house＝戶建（成交價÷建物面積）、land＝土地（㎡單價×3.30579）。
     單位一律「万円／坪」，取中位數。
   ・每個類型另有 avg（5 年平均）、hi／lo（5 年內最高／最低坪單價）；公寓再按專有面積分 4 帶（b：<40／40-60／60-80／80㎡以上）。
   ・1y＝最近 4 季、5y＝最近 20 季；chg＝跟前一段同長度期間比的漲跌 %（5y 是「最近一年 vs 五年前那一年」）。
   ・座標：Geolonia 住所データ（geo-props.cjs 同一份），町＝底下各丁目的平均點；抓不到的町不畫。
   ・用法：node fetch-pricemap.cjs（約 4〜5 分鐘）。建議跟每週一 SUUMO 排程一起跑。
     金鑰無效（401／403）就什麼都不寫、正常結束。
   ══════════════════════════════════════════════════════════════════ */
const fs = require("fs"), path = require("path"), os = require("os");
const { execFileSync } = require("child_process");
const ROOT = __dirname;
const API = "https://www.reinfolib.mlit.go.jp/ex-api/external/XIT001";
const WARDS = ["千代田区", "中央区", "港区", "新宿区", "文京区", "台東区", "墨田区", "江東区", "品川区", "目黒区", "大田区", "世田谷区", "渋谷区", "中野区", "杉並区", "豊島区", "北区", "荒川区", "板橋区", "練馬区", "足立区", "葛飾区", "江戸川区"];
const TSUBO = 3.30579;

function curl(url) {
  const args = ["-sS", "-m", "90", "--compressed", "-w", "\n%{http_code}", "-H", "Accept: application/json"];
  if (process.env.MLIT_KEY) args.push("-H", "Ocp-Apim-Subscription-Key: " + process.env.MLIT_KEY);
  const out = execFileSync("curl", args.concat([url]), { encoding: "utf8", maxBuffer: 300 * 1024 * 1024 });
  const i = out.lastIndexOf("\n"); return { code: +out.slice(i + 1), body: out.slice(0, i) };
}
const median = a => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
const trimEnd = (arr, top) => { const a = arr.slice().sort((x, y) => x - y), k = a.length >= 10 ? Math.floor(a.length * 0.05) : 0; return top ? a[a.length - 1 - k] : a[k]; };
const r2 = v => v == null ? null : Math.round(v * 100) / 100;
const qkey = p => { const m = String(p).match(/(\d{4})年第(\d)四半期/); return m ? +m[1] * 4 + (+m[2] - 1) : null; };
const num = s => { const v = parseFloat(String(s).replace(/,/g, "")); return isFinite(v) && !/以上|未満/.test(String(s)) ? v : null; };
const age = (b, p) => { const m = String(b || "").match(/(\d{4})年/), q = String(p || "").match(/(\d{4})年/); return m && q ? Math.max(0, +q[1] - +m[1]) : null; };
const KJ = "一二三四五六七八九十";

/* Geolonia：町 → 平均座標 */
const GEO_CACHE = path.join(os.tmpdir(), "chouchou-geo-cache"); fs.mkdirSync(GEO_CACHE, { recursive: true });
const API_CACHE = path.join(os.tmpdir(), "chouchou-mlit-cache"); fs.mkdirSync(API_CACHE, { recursive: true });
function towns(ward) {
  const f = path.join(GEO_CACHE, "東京都_" + ward + ".json");
  if (!fs.existsSync(f)) {
    const url = "https://raw.githubusercontent.com/geolonia/japanese-addresses/master/api/ja/" + encodeURIComponent("東京都") + "/" + encodeURIComponent(ward) + ".json";
    fs.writeFileSync(f, execFileSync("curl", ["-sf", "-m", "30", url], { encoding: "utf8" }));
  }
  return JSON.parse(fs.readFileSync(f, "utf8"));
}
function locate(list, name) {
  const re = new RegExp("^" + name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "([" + KJ + "]+丁目)?$");
  const hit = list.filter(t => re.test(t.town) && t.lat);
  if (!hit.length) return null;
  return [r6(hit.reduce((s, t) => s + t.lat, 0) / hit.length), r6(hit.reduce((s, t) => s + t.lng, 0) / hit.length)];
}
const r6 = v => Math.round(v * 1e6) / 1e6;

(async () => {
  const now = new Date(), Y = now.getFullYear();
  const years = []; for (let y = Y - 6; y <= Y; y++) years.push(y);
  const recs = [];   // [ward, district, type, qk, tsuboPrice, row]
  for (let wi = 0; wi < 23; wi++) {
    const code = String(13101 + wi);
    for (const y of years) {
      // 抓過的年度先存在暫存資料夾（同一天重跑不用再打 API；當年度每次都重抓）
      const cf = path.join(API_CACHE, code + "_" + y + ".json");
      let r;
      // PM_CACHE_ONLY=1：今年也用暫存（只重算、不打 API；改彙整方式時用，數字不會因為新一季資料而變動）
      if ((y < Y || process.env.PM_CACHE_ONLY) && fs.existsSync(cf)) r = { code: 200, body: fs.readFileSync(cf, "utf8") };
      else { r = curl(`${API}?year=${y}&area=13&city=${code}&priceClassification=01&language=ja`); if (r.code === 200) fs.writeFileSync(cf, r.body); }
      if (r.code === 401 || r.code === 403) { console.error("API 金鑰無效（HTTP " + r.code + "），這次不寫檔。"); process.exit(0); }
      if (r.code === 404) continue;            // 該年還沒有資料
      if (r.code !== 200) { console.error("✗", WARDS[wi], y, "HTTP " + r.code); continue; }
      let j; try { j = JSON.parse(r.body); } catch (e) { console.error("✗", WARDS[wi], y, "JSON 壞掉"); continue; }
      for (const t of j.data || []) {
        const qk = qkey(t.Period), price = num(t.TradePrice); if (qk == null || !price) continue;
        let type = null, tp = null;
        if (/中古マンション/.test(t.Type)) { const a = num(t.Area); if (a && a >= 15) { type = "ms"; tp = price / (a / TSUBO); } }
        else if (/土地と建物/.test(t.Type)) { const a = num(t.TotalFloorArea); if (a && a >= 30) { type = "house"; tp = price / (a / TSUBO); } }
        else if (/宅地\(土地\)/.test(t.Type)) { const u = num(t.UnitPrice), a = num(t.Area); const pm = u || (a ? price / a : null); if (pm) { type = "land"; tp = pm * TSUBO; } }
        if (!type || !(tp > 0)) continue;
        recs.push([wi, t.DistrictName || "", type, qk, tp / 10000, {
          q: t.Period.replace(/年第(\d)四半期/, "Q$1"), a: num(type === "house" ? t.TotalFloorArea : t.Area), ag: age(t.BuildingYear, t.Period),
          p: Math.round(price / 10000), u: r2(tp / 10000), fp: t.FloorPlan || "", la: type === "house" ? num(t.Area) : undefined,
          r: type === "ms" && /改装済/.test(t.Renovation || "") ? 1 : undefined
        }]);
      }
    }
    process.stdout.write("・" + WARDS[wi] + " ");
  }
  console.log("");
  if (!recs.length) { console.error("一筆都沒抓到，這次不寫檔。"); process.exit(0); }
  const maxQ = recs.reduce((m, r) => r[3] > m ? r[3] : m, -1);
  const inWin = (qk, a, b) => qk > maxQ - a && qk <= maxQ - b;       // (maxQ-a, maxQ-b]
  // 面積帶（公寓專有面積）：周周 11/30 給的樂居社區頁有「<20坪／20-35坪／35-50坪／≥50坪」，日本公寓用㎡、坪數小很多，改成日本習慣的帶
  const BANDS = [[0, 40], [40, 60], [60, 80], [80, 1e9]];
  function one(R) {
    const v = (a, b) => R.filter(r => inWin(r[3], a, b)).map(r => r[4]);
    const y1 = v(4, 0), y0 = v(8, 4), y5 = v(20, 0), first = v(20, 16);
    const m1 = median(y1), m0 = median(y0), mf = median(first);
    const yearly = []; for (let k = 5; k >= 0; k--) { const m = median(v(4 * k + 4, 4 * k)); yearly.push(m == null ? null : r2(m)); }
    return {
      y1: r2(m1), n1: y1.length, c1: m1 && m0 && y0.length >= 3 && y1.length >= 3 ? r2((m1 / m0 - 1) * 100) : null,
      y5: r2(median(y5)), n5: y5.length, c5: m1 && mf && first.length >= 3 && y1.length >= 3 ? r2((m1 / mf - 1) * 100) : null,
      avg: y5.length ? r2(y5.reduce((s, x) => s + x, 0) / y5.length) : null,
      // 最高／最低去掉前後 5% 的極端值（整棟・持分・親族間交易等會出現每坪 15 萬或 4,800 萬這種不合理的數字）
      hi: y5.length ? r2(trimEnd(y5, 1)) : null, lo: y5.length ? r2(trimEnd(y5, 0)) : null,
      trend: yearly
    };
  }
  function stat(rows, bands) {
    const o = {};
    for (const ty of ["ms", "house", "land"]) {
      const R = rows.filter(r => r[2] === ty); if (!R.length) continue;
      const withB = R2 => { const x = one(R2); if (bands && ty === "ms") x.b = BANDS.map(([lo, hi]) => { const B = R2.filter(r => r[5].a >= lo && r[5].a < hi); return B.length ? one(B) : null; }); return x; };
      o[ty] = withB(R);
      // 屋齡／屋況篩選（周周 2026-12-04：地圖均價含屋齡 40、50 年的老屋，跟新築・翻新物件比會顯得「賣貴了」→ 讓客人比條件接近的）
      // ms：n10／n20＝屋齡 10／20 年內、sn＝新耐震（建造年 1982 年後，粗估）、rn＝已翻新（國交省「改装済み」）
      // house：n3＝屋齡 3 年內（新築・築淺）、n10／n20＝屋齡 10／20 年內（周周 2026-12-04：「多寫幾個參考用」）
      const AG = n => r => r[5].ag != null && r[5].ag <= n;
      const F = ty === "ms" ? { n10: AG(10), n20: AG(20), sn: r => r[5].ag != null && (parseInt(r[5].q, 10) - r[5].ag) >= 1982, rn: r => r[5].r === 1 }
        : (ty === "house" ? { n3: AG(3), n10: AG(10), n20: AG(20) } : null);
      if (F) { const f = {}; for (const k in F) { const R2 = R.filter(F[k]); if (R2.length) f[k] = withB(R2); } if (Object.keys(f).length) o[ty].f = f; }
    }
    return o;
  }
  const out = {
    source: "国土交通省 不動産情報ライブラリ（不動産取引価格情報）", url: "https://www.reinfolib.mlit.go.jp/",
    latest: Math.floor(maxQ / 4) + "Q" + (maxQ % 4 + 1), fetched: (process.env.PM_CACHE_ONLY && (() => { try { return fs.readFileSync(path.join(ROOT, "pricemap.js"), "utf8").match(/"fetched":"([\d-]+)"/)[1]; } catch (e) { return null; } })()) || now.toISOString().slice(0, 10), unit: "万円/坪",
    trendLabels: (() => { const a = []; for (let k = 5; k >= 0; k--) { const e = maxQ - 4 * k; a.push(Math.floor(e / 4) + "Q" + (e % 4 + 1)); } return a; })(),
    wards: []
  };
  let miss = 0;
  for (let wi = 0; wi < 23; wi++) {
    const W = recs.filter(r => r[0] === wi), list = towns(WARDS[wi]);
    const ward = { name: WARDS[wi], code: 13101 + wi, s: stat(W, true), d: [] };
    const names = [...new Set(W.map(r => r[1]).filter(Boolean))];
    for (const nm of names) {
      const D = W.filter(r => r[1] === nm), ll = locate(list, nm);
      if (!ll) { miss++; continue; }
      const recent = D.filter(r => inWin(r[3], 4, 0)).sort((a, b) => b[3] - a[3]).slice(0, 40).map(r => Object.assign({ t: r[2] }, r[5]));
      ward.d.push({ name: nm, ll, s: stat(D, true), recent });
    }
    // 中心點：底下各町的平均
    const pts = ward.d.map(x => x.ll); ward.ll = pts.length ? [r6(pts.reduce((s, p) => s + p[0], 0) / pts.length), r6(pts.reduce((s, p) => s + p[1], 0) / pts.length)] : null;
    out.wards.push(ward);
  }
  // 拆檔：地圖只要「各區・各町的均價」（pricemap.js，小）；點進去才載入該區的明細（pricemap/<區碼>.json）
  const r1 = v => v == null ? null : Math.round(v * 10) / 10;
  const lite = st => { const o = {}; for (const k in st) { const x = st[k]; o[k] = [r1(x.y1), x.n1, r1(x.c1), r1(x.y5), x.n5, r1(x.c5)]; } return o; };   // [1年均價, 筆數, 漲跌%, 5年均價, 筆數, 漲跌%]
  const dir = path.join(ROOT, "pricemap"); fs.mkdirSync(dir, { recursive: true });
  const main = Object.assign({}, out, { wards: out.wards.map(w => {
    fs.writeFileSync(path.join(dir, w.code + ".json"), JSON.stringify({ s: w.s, d: Object.fromEntries(w.d.map(x => [x.name, { s: x.s, recent: x.recent }])) }));
    return { name: w.name, code: w.code, ll: w.ll, s: lite(w.s), d: w.d.map(x => ({ name: x.name, ll: x.ll, s: lite(x.s) })) };
  }) });
  const json = JSON.stringify(main);
  fs.writeFileSync(path.join(ROOT, "pricemap.js"), "/* 由 fetch-pricemap.cjs 產生，勿手改（明細在 pricemap/<區碼>.json） */\nwindow.PRICEMAP=" + json + ";\n");
  try { fs.unlinkSync(path.join(ROOT, "pricemap.json")); } catch (e) { }
  const nd = out.wards.reduce((s, w) => s + w.d.length, 0);
  console.log(`pricemap.js 已更新：23 區、${nd} 個町（座標對不到 ${miss} 個）、最新 ${out.latest}、${(json.length / 1024).toFixed(0)} KB`);
})();
