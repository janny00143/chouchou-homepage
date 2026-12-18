/* Mobal 聯盟行銷：推薦連結集中管理＋「30 秒找到適合你的日本 SIM 卡」方案選擇器（周周 2026-12-18）
 *
 * ⭐ 10 條推薦連結只寫在這裡（LINKS）。文章、選擇器、之後的其他頁面都從這裡拿，改網址只改這一處。
 *    ⚠️ 網址是周周在 Mobal 聯盟後台取得的原始網址：a_aid／a_bid／t=st／#voice-lite 都不可以動，
 *       ⑩ Pocket WiFi 的「#a_aid=…」是官方原始格式，照抄、不要改成「?」。
 *    ⚠️ 不可以在網站上顯示佣金金額。
 *
 * 用法（文章 body 或任何頁面）：
 *   <div class='simpick'></div>                              → 方案選擇器
 *   <div class='mobal-cta' data-mobal='num_sim_cn,num_esim_cn'></div> → 推薦按鈕（逗號分隔的商品代號）
 *   頁面要載入 <script src="mobal.js" defer></script>（文章頁由產生器在 body 有用到時自動加）。
 *   語言看網址：-cn.html＝簡中、-ja.html＝日文，其他＝繁中（.js 不會被 build-cn 轉簡體，所以三語都寫在這裡）。
 *
 * 選擇器邏輯：
 *   日本手機門號 → SIM／eSIM × 通話＋網路／純通話及簡訊
 *       通話＋網路：SIM ① 中文版（③ 英文版備選）、eSIM ② 中文版（④ 英文版備選）
 *       純通話及簡訊：SIM ⑤、eSIM ⑥
 *   短期旅遊上網（純網路，不問第三題）→ SIM ⑦、eSIM ⑧（⑨ 5G 吃到飽備選）
 *   多人或多裝置上網（不問第二、三題）→ ⑩ Pocket WiFi
 */
(function () {
  var LINKS = {
    num_sim_cn: "https://www.mobal.com.cn/?a_aid=eb896&a_bid=d4c4d73e",                       // ① 日本手機門號 SIM 卡（中文版）
    num_esim_cn: "https://www.mobal.com.cn/japan-esims/?a_aid=eb896&a_bid=e8ed1d88",           // ② 日本手機門號 eSIM（中文版）
    vd_sim: "https://www.mobal.com/japan-sim-card/?a_aid=eb896&a_bid=eff9f861",                // ③ 通話＋網路 SIM 卡
    vd_esim: "https://www.mobal.com/japan-esims/?a_aid=eb896&a_bid=3692932a",                  // ④ 通話＋網路 eSIM
    vo_sim: "https://www.mobal.com/japan-sim-card/?a_aid=eb896&a_bid=0455de28#voice-lite",     // ⑤ 純通話 SIM 卡
    vo_esim: "https://www.mobal.com/japan-esims/?a_aid=eb896&a_bid=60a95ab4#voice-lite",       // ⑥ 純通話 eSIM
    trip_sim: "https://www.mobal.com/japan-sim-card/?t=st&a_aid=eb896&a_bid=83ee5c28",         // ⑦ 短期旅遊純網路 SIM 卡
    trip_esim: "https://www.mobal.com/japan-esims/?t=st&a_aid=eb896&a_bid=ff8152c1",           // ⑧ 短期旅遊純網路 eSIM
    trip_5g: "https://www.mobal.com/esim-japan-travel/?a_aid=eb896&a_bid=552f4ac9",            // ⑨ 日本旅遊 5G 無限流量 eSIM
    wifi: "https://www.mobal.com/pocket-wifi-japan/#a_aid=eb896&a_bid=72ed5c91"                // ⑩ 日本 Pocket WiFi
  };
  window.MOBAL_LINKS = LINKS;

  var file = (location.pathname.split("/").pop() || "");
  var L = /-cn\.html$/.test(file) ? "cn" : /-ja\.html$/.test(file) ? "ja" : "tw";

  /* 商品名稱＋一句話說明。價格是 2026-12-18 查 Mobal 官網的含稅價，會變動，畫面上一定附「以官網為準」。 */
  var P = {
    tw: {
      num_sim_cn: ["Mobal 日本門號 SIM 卡", "中文官網・090／080／070 真實門號・docomo 線路・需驗證身分（護照）", "SIM 卡 ¥4,950，月租 ¥1,650 起（1GB），也有 5GB～50GB"],
      num_esim_cn: ["Mobal 日本門號 eSIM", "中文官網・同樣的日本門號與月租方案", "eSIM ¥4,950，月租 ¥1,650 起；需驗證身分，啟用碼用郵寄或在日本自取"],
      vd_sim: ["通話＋網路 SIM 卡（英文官網）", "同一個方案的英文頁面", ""],
      vd_esim: ["通話＋網路 eSIM（英文官網）", "同一個方案的英文頁面", ""],
      vo_sim: ["純通話・簡訊 SIM 卡", "日本門號只拿來接電話、收簡訊，不含網路", "SIM 卡 ¥4,950，月租 ¥1,430（0GB，來電與收簡訊免費）"],
      vo_esim: ["純通話・簡訊 eSIM", "日本門號只拿來接電話、收簡訊，不含網路", "eSIM ¥4,950，月租 ¥1,430（0GB，來電與收簡訊免費）"],
      trip_sim: ["旅遊上網 SIM 卡（純網路）", "沒有門號、不能打電話，免身分驗證", "8 天起，可寄到海外（台灣）或在日本機場免費自取"],
      trip_esim: ["旅遊上網 eSIM（純網路）", "沒有門號，Email 寄送、幾分鐘就能裝好，免身分驗證", "3 天起，依天數與流量計價"],
      trip_5g: ["旅遊 5G 吃到飽 eSIM", "流量不限、走 KDDI 5G，Email 寄送", "3 天 ¥1,650 起，最長 31 天"],
      wifi: ["Mobal Pocket WiFi", "一台分享給最多 8 台裝置，一家人或手機＋電腦一起用", "機器 ¥6,980，月租 ¥4,980 起（100GB），機器買斷、不用歸還"]
    },
    cn: {
      num_sim_cn: ["Mobal 日本号码 SIM 卡", "中文官网・090／080／070 真实号码・docomo 线路・需验证身份（护照）", "SIM 卡 ¥4,950，月租 ¥1,650 起（1GB），也有 5GB～50GB"],
      num_esim_cn: ["Mobal 日本号码 eSIM", "中文官网・同样的日本号码与月租方案", "eSIM ¥4,950，月租 ¥1,650 起；需验证身份，激活码邮寄或在日本自取"],
      vd_sim: ["通话＋上网 SIM 卡（英文官网）", "同一个方案的英文页面", ""],
      vd_esim: ["通话＋上网 eSIM（英文官网）", "同一个方案的英文页面", ""],
      vo_sim: ["纯通话・短信 SIM 卡", "日本号码只用来接电话、收短信，不含流量", "SIM 卡 ¥4,950，月租 ¥1,430（0GB，来电与收短信免费）"],
      vo_esim: ["纯通话・短信 eSIM", "日本号码只用来接电话、收短信，不含流量", "eSIM ¥4,950，月租 ¥1,430（0GB，来电与收短信免费）"],
      trip_sim: ["旅游上网 SIM 卡（纯流量）", "没有号码、不能打电话，免身份验证", "8 天起，可寄到海外或在机场免费自取"],
      trip_esim: ["旅游上网 eSIM（纯流量）", "没有号码，Email 发送、几分钟就能装好，免身份验证", "3 天起，按天数与流量计价"],
      trip_5g: ["旅游 5G 无限流量 eSIM", "流量不限、走 KDDI 5G，Email 发送", "3 天 ¥1,650 起，最长 31 天"],
      wifi: ["Mobal Pocket WiFi", "一台最多分享给 8 台设备，一家人或手机＋电脑一起用", "机器 ¥6,980，月租 ¥4,980 起（100GB），机器买断、不用归还"]
    },
    ja: {
      num_sim_cn: ["Mobal 日本の電話番号付きSIM（中国語サイト）", "090／080／070の電話番号・docomo回線", "SIM ¥4,950、月額 ¥1,650〜（1GB）"],
      num_esim_cn: ["Mobal 日本の電話番号付きeSIM（中国語サイト）", "電話番号付き・本人確認あり", "eSIM ¥4,950、月額 ¥1,650〜"],
      vd_sim: ["音声＋データSIM（英語サイト）", "同じプランの英語ページ", ""],
      vd_esim: ["音声＋データeSIM（英語サイト）", "同じプランの英語ページ", ""],
      vo_sim: ["音声・SMSのみのSIM", "データ通信なし", "SIM ¥4,950、月額 ¥1,430（着信・SMS受信無料）"],
      vo_esim: ["音声・SMSのみのeSIM", "データ通信なし", "eSIM ¥4,950、月額 ¥1,430（着信・SMS受信無料）"],
      trip_sim: ["旅行用データSIM", "電話番号なし・本人確認不要", "8日間〜、海外発送・空港受取可"],
      trip_esim: ["旅行用データeSIM", "電話番号なし・メールで数分で届く", "3日間〜"],
      trip_5g: ["旅行用5G無制限eSIM", "データ無制限・KDDI 5G", "3日間 ¥1,650〜（最長31日）"],
      wifi: ["Mobal ポケットWiFi", "最大8台まで同時接続", "本体 ¥6,980、月額 ¥4,980〜（100GB）、返却不要"]
    }
  }[L];

  var T = {
    tw: {
      title: "30 秒找到適合你的日本 SIM 卡", sub: "回答 3 個問題，馬上看到適合的方案（不用登入、不用填資料）",
      q1: "① 你主要想做什麼？", q2: "② 手機用哪一種卡？", q3: "③ 門號要怎麼用？",
      o1: ["日本手機門號", "短期旅遊上網", "多人或多裝置上網"], o2: ["eSIM", "實體 SIM 卡"], o3: ["通話＋網路", "純通話及簡訊"],
      h2: "不確定？iPhone 14 之後的美版只能用 eSIM；手機要先解鎖。",
      res: "推薦給你", apply: "前往申請", alt: "其他選擇",
      why: {
        num: "要收日本簡訊驗證、讓仲介／管理公司打電話給你，選有門號的方案。",
        vo: "已經有網路（家裡 WiFi 或另一張上網卡），只需要一個日本號碼收電話和簡訊，選這個最省。",
        trip: "只是來玩或短期看房、用 LINE 聯絡就好，選純網路方案，不用身分驗證。",
        wifi: "一家人一起來、或手機和電腦都要上網，一台 Pocket WiFi 大家共用最划算。"
      },
      price: "價格為 2026 年 12 月 Mobal 官網含稅價，實際方案與價格以官網為準。",
      disc: "※ 本區按鈕是 Mobal 的聯盟行銷（廣告）連結：透過連結申辦，周周可能獲得推薦回饋，你的申辦價格與官網相同。",
      pr: "PR", ask: "不確定選哪個？LINE 問周周"
    },
    cn: {
      title: "30 秒找到适合你的日本 SIM 卡", sub: "回答 3 个问题，马上看到适合的方案（不用登录、不用填资料）",
      q1: "① 你主要想做什么？", q2: "② 手机用哪一种卡？", q3: "③ 号码要怎么用？",
      o1: ["日本手机号码", "短期旅游上网", "多人或多设备上网"], o2: ["eSIM", "实体 SIM 卡"], o3: ["通话＋上网", "纯通话及短信"],
      h2: "不确定？iPhone 14 之后的美版只能用 eSIM；手机要先解锁。",
      res: "推荐给你", apply: "前往申请", alt: "其他选择",
      why: {
        num: "要收日本短信验证、让中介／管理公司打电话给你，选有号码的方案。",
        vo: "已经有网络（家里 WiFi 或另一张上网卡），只需要一个日本号码接电话和收短信，选这个最省。",
        trip: "只是来玩或短期看房、用 LINE 联系就好，选纯流量方案，不用身份验证。",
        wifi: "一家人一起来、或手机和电脑都要上网，一台 Pocket WiFi 大家共用最划算。"
      },
      price: "价格为 2026 年 12 月 Mobal 官网含税价，实际方案与价格以官网为准。",
      disc: "※ 本区按钮是 Mobal 的联盟营销（广告）链接：通过链接办理，周周可能获得推荐回馈，你的办理价格与官网相同。",
      pr: "PR", ask: "不确定选哪个？LINE 问周周"
    },
    ja: {
      title: "30秒でわかる、あなたに合う日本のSIM", sub: "3つの質問に答えるだけ（ログイン・個人情報の入力は不要）",
      q1: "① 主な目的は？", q2: "② SIMの種類は？", q3: "③ 電話番号の使い方は？",
      o1: ["日本の電話番号", "短期旅行のネット", "複数人・複数端末"], o2: ["eSIM", "SIMカード"], o3: ["音声＋データ", "音声・SMSのみ"],
      h2: "米国版iPhone 14以降はeSIMのみ対応。端末のSIMロック解除が必要です。",
      res: "おすすめ", apply: "申し込む", alt: "ほかの選択肢",
      why: {
        num: "SMS認証や、仲介・管理会社からの電話連絡を受けるなら電話番号付きを。",
        vo: "ネットは別にあり、日本の番号で電話とSMSを受けたいだけなら最安。",
        trip: "旅行や短期の内見でLINE連絡だけならデータ専用で十分。本人確認も不要です。",
        wifi: "家族旅行やスマホ＋PCを同時に使うならポケットWiFiを共有。"
      },
      price: "価格は2026年12月時点のMobal公式サイト（税込）。最新の内容は公式サイトでご確認ください。",
      disc: "※ このボタンはMobalのアフィリエイト（広告）リンクです。リンク経由でお申し込みいただくと周周が紹介報酬を受け取る場合がありますが、お客様の料金は公式サイトと同じです。",
      pr: "PR", ask: "迷ったらLINEで周周に相談"
    }
  }[L];

  var LINE = "https://lin.ee/RscRWCp";

  function track(ev, o) { try { if (typeof gtag === "function") gtag("event", ev, o); } catch (e) {} }
  function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

  var CSS = ".mbp{border:1px solid #e7e5e4;border-radius:18px;background:#fff;padding:18px 18px 14px;margin:18px 0 22px;box-shadow:0 4px 16px rgba(0,0,0,.05);font-size:15px;line-height:1.7}"
    + ".mbp h3{font-size:18px;margin:0 0 2px;color:#1c1917}.mbp .mbp-sub{font-size:13px;color:#78716c;margin:0 0 12px}"
    + ".mbp .mbp-q{margin:12px 0 0}.mbp .mbp-ql{font-weight:700;font-size:14px;margin:0 0 6px;color:#44403c}"
    + ".mbp .mbp-ops{display:flex;flex-wrap:wrap;gap:8px}.mbp .mbp-ops button{flex:1 1 auto;min-width:110px;border:1.5px solid #d6d3d1;background:#fafaf9;color:#44403c;border-radius:12px;padding:10px 12px;font:inherit;font-size:14px;font-weight:600;cursor:pointer;transition:all .15s}"
    + ".mbp .mbp-ops button[aria-pressed=true]{border-color:#e11d48;background:#fff1f2;color:#be123c}"
    + ".mbp .mbp-hint{font-size:12px;color:#a8a29e;margin:5px 0 0}"
    + ".mbp .mbp-res{margin-top:16px;border-radius:14px;background:#f8faf7;border:1.5px solid #bbf7d0;padding:14px 14px 12px}"
    + ".mbp .mbp-rl{font-size:12px;font-weight:700;color:#15803d;letter-spacing:.05em;margin:0 0 4px}.mbp .mbp-why{font-size:13.5px;color:#57534e;margin:0 0 10px}"
    + ".mbp .mbp-card{background:#fff;border:1px solid #e7e5e4;border-radius:12px;padding:12px;margin-top:8px}"
    + ".mbp .mbp-card b{display:block;font-size:15.5px;color:#1c1917}.mbp .mbp-card .d{font-size:13px;color:#57534e;margin:2px 0}.mbp .mbp-card .p{font-size:13px;color:#b45309;margin:2px 0 8px}"
    + ".mbtn{display:inline-flex;align-items:center;gap:8px;justify-content:center;background:#e11d48;color:#fff!important;text-decoration:none!important;font-weight:700;font-size:15px;border-radius:999px;padding:11px 20px;line-height:1.3;box-shadow:0 3px 10px rgba(225,29,72,.22)}"
    + ".mbtn:hover{filter:brightness(.95)}.mbtn .pr{font-size:10.5px;font-weight:700;border:1px solid rgba(255,255,255,.75);border-radius:5px;padding:0 4px;letter-spacing:.04em}"
    + ".mbtn.sub{background:#fff;color:#be123c!important;border:1.5px solid #fda4af;box-shadow:none;font-size:14px;padding:9px 16px}.mbtn.sub .pr{border-color:#fda4af}"
    + ".mbp .mbp-alt{font-size:13px;margin:10px 0 0;color:#57534e}.mbp .mbp-alt a{color:#be123c;font-weight:600}"
    + ".mbp .mbp-foot{font-size:12px;color:#a8a29e;margin:10px 0 0;line-height:1.6}.mbp .mbp-line{display:inline-block;margin-top:8px;font-size:13.5px;font-weight:700;color:#06c755!important}"
    + ".mobal-cta{margin:12px 0 18px}.mobal-cta .mbtns{display:flex;flex-wrap:wrap;gap:10px}.mobal-cta .mbp-foot{font-size:12px;color:#a8a29e;margin:8px 0 0;line-height:1.6}"
    + "@media(max-width:520px){.mbp{padding:15px 13px 12px}.mbp .mbp-ops button{min-width:0;flex:1 1 40%;padding:10px 8px}.mbtn{width:100%}.mobal-cta .mbtns{flex-direction:column}}";

  function injectCSS() {
    if (document.getElementById("mobal-css")) return;
    var s = document.createElement("style"); s.id = "mobal-css"; s.textContent = CSS; document.head.appendChild(s);
  }

  function btn(key, cls, from) {
    return '<a class="mbtn' + (cls ? " " + cls : "") + '" href="' + esc(LINKS[key]) + '" target="_blank" rel="sponsored noopener" data-mk="' + key + '" data-from="' + from + '">'
      + esc(from === "picker" ? T.apply : cls === "sub" ? P[key][0] : T.apply + "：" + P[key][0]) + ' <span class="pr">' + T.pr + "</span></a>";
  }

  /* 選擇結果 → [主推, 備選...] */
  function pick(s) {
    if (s.q1 === 2) return { why: "wifi", keys: ["wifi"] };
    if (s.q1 === 1) return { why: "trip", keys: s.q2 === 0 ? ["trip_esim", "trip_5g"] : ["trip_sim"] };
    if (s.q3 === 1) return { why: "vo", keys: [s.q2 === 0 ? "vo_esim" : "vo_sim"] };
    return { why: "num", keys: s.q2 === 0 ? ["num_esim_cn", "vd_esim"] : ["num_sim_cn", "vd_sim"] };
  }

  function mountPicker(el) {
    if (el.dataset.ok) return; el.dataset.ok = "1";
    var st = { q1: 0, q2: 0, q3: 0 };
    function ops(q, arr) {
      return '<div class="mbp-ops" role="group">' + arr.map(function (t, i) {
        return '<button type="button" data-q="' + q + '" data-i="' + i + '" aria-pressed="' + (st[q] === i) + '">' + esc(t) + "</button>";
      }).join("") + "</div>";
    }
    function render() {
      var r = pick(st);
      var main = r.keys[0], rest = r.keys.slice(1);
      var showAlt = rest.length && (main === "trip_esim");   // 旅遊 eSIM：純網路與吃到飽兩個都是正式選項，並列成卡片
      var cards = '<div class="mbp-card"><b>' + esc(P[main][0]) + '</b><p class="d">' + esc(P[main][1]) + "</p>" + (P[main][2] ? '<p class="p">' + esc(P[main][2]) + "</p>" : "") + btn(main, "", "picker") + "</div>";
      if (showAlt) rest.forEach(function (k) {
        cards += '<div class="mbp-card"><b>' + esc(P[k][0]) + '</b><p class="d">' + esc(P[k][1]) + "</p>" + (P[k][2] ? '<p class="p">' + esc(P[k][2]) + "</p>" : "") + btn(k, "sub", "picker") + "</div>";
      });
      var alt = (!showAlt && rest.length) ? '<p class="mbp-alt">' + T.alt + "：" + rest.map(function (k) {
        return '<a href="' + esc(LINKS[k]) + '" target="_blank" rel="sponsored noopener" data-mk="' + k + '" data-from="picker-alt">' + esc(P[k][0]) + " (" + T.pr + ")</a>";
      }).join("、") + "</p>" : "";
      el.querySelector(".mbp-res").innerHTML = '<p class="mbp-rl">' + T.res + '</p><p class="mbp-why">' + esc(T.why[r.why]) + "</p>" + cards + alt;
      el.querySelector(".q2").style.display = st.q1 === 2 ? "none" : "";
      el.querySelector(".q3").style.display = st.q1 === 0 ? "" : "none";
      [].forEach.call(el.querySelectorAll("button[data-q]"), function (b) { b.setAttribute("aria-pressed", String(st[b.dataset.q] === +b.dataset.i)); });
    }
    el.classList.add("mbp");
    el.innerHTML = "<h3>" + esc(T.title) + '</h3><p class="mbp-sub">' + esc(T.sub) + "</p>"
      + '<div class="mbp-q q1"><p class="mbp-ql">' + T.q1 + "</p>" + ops("q1", T.o1) + "</div>"
      + '<div class="mbp-q q2"><p class="mbp-ql">' + T.q2 + "</p>" + ops("q2", T.o2) + '<p class="mbp-hint">' + esc(T.h2) + "</p></div>"
      + '<div class="mbp-q q3"><p class="mbp-ql">' + T.q3 + "</p>" + ops("q3", T.o3) + "</div>"
      + '<div class="mbp-res" aria-live="polite"></div>'
      + '<p class="mbp-foot">' + esc(T.price) + "<br>" + esc(T.disc) + '<br><a class="mbp-line" href="' + LINE + '" target="_blank" rel="noopener">' + esc(T.ask) + " →</a></p>";
    el.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("button[data-q]");
      if (!b) return;
      st[b.dataset.q] = +b.dataset.i; render();
      track("simpick_answer", { q: b.dataset.q, a: b.textContent, page: location.pathname });
    });
    render();
  }

  function mountCta(el) {
    if (el.dataset.ok) return; el.dataset.ok = "1";
    var keys = (el.getAttribute("data-mobal") || "").split(",").map(function (s) { return s.trim(); }).filter(function (k) { return LINKS[k]; });
    if (!keys.length) return;
    el.innerHTML = '<div class="mbtns">' + keys.map(function (k, i) { return btn(k, i ? "sub" : "", "cta"); }).join("") + '</div><p class="mbp-foot">' + esc(T.disc) + "</p>";
  }

  function init() {
    var a = document.querySelectorAll(".simpick"), b = document.querySelectorAll(".mobal-cta[data-mobal]");
    if (!a.length && !b.length) return;
    injectCSS();
    [].forEach.call(a, mountPicker);
    [].forEach.call(b, mountCta);
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[data-mk]");
    if (a) track("mobal_click", { product: a.dataset.mk, from: a.dataset.from || "", page: location.pathname });
  });
  window.MobalMount = init;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
