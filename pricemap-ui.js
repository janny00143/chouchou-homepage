/* ══════════════════════════════════════════════════════════════════
   東京房價地圖（tokyo-price-map.html／-ja；簡中由 build-cn 轉）
   周周 2026-11-30：「行情分析你做得出這種嗎」＋樂居實價登錄地圖截圖；「只到町丁目 OK」
   ・資料：pricemap.js（fetch-pricemap.cjs 由國交省成交價彙整）、properties.js＋prop-geo.json（周周的物件）
   ・文字全部在頁面的 window.PM_T（.js 不會被 build-cn 轉簡體，所以這支不寫任何中文介面字）
   ・三層：縮小＝23 區卡片／放大＝町卡片／再放大＝周周的物件（大樓圖示）；點卡片開詳細頁
   ══════════════════════════════════════════════════════════════════ */
(function () {
  var T = window.PM_T, D = window.PRICEMAP, P = window.PROPERTIES || [], PJ = window.PROPERTIES_JA || {};
  if (!T || !D) return;
  var LANG = /-cn\.html$/.test(location.pathname) ? "cn" : T.lang, SUF = LANG === "ja" ? "-ja" : (LANG === "cn" ? "-cn" : "");
  var LINE_ID = "%40202dzwok";
  var st = { type: "ms", win: "y1", band: -1, age: "", sel: null };
  var map, wardLayer, cardLayer, propLayer, stLayer, GEO = {}, TWD = null;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var f2 = function (v) { return v == null ? "—" : (Math.round(v * 10) / 10).toFixed(1).replace(/\.0$/, ""); };
  var man = function (v) { if (v == null) return "—"; v = Math.round(v); return v >= 10000 ? (Math.floor(v / 10000) + T.oku + (v % 10000 ? (v % 10000).toLocaleString() + T.man : "")) : v.toLocaleString() + T.man; };
  var wardName = function (w) { return (T.wardNames && T.wardNames[w.name]) || w.name; };
  var track = function (ev, o) { try { if (window.gtag) gtag("event", ev, o || {}); } catch (e) { } };

  /* 地圖上用的精簡數字：o.s[type] = [1年均價, 1年筆數, 1年漲跌%, 5年均價, 5年筆數, 5年漲跌%] */
  function A(o) { return o && o.s && o.s[st.type]; }
  function val(o) { var a = A(o); return a ? a[st.win === "y1" ? 0 : 3] : null; }
  function cnt(o) { var a = A(o); return a ? a[st.win === "y1" ? 1 : 4] : 0; }
  function chg(o) { var a = A(o); return a ? a[st.win === "y1" ? 2 : 5] : null; }
  /* 詳細頁用的完整統計（點開才載入 pricemap/<區碼>.json） */
  var DET = {};
  function full(w, d) { var x = DET[w.code]; if (!x) return null; return d ? (x.d[d.name] || null) : x; }
  /* 屋齡／屋況篩選（周周 2026-12-04）：公寓 s.f.n10／n20＝屋齡 10／20 年內、sn＝新耐震（1982 年後建）、rn＝已翻新；戶建 n3／n10／n20。只在詳細頁用，地圖卡片照舊是全部 */
  var AGES = { ms: ["n10", "n20", "sn", "rn"], house: ["n3", "n10", "n20"] };
  function SB(o) { var s = o && o.s && o.s[st.type]; if (!s) return null; return st.age ? (s.f && s.f[st.age]) || null : s; }
  function S(o) { var s = SB(o); if (!s) return null; if (st.type === "ms" && st.band >= 0) return s.b && s.b[st.band]; return s; }
  function ageOk(r) { if (!st.age) return true; if (st.age === "rn") return r.r === 1; if (r.ag == null) return false; if (st.age === "sn") return parseInt(r.q, 10) - r.ag >= 1982; return r.ag <= +st.age.slice(1); }

  /* ── 顏色：價格越高越深（同類型內 23 區排序） ── */
  function scale(v, all) { if (v == null || !all.length) return 0; var lo = all[0], hi = all[all.length - 1]; return hi > lo ? (v - lo) / (hi - lo) : .5; }
  function col(t) { var c = ["#0f766e", "#0891b2", "#2563eb", "#7c3aed", "#c026d3", "#e11d48"]; return c[Math.min(5, Math.floor(t * 6))]; }

  /* ── 地圖 ── */
  function init() {
    var mob = innerWidth < 760;
    if (D && D.fetched && $("pmUpd") && T.upd) $("pmUpd").textContent = T.upd + D.fetched.replace(/-/g, "/") + (T.updWk || "");
    map = L.map("pmMap", { zoomControl: false, zoomSnap: .5, minZoom: 10, maxZoom: 18 }).setView(mob ? [35.69, 139.73] : [35.685, 139.71], mob ? 10.5 : 11);
    L.control.zoom({ position: "topright" }).addTo(map); window.PM_MAP = map;
    // 底圖三選一（周周 11/30：「還有哪種地圖」）：都是國土地理院的免費圖磚，不用金鑰
    var BASES = { pale: ["https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png", "pmtile"], std: ["https://cyberjapandata.gsi.go.jp/xyz/std/{z}/{x}/{y}.png", "pmtile-std"], photo: ["https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{z}/{x}/{y}.jpg", "pmtile-photo"] };
    var bk = "pale"; try { bk = localStorage.getItem("pm_base") || "pale"; } catch (e) { } if (!BASES[bk]) bk = "pale";
    var baseL = null;
    function setBase(k) {
      if (baseL) map.removeLayer(baseL);
      baseL = L.tileLayer(BASES[k][0], { maxZoom: 18, className: BASES[k][1], attribution: '<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">地理院タイル</a> ｜ ' + esc(T.srcShort) }).addTo(map); baseL.bringToBack();
      try { localStorage.setItem("pm_base", k); } catch (e) { }
      document.querySelectorAll("#pmBase button").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-k") === k); });
    }
    var bc = L.control({ position: "topleft" });
    bc.onAdd = function () {
      var d = L.DomUtil.create("div", "pmbase"); d.id = "pmBase";
      d.innerHTML = ["pale", "std", "photo"].map(function (k) { return '<button type="button" data-k="' + k + '">' + esc(T.base[k]) + '</button>'; }).join("");
      L.DomEvent.disableClickPropagation(d);
      d.addEventListener("click", function (e) { var k = e.target.getAttribute && e.target.getAttribute("data-k"); if (k) { setBase(k); track("pricemap_base", { base: k }); } });
      return d;
    };
    bc.addTo(map); setBase(bk);
    if (window.TOKYO23_GEO) {
      wardLayer = L.geoJSON(window.TOKYO23_GEO, {
        style: function () { return { color: "#64748b", weight: 1.4, opacity: .7, fillOpacity: 0 }; },
        onEachFeature: function (f, l) { GEO[f.properties.c] = l; }
      }).addTo(map);
    }
    // 鐵道路線（周周 11/30：「她甚至連捷運線都畫了」）——rail.js，車站跟車站之間連線的示意圖
    if (window.PM_RAIL) {
      map.createPane("rail"); map.getPane("rail").style.zIndex = 380;
      window.PM_RAIL.lines.forEach(function (l) { L.polyline(l.p, { pane: "rail", color: l.c, weight: 2.5, opacity: .55, interactive: false }).addTo(map); });
    }
    stLayer = L.layerGroup().addTo(map);
    cardLayer = L.layerGroup().addTo(map); propLayer = L.layerGroup().addTo(map);
    map.on("zoomend moveend", draw);
    draw();
    // 網址參數 ?w=13110&d=下目黒
    var q = new URLSearchParams(location.search), w = q.get("w"), d = q.get("d");
    if (w) { var W = D.wards.filter(function (x) { return String(x.code) === w; })[0]; if (W) { var DD = d && W.d.filter(function (x) { return x.name === d; })[0]; open(W, DD); } }
  }

  /* 周周 11/30：「你不覺得很亂嗎」→ 底圖淡化成灰階、路線變細變淡、車站名只在很近才出現；
     物件先擺（同一帶的合併成「3 件」），町卡片避開物件與彼此，擠不下的就先不顯示，放大自然會出來。 */
  function toast(t) {
    var el = document.getElementById("pmToast");
    if (!el) { el = document.createElement("div"); el.id = "pmToast"; document.body.appendChild(el); }
    el.textContent = t; el.className = "on"; clearTimeout(el._t); el._t = setTimeout(function () { el.className = ""; }, 4500);
  }
  function hit(a, list) { return list.some(function (q) { return a.x1 < q.x2 && a.x2 > q.x1 && a.y1 < q.y2 && a.y2 > q.y1; }); }
  function draw() {
    cardLayer.clearLayers(); propLayer.clearLayers(); if (stLayer) stLayer.clearLayers();
    var z = map.getZoom(), list = [], boxes = [];
    if (window.PM_RAIL && z >= 14) {
      var SB = map.getBounds();
      window.PM_RAIL.st.forEach(function (x) {
        if (!SB.contains(x.ll)) return;
        var cm = L.circleMarker(x.ll, { pane: "rail", radius: 3, color: x.c[0], weight: 2, opacity: .8, fillColor: "#fff", fillOpacity: 1, interactive: false });
        if (z >= 16) cm.bindTooltip(x.n[LANG] || x.n.ja, { permanent: true, direction: "bottom", offset: [0, 3], className: "pmst" });
        stLayer.addLayer(cm);
      });
    }
    if (z >= 13) boxes = drawProps();
    if (z <= 12) D.wards.forEach(function (w) { if (w.ll && val(w) != null) list.push({ w: w, ll: w.ll, n: 1e6, lvl: "w" }); });
    else D.wards.forEach(function (w) { w.d.forEach(function (d) { if (val(d) != null && cnt(d) >= (z >= 15 ? 1 : 2)) list.push({ w: w, d: d, ll: d.ll, n: cnt(d), lvl: "d" }); }); });
    var vals = list.map(function (x) { return val(x.d || x.w); }).sort(function (a, b) { return a - b; });
    var B = map.getBounds().pad(.15);
    list = list.filter(function (x) { return B.contains(x.ll); }).sort(function (a, b) { return b.n - a.n; });
    list.forEach(function (x) {
      var o = x.d || x.w, v = val(o), c = chg(o), sel = st.sel && st.sel.o === o;
      var nm = x.d ? x.d.name : wardName(x.w), sm = x.lvl === "w" && z <= 11;
      if (x.lvl === "d") {
        var p = map.latLngToContainerPoint(x.ll), wd = Math.max(nm.length * 13 + 18, 112) / 2;
        var bx = { x1: p.x - wd, x2: p.x + wd, y1: p.y - 52, y2: p.y + 2 };
        if (!sel && hit(bx, boxes)) return;
        boxes.push(bx);
      }
      var html = '<div class="pmc' + (sel ? " on" : "") + (sm ? " sm" : "") + '" style="--c:' + col(scale(v, vals)) + '"><b>' + esc(nm) + '</b><span>' + f2(v) + '<small>' + esc(T.unit) + '</small>' +
        (c != null && Math.abs(c) >= .1 ? '<i class="' + (c >= 0 ? "up" : "dn") + '">' + (c >= 0 ? "+" : "") + f2(c) + '%</i>' : "") + '</span></div>';
      var m = L.marker(x.ll, { icon: L.divIcon({ className: "pmci", html: html, iconSize: null, iconAnchor: [0, 0] }), riseOnHover: true, keyboard: true, title: nm, zIndexOffset: sel ? 900 : 0 });
      m.on("click", function () { if (x.lvl === "w") { if (GEO[x.w.code]) map.flyToBounds(GEO[x.w.code].getBounds(), { padding: [20, 20], duration: .6 }); open(x.w, null); } else open(x.w, x.d); });
      cardLayer.addLayer(m);
    });
    $("pmLvl").textContent = z <= 12 ? T.lvlWard : T.lvlTown;
  }

  /* ── 周周的物件（大樓圖示＋價格；靠太近的合併成「N 件」） ── */
  var PGEO = null;
  function props() { return P.filter(function (p) { return p.status === "在售" && PGEO && PGEO[p.id]; }); }
  function ptxt(p, k) { var j = PJ[p.id] || {}; return LANG === "ja" && j[k] ? j[k] : p[k]; }
  function priceShort(p) { var s = String(ptxt(p, "price") || "").split("\n").pop(); var m = s.match(/(\d+億)?([\d,]+万)?/); return m && m[0] ? m[0] : ""; }
  function icon(p) { return p.cat === "land" ? "▦" : (p.cat === "house" ? "⌂" : "▥"); }
  function drawProps() {
    var B = map.getBounds(), groups = [], boxes = [], far = map.getZoom() < 14, RX = far ? 150 : 70, RY = far ? 90 : 30;
    props().forEach(function (p) {
      var ll = PGEO[p.id]; if (!B.contains(ll)) return;
      var pt = map.latLngToContainerPoint(ll);
      var g = groups.filter(function (g) { return Math.abs(g.pt.x - pt.x) < RX && Math.abs(g.pt.y - pt.y) < RY; })[0];
      if (g) g.ps.push(p); else groups.push({ pt: pt, ll: ll, ps: [p] });
    });
    groups.forEach(function (g) {
      var one = g.ps.length === 1, p = g.ps[0];
      var html = '<div class="pmb' + (one ? "" : " multi") + '"><span class="bi">' + (one ? icon(p) : g.ps.length) + '</span>' + ((one ? priceShort(p) : !far) ? '<em>' + esc(one ? priceShort(p) : T.pinN(g.ps.length)) + '</em>' : '') + '</div>';
      var m = L.marker(g.ll, { icon: L.divIcon({ className: "pmbi", html: html, iconSize: null, iconAnchor: [0, 0] }), zIndexOffset: 800, title: one ? ptxt(p, "title") : "" });
      m.bindPopup(one ? propCard(p) : '<div class="pmlist">' + g.ps.map(propRow).join("") + '</div>', { maxWidth: 290, className: "pmpop" });
      m.on("popupopen", function () { track("pricemap_prop", { id: g.ps.map(function (x) { return x.id; }).join(",") }); });
      propLayer.addLayer(m);
      var hw = one || !far ? 50 : 16; boxes.push({ x1: g.pt.x - hw, x2: g.pt.x + hw, y1: g.pt.y - 30, y2: g.pt.y + 4 });
    });
    return boxes;
  }
  function propRow(p) {
    var ph = (p.photos || [])[0];
    return '<a class="pr" href="prop-' + p.id + SUF + '.html">' + (ph ? '<img src="' + esc(ph) + '" alt="" loading="lazy">' : '<span class="ph"></span>') +
      '<span><b>' + esc(ptxt(p, "title")) + '</b><em>' + esc(String(ptxt(p, "price") || "").split("\n").pop()) + '</em></span></a>';
  }
  function propCard(p) {
    var ph = (p.photos || [])[0], ty = T.cat[p.cat] || T.cat.mansion;
    return '<div class="pmpc">' + (ph ? '<img src="' + esc(ph) + '" alt="" loading="lazy">' : "") +
      '<div class="pd"><span class="ty">' + esc(ty) + '</span><b>' + esc(ptxt(p, "title")) + '</b>' +
      '<div class="pl">' + esc(String(ptxt(p, "location") || "").replace(/^東京都/, "").replace(/(丁目).*$/, "$1")) + '</div>' +
      '<div class="pp">' + esc(String(ptxt(p, "price") || "").split("\n").pop()) + '</div>' +
      '<div class="pa">' + esc(ptxt(p, "size") || "") + '</div>' +
      '<a class="go" href="prop-' + p.id + SUF + '.html">' + esc(T.seeProp) + '</a></div></div>';
  }

  /* ── 詳細頁 ── */
  function near(w, d) {
    var c = d ? d.ll : w.ll; if (!c) return [];
    var R = d ? 1.6 : 4.5;   // km
    return props().map(function (p) { var g = PGEO[p.id], dy = (g[0] - c[0]) * 111, dx = (g[1] - c[1]) * 91; return { p: p, k: Math.sqrt(dx * dx + dy * dy) }; })
      .filter(function (x) { return x.k <= R; }).sort(function (a, b) { return a.k - b.k; }).slice(0, 6).map(function (x) { return x.p; });
  }
  function open(w, d) {
    st.sel = { w: w, d: d, o: d || w }; draw();
    track("pricemap_open", { ward: w.name, town: d ? d.name : "" });
    try { history.replaceState(null, "", location.pathname + "?w=" + w.code + (d ? "&d=" + encodeURIComponent(d.name) : "")); } catch (e) { }
    $("pmDet").classList.add("on"); $("pmDet").scrollTop = 0; document.body.classList.add("pm-det");
    if (DET[w.code]) render();
    else { $("pmDet").innerHTML = '<div class="dload">' + esc(T.loading) + '</div>'; fetch("pricemap/" + w.code + ".json").then(function (r) { return r.json(); }).then(function (j) { DET[w.code] = j; if (st.sel && st.sel.w === w) render(); }).catch(function () { $("pmDet").innerHTML = '<div class="dload">' + esc(T.loadFail) + '</div>'; }); }
  }
  function close() { $("pmDet").classList.remove("on"); document.body.classList.remove("pm-det"); st.sel = null; draw(); try { history.replaceState(null, "", location.pathname); } catch (e) { } }

  function trendSvg(s) {
    var a = (s && s.trend) || [], lab = D.trendLabels || [];
    var vs = a.filter(function (x) { return x != null; }); if (vs.length < 2) return '<p class="mut">' + esc(T.noTrend) + '</p>';
    var lo = Math.min.apply(null, vs), hi = Math.max.apply(null, vs), Wd = 520, Ht = 170, pl = 34, pr = 34, pt = 26, pb = 30;
    var x = function (i) { return pl + i * (Wd - pl - pr) / (a.length - 1); }, y = function (v) { return pt + (hi === lo ? .5 : (hi - v) / (hi - lo)) * (Ht - pt - pb); };
    var pts = [], dots = "";
    a.forEach(function (v, i) {
      var yr = (lab[i] || "").replace(/Q\d/, ""), q = (lab[i] || "").slice(-2);
      dots += '<text x="' + x(i) + '" y="' + (Ht - 8) + '" text-anchor="middle" class="tl">' + esc(T.trendX(lab[i] || "")) + '</text>';
      if (v == null) return; pts.push(x(i) + "," + y(v));
      dots += '<circle cx="' + x(i) + '" cy="' + y(v) + '" r="4"/><text x="' + x(i) + '" y="' + (y(v) - 9) + '" text-anchor="middle" class="tv">' + f2(v) + '</text>';
    });
    return '<svg viewBox="0 0 ' + Wd + ' ' + Ht + '" class="pmtr" role="img" aria-label="' + esc(T.trendTitle) + '"><polyline points="' + pts.join(" ") + '"/>' + dots + '</svg>';
  }
  function render() {
    var w = st.sel.w, d = st.sel.d, o = full(w, d) || { s: {} }, s = S(o), all = o.s && o.s[st.type], base = SB(o);
    var nm = d ? d.name : wardName(w), h = [];
    h.push('<div class="dh"><div class="bc">' + esc(T.tokyo23) + ' › ' + (d ? '<a href="#" data-w="1">' + esc(wardName(w)) + '</a> › ' + esc(d.name) : esc(wardName(w))) + '</div>' +
      '<h2>' + esc(nm) + ' <small>' + esc(T.typeName[st.type]) + '</small></h2><button class="x" type="button" aria-label="' + esc(T.close) + '">×</button></div>');
    h.push('<div class="dbody"><div class="dmain">');
    // 類型切換（詳細頁內也能換）
    h.push('<div class="seg">' + ["ms", "house", "land"].map(function (k) { return '<button type="button" data-t="' + k + '" class="' + (st.type === k ? "on" : "") + '"' + (o.s && o.s[k] ? "" : " disabled") + '>' + esc(T.typeName[k]) + '</button>'; }).join("") + '</div>');
    // 屋齡／屋況（公寓・戶建）
    if (AGES[st.type] && all && T.ages) {
      h.push('<div class="bands ages"><button type="button" data-a="" class="' + (st.age ? "" : "on") + '">' + esc(T.ageAll) + '</button>' +
        AGES[st.type].map(function (k) { return '<button type="button" data-a="' + k + '" class="' + (st.age === k ? "on" : "") + '"' + (all.f && all.f[k] ? "" : " disabled") + '>' + esc(T.ages[k]) + '</button>'; }).join("") + '</div>');
    }
    // 面積帶（公寓）
    if (st.type === "ms" && base && base.b) {
      h.push('<div class="bands"><button type="button" data-b="-1" class="' + (st.band < 0 ? "on" : "") + '">' + esc(T.bandAll) + '</button>' +
        T.bands.map(function (t, i) { return '<button type="button" data-b="' + i + '" class="' + (st.band === i ? "on" : "") + '"' + (base.b[i] ? "" : " disabled") + '>' + esc(t) + '</button>'; }).join("") + '</div>');
    }
    if (!s) h.push('<p class="mut">' + esc(T.noData) + '</p>');
    else {
      var twd = TWD && s.y1 ? '<div class="twd">≈ ' + esc(T.twdFmt(Math.round(s.y1 * 10000 * TWD / 10000 * 10) / 10)) + '</div>' : "";
      h.push('<div class="kpi">' +
        '<div><h4>' + esc(T.k1) + '</h4><p><b>' + f2(s.y1) + '</b> ' + esc(T.unit) + '</p>' + (s.c1 != null ? '<i class="' + (s.c1 >= 0 ? "up" : "dn") + '">' + esc(T.yoy) + ' ' + (s.c1 >= 0 ? "+" : "") + f2(s.c1) + '%</i>' : "") + twd + '</div>' +
        '<div><h4>' + esc(T.k2) + '</h4><p><b>' + f2(s.avg) + '</b> ' + esc(T.unit) + '</p>' + (s.c5 != null ? '<i class="' + (s.c5 >= 0 ? "up" : "dn") + '">' + esc(T.vs5) + ' ' + (s.c5 >= 0 ? "+" : "") + f2(s.c5) + '%</i>' : "") + '</div>' +
        '<div><h4>' + esc(T.k3) + '</h4><p><b>' + f2(s.hi) + '</b> ' + esc(T.unit) + '</p></div>' +
        '<div><h4>' + esc(T.k4) + '</h4><p><b>' + f2(s.lo) + '</b> ' + esc(T.unit) + '</p></div></div>');
      h.push('<div class="cnts"><span>' + esc(T.n1(s.n1)) + '</span><span>' + esc(T.n5(s.n5)) + '</span><span>' + esc(T.nProps(near(w, d).length)) + '</span></div>');
      h.push('<section><h3>' + esc(T.trendTitle) + '</h3>' + trendSvg(s) + '<p class="note">' + esc(T.trendNote) + '</p></section>');
    }
    // 成交明細（町）／各町排行（區）
    if (d) {
      var R = (o.recent || []).filter(function (r) { return r.t === st.type && ageOk(r) && (st.type !== "ms" || st.band < 0 || (r.a >= [0, 40, 60, 80][st.band] && r.a < [40, 60, 80, 1e9][st.band])); }).slice(0, 12);
      h.push('<section><h3>' + esc(T.recentTitle) + '</h3>' + (R.length ? '<div class="txs">' + R.map(function (r) {
        return '<div class="tx"><div class="th"><span>' + esc(T.q(r.q)) + '</span><em>' + f2(r.u) + '<small>' + esc(T.unit) + '</small></em></div>' +
          '<div class="tg"><div><small>' + esc(st.type === "house" ? T.floorArea : (st.type === "land" ? T.landArea : T.area)) + '</small>' + (r.a != null ? r.a + "㎡" : "—") + '</div>' +
          (st.type !== "land" ? '<div><small>' + esc(T.age) + '</small>' + (r.ag != null ? esc(T.ageFmt(r.ag)) : "—") + '</div>' : "") +
          (r.fp ? '<div><small>' + esc(T.plan) + '</small>' + esc(r.fp) + (r.r === 1 && T.renoTag ? ' <span class="rn">' + esc(T.renoTag) + '</span>' : "") + '</div>' : "") +
          '<div><small>' + esc(T.total) + '</small><b>' + man(r.p) + '</b></div></div></div>';
      }).join("") + '</div>' : '<p class="mut">' + esc(T.noRecent) + '</p>') + '<p class="note">' + esc(T.recentNote) + '</p></section>');
    } else {
      var rk = w.d.filter(function (x) { return val(x) != null && cnt(x) >= 3; }).sort(function (a, b) { return val(b) - val(a); });
      h.push('<section><h3>' + esc(T.rankTitle(wardName(w))) + '</h3><div class="rk">' + rk.map(function (x, i) {
        var c = chg(x); return '<a href="#" data-d="' + esc(x.name) + '"><span class="no">' + (i + 1) + '</span><span class="nm">' + esc(x.name) + '</span><span class="v">' + f2(val(x)) + '<small>' + esc(T.unit) + '</small></span>' +
          '<span class="' + (c == null ? "" : (c >= 0 ? "up" : "dn")) + '">' + (c == null ? "" : (c >= 0 ? "+" : "") + f2(c) + "%") + '</span><span class="n">' + esc(T.nShort(cnt(x))) + '</span></a>';
      }).join("") + '</div></section>');
    }
    // 小地圖＋街景
    var c = d ? d.ll : w.ll;
    if (c) h.push('<section><h3>' + esc(T.mapTitle) + '</h3><div id="pmMini"></div><a class="gmap" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent("東京都" + w.name + (d ? d.name : "")) + '">' + esc(T.gmap) + '</a></section>');
    // 房貸試算
    if (s && s.y1) {
      var ref = st.type === "ms" ? Math.round(s.y1 * 18.15) : (st.type === "house" ? Math.round(s.y1 * 30) : Math.round(s.y1 * 30));
      h.push('<section><h3>' + esc(T.loanTitle) + '</h3><div class="loan"><label>' + esc(T.loanPrice) + '<input id="lnP" type="number" inputmode="numeric" value="' + ref + '"><span>' + esc(T.man) + esc(T.yen) + '</span></label>' +
        '<label>' + esc(T.loanDown) + '<input id="lnD" type="number" inputmode="numeric" value="10"><span>%</span></label>' +
        '<label>' + esc(T.loanRate) + '<input id="lnR" type="number" step="0.01" value="' + ((window.FLAT35 && FLAT35.rate) || 2) + '"><span>%</span></label>' +
        '<label>' + esc(T.loanYears) + '<input id="lnY" type="number" value="35"><span>' + esc(T.yearsU) + '</span></label></div>' +
        '<div class="lres" id="lnOut"></div><p class="note">' + esc(T.loanNote(st.type === "ms" ? T.refMs : T.refHouse, window.FLAT35)) + ' <a href="tool-loan' + SUF + '.html">' + esc(T.loanMore) + '</a></p></section>');
    }
    // 周周的物件
    var NP = near(w, d);
    h.push('<section><h3>' + esc(T.propsTitle) + '</h3>' + (NP.length && T.propsNote ? '<p class="note pn">' + esc(T.propsNote) + '</p>' : "") + (NP.length ? '<div class="nps">' + NP.map(function (p) {
      var ph = (p.photos || [])[0];
      return '<a class="np" href="prop-' + p.id + SUF + '.html">' + (ph ? '<img src="' + esc(ph) + '" alt="" loading="lazy">' : '<div class="noimg"></div>') + '<b>' + esc(ptxt(p, "title")) + '</b><em>' + esc(String(ptxt(p, "price") || "").split("\n").pop()) + '</em></a>';
    }).join("") + '</div>' : '<p class="mut">' + esc(T.noProps) + '</p>') + '<a class="more" href="properties' + SUF + '.html">' + esc(T.allProps) + '</a></section>');
    // 快速問問題
    h.push('<section><h3>' + esc(T.askTitle) + '</h3><div class="ask">' + T.asks.map(function (q) {
      var msg = T.askMsg(nm, q); return '<a target="_blank" rel="noopener" data-q="' + esc(q) + '" data-m="' + esc(msg) + '" href="https://line.me/R/oaMessage/' + LINE_ID + '/?' + encodeURIComponent(msg) + '">' + esc(q) + ' ›</a>';
    }).join("") + '</div></section>');
    h.push('<p class="src">' + T.srcLong(D) + '</p></div>');
    // 右欄：周周名片
    h.push('<aside class="dside"><div class="card"><img src="logo-mark.webp" alt="" width="64" height="64"><b>' + esc(T.agentName) + '</b><p>' + esc(T.agentDesc) + '</p>' +
      '<a class="ln" target="_blank" rel="noopener" data-m="' + esc(T.askMsg(nm, T.askDefault)) + '" href="https://line.me/R/oaMessage/' + LINE_ID + '/?' + encodeURIComponent(T.askMsg(nm, T.askDefault)) + '">' + esc(T.lineBtn) + '</a>' +
      '<a class="sub" href="tokyo-home-match' + SUF + '.html">' + esc(T.matchBtn) + '</a></div></aside></div>');
    var det = $("pmDet"); det.innerHTML = h.join("");
    det.querySelector(".x").onclick = close;
    det.querySelectorAll("[data-t]").forEach(function (b) { b.onclick = function () { setType(b.getAttribute("data-t")); render(); }; });
    det.querySelectorAll("[data-a]").forEach(function (b) { b.onclick = function () { st.age = b.getAttribute("data-a"); st.band = -1; render(); track("pricemap_age", { a: st.age || "all" }); }; });
    det.querySelectorAll("[data-b]").forEach(function (b) { b.onclick = function () { st.band = +b.getAttribute("data-b"); render(); draw(); }; });
    det.querySelectorAll("[data-d]").forEach(function (a) { a.onclick = function (e) { e.preventDefault(); var x = w.d.filter(function (y) { return y.name === a.getAttribute("data-d"); })[0]; if (x) { map.setView(x.ll, 15); open(w, x); } }; });
    var bw = det.querySelector("[data-w]"); if (bw) bw.onclick = function (e) { e.preventDefault(); open(w, null); };
    det.querySelectorAll(".ask a,.ln").forEach(function (a) { a.addEventListener("click", function (e) {
      track("pricemap_ask", { q: a.getAttribute("data-q") || "line", town: nm });
      // 電腦上 line.me/R/oaMessage 打不開（會跳到 LINE 官網首頁）→ 先把問題複製起來，再開加好友頁（周周 11/30 回報）
      if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) return;
      e.preventDefault();
      var m = a.getAttribute("data-m") || "";
      try { navigator.clipboard && navigator.clipboard.writeText(m); } catch (x) { }
      toast(T.copiedAsk);
      window.open("https://lin.ee/RscRWCp", "_blank", "noopener");
    }); });
    // 小地圖
    if (c && window.L) { setTimeout(function () { var mm = L.map("pmMini", { zoomControl: false, attributionControl: false, dragging: false, scrollWheelZoom: false }).setView(c, d ? 15 : 13); L.tileLayer("https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png").addTo(mm); L.circle(c, { radius: d ? 350 : 1600, color: "#e11d48", weight: 2, fillOpacity: .08 }).addTo(mm); NP.forEach(function (p) { L.circleMarker(PGEO[p.id], { radius: 6, color: "#fff", weight: 2, fillColor: "#e11d48", fillOpacity: 1 }).addTo(mm); }); }, 30); }
    // 房貸
    var calc = function () {
      var P0 = +($("lnP") || {}).value * 10000, dn = +($("lnD") || {}).value / 100, r = +($("lnR") || {}).value / 100 / 12, n = +($("lnY") || {}).value * 12, out = $("lnOut"); if (!out) return;
      var Lm = P0 * (1 - dn); if (!(Lm > 0 && n > 0)) { out.textContent = "—"; return; }
      var m = r > 0 ? Lm * r / (1 - Math.pow(1 + r, -n)) : Lm / n;
      out.innerHTML = esc(T.loanAmt) + ' <b>' + man(Lm / 10000) + T.yen + '</b>　' + esc(T.monthly) + ' <b class="big">' + Math.round(m).toLocaleString() + '</b> ' + esc(T.yenPerMonth) +
        (TWD ? ' <small>（≈ ' + esc(T.twdMonth(Math.round(m * TWD).toLocaleString())) + '）</small>' : "");
    };
    ["lnP", "lnD", "lnR", "lnY"].forEach(function (id) { var e = $(id); if (e) e.oninput = calc; }); calc();
  }

  function setType(t) { st.type = t; st.band = -1; st.age = ""; document.querySelectorAll("#pmBar [data-t]").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-t") === t); }); }

  /* ── 上方工具列 ── */
  function bar() {
    document.querySelectorAll("#pmBar [data-t]").forEach(function (b) { b.onclick = function () { setType(b.getAttribute("data-t")); draw(); if (st.sel) render(); track("pricemap_type", { t: st.type }); }; });
    document.querySelectorAll("#pmBar [data-win]").forEach(function (b) { b.onclick = function () { st.win = b.getAttribute("data-win"); document.querySelectorAll("#pmBar [data-win]").forEach(function (x) { x.classList.toggle("on", x === b); }); draw(); }; });
    var sel = $("pmWard"); sel.innerHTML = '<option value="">' + esc(T.allWards) + '</option>' + D.wards.map(function (w) { return '<option value="' + w.code + '">' + esc(wardName(w)) + '</option>'; }).join("");
    sel.onchange = function () { var w = D.wards.filter(function (x) { return String(x.code) === sel.value; })[0]; if (!w) { map.setView(innerWidth < 760 ? [35.69, 139.73] : [35.685, 139.71], innerWidth < 760 ? 10.5 : 11); close(); return; } if (GEO[w.code]) map.fitBounds(GEO[w.code].getBounds(), { padding: [20, 20] }); open(w, null); };
    var inp = $("pmQ"), dl = $("pmQl"), all = [];
    D.wards.forEach(function (w) { all.push({ k: wardName(w), w: w }); if (wardName(w) !== w.name) all.push({ k: w.name, w: w }); w.d.forEach(function (d) { all.push({ k: d.name, w: w, d: d }); }); });
    dl.innerHTML = all.map(function (x) { return '<option value="' + esc(x.k) + '">' + esc(x.d ? wardName(x.w) : "") + '</option>'; }).join("");
    var go = function () { var v = inp.value.trim(); if (!v) return; var x = all.filter(function (y) { return y.k === v; })[0] || all.filter(function (y) { return y.k.indexOf(v) >= 0; })[0]; if (!x) return; if (x.d) map.setView(x.d.ll, 15); else if (GEO[x.w.code]) map.fitBounds(GEO[x.w.code].getBounds()); open(x.w, x.d); track("pricemap_search", { q: v }); };
    inp.addEventListener("change", go); inp.addEventListener("keydown", function (e) { if (e.key === "Enter") go(); });
  }

  /* ── 匯率（台幣參考；簡中頁換人民幣由 T.cur 決定） ── */
  function fx() {
    if (LANG === "cn") { T.cur = "CNY"; T.twdFmt = function (v) { return "约 " + v + " 万人民币/坪"; }; T.twdMonth = function (v) { return v + " 人民币"; }; }
    if (!T.cur) return;
    fetch("https://open.er-api.com/v6/latest/JPY").then(function (r) { return r.json(); }).then(function (j) { TWD = j && j.rates && j.rates[T.cur]; if (st.sel) render(); }).catch(function () { });
  }

  function boot() {
    bar(); fx();
    fetch("prop-geo.json").then(function (r) { return r.json(); }).then(function (g) { PGEO = g; if (map) draw(); }).catch(function () { PGEO = {}; });
    if (window.L) init(); else document.addEventListener("pm-leaflet", init);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && st.sel) close(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
