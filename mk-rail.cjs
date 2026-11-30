/* ══════════════════════════════════════════════════════════════════
   東京房價地圖的鐵道路線 → rail.js（window.PM_RAIL）
   周周 2026-11-30：「她（樂居）甚至連捷運線都畫了」
   ・資料：Mini Tokyo 3D（https://github.com/nagix/mini-tokyo-3d，MIT License，© Akihiko Kusanagi）
     的 railways.json（路線＋官方顏色＋停靠站順序）與 stations.json（車站座標）。
   ・路線用「車站跟車站之間連直線」畫成示意線（不是精確軌道），23 區附近的範圍才留。
   ・用法：node mk-rail.cjs（路線很少變，有新線開通再跑一次）。
   ══════════════════════════════════════════════════════════════════ */
const fs = require("fs"), path = require("path");
const { execFileSync } = require("child_process");
const BASE = "https://raw.githubusercontent.com/nagix/mini-tokyo-3d/master/data/";
const get = f => JSON.parse(execFileSync("curl", ["-sf", "-m", "60", BASE + f], { encoding: "utf8", maxBuffer: 50 * 1024 * 1024 }));
const R = get("railways.json"), S = get("stations.json");
const SC = {}; S.forEach(s => { SC[s.id] = s; });
// 23 區＋一點外圍
const IN = ([lng, lat]) => lat > 35.52 && lat < 35.83 && lng > 139.56 && lng < 139.93;
const SKIP = /Shinkansen|Airport|Monorail.*Haneda|Narita|Skyliner|Tama-Monorail|Yurikamome-x/i;
const r5 = v => Math.round(v * 1e5) / 1e5;
const out = { src: "Mini Tokyo 3D (MIT License)", lines: [], st: [] }, seenSt = {};
for (const r of R) {
  if (SKIP.test(r.id) || !r.color) continue;
  const pts = r.stations.map(id => SC[id]).filter(s => s && s.coord);
  if (pts.filter(s => IN(s.coord)).length < 2) continue;
  // 只留 23 區附近那一段（前後各多留一站，線才不會斷在邊界內）
  const idx = pts.map((s, i) => IN(s.coord) ? i : -1).filter(i => i >= 0), a = Math.max(0, idx[0] - 1), b = Math.min(pts.length - 1, idx[idx.length - 1] + 1);
  const seg = pts.slice(a, b + 1);
  out.lines.push({ id: r.id, c: r.color, n: { ja: r.title.ja, tw: r.title["zh-Hant"] || r.title.ja, cn: r.title["zh-Hans"] || r.title.ja }, p: seg.map(s => [r5(s.coord[1]), r5(s.coord[0])]) });
  for (const s of seg) {
    if (!IN(s.coord)) continue;
    const k = s.title.ja + "@" + Math.round(s.coord[1] * 200) + "," + Math.round(s.coord[0] * 200);
    if (seenSt[k]) { if (seenSt[k].c.indexOf(r.color) < 0) seenSt[k].c.push(r.color); continue; }
    seenSt[k] = { ll: [r5(s.coord[1]), r5(s.coord[0])], n: { ja: s.title.ja, tw: s.title["zh-Hant"] || s.title.ja, cn: s.title["zh-Hans"] || s.title.ja }, c: [r.color] };
    out.st.push(seenSt[k]);
  }
}
const js = "/* 由 mk-rail.cjs 產生（路線資料：Mini Tokyo 3D, MIT License © Akihiko Kusanagi），勿手改 */\nwindow.PM_RAIL=" + JSON.stringify(out) + ";\n";
fs.writeFileSync(path.join(__dirname, "rail.js"), js);
console.log(`rail.js：${out.lines.length} 條線、${out.st.length} 個車站、${(js.length / 1024).toFixed(0)} KB`);
