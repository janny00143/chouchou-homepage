/* 租屋詳情頁（rental.html?id= ／ rental-ja.html ／ rental-cn.html）
   周周 2026-11-30：「物件專區也新增租屋」。資料在 rentals.js（window.RENTALS）。
   介面文字三語寫在這裡：簡中頁由 OpenCC 把繁中轉簡（build-cn 不轉 .js）。 */
(function () {
  var f = location.pathname.split("/").pop() || "rental.html";
  var LANG = /-ja\.html$/.test(f) ? "ja" : "tw", CN = /-cn\.html$/.test(f);
  var SUF = LANG === "ja" ? "-ja" : (CN ? "-cn" : "");
  var T = {
    tw: { crumbs: "物件專區", rent: "租屋", monthly: "月租", fee: "管理費", total: "每月合計", yen: "円", deposit: "押金（敷金）", key: "禮金", layout: "格局", size: "面積", floor: "構造・樓層", facing: "座向", built: "竣工", move: "入住", contract: "合約", pet: "寵物", area: "地點", station: "交通", note: "周周的介紹", feat: "設備", costs: "其他費用（先講清楚）", costsLead: "日本租屋除了月租，還有保證公司、保險、清潔費這些，下面是房東那邊列的條件。實際要準備多少，我會一筆一筆幫你算清楚。", ask: "LINE 問周周這間", askMsg: "你好，我想問這間租屋：", more: "看其他租屋", guide: "第一次在東京租房？先看這篇", other: "在其他網站看到的租屋，也可以把網址傳給我，我幫你問。", avail: "租屋流動很快，這間還有沒有空房、什麼時候能看，請直接私訊周周確認最準確。", law: "取引態様：仲介（媒介）。條件可能變動，以現況與重要事項說明為準。地址只標示到丁目。", none: "這間已經租出去或下架了。", noneMore: "看目前的租屋物件", photo: "照片", plan: "格局圖", m2: "㎡", ping: "坪" },
    ja: { crumbs: "物件一覧", rent: "賃貸", monthly: "賃料", fee: "管理費・共益費", total: "月額合計", yen: "円", deposit: "敷金", key: "礼金", layout: "間取り", size: "専有面積", floor: "構造・階数", facing: "向き", built: "築年月", move: "入居", contract: "契約", pet: "ペット", area: "所在地", station: "交通", note: "周周のおすすめポイント", feat: "設備", costs: "その他の費用", costsLead: "賃料のほかに保証会社・保険・クリーニング等の費用がかかります。下記は貸主側の条件です。初期費用の総額は個別にお見積りいたします。", ask: "LINEでこの物件を問い合わせる", askMsg: "こんにちは。こちらの賃貸物件について伺いたいです：", more: "ほかの賃貸物件を見る", guide: "はじめての東京のお部屋探しガイド", other: "他のサイトで見つけたお部屋も、URLを送っていただければ確認いたします。", avail: "賃貸は動きが早いため、最新の空室状況・内見日程はLINEで周周に直接お問い合わせください。", law: "取引態様：媒介。条件は変更となる場合があります。現況・重要事項説明を優先します。所在地は丁目まで表示しています。", none: "こちらの物件は成約済みまたは掲載終了となりました。", noneMore: "現在の賃貸物件を見る", photo: "写真", plan: "間取り図", m2: "㎡", ping: "坪" }
  }[LANG];
  var conv = function (s) { return s; };
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function C(s) { return esc(conv(s == null ? "" : String(s))); }
  function L(o) { return o == null ? "" : (typeof o === "object" && !Array.isArray(o) ? (o[LANG] != null ? o[LANG] : o.tw) : o); }
  function yen(n) { return Number(n).toLocaleString() + T.yen; }
  function track(e, p) { try { if (typeof gtag === "function") gtag("event", e, p || {}); } catch (x) { } }

  function render() {
    var id = new URLSearchParams(location.search).get("id") || window.RENT_ID || "";
    var r = (window.RENTALS || []).filter(function (x) { return x.id === id && x.status === "招租中"; })[0];
    var app = document.getElementById("app");
    if (!r) {
      app.innerHTML = '<div class="none"><p>' + C(T.none) + '</p><a class="btn2" href="properties' + SUF + '.html?cat=rent">' + C(T.noneMore) + ' ›</a></div>';
      return;
    }
    var title = L(r.title);
    document.title = conv(title) + "｜" + conv(T.rent) + "｜" + (LANG === "ja" ? "周周・日本の不動産" : conv("周周・日本房仲"));
    var ph = r.photos || [];
    var gal = '<div class="gal"><div class="gmain"><img id="gm" src="' + esc(ph[0]) + '" alt="' + C(title) + '" data-i="0"></div><div class="gthumbs">' +
      ph.map(function (p, i) { return '<img src="' + esc(p) + '" alt="' + C(/-plan\./.test(p) ? T.plan : T.photo + (i + 1)) + '" data-i="' + i + '" class="' + (i ? "" : "on") + (/-plan\./.test(p) ? " plan" : "") + '" loading="lazy">'; }).join("") + '</div>' +
      (r.photoNote ? '<p class="pnote">※ ' + C(L(r.photoNote)) + '</p>' : "") + '</div>';
    var rows = [[T.layout, r.layout + (r.detail ? "（" + L(r.detail) + "）" : "")], [T.size, r.size + T.m2 + "（" + (r.size / 3.30579).toFixed(1) + T.ping + "）"],
      [T.floor, L(r.structure)], [T.facing, L(r.facing)], [T.built, LANG === "ja" ? r.built : r.built.replace("年", " 年 ").replace("月", " 月")], [T.move, L(r.moveIn)],
      [T.contract, L(r.contract)], [T.pet, L(r.pet)], [T.area, L(r.ward)], [T.station, (L(r.station) || []).join("<br>")]]
      .filter(function (x) { return x[1]; });
    var msg = T.askMsg + "\n" + title + "\n" + location.href.split("#")[0];
    var line = "https://line.me/R/oaMessage/%40202dzwok/?" + encodeURIComponent(conv(msg));
    app.innerHTML =
      '<nav class="bc"><a href="properties' + SUF + '.html">' + C(T.crumbs) + '</a> › <a href="properties' + SUF + '.html?cat=rent">' + C(T.rent) + '</a></nav>' +
      '<div class="top">' + gal +
      '<div class="info"><div class="tags"><span class="tr">' + C(T.rent) + '</span>' + (L(r.tags) || []).map(function (t) { return '<span>' + C(t) + '</span>'; }).join("") + '</div>' +
      '<h1>' + C(title) + '</h1>' + (r.name ? '<p class="nm">' + esc(r.name) + '</p>' : "") +
      '<div class="price"><div><small>' + C(T.monthly) + '</small><b>' + yen(r.rent) + '</b></div><div><small>' + C(T.fee) + '</small><span>' + yen(r.fee) + '</span></div><div class="tot"><small>' + C(T.total) + '</small><span>' + yen(r.rent + r.fee) + '</span></div></div>' +
      '<div class="dk"><div><small>' + C(T.deposit) + '</small>' + C(L(r.deposit)) + '</div><div><small>' + C(T.key) + '</small>' + C(L(r.keyMoney)) + '</div></div>' +
      '<p class="avail">' + C(T.avail) + '</p>' +
      '<a class="ln" id="askLine" href="' + line + '" target="_blank" rel="noopener">' + C(T.ask) + '</a>' +
      '<p class="oth">' + C(T.other) + '</p></div></div>' +
      '<section><h2>' + C(T.note) + '</h2><p class="note">' + C(L(r.note)) + '</p></section>' +
      '<section><table class="spec">' + rows.map(function (x) { return '<tr><th>' + C(x[0]) + '</th><td>' + (x[0] === T.station ? (L(r.station) || []).map(C).join("<br>") : C(x[1])) + '</td></tr>'; }).join("") + '</table></section>' +
      '<section><h2>' + C(T.feat) + '</h2><ul class="ul">' + (L(r.features) || []).map(function (x) { return '<li>' + C(x) + '</li>'; }).join("") + '</ul></section>' +
      '<section><h2>' + C(T.costs) + '</h2><p class="lead">' + C(T.costsLead) + '</p><ul class="ul">' + (L(r.costs) || []).map(function (x) { return '<li>' + C(x) + '</li>'; }).join("") + '</ul></section>' +
      '<div class="cta"><a class="ln" href="' + line + '" target="_blank" rel="noopener">' + C(T.ask) + '</a><a class="btn2" href="properties' + SUF + '.html?cat=rent">' + C(T.more) + ' ›</a><a class="btn2" href="tokyo-apartment-rental' + SUF + '.html">' + C(T.guide) + ' ›</a></div>' +
      '<p class="law">' + C(T.law) + '</p>';
    var gm = document.getElementById("gm");
    app.querySelectorAll(".gthumbs img[data-i]").forEach(function (im) {
      im.addEventListener("click", function () { gm.src = im.getAttribute("src"); gm.classList.toggle("plan", im.classList.contains("plan")); app.querySelectorAll(".gthumbs img[data-i]").forEach(function (x) { x.classList.toggle("on", x === im); }); });
    });
    app.querySelectorAll("a.ln").forEach(function (a) { a.addEventListener("click", function () { track("rental_line", { id: r.id }); }); });
    track("rental_view", { id: r.id });
  }
  function boot() { if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", render); else render(); }
  if (CN) {
    var sc = document.createElement("script"); sc.src = "opencc-t2cn.js";
    sc.onload = function () { try { var cc = window.OpenCC.Converter({ from: "tw", to: "cn" }); conv = function (s) { return cc(s); }; } catch (e) { } boot(); };
    sc.onerror = boot; document.head.appendChild(sc);
  } else boot();
})();
