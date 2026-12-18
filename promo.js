/* promo.js — 年末大放送・限定優惠（周周 2026-11-30：「設置一個限時活動，這兩間都降價1500萬，找周周才有」；
 * 同日改：豊町4丁目降2000萬；同日改版面：「公告不要這樣，我要你在左右的空白做成像遊戲/新聞的那種喇叭+跑馬燈，主題是年末大放送，限定優惠」）
 * 寬螢幕（≥1500px）：左邊＝喇叭＋直向跑馬燈、右邊＝兩張優惠物件卡，固定在畫面左右空白處，不蓋到內容。
 * 窄螢幕（手機／平板）：頁首一條細的新聞跑馬燈。
 * 收合鈕（–／︿）＝縮成畫面左緣的小喇叭標籤，點了再展開（周周 11/30：「×改成縮起來，萬一有人又想看呢」）；狀態記在 sessionStorage。
 * 由 imgguard.js 載入（全站產生頁都有），手寫頁可直接加 <script src="promo.js" defer>。
 * ⚠️ 周周 11/30：「保留到12/31，除非下架或售出」——物件下架／成約當天要從 ITEMS 拿掉（patrol.cjs D13 每天檢查）。
 * ⚠️ END 過了就自動不顯示。活動結束時記得把 properties.js 的價格改回原價（排程 1/1 會提醒）。
 * 要換活動：改 END、ITEMS、TXT 就好。 */
(function () {
  if (window.__chouPromo) return; window.__chouPromo = 1;
  var END = "2026-12-31";                 // 活動最後一天（日本時間，含當天）
  var ITEMS = [
    { id: "hatanodai3", img: "prop/prop-hatanodai3-1.webp", tw: "旗の台3丁目 新築", ja: "旗の台3丁目 新築戸建", cut: { tw: "再降 500 萬", ja: "さらに500万円値下げ" }, was: "1億7,980万", now: "1億7,480万" },
    { id: "yutaka4-p3", img: "prop/prop-yutaka4-p3-1.webp", tw: "豊町4丁目 part3 新築", ja: "豊町4丁目 part3 新築戸建", cut: { tw: "降 2,000 萬", ja: "2,000万円値下げ" }, was: "1億8,980万", now: "1億6,980万" }
  ];
  // 物件專區／物件頁有載入 properties.js：已經不是在售的就不放進公告（周周 11/30：「保留到12/31，除非下架或售出」）
  if (window.PROPERTIES && window.PROPERTIES.length) ITEMS = ITEMS.filter(function (it) { var p = window.PROPERTIES.filter(function (x) { return x.id === it.id; })[0]; return p && p.status === "在售"; });
  var LINE = "https://lin.ee/RscRWCp";
  var p = location.pathname.split("/").pop() || "index.html";
  if (/^(threads-|stats|members-admin|magazine-)/.test(p) || /\/t\//.test(location.pathname)) return;
  if (p === "en.html" || /-en\.html$/.test(p)) return;   // 英文頁（2026-12-03）：公告只有中日文，不顯示
  var endT = new Date(END + "T23:59:59+09:00").getTime(), nowT = Date.now();
  // ⭐ 節日問候（周周 2026-12-18：「12/24聖誕夜快樂，12/25聖誕快樂，12/31可以倒數跨年，1/1新年快樂，加上一點節日氣氛，位置就用左右跟最上方的跑馬燈」）
  //    日本時間當天才出現；測試用網址加 ?cpday=12-24（12-25／12-31／01-01）。
  var day = new Date(nowT + 9 * 3600000).toISOString().slice(5, 10);
  var qd = /[?&]cpday=(\d\d-\d\d)/.exec(location.search); if (qd) day = qd[1];
  var G = { "12-24": "xmas", "12-25": "xmas", "12-31": "nye", "01-01": "ny" }[day] ? day : null;
  var active = nowT <= endT && ITEMS.length > 0;          // 年末大放送還在進行
  if (!active && !G) return;
  if (/^tokyo-price-map/.test(p)) document.documentElement.classList.add("cp-ticker-only");   // 房價地圖頁：左右兩塊會蓋到地圖，只留細跑馬燈
  var lang = /-ja\.html$|^ja\.html$/.test(p) || document.documentElement.lang === "ja" ? "ja" : (/-cn\.html$/.test(p) ? "cn" : "tw");
  var days = Math.max(0, Math.ceil((endT - nowT) / 86400000));
  var md = END.slice(5).replace("-", "/").replace(/^0/, "");
  var suf = lang === "ja" ? "-ja" : (lang === "cn" ? "-cn" : "");
  var cn = function (s) { return lang === "cn" ? s.replace(/萬/g, "万").replace(/實/g, "实").replace(/問/g, "问").replace(/週/g, "周").replace(/數/g, "数").replace(/這/g, "这").replace(/價/g, "价").replace(/優惠/g, "优惠").replace(/限時/g, "限时").replace(/詳情/g, "详情") : s; };
  var T = lang === "ja" ? {
    head: "年末大放送", sub: "期間限定の特別価格", only: "周周経由のお問い合わせ限定", left: "残り" + days + "日（" + md + "まで）",
    line: "LINEで問い合わせ", more: "詳しく見る", x: "小さくする", open: "年末大放送を開く"
  } : {
    head: "年末大放送", sub: cn("限定優惠・限時特價"), only: cn("只有找周周才有這個價格"), left: cn("倒數 " + days + " 天（至 " + md + "）"),
    line: cn("LINE 問周周"), more: cn("看詳情"), x: lang === "cn" ? "收起来" : "收起來", open: lang === "cn" ? "展开年末大放送" : "展開年末大放送"
  };
  var GT = {
    tw: { "12-24": ["聖誕夜快樂", "平安夜快樂！記得跟重要的人一起過", "周周祝你今晚溫暖又甜蜜"],
          "12-25": ["聖誕快樂", "Merry Christmas！周周祝你聖誕快樂", "今年最後一週，看房、問問題都還在線上"],
          "12-31": ["倒數跨年", "2026 最後一天，謝謝你一路陪著周周", "距離 2027 還有 <b class=\"cpcd\"></b>"],
          "01-01": ["新年快樂", "新年快樂！2027 也請多多指教", "今年想在東京買房、租房，一樣找周周"] },
    cn: { "12-24": ["圣诞夜快乐", "平安夜快乐！记得跟重要的人一起过", "周周祝你今晚温暖又甜蜜"],
          "12-25": ["圣诞快乐", "Merry Christmas！周周祝你圣诞快乐", "今年最后一周，看房、问问题都还在线上"],
          "12-31": ["倒数跨年", "2026 最后一天，谢谢你一路陪着周周", "距离 2027 还有 <b class=\"cpcd\"></b>"],
          "01-01": ["新年快乐", "新年快乐！2027 也请多多指教", "今年想在东京买房、租房，一样找周周"] },
    ja: { "12-24": ["メリークリスマスイブ", "素敵なクリスマスイブをお過ごしください", "周周より、心を込めて"],
          "12-25": ["メリークリスマス", "Merry Christmas！今年もありがとうございました", "年末も物件のご相談を受け付けています"],
          "12-31": ["大晦日", "2026年も大変お世話になりました", "2027年まであと <b class=\"cpcd\"></b>"],
          "01-01": ["謹賀新年", "あけましておめでとうございます", "本年もどうぞよろしくお願いいたします"] }
  };
  var g = G ? GT[lang][G] : null;
  if (g) { T.head = g[0]; if (!active) T.sub = g[1]; T.open = g[0]; }
  var nm = function (it) { return lang === "ja" ? it.ja : cn(it.tw); };
  var cut = function (it) { return lang === "ja" ? it.cut.ja : cn(it.cut.tw); };
  var href = function (it) { return window.propPage ? propPage(it.id, suf) : "prop-" + it.id + suf + ".html"; };
  // 跑馬燈的每一則（喇叭廣播）
  var NEWS = [];
  if (g) { NEWS.push('<span class="cpg"><b>' + g[1] + "</b></span>"); NEWS.push('<span class="cpg">' + g[2] + "</span>"); }
  if (active) ITEMS.forEach(function (it) {
    NEWS.push('<a href="' + href(it) + '"><b>' + nm(it) + "</b> " + cut(it) + " → <em>" + it.now + "円</em></a>");
  });
  if (active) { NEWS.push("<span>" + T.only + "</span>"); NEWS.push("<span>" + T.left + "</span>"); }

  var MEG = '<svg viewBox="0 0 64 64" aria-hidden="true">' +
    '<path d="M10 26h10l22-14v40L20 38H10z" fill="#fcd34d" stroke="#92400e" stroke-width="2.5" stroke-linejoin="round"/>' +
    '<path d="M16 38l4 14h7l-3-14" fill="#fbbf24" stroke="#92400e" stroke-width="2.5" stroke-linejoin="round"/>' +
    '<path class="cpw" d="M49 24c3 2 4 5 4 8s-1 6-4 8M54 18c5 4 7 9 7 14s-2 10-7 14" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/></svg>';

  var TREE = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 6l7 13h-4l8 12h-5l9 14H17l9-14h-5l8-12h-4z" fill="#16a34a" stroke="#14532d" stroke-width="2" stroke-linejoin="round"/>' +
    '<rect x="28" y="45" width="8" height="9" rx="1" fill="#92400e"/><path class="cpw" d="M32 1l1.8 3.7 4 .6-2.9 2.8.7 4L32 10.2l-3.6 1.9.7-4-2.9-2.8 4-.6z" fill="#fde047"/>' +
    '<circle cx="27" cy="24" r="2" fill="#fde047"/><circle cx="37" cy="30" r="2" fill="#f87171"/><circle cx="25" cy="38" r="2" fill="#f87171"/><circle cx="40" cy="41" r="2" fill="#fde047"/><circle cx="33" cy="35" r="1.6" fill="#fff"/></svg>';
  var FIRE = '<svg viewBox="0 0 64 64" aria-hidden="true"><g class="cpfw" stroke-linecap="round" stroke-width="3" fill="none">' +
    '<path d="M32 30V8M32 30l15-15M32 30h22M32 30l15 15M32 30v22M32 30L17 45M32 30H10M32 30L17 15" stroke="#fde047"/>' +
    '<path d="M32 30l8-18M32 30l18 8M32 30l-8 18M32 30l-18-8" stroke="#f472b6"/></g><circle cx="32" cy="30" r="4" fill="#fff"/></svg>';
  var ICON = G ? (/^12-2[45]$/.test(G) ? TREE : FIRE) : MEG;
  var css = [
    /* 寬螢幕：左右兩側 */
    ".cpside{position:fixed;top:50%;transform:translateY(-50%);width:148px;z-index:40;font-family:inherit;display:none}",
    ".cpside.l{left:10px}.cpside.r{right:10px}",
    "@media(min-width:1500px){.cpside{display:block}#cpTicker{display:none!important}}",
    ".cp-ticker-only .cpside{display:none!important}.cp-ticker-only #cpTicker{display:flex!important}",
    ".cpbox{background:linear-gradient(180deg,#b91c1c,#7f1d1d);border:2px solid #fbbf24;border-radius:16px;box-shadow:0 10px 28px rgba(127,29,29,.35),inset 0 0 0 3px rgba(255,255,255,.08);color:#fff;text-align:center;overflow:hidden;position:relative}",
    ".cpbox:before{content:'';position:absolute;inset:0;background:radial-gradient(circle at 20% 10%,rgba(255,255,255,.25) 0 2px,transparent 3px),radial-gradient(circle at 80% 30%,rgba(255,255,255,.2) 0 1.5px,transparent 3px),radial-gradient(circle at 30% 70%,rgba(253,230,138,.35) 0 1.5px,transparent 3px);pointer-events:none;animation:cpTw 2.4s ease-in-out infinite alternate}",
    "@keyframes cpTw{from{opacity:.4}to{opacity:1}}",
    ".cpmeg{width:62px;height:62px;margin:12px auto 0;display:block;animation:cpShake 1.6s ease-in-out infinite;transform-origin:30% 60%}",
    ".cpmeg svg{width:100%;height:100%}.cpw{animation:cpWave 1.6s ease-in-out infinite}",
    "@keyframes cpShake{0%,60%,100%{transform:rotate(0)}10%{transform:rotate(-12deg) scale(1.08)}20%{transform:rotate(10deg) scale(1.08)}30%{transform:rotate(-8deg)}40%{transform:rotate(6deg)}}",
    "@keyframes cpWave{0%,100%{opacity:.2}50%{opacity:1}}",
    ".cphead{font-size:23px;font-weight:900;letter-spacing:.06em;line-height:1.2;margin:6px 8px 2px;background:linear-gradient(180deg,#fff7c2,#fbbf24);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 0 #7f1d1d)}",
    ".cpsub{font-size:12px;font-weight:700;background:#fbbf24;color:#7f1d1d;display:inline-block;border-radius:999px;padding:2px 10px;margin:4px 0 10px}",
    ".cpwin{height:230px;overflow:hidden;margin:0 8px;border-top:1px dashed rgba(253,230,138,.6);border-bottom:1px dashed rgba(253,230,138,.6);position:relative;-webkit-mask:linear-gradient(transparent,#000 14%,#000 86%,transparent);mask:linear-gradient(transparent,#000 14%,#000 86%,transparent)}",
    ".cproll{animation:cpUp 16s linear infinite}.cpwin:hover .cproll{animation-play-state:paused}",
    "@keyframes cpUp{from{transform:translateY(0)}to{transform:translateY(-50%)}}",
    ".cproll a,.cproll span{display:block;padding:12px 4px;font-size:13.5px;line-height:1.55;color:#fff;text-decoration:none;border-bottom:1px solid rgba(255,255,255,.12)}",
    ".cproll b{color:#fde68a}.cproll em{font-style:normal;font-weight:800;color:#fff;background:rgba(0,0,0,.25);border-radius:4px;padding:0 4px}",
    ".cpline{display:block;margin:10px 10px 12px;background:#06c755;color:#fff;font-weight:800;font-size:13.5px;border-radius:999px;padding:8px 6px;text-decoration:none;box-shadow:0 3px 0 #047a35}",
    ".cpline:hover{filter:brightness(1.08)}",
    ".cpx{position:absolute;top:4px;right:6px;z-index:2;background:none;border:0;color:#fde68a;font-size:16px;cursor:pointer;line-height:1;opacity:.8}",
    /* 右邊：物件卡 */
    ".cpcard{display:block;margin:0 8px 10px;background:#fff;border-radius:10px;overflow:hidden;text-decoration:none;color:#1c1917;box-shadow:0 2px 0 #92400e;transition:transform .15s}",
    ".cpcard:hover{transform:translateY(-2px)}",
    ".cpcard img{display:block;width:100%;height:78px;object-fit:cover}",
    ".cpcard .ct{font-size:12px;font-weight:800;padding:6px 6px 0;line-height:1.35}",
    ".cpcard .cc{display:inline-block;margin:3px 0 2px;background:#dc2626;color:#fff;font-size:11.5px;font-weight:800;border-radius:4px;padding:1px 6px;animation:cpBlink 1.2s steps(2) infinite}",
    "@keyframes cpBlink{50%{background:#f59e0b}}",
    ".cpcard .cw{font-size:11px;color:#a8a29e;text-decoration:line-through}",
    ".cpcard .cn{font-size:15px;font-weight:900;color:#b91c1c;padding:0 4px 7px}",
    ".cpdays{font-size:12px;font-weight:700;color:#fde68a;margin:-2px 0 8px}",
    /* 窄螢幕：新聞跑馬燈 */
    "#cpTicker{display:flex;align-items:center;background:#7f1d1d;color:#fff;font-size:13.5px;line-height:34px;height:34px;overflow:hidden;position:relative;z-index:50;border-bottom:2px solid #fbbf24}",
    "#cpTicker .tk{flex:none;display:flex;align-items:center;gap:4px;background:#fbbf24;color:#7f1d1d;font-weight:900;padding:0 10px 0 6px;height:100%;position:relative;z-index:1;box-shadow:6px 0 10px rgba(127,29,29,.8)}",
    "#cpTicker .tk svg{width:24px;height:24px;animation:cpShake 1.6s ease-in-out infinite}",
    "#cpTicker .tm{flex:1;overflow:hidden;white-space:nowrap}",
    "#cpTicker .tr{display:inline-block;white-space:nowrap;padding-left:100%;animation:cpLeft 22s linear infinite}",
    "#cpTicker .tr a,#cpTicker .tr span{color:#fff;text-decoration:none;margin-right:34px}#cpTicker .tr b{color:#fde68a}#cpTicker .tr em{font-style:normal;font-weight:800}",
    "@keyframes cpLeft{from{transform:translateX(0)}to{transform:translateX(-100%)}}",
    "#cpTicker .tx{flex:none;background:none;border:0;color:#fde68a;font-size:18px;padding:0 10px;cursor:pointer}",
    /* 縮起來 */
    ".cp-min .cpside,.cp-min #cpTicker{display:none!important}",
    "#cpTab{display:none;position:fixed;left:0;top:42%;z-index:45;border:2px solid #fbbf24;border-left:0;border-radius:0 12px 12px 0;background:linear-gradient(180deg,#b91c1c,#7f1d1d);color:#fde68a;padding:8px 5px 10px 4px;cursor:pointer;box-shadow:0 6px 18px rgba(127,29,29,.35);font-family:inherit;font-weight:900;font-size:13px;letter-spacing:.12em}",
    ".cp-min #cpTab{display:flex;flex-direction:column;align-items:center;gap:4px}",
    "#cpTab svg{width:26px;height:26px;animation:cpShake 1.6s ease-in-out infinite;transform-origin:30% 60%}",
    "#cpTab span{writing-mode:vertical-rl}",
    "#cpTab:hover{filter:brightness(1.1)}",
    ".cpx{font-size:20px!important;font-weight:900}",
    /* 節日主題（12/24・12/25 聖誕綠紅＋下雪；12/31 夜空＋金色煙火；1/1 紅金） */
    ".cp-g-x .cpbox,.cp-g-x #cpTab{background:linear-gradient(180deg,#166534,#14532d 55%,#7f1d1d)}",
    ".cp-g-n .cpbox,.cp-g-n #cpTab{background:linear-gradient(180deg,#1e1b4b,#0f172a)}",
    ".cp-g-y .cpbox,.cp-g-y #cpTab{background:linear-gradient(180deg,#dc2626,#991b1b)}",
    ".cp-g-x #cpTicker{background:#14532d}.cp-g-n #cpTicker{background:#1e1b4b}.cp-g-y #cpTicker{background:#991b1b}",
    ".cpsnow{position:absolute;inset:0;pointer-events:none;overflow:hidden}",
    ".cpsnow i{position:absolute;top:-8px;width:5px;height:5px;border-radius:50%;background:#fff;opacity:.85;animation:cpFall linear infinite}",
    ".cp-g-n .cpsnow i,.cp-g-y .cpsnow i{background:#fde047;width:3px;height:3px;animation-name:cpSpark}",
    "@keyframes cpFall{to{transform:translateY(560px) translateX(14px)}}",
    "@keyframes cpSpark{0%{transform:translateY(0) scale(.4);opacity:0}30%{opacity:1}100%{transform:translateY(160px) scale(1.2);opacity:0}}",
    ".cpfw{transform-origin:32px 30px;animation:cpBurst 1.8s ease-out infinite}",
    "@keyframes cpBurst{0%{transform:scale(.3);opacity:0}30%{opacity:1}100%{transform:scale(1.05);opacity:0}}",
    ".cpgcard{margin:4px 10px 10px;padding:12px 8px;border-radius:12px;background:rgba(255,255,255,.12);font-size:13.5px;line-height:1.7}",
    ".cpgcard b{display:block;font-size:17px;color:#fde68a;margin-bottom:4px}",
    ".cpg b{color:#fde68a}",
    ".cpgmini{display:flex;align-items:center;justify-content:center;gap:4px;margin:12px 6px -6px;font-size:14px;font-weight:900;color:#fde68a}.cpgmini svg{width:22px;height:22px;flex:none}",
    ".cphead.sm{font-size:15.5px;letter-spacing:0}.cpgmini.sm{font-size:11.5px;letter-spacing:-.02em}",
    "@media(prefers-reduced-motion:reduce){.cproll,#cpTicker .tr,.cpmeg,#cpTicker .tk svg,.cpcard .cc,#cpTab svg,.cpsnow i,.cpfw{animation:none}}"
  ].join("");

  function track(e) { var a = e.target.closest && e.target.closest("a"); if (a && window.gtag) gtag("event", "promo_click", { link: a.getAttribute("href") }); }

  function show() {
    if (document.getElementById("cpTicker")) return;
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    var KEY = END + (G || "");
    var hidden = false; try { hidden = sessionStorage.getItem("chou_promo_min") === KEY; } catch (e) { }
    if (G) document.documentElement.classList.add(G === "12-31" ? "cp-g-n" : (G === "01-01" ? "cp-g-y" : "cp-g-x"));
    var snow = "";
    if (G) { snow = '<div class="cpsnow">'; for (var i = 0; i < 16; i++) snow += '<i style="left:' + (i * 61 % 100) + '%;animation-duration:' + (G === "12-31" || G === "01-01" ? 1.6 + (i % 5) * .5 : 5 + (i % 6)) + 's;animation-delay:-' + (i * 0.7 % 6).toFixed(1) + 's"></i>'; snow += "</div>"; }
    var news = NEWS.join("");

    // 左：喇叭＋直向跑馬燈
    var L = document.createElement("aside"); L.className = "cpside l"; L.setAttribute("aria-label", T.head);
    L.innerHTML = '<div class="cpbox"><button class="cpx" type="button" aria-label="' + T.x + '" title="' + T.x + '">–</button>' +
      snow + '<span class="cpmeg">' + ICON + '</span><div class="cphead' + (T.head.length > 6 ? " sm" : "") + '">' + T.head + '</div><div class="cpsub">' + T.sub + '</div>' +
      '<div class="cpwin"><div class="cproll">' + news + news + '</div></div>' +
      '<a class="cpline" href="' + LINE + '" target="_blank" rel="noopener">' + T.line + '</a></div>';
    // 右：限定優惠物件卡
    var R = document.createElement("aside"); R.className = "cpside r"; R.setAttribute("aria-label", T.sub);
    R.innerHTML = '<div class="cpbox"><button class="cpx" type="button" aria-label="' + T.x + '" title="' + T.x + '">–</button>' + snow +
      (g ? (active ? '<div class="cpgmini' + (g[0].length > 6 ? " sm" : "") + '">' + ICON + g[0] + "</div>" : '<div class="cpgcard"><b>' + g[0] + '</b>' + g[1] + "<br>" + g[2] + "</div>") : "") +
      (active ? '<div class="cphead" style="font-size:20px;margin-top:12px">' + (lang === "ja" ? "限定価格" : cn("限定優惠")) + '</div><div class="cpdays">' + T.left + '</div>' +
      ITEMS.map(function (it) {
        return '<a class="cpcard" href="' + href(it) + '"><img src="' + it.img + '" alt="" loading="lazy" width="148" height="78">' +
          '<div class="ct">' + nm(it) + '</div><span class="cc">' + cut(it) + '</span><div class="cw">' + it.was + '円</div><div class="cn">' + it.now + '円</div></a>';
      }).join("") +
      '<div style="font-size:11.5px;margin:0 8px 2px;color:#fde68a">' + T.only + '</div>' : "") +
      '<a class="cpline" href="' + LINE + '" target="_blank" rel="noopener">' + T.line + '</a></div>';
    // 窄螢幕：頁首新聞跑馬燈
    var K = document.createElement("div"); K.id = "cpTicker"; K.setAttribute("role", "region"); K.setAttribute("aria-label", T.head);
    K.innerHTML = '<div class="tk">' + ICON + T.head + '</div><div class="tm"><div class="tr">' + news + '</div></div><button class="tx" type="button" aria-label="' + T.x + '" title="' + T.x + '">︿</button>';

    // 縮起來的小標籤（貼在畫面左邊邊緣，點了再展開）——周周 11/30：「×改成縮起來，萬一有人又想看呢」
    var B = document.createElement("button"); B.type = "button"; B.id = "cpTab"; B.setAttribute("aria-label", T.open);
    B.innerHTML = ICON + '<span>' + T.head + '</span>';
    function setMin(m) {
      document.documentElement.classList.toggle("cp-min", m);
      try { m ? sessionStorage.setItem("chou_promo_min", KEY) : sessionStorage.removeItem("chou_promo_min"); } catch (e) { }
      if (window.gtag) gtag("event", m ? "promo_min" : "promo_open");
    }
    B.onclick = function () { setMin(false); };
    [L, R, K].forEach(function (n) { n.addEventListener("click", track); var b = n.querySelector(".cpx,.tx"); if (b) b.onclick = function (e) { e.preventDefault(); setMin(true); }; });
    if (hidden) document.documentElement.classList.add("cp-min");
    document.body.appendChild(L); document.body.appendChild(R); document.body.appendChild(B);
    document.body.insertBefore(K, document.body.firstChild);
    // 12/31：倒數到 2027/1/1 00:00（日本時間），每 30 秒更新
    if (G === "12-31") {
      var cdEnd = new Date((new Date(nowT + 9 * 3600000).getUTCFullYear() + 1) + "-01-01T00:00:00+09:00").getTime();
      var tick = function () {
        var m = Math.max(0, Math.round((cdEnd - Date.now()) / 60000)), h = Math.floor(m / 60);
        var txt = lang === "ja" ? h + "時間" + (m % 60) + "分" : h + (lang === "cn" ? " 小时 " : " 小時 ") + (m % 60) + " 分";
        if (!qd && Date.now() < cdEnd - 864e5) txt = "";
        [].forEach.call(document.querySelectorAll(".cpcd"), function (n) { n.textContent = txt; });
      };
      tick(); setInterval(tick, 30000);
    }
  }
  if (document.body) show(); else document.addEventListener("DOMContentLoaded", show);
})();
