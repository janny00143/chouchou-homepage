#!/usr/bin/env python3
"""東京房價地圖頁面產生器 → tokyo-price-map.html（繁中）／tokyo-price-map-ja.html（日文）；簡中由 build-cn 轉。
周周 2026-11-30：「行情分析你做得出這種嗎」＋樂居實價登錄地圖截圖。
・介面文字都在這裡的 T_TW／T_JA（頁內 window.PM_T），程式在 pricemap-ui.js，資料在 pricemap.js／pricemap/<區碼>.json／rail.js。
・要改文案改這支，跑 `python3 mk-pricemap.py`，再照 CLAUDE.md 第 9 節跑六支產生器。不要手改輸出的兩頁。
"""
import json, os, re
ROOT = os.path.dirname(os.path.abspath(__file__))
LANGREDIR = open(os.path.join(ROOT, "tool-loan.html"), encoding="utf-8").read().split("\n")[3]
LANGREDIR_JA = open(os.path.join(ROOT, "tool-loan-ja.html"), encoding="utf-8").read().split("\n")[3]
BASE = "https://chouchouinjapan.com/"

WARD_TW = {"千代田区": "千代田區", "中央区": "中央區", "港区": "港區", "新宿区": "新宿區", "文京区": "文京區", "台東区": "台東區", "墨田区": "墨田區", "江東区": "江東區", "品川区": "品川區", "目黒区": "目黑區", "大田区": "大田區", "世田谷区": "世田谷區", "渋谷区": "澀谷區", "中野区": "中野區", "杉並区": "杉並區", "豊島区": "豐島區", "北区": "北區", "荒川区": "荒川區", "板橋区": "板橋區", "練馬区": "練馬區", "足立区": "足立區", "葛飾区": "葛飾區", "江戸川区": "江戶川區"}

# 函式型的字串用 JS 原樣（不走 json）
T_TW = r'''{
lang:"tw", unit:"萬円/坪", man:"萬", oku:"億", yen:"円", cur:"TWD",
srcShort:"成交價：國土交通省", lvlWard:"現在看的是 23 區均價，放大地圖看各町", upd:"資料更新 ", updWk:"・每週一更新", lvlTown:"現在看的是各町均價，再放大可以看到周周的物件",
cat:{live:"自住",invest:"投資",house:"戶建",land:"土地",mansion:"公寓"}, seeProp:"看物件詳情",
tokyo23:"東京23區", typeName:{ms:"中古公寓",house:"戶建（獨棟）",land:"土地"}, close:"關閉",
bandAll:"全部面積", bands:["40㎡以下","40–60㎡","60–80㎡","80㎡以上"],
ageAll:"全部屋齡", ages:{n10:"屋齡 10 年內",n20:"屋齡 20 年內",sn:"新耐震（1982 年後建）",rn:"已翻新",n3:"屋齡 3 年內（新築）"}, renoTag:"已翻新",
noData:"這個類型在這一帶近 5 年的成交太少，還算不出行情。", loading:"讀取中…", loadFail:"資料讀取失敗，請重新整理再試一次。",
k1:"近 1 年成交均價", k2:"5 年平均", k3:"5 年最高", k4:"5 年最低", yoy:"比前一年", vs5:"比 5 年前",
twdFmt:function(v){return "約 "+v+" 萬台幣/坪";}, twdMonth:function(v){return v+" 台幣";},
n1:function(n){return "近 1 年成交 "+n+" 筆";}, n5:function(n){return "5 年共 "+n+" 筆";}, nProps:function(n){return "周周在附近的物件 "+n+" 件";}, pinN:function(n){return n+" 件物件";}, base:{pale:"簡潔",std:"彩色",photo:"衛星"}, copiedAsk:"問題已經複製好了！LINE 開啟後，貼上傳給周周就可以了。",
nShort:function(n){return n+" 筆";},
trendTitle:"價格走勢（每年的中位數）", noTrend:"成交筆數太少，畫不出走勢。", trendNote:"每一個點是那一年（4 季）成交坪單價的中位數；筆數少的地方起伏會比較大。「5 年最高／最低」已排除最極端的前後 5%（整棟、持分、親友間交易等）。",
trendX:function(l){return l.replace(/Q\d$/,"");},
recentTitle:"近 1 年成交明細", q:function(q){return q.replace("Q"," 年第 ")+" 季";},
area:"專有面積", floorArea:"建物面積", landArea:"土地面積", age:"屋齡", ageFmt:function(a){return a+" 年";}, plan:"格局", total:"總價",
noRecent:"近 1 年這個類型在這裡沒有成交紀錄。", recentNote:"國土交通省公開的成交資料只到「町」，不公開大樓名稱和門牌；同一筆交易的價格與面積以官方公布為準。",
rankTitle:function(w){return w+" 各町行情排行（近 1 年）";},
mapTitle:"位置", gmap:"用 Google 地圖看這一帶的街景 ›",
loanTitle:"房貸試算", loanPrice:"房價", loanDown:"頭期款", loanRate:"利率（年）", loanYears:"年限", yearsU:"年",
loanAmt:"貸款金額", monthly:"每月約", yenPerMonth:"円",
refMs:"這一帶近 1 年均價 × 約 60㎡（18 坪）", refHouse:"這一帶近 1 年均價 × 30 坪",
loanNote:function(r,f){return "房價預設＝"+r+"；利率預設＝Flat35 "+(f?f.year+" 年 "+f.month+" 月最頻利率":"")+"。能不能貸、可貸成數依個案與銀行審查為準。";},
loanMore:"更完整的房貸試算 ›",
propsTitle:"周周在這一帶的物件", propsNote:"上面的行情是這一帶「所有屋齡、屋況」的成交中位數，連屋齡 40、50 年的老公寓也算在裡面；新築、全新翻新、離車站近的房子，價格本來就會比較高。想比條件接近的，可以切換上面的屋齡、新耐震或「已翻新」（新耐震是用建造年 1982 年後粗估，實際要看建築確認日）。成交資料是幾個月前的紀錄，這一年行情還在往上。", noProps:"這一帶目前沒有周周的物件。在 SUUMO、at home 看到喜歡的房子，也可以把網址傳給周周，我幫你看、幫你談。", allProps:"看全部物件 ›",
askTitle:"快速問周周", asks:["這一帶治安好嗎","學區怎麼樣","適合自住還是出租","這一帶的房子好賣嗎","生活機能方便嗎","外國人可以在這裡貸款買房嗎","我的預算在這裡買得到什麼"],
askMsg:function(nm,q){return "周周你好，我在網站的東京房價地圖看到「"+nm+"」，想問："+q;}, askDefault:"想了解這一帶的房子",
agentName:"周周・日本房仲", agentDesc:"株式会社アンドプラス｜在東京工作的台灣人房仲，買房・自住・投資全程中文。看到喜歡的區域，傳給我就好。",
lineBtn:"LINE 問周周", matchBtn:"不知道預算買得到什麼？免費定位分析 ›", allWards:"東京 23 區（全部）",
srcLong:function(D){return "資料來源：國土交通省「不動産情報ライブラリ」不動產成交價資料（最新 "+D.latest+"，"+D.fetched+" 更新）。坪單價＝成交價 ÷ 面積（公寓用專有面積、戶建用建物面積、土地用土地面積），取中位數，不是個別物件的估價；實際行情請以專業評估為準。鐵道路線：Mini Tokyo 3D（MIT License）。";},
wardNames:''' + json.dumps(WARD_TW, ensure_ascii=False) + r'''
}'''

T_JA = r'''{
lang:"ja", unit:"万円/坪", man:"万", oku:"億", yen:"円", cur:null,
srcShort:"成約価格：国土交通省", lvlWard:"23区の平均を表示中。拡大すると町ごとの相場", upd:"データ更新 ", updWk:"・毎週月曜更新", lvlTown:"町ごとの相場を表示中。さらに拡大すると周周の物件",
cat:{live:"居住用",invest:"投資用",house:"戸建",land:"土地",mansion:"マンション"}, seeProp:"物件詳細を見る",
tokyo23:"東京23区", typeName:{ms:"中古マンション",house:"戸建",land:"土地"}, close:"閉じる",
bandAll:"全面積", bands:["40㎡未満","40〜60㎡","60〜80㎡","80㎡以上"],
ageAll:"すべて", ages:{n10:"築10年以内",n20:"築20年以内",sn:"新耐震（1982年以降築）",rn:"リフォーム済",n3:"築3年以内（新築）"}, renoTag:"リフォーム済",
noData:"このエリアのこの種別は直近5年の成約が少なく、相場を算出できません。", loading:"読み込み中…", loadFail:"データを読み込めませんでした。再読み込みしてください。",
k1:"直近1年の成約単価", k2:"5年平均", k3:"5年最高", k4:"5年最低", yoy:"前年比", vs5:"5年前比",
twdFmt:function(v){return "";}, twdMonth:function(v){return "";},
n1:function(n){return "直近1年の成約 "+n+" 件";}, n5:function(n){return "5年間で "+n+" 件";}, nProps:function(n){return "周辺の周周の物件 "+n+" 件";}, pinN:function(n){return "物件 "+n+" 件";}, base:{pale:"淡色",std:"標準",photo:"航空写真"}, copiedAsk:"ご質問をコピーしました。LINEが開きますので、貼り付けて送信してください。",
nShort:function(n){return n+" 件";},
trendTitle:"価格推移（年ごとの中央値）", noTrend:"成約件数が少なく、推移を表示できません。", trendNote:"各点はその年（4四半期）の成約坪単価の中央値です。件数の少ないエリアは振れ幅が大きくなります。「5年最高／最低」は上下5%の極端な取引（一棟・持分・親族間など）を除いています。",
trendX:function(l){return l.replace(/Q\d$/,"");},
recentTitle:"直近1年の成約事例", q:function(q){return q.replace("Q","年第")+"四半期";},
area:"専有面積", floorArea:"延床面積", landArea:"土地面積", age:"築年数", ageFmt:function(a){return "築"+a+"年";}, plan:"間取り", total:"成約価格",
noRecent:"直近1年、この種別の成約事例はありません。", recentNote:"国土交通省の公開データは町単位までで、建物名・番地は公表されていません。",
rankTitle:function(w){return w+"の町別相場ランキング（直近1年）";},
mapTitle:"位置", gmap:"Googleマップでこのエリアを見る ›",
loanTitle:"住宅ローン試算", loanPrice:"物件価格", loanDown:"頭金", loanRate:"金利（年）", loanYears:"返済期間", yearsU:"年",
loanAmt:"借入額", monthly:"毎月の返済額", yenPerMonth:"円",
refMs:"このエリアの直近1年の平均 × 約60㎡（18坪）", refHouse:"このエリアの直近1年の平均 × 30坪",
loanNote:function(r,f){return "物件価格の初期値＝"+r+"、金利の初期値＝フラット35 "+(f?f.year+"年"+f.month+"月の最頻金利":"")+"。融資の可否・融資額は金融機関の審査によります。";},
loanMore:"詳しいローン計算 ›",
propsTitle:"このエリアの周周の物件", propsNote:"上記の相場は、築年数や状態を問わないすべての成約の中央値で、築40〜50年の物件も含まれます。新築・フルリノベーション済み・駅近の物件は、相場より高くなるのが一般的です。条件の近い事例は、上の築年数・新耐震・「リフォーム済」で絞り込めます（新耐震は建築年1982年以降で概算しており、正確には建築確認日でご確認ください）。また、成約データは数か月前のもので、この1年も相場は上昇傾向にあります。", noProps:"このエリアで現在ご紹介中の物件はございません。ポータルサイトで気になる物件があれば、URLをお送りください。", allProps:"物件一覧を見る ›",
askTitle:"周周に質問する", asks:["治安はどうですか","学区はどうですか","自住と賃貸どちら向きですか","売却しやすいエリアですか","生活の利便性は","外国籍でも住宅ローンを組めますか","予算でどんな物件が買えますか"],
askMsg:function(nm,q){return "周周さん、東京価格マップで「"+nm+"」を見ました。質問です："+q;}, askDefault:"このエリアの物件について教えてください",
agentName:"周周（株式会社アンドプラス）", agentDesc:"東京23区を中心に、ご購入・ご売却・投資物件のご相談を承っております（日本語・中国語対応）。",
lineBtn:"LINEで相談する", matchBtn:"ご予算で買える住まいを無料診断 ›", allWards:"東京23区（すべて）",
srcLong:function(D){return "出典：国土交通省「不動産情報ライブラリ」不動産取引価格情報（最新 "+D.latest+"、"+D.fetched+" 更新）。坪単価＝成約価格÷面積（マンションは専有面積、戸建は延床面積、土地は土地面積）の中央値で、個別物件の査定額ではありません。路線データ：Mini Tokyo 3D（MIT License）。";},
wardNames:{}
}'''

L = {
 "tw": dict(file="tokyo-price-map.html", htmllang="zh-Hant-TW", font="Noto+Sans+TC", fontname="Noto Sans TC", T=T_TW, redir=LANGREDIR,
   title="東京房價地圖｜23 區・各町實際成交坪單價與走勢｜周周・日本房仲",
   desc="東京 23 區房價地圖：用國土交通省的實際成交資料，看每一區、每一個町的公寓・戶建・土地坪單價（萬円/坪）、近 1 年漲跌與 5 年走勢，點進去看成交明細、房貸試算，地圖上還有周周在賣的物件。",
   h1="東京房價地圖", lead="23 區・各町的實際成交坪單價，放大地圖一路看到町，點進去看走勢和成交明細。",
   home="← 回首頁", props="物件專區", area="區域行情", tools="工具", line="加 LINE 諮詢",
   ward="選擇區", search="輸入町名或區名（例：自由が丘、中目黒、港區）", types=("中古公寓", "戶建", "土地"), win=("近 1 年", "5 年"), avg="均價",
   hint="點卡片看走勢・成交明細",
   seo="""<h2>怎麼看這張東京房價地圖？</h2>
<p>地圖上每一張卡片是那一區（縮小時）或那一個町（放大後）的<b>實際成交坪單價中位數</b>，單位是「萬円/坪」。數字來自國土交通省公開的不動產成交價資料，不是賣方開價；顏色越深代表越貴，右下角的 +／−% 是跟前一年比的漲跌。</p>
<p>上方可以切換「中古公寓／戶建／土地」與「近 1 年／5 年」。點任何一張卡片，會打開那一區或那一個町的行情頁：1 年均價、5 年平均、最高最低、價格走勢、近 1 年成交明細、房貸試算，還有周周在附近的物件。行情頁也可以切換「屋齡 10 年內」「已翻新」，只看條件接近的成交。</p>
<h2>為什麼新築、翻新的房子會比地圖上的數字高？</h2>
<p>地圖上的數字是那一帶所有屋齡、屋況混在一起的成交中位數，屋齡 40、50 年的老公寓也算在裡面；新築、全新翻新、離車站近的房子，價格本來就會比平均高。另外成交資料是幾個月前的紀錄，近一年 23 區的行情一直在往上，所以拿現在的售價直接跟地圖比，通常會看起來比較高，這是正常的。</p>
<h2>跟台灣實價登錄有什麼不一樣？</h2>
<p>日本官方公開的成交資料只到「町」（例如目黑區下目黑），<b>不公開大樓名稱與門牌</b>，所以沒辦法像台灣一樣查到「某某社區成交多少」。同一個町裡屋齡、樓層、面積差很多，均價只能當作方向；點進町的行情頁，可以切換「屋齡 10 年內」「已翻新」，看條件接近的成交。想知道某一間的價格反映了什麼（屋齡、翻新、樓層、離車站多近），傳給周周，我幫你一項一項看。</p>
<h2>坪單價怎麼算？</h2>
<p>公寓＝成交價 ÷ 專有面積，戶建＝成交價 ÷ 建物面積，土地＝㎡單價 × 3.30579，再取中位數。日本公寓的面積是「專有面積」（不含公設），所以跟台灣的權狀坪數不能直接比。</p>
<p>能不能貸、可貸成數依個案與銀行審查為準；稅務請由稅理士確認。</p>"""),
 "ja": dict(file="tokyo-price-map-ja.html", htmllang="ja", font="Noto+Sans+JP", fontname="Noto Sans JP", T=T_JA, redir=LANGREDIR_JA,
   title="東京価格マップ｜23区・町ごとの成約坪単価と推移｜周周・日本の不動産",
   desc="東京23区の価格マップ。国土交通省の成約価格データをもとに、区・町ごとの中古マンション・戸建・土地の坪単価（万円/坪）、前年比、5年推移を表示。成約事例やローン試算、周周の紹介物件もご覧いただけます。",
   h1="東京価格マップ", lead="23区・町ごとの成約坪単価を地図で。カードを押すと推移と成約事例をご覧いただけます。",
   home="← トップへ", props="物件一覧", area="エリア相場", tools="ツール", line="LINEで相談",
   ward="区を選択", search="町名・区名で検索（例：自由が丘、中目黒、港区）", types=("中古マンション", "戸建", "土地"), win=("直近1年", "5年"), avg="平均",
   hint="カードを押すと推移・成約事例",
   seo="""<h2>東京価格マップの見方</h2>
<p>地図上のカードは、区（縮小時）または町（拡大時）ごとの<b>成約坪単価の中央値</b>（万円/坪）です。国土交通省が公開する不動産取引価格情報に基づく実際の成約価格で、売出価格ではありません。色が濃いほど高く、±%は前年比です。</p>
<p>上部で「中古マンション／戸建／土地」「直近1年／5年」を切り替えられます。カードを押すと、平均・最高・最低、価格推移、直近1年の成約事例、ローン試算、周辺の紹介物件をご覧いただけます。</p>
<h2>ご注意</h2>
<p>公開データは町単位までで、建物名・番地は公表されていません。同じ町でも築年数や階数、面積で価格は大きく異なります。町の詳細ページでは「築10年以内」「リフォーム済」で条件の近い成約事例に絞り込めます。新築・リノベーション済みの物件は相場の中央値より高くなるのが一般的ですので、個別物件の評価はお気軽にご相談ください。融資の可否は金融機関の審査によります。</p>"""),
}

CSS = r"""
:root{--rose:#f43f5e;--rose-d:#e11d48;--green:#06c755;--ink:#292524;--mut:#78716c;--bg:#fafaf9;--line:#e7e5e4;--navy:#1e3a5f}
*{box-sizing:border-box;margin:0;padding:0}html,body{height:100%}
body{font-family:'FONTNAME',system-ui,sans-serif;background:var(--bg);color:var(--ink);line-height:1.6;font-size:15px}
a{color:inherit;text-decoration:none}
header{position:sticky;top:0;z-index:600;background:#fff;border-bottom:1px solid var(--line)}
.hb{display:flex;align-items:center;gap:12px;padding:8px 16px;max-width:1600px;margin:0 auto}
.logo{display:flex;align-items:center;gap:8px;font-weight:800;font-size:17px}.logo img{width:30px;height:auto}
.hn{margin-left:auto;display:flex;align-items:center;gap:16px;font-size:14px}.hn .ln{background:var(--green);color:#fff;border-radius:999px;padding:7px 16px;font-weight:700}
#pmBar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 12px;background:#fff;border-bottom:1px solid var(--line);position:sticky;top:51px;z-index:550}
#pmBar h1{font-size:16px;font-weight:900;margin-right:6px;white-space:nowrap}
#pmBar select,#pmBar input{height:36px;border:1px solid var(--line);border-radius:10px;padding:0 10px;font:inherit;font-size:14px;background:#fff}
#pmBar input{width:min(300px,60vw)}
.seg2{display:inline-flex;background:#f5f5f4;border-radius:10px;padding:3px;gap:2px}
.seg2 button{border:0;background:none;font:inherit;font-size:13.5px;font-weight:700;padding:6px 12px;border-radius:8px;cursor:pointer;color:var(--mut)}
.seg2 button.on{background:var(--navy);color:#fff}
.seg2 .lab{font-size:12.5px;color:var(--mut);padding:0 4px 0 8px;align-self:center}
#pmLvl{position:absolute;top:100%;left:50%;transform:translateX(-50%);margin-top:10px;z-index:600;font-size:12.5px;color:#334155;background:rgba(255,255,255,.92);border-radius:999px;padding:5px 12px;box-shadow:0 1px 4px rgba(15,23,42,.15);white-space:nowrap;pointer-events:none}#pmLvl:empty{display:none}
#pmUpd{margin-left:auto;font-size:12px;color:#166534;background:#f0fdf4;border:1px solid #bbf7d0;border-radius:999px;padding:4px 10px;white-space:nowrap}#pmUpd:before{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;background:#16a34a;margin-right:6px;vertical-align:1px}#pmUpd:empty{display:none}
#pmMap{height:calc(100vh - 108px);min-height:460px;background:#e5e7eb}
#pmBar .pmag{display:none;font-size:13px;font-weight:700;color:var(--navy);margin-left:auto}
@media(max-width:760px){#pmBar .pmag{display:inline;order:1}#pmBar .seg2{order:2}#pmBar{top:49px}#pmBar h1{display:none}#pmLvl{display:none}#pmUpd{order:3;font-size:11px;padding:3px 8px}#pmMap{height:calc(100vh - 200px)}.hn .hs{display:none}}
/* 卡片（區・町） */
.pmci{background:none;border:0}
#pmToast{position:fixed;left:50%;bottom:28px;transform:translate(-50%,20px);opacity:0;pointer-events:none;background:#1f2937;color:#fff;font-size:14px;padding:10px 16px;border-radius:12px;z-index:2000;transition:.25s;max-width:90vw}#pmToast.on{opacity:1;transform:translate(-50%,0)}
.pmtile{filter:grayscale(1) brightness(1.04);opacity:.7}.pmtile-std{opacity:.85}
.pmbase{display:flex;background:#fff;border-radius:10px;box-shadow:0 2px 8px rgba(15,23,42,.2);padding:3px;gap:2px}.pmbase button{border:0;background:none;font:inherit;font-size:12.5px;font-weight:700;color:#64748b;padding:5px 10px;border-radius:8px;cursor:pointer}.pmbase button.on{background:var(--navy);color:#fff}
.pmc{position:absolute;transform:translate(-50%,-100%);margin-top:-8px;background:#fff;border-radius:9px;padding:5px 10px 6px;box-shadow:0 2px 8px rgba(15,23,42,.18);white-space:nowrap;cursor:pointer;border-top:3px solid var(--c);font-size:12px;line-height:1.35;text-align:left}
.pmc:after{content:"";position:absolute;left:50%;bottom:-6px;transform:translateX(-50%);border:6px solid transparent;border-bottom:0;border-top-color:#fff}
.pmc b{display:block;font-size:13.5px;color:var(--navy)}.pmc span{font-weight:800;font-size:13px}.pmc small{font-weight:500;color:var(--mut);margin-left:2px}
.pmc i{font-style:normal;font-size:11px;font-weight:700;margin-left:5px}.up{color:#dc2626}.dn{color:#2563eb}
.pmc.sm{padding:3px 7px 4px;font-size:11.5px;border-top-width:2px}.pmc.sm b{display:inline;font-size:12px;margin-right:4px}.pmc.sm span{font-size:12px}.pmc.sm small,.pmc.sm i{display:none}
#pmMap{isolation:isolate}
.pmc:hover,.pmc.on{box-shadow:0 0 0 2px var(--c),0 6px 16px rgba(15,23,42,.25);z-index:5}
/* 周周的物件 */
.pmbi{background:none;border:0}
.pmb{position:absolute;transform:translate(-50%,-100%);margin-top:-4px;display:flex;align-items:center;gap:0;cursor:pointer;background:#fff;border-radius:999px;box-shadow:0 2px 7px rgba(15,23,42,.28);padding:2px 9px 2px 2px;white-space:nowrap}
.pmb .bi{display:flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:var(--rose-d);color:#fff;font-size:13px;font-weight:800;margin-right:5px}
.pmb em{font-style:normal;color:var(--rose-d);font-size:12px;font-weight:800}
.pmb.multi .bi{background:var(--navy)}.pmb.multi:not(:has(em)){padding:2px}.pmb.multi:not(:has(em)) .bi{margin:0;width:26px;height:26px}.pmb.multi em{color:var(--navy)}
.pmlist{max-height:300px;overflow:auto;padding:6px}.pmlist .pr{display:flex;gap:9px;align-items:center;padding:6px;border-radius:9px;color:inherit;text-decoration:none}.pmlist .pr:hover{background:#f8fafc}
.pmlist img,.pmlist .ph{width:64px;height:48px;object-fit:cover;border-radius:7px;flex:none;background:#e2e8f0}.pmlist b{display:block;font-size:13px;line-height:1.35}.pmlist em{font-style:normal;color:var(--rose-d);font-weight:800;font-size:13px}
.pmpop .leaflet-popup-content{margin:0;width:260px!important}.pmpop .leaflet-popup-content-wrapper{border-radius:14px;overflow:hidden;padding:0}
.pmpc img{width:100%;height:130px;object-fit:cover;display:block}.pmpc .pd{padding:10px 12px 12px;font-size:13px}
.pmpc .ty{display:inline-block;background:#f1f5f9;border-radius:5px;padding:0 7px;font-size:11.5px;margin-right:6px}.pmpc b{font-size:14.5px}
.pmpc .pl{color:var(--mut);margin:3px 0}.pmpc .pp{color:var(--rose-d);font-weight:800;font-size:16px}.pmpc .pa{color:var(--mut);font-size:12px}
.pmpc .go{display:block;text-align:center;background:var(--navy);color:#fff!important;border-radius:9px;padding:8px;margin-top:8px;font-weight:700}
.pmst{background:rgba(255,255,255,.9);border:0;box-shadow:none;font-size:11px;padding:0 4px;color:#334155}.pmst:before{display:none}
/* 詳細頁 */
#pmDet{position:fixed;top:0;right:0;bottom:0;width:min(980px,100%);background:#fff;z-index:700;overflow-y:auto;box-shadow:-10px 0 30px rgba(0,0,0,.15);transform:translateX(105%);transition:transform .25s}
#pmDet.on{transform:none}
.dload{padding:60px;text-align:center;color:var(--mut)}
.dh{position:sticky;top:0;background:#fff;border-bottom:1px solid var(--line);padding:12px 56px 10px 20px;z-index:3}
.dh .bc{font-size:12.5px;color:var(--mut)}.dh .bc a{color:var(--navy);text-decoration:underline}
.dh h2{font-size:22px;color:var(--navy)}.dh h2 small{font-size:13px;color:var(--mut);font-weight:500;margin-left:6px}
.dh .x{position:absolute;right:14px;top:14px;width:36px;height:36px;border-radius:50%;border:1px solid var(--line);background:#fff;font-size:20px;cursor:pointer}
.dbody{display:grid;grid-template-columns:1fr 270px;gap:22px;padding:16px 20px 40px}
@media(max-width:820px){.dbody{grid-template-columns:1fr}}
.dmain section{margin-top:24px}.dmain h3{font-size:17px;margin-bottom:10px;padding-left:9px;border-left:4px solid var(--rose)}
.seg,.bands{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}
.seg button,.bands button{border:1px solid var(--line);background:#fff;border-radius:9px;padding:7px 12px;font:inherit;font-size:13.5px;font-weight:700;cursor:pointer}
.seg button.on,.bands button.on{background:var(--navy);border-color:var(--navy);color:#fff}.seg button:disabled,.bands button:disabled{opacity:.35;cursor:default}
.bands.ages button.on{background:#0f766e;border-color:#0f766e}.tx .rn{display:inline-block;font-size:10.5px;font-weight:700;color:#0f766e;background:#ccfbf1;border-radius:5px;padding:0 5px;margin-left:3px;vertical-align:1px}.note.pn{margin:-2px 0 10px}
.kpi{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
@media(max-width:560px){.kpi{grid-template-columns:1fr 1fr}}
.kpi>div{background:#f8fafc;border-radius:12px;padding:10px 12px}
.kpi h4{font-size:12.5px;color:var(--mut);font-weight:700;display:inline-block;background:linear-gradient(transparent 60%,#fde68a 60%)}
.kpi p{font-size:13px;color:var(--mut)}.kpi p b{font-size:24px;color:var(--ink)}
.kpi i{font-style:normal;font-size:12.5px;font-weight:700}.kpi .twd{font-size:12px;color:var(--mut)}
.cnts{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.cnts span{background:#fef3c7;border-radius:999px;padding:3px 12px;font-size:13px}
.pmtr{width:100%;height:auto;background:#f8fafc;border-radius:12px}.pmtr polyline{fill:none;stroke:var(--rose-d);stroke-width:3}.pmtr circle{fill:#fff;stroke:var(--rose-d);stroke-width:2.5}
.pmtr .tv{font-size:12px;font-weight:700;fill:#334155}.pmtr .tl{font-size:11.5px;fill:#78716c}
.note,.mut{font-size:12.5px;color:var(--mut);margin-top:6px}
.txs{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px}
.tx{border:1px solid var(--line);border-radius:12px;overflow:hidden}
.tx .th{display:flex;justify-content:space-between;align-items:center;padding:8px 10px;font-size:13.5px}
.tx .th em{font-style:normal;background:#fde047;font-weight:800;padding:2px 8px;border-radius:6px}.tx .th small{font-size:11px;margin-left:2px}
.tx .tg{display:grid;grid-template-columns:repeat(auto-fit,minmax(70px,1fr));background:#f8fafc;border-top:1px solid var(--line)}
.tx .tg div{padding:6px 10px;font-size:13px}.tx .tg small{display:block;color:var(--mut);font-size:11.5px}.tx .tg b{color:var(--rose-d);white-space:nowrap}
.rk a{display:grid;grid-template-columns:28px 1fr auto 70px 54px;gap:8px;align-items:center;padding:8px 6px;border-bottom:1px solid var(--line);font-size:14px}
.rk a:hover{background:#f8fafc}.rk .no{color:var(--mut);font-weight:700}.rk .nm{font-weight:700;color:var(--navy)}.rk .v{font-weight:800}.rk small{font-weight:500;color:var(--mut);font-size:11px}.rk .n{color:var(--mut);font-size:12px;text-align:right}
#pmMini{height:220px;border-radius:12px;overflow:hidden}
.gmap{display:inline-block;margin-top:8px;font-size:13.5px;color:var(--navy);font-weight:700}
.loan{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}@media(max-width:560px){.loan{grid-template-columns:1fr 1fr}}
.loan label{font-size:12.5px;color:var(--mut);display:flex;flex-direction:column;gap:3px;position:relative}
.loan input{height:38px;border:1px solid var(--line);border-radius:9px;padding:0 34px 0 10px;font:inherit;font-size:15px;width:100%}
.loan span{position:absolute;right:9px;bottom:9px;font-size:12px}
.lres{margin-top:10px;background:#f0f9ff;border-radius:12px;padding:12px 14px;font-size:14px}.lres b{font-size:16px}.lres .big{font-size:22px;color:var(--navy)}
.nps{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px}
.np{border:1px solid var(--line);border-radius:12px;overflow:hidden;font-size:13px}.np img,.np .noimg{width:100%;height:110px;object-fit:cover;display:block;background:#f1f5f9}
.np b{display:block;padding:6px 8px 0;line-height:1.35}.np em{display:block;font-style:normal;color:var(--rose-d);font-weight:800;padding:2px 8px 8px}
.more{display:inline-block;margin-top:8px;font-weight:700;color:var(--navy)}
.ask{display:flex;flex-wrap:wrap;gap:8px}.ask a{background:#e0f2fe;color:#075985;border-radius:10px;padding:7px 12px;font-size:13.5px;font-weight:600}.ask a:hover{background:#bae6fd}
.src{font-size:11.5px;color:var(--mut);margin-top:26px;line-height:1.7}
.dside .card{position:sticky;top:90px;border:1px solid var(--line);border-radius:16px;padding:16px;text-align:center;box-shadow:0 6px 18px rgba(0,0,0,.06)}
.dside img{width:64px;height:auto;margin:0 auto 6px}.dside b{display:block;font-size:16px}.dside p{font-size:12.5px;color:var(--mut);margin:6px 0 10px;text-align:left}
.dside .ln{display:block;background:var(--green);color:#fff;border-radius:999px;padding:10px;font-weight:800}
.dside .sub{display:block;margin-top:8px;font-size:12.5px;color:var(--navy);font-weight:700}
@media(max-width:820px){.dside .card{position:static;display:grid;grid-template-columns:56px 1fr;gap:4px 10px;text-align:left;align-items:center}.dside img{width:52px;margin:0;grid-row:span 2}.dside p{display:none}.dside .ln,.dside .sub{grid-column:1/-1}}
body.pm-det{overflow:hidden}
.seo{max-width:900px;margin:0 auto;padding:30px 16px 90px;font-size:15px}.seo h2{font-size:19px;margin:18px 0 8px}.seo p{margin-bottom:10px;color:#44403c}
.leaflet-container{font-family:inherit}
"""

def page(k):
    c = L[k]
    css = CSS.replace("FONTNAME", c["fontname"])
    canon = BASE + c["file"]
    hre = f'''<link rel="alternate" hreflang="zh-Hant" href="{BASE}tokyo-price-map.html">
<link rel="alternate" hreflang="zh-Hans" href="{BASE}tokyo-price-map-cn.html">
<link rel="alternate" hreflang="ja" href="{BASE}tokyo-price-map-ja.html">
<link rel="alternate" hreflang="x-default" href="{BASE}tokyo-price-map.html">'''
    suf = "-ja" if k == "ja" else ""
    pj = '<script src="properties-ja.js"></script>\n' if k == "ja" else ""
    ty = "".join(f'<button type="button" data-t="{t}"{" class=\"on\"" if t=="ms" else ""}>{n}</button>' for t, n in zip(["ms", "house", "land"], c["types"]))
    return f'''<!-- 由 mk-pricemap.py 產生，勿手改（周周 2026-11-30：東京房價地圖） -->
<html lang="{c["htmllang"]}">
<meta charset="utf-8">
{c["redir"]}
<script async src="https://www.googletagmanager.com/gtag/js?id=G-XN785WJLZ3"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){{dataLayer.push(arguments);}}gtag("js",new Date());gtag("config","G-XN785WJLZ3");</script>
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#1e3a5f">
<title>{c["title"]}</title>
<meta name="description" content="{c["desc"]}">
<meta name="robots" content="index,follow">
<link rel="canonical" href="{canon}">
{hre}
<meta property="og:type" content="website">
<meta property="og:site_name" content="周周・日本房仲">
<meta property="og:title" content="{c["title"]}">
<meta property="og:description" content="{c["desc"]}">
<meta property="og:url" content="{canon}">
<meta property="og:image" content="{BASE}og-image.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family={c["font"]}:wght@400;500;700;800;900&display=swap" rel="stylesheet">
<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css">
<style>{css}</style>
<body>
<header><div class="hb"><a class="logo" href="{"ja" if k=="ja" else "index"}.html"><img src="logo-mark.webp" alt="" width="420" height="501"><span>{"周周・日本の不動産" if k=="ja" else "周周・日本房仲"}</span></a>
<nav class="hn"><a class="hs" href="{"ja" if k=="ja" else "index"}.html">{c["home"]}</a><a href="properties{suf}.html">{c["props"]}</a><a class="hs" href="tokyo-area-guide{suf}.html">{c["area"]}</a><a class="hs" href="tools{suf}.html">{c["tools"]}</a><a class="ln" href="https://lin.ee/RscRWCp" target="_blank" rel="noopener">{c["line"]}</a></nav></div></header>
<div id="pmBar"><h1>{c["h1"]}</h1>
<select id="pmWard" aria-label="{c["ward"]}"></select>
<input id="pmQ" list="pmQl" type="search" placeholder="{c["search"]}" aria-label="{c["search"]}"><datalist id="pmQl"></datalist>
<div class="seg2">{ty}</div>
<div class="seg2"><span class="lab">{c["avg"]}</span><button type="button" data-win="y1" class="on">{c["win"][0]}</button><button type="button" data-win="y5">{c["win"][1]}</button></div>
<span id="pmUpd"></span><span id="pmLvl"></span><a class="pmag" href="tokyo-area-guide{suf}.html">{c["area"]} ›</a></div>
<div id="pmMap" role="region" aria-label="{c["h1"]}"><noscript><p style="padding:20px">{c["lead"]}</p></noscript></div>
<div id="pmDet" aria-live="polite"></div>
<article class="seo"><p><b>{c["lead"]}</b></p>{c["seo"]}</article>
<script>window.PM_T={c["T"]};</script>
<script src="pricemap.js"></script>
<script src="rail.js"></script>
<script src="area-viz.js"></script>
<script src="properties.js"></script>
{pj}<script src="flat35-rate.js"></script>
<script src="pricemap-ui.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js" onload="document.dispatchEvent(new Event('pm-leaflet'))"></script>
<script src="imgguard.js" defer></script>
</body>
</html>
'''

for k in ("tw", "ja"):
    open(os.path.join(ROOT, L[k]["file"]), "w", encoding="utf-8").write(page(k))
    print("寫出", L[k]["file"])
