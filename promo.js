/* promo.js — 限時活動喇叭公告（周周 2026-11-30：「設置一個限時活動，這兩間都降價1500萬，找周周才有，放成大公告喇叭」；同日改：豊町4丁目降2000萬）
 * 由 imgguard.js 載入（全站產生頁都有），手寫頁可直接加 <script src="promo.js" defer>。
 * ⚠️ END 過了就自動不顯示。活動結束時記得把 properties.js 的價格改回原價（排程會提醒）。
 * 要換活動：改 END 與 ITEMS 就好。 */
(function () {
  if (window.__chouPromo) return; window.__chouPromo = 1;
  var END = "2026-12-31";                 // 活動最後一天（日本時間，含當天）
  var ITEMS = [
    { id: "hatanodai3", tw: "旗の台3丁目 新築", ja: "旗の台3丁目 新築戸建", was: "1億8,980万", now: "1億7,480万" },
    { id: "yutaka4-p3", tw: "豊町4丁目 part3 新築", ja: "豊町4丁目 part3 新築戸建", was: "1億8,980万", now: "1億6,980万" }
  ];
  var LINE = "https://lin.ee/RscRWCp";
  var p = location.pathname.split("/").pop() || "index.html";
  if (/^(threads-|stats|members-admin|magazine-)/.test(p) || /\/t\//.test(location.pathname)) return;
  var endT = new Date(END + "T23:59:59+09:00").getTime(), nowT = Date.now();
  if (nowT > endT) return;
  try { if (sessionStorage.getItem("chou_promo_x") === END) return; } catch (e) { }
  var lang = /-ja\.html$|^ja\.html$/.test(p) || document.documentElement.lang === "ja" ? "ja" : (/-cn\.html$/.test(p) ? "cn" : "tw");
  var days = Math.max(0, Math.ceil((endT - nowT) / 86400000));
  var md = END.slice(5).replace("-", "/").replace(/^0/, "");
  var suf = lang === "ja" ? "-ja" : (lang === "cn" ? "-cn" : "");
  var T = {
    tw: { h: "限時降價最多 2,000 萬！", s: "只有找周周才有這個價格", d: "倒數 " + days + " 天（至 " + md + "）", line: "LINE 問周周", x: "關閉" },
    cn: { h: "限时降价最多 2,000 万！", s: "只有找周周才有这个价格", d: "倒数 " + days + " 天（至 " + md + "）", line: "LINE 问周周", x: "关闭" },
    ja: { h: "期間限定 最大2,000万円値下げ", s: "周周経由のお問い合わせ限定価格です", d: "残り" + days + "日（" + md + "まで）", line: "LINEで問い合わせ", x: "閉じる" }
  }[lang];
  var items = ITEMS.map(function (it) {
    var nm = lang === "ja" ? it.ja : (lang === "cn" ? it.tw.replace("新築", "新筑") : it.tw);
    return '<a class="pi" href="prop-' + it.id + suf + '.html">' +
      nm + '　<s style="color:#a8a29e;font-weight:400">' + it.was + '</s> → ' + it.now + (lang === "ja" ? "円" : "円") + '</a>';
  }).join("");
  var css = "#chouPromo{background:linear-gradient(90deg,#e11d48,#f97316);color:#fff;padding:10px 40px 10px 14px;text-align:center;position:relative;z-index:50;line-height:1.5;font-family:inherit}" +
    "#chouPromo .ph{font-size:18px;font-weight:800;letter-spacing:.02em}#chouPromo .pmeg{display:inline-block;animation:chouMeg 1.2s ease-in-out infinite;transform-origin:70% 60%}" +
    "@keyframes chouMeg{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(8deg) scale(1.12)}}" +
    "#chouPromo .pi{display:inline-block;max-width:100%;box-sizing:border-box;background:#fff;color:#9f1239;border-radius:999px;padding:5px 12px;margin:3px 4px;text-decoration:none;font-weight:700;font-size:14px;white-space:nowrap}" +
    "#chouPromo .ps{font-size:13.5px;opacity:.95;margin:2px 0 4px}#chouPromo .pl{display:inline-block;background:#06c755;color:#fff;border-radius:999px;padding:5px 14px;margin:3px 4px;font-weight:700;font-size:14px;text-decoration:none}" +
    "#chouPromo .px{position:absolute;top:6px;right:8px;background:none;border:0;color:#fff;font-size:20px;cursor:pointer;line-height:1}" +
    "@media(max-width:600px){#chouPromo .ph{font-size:16px}#chouPromo .pi{white-space:normal;border-radius:14px;font-size:13.5px}#chouPromo{padding:9px 32px 9px 8px}}" +
    "@media(prefers-reduced-motion:reduce){#chouPromo .pmeg{animation:none}}";
  function show() {
    if (document.getElementById("chouPromo")) return;
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    var d = document.createElement("div"); d.id = "chouPromo"; d.setAttribute("role", "region"); d.setAttribute("aria-label", T.h);
    d.innerHTML = '<div class="ph"><span class="pmeg" aria-hidden="true">📣</span> ' + T.h + '<span style="font-size:13px;font-weight:600;margin-left:8px;background:rgba(255,255,255,.22);border-radius:6px;padding:1px 8px">' + T.d + '</span></div>' +
      '<div class="ps">' + T.s + '</div><div>' + items + '<a class="pl" href="' + LINE + '" target="_blank" rel="noopener">' + T.line + '</a></div>' +
      '<button class="px" type="button" aria-label="' + T.x + '">×</button>';
    d.querySelector(".px").onclick = function () { d.remove(); try { sessionStorage.setItem("chou_promo_x", END); } catch (e) { } };
    d.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest("a"); if (a && window.gtag) gtag("event", "promo_click", { link: a.getAttribute("href") }); });
    document.body.insertBefore(d, document.body.firstChild);
  }
  if (document.body) show(); else document.addEventListener("DOMContentLoaded", show);
})();
