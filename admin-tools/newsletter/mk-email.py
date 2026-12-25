"""周周房市新報 寄信版（Brevo 用）— 周周 2026-11-22 定版：
① 本月主打 1 間 ② 精選 3 間 ③ 實用小知識 ④ 行情數字 ⑤ 周周一句話＋LINE ⑥ 翻頁看雜誌。
信件只能用 table＋inline style（Gmail／LINE 不跑 JS、不吃外部字型），圖一律用正式站絕對網址。
用法：python3 mk-email.py        → out/周周房市新報-YYYY-MM-email.html（貼進 Brevo）
      python3 mk-email.py hand   → out/周周房市新報-YYYY-MM-手貼版.html（周周自己用 Gmail 寄給客戶：瀏覽器打開→按「複製信件」→貼進 Gmail）
                                   ＋ out/周周房市新報-YYYY-MM-LINE.txt（直接貼到 LINE 的文字版）
                                   周周 2026-12-03：「同時可以新增我手貼給客戶的版本嗎」。沒有 Brevo 的名字／取消訂閱標籤，連結 utm 另外標記。
      python3 mk-email.py art    → mail-art/email.html（Artifact 試看，圖改相對路徑）"""
import os, sys, shutil, json
MODE = sys.argv[1] if len(sys.argv) > 1 else "mail"
SP = os.environ.get("NL_OUT", os.path.join(os.path.dirname(os.path.abspath(__file__)), "out"))  # 預覽與寄信檔的輸出夾（不進網站）
REPO = "/home/user/chouchou-homepage/"
SITE = "https://chouchouinjapan.com/"
ISSUE = "2026-12"
MONTH = "12"                     # 刊頭「2026 年 12 月號」
ASOF = "2026/12/25"              # 頁尾「價格為○○時點」
# ⭐ 寄信當天才填：臺灣銀行即期賣出（日圓→台幣）。沒填會顯示「寄信前填」，不要用其他來源的匯率頂替。
FX = os.environ.get("NL_FX", "")           # 例：0.2085
FXDATE = os.environ.get("NL_FXDATE", "")   # 例：12/05
# Flat35：讀網站的 flat35-rate.js（每月 1 號排程會更新成當月最頻利率）
import re as _re
_f = open("/home/user/chouchou-homepage/flat35-rate.js", encoding="utf-8").read()
_m = _re.search(r"rate:\s*([\d.]+),\s*year:\s*(\d+),\s*month:\s*(\d+)", _f)
F35, F35Y, F35M = _m.group(1), _m.group(2), _m.group(3)
LINE = "https://lin.ee/RscRWCp"
# 漲跌趨勢（周周 2026-12-04：「電子報也可以寫出上下降趨勢」）：直接讀網站的 pricemap.js（國交省成交價，每週一更新）
# s[類型] = [近1年每坪均價, 筆數, 漲跌%(近4季 vs 前4季), 5年均價, 筆數, 5年漲跌%]
import subprocess as _sp
_PM = json.loads(_sp.run(["node", "-e", "const w={};new Function('window',require('fs').readFileSync(process.argv[1],'utf8'))(w);"
      "process.stdout.write(JSON.stringify(w.PRICEMAP))", REPO + "pricemap.js"], capture_output=True, text=True, check=True).stdout)
_TC = {"区": "區", "渋谷": "澀谷", "豊島": "豐島", "江戸川": "江戶川", "目黒": "目黑"}

# 物件頁網址：2026-12-18 起新物件放 p/<id>.html（規則在 properties.js 的 PROP_ROOT_IDS／propPage）
import os as _os, re as _re
def _root_ids():
    try:
        s = open(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)), "..", "..", "properties.js"), encoding="utf-8").read()
        m = _re.search(r'PROP_ROOT_IDS = "([^"]*)"', s)
        return set(m.group(1).split()) if m else None
    except Exception:
        return None
_ROOT_IDS = _root_ids()
def ppage(pid, suf=""):
    return (f"prop-{pid}" if _ROOT_IDS is None or pid in _ROOT_IDS else f"p/{pid}") + suf + ".html"

def tcw(n):
    for a, b in _TC.items(): n = n.replace(a, b)
    return n
def trend(t, minn=100):
    r = [(tcw(w["name"]), w["s"][t][0], w["s"][t][2], w["s"][t][1]) for w in _PM["wards"] if w["s"].get(t) and w["s"][t][2] is not None and w["s"][t][1] >= minn]
    return sorted(r, key=lambda x: -x[2])
MS = trend("ms"); HS = trend("house")
MS_UP = sum(1 for x in MS if x[2] > 0)
HS_DOWN = [x for x in HS if x[2] < 0]
USED = []

def utm(path, content):
    if MODE == "line":   # LINE 版網址要短，客人看到一長串會怕
        return f"{SITE}{path}?utm_source=line&utm_campaign=nl{ISSUE[-2:]}"
    med = {"hand": "email_manual"}.get(MODE, "email")
    return f"{SITE}{path}?utm_source=newsletter&utm_medium={med}&utm_campaign={ISSUE}&utm_content={content}"
def img(pid, n):
    return asset(f"prop/prop-{pid}-{n}.webp")
def asset(f):
    USED.append(f)
    return f if MODE == "art" else SITE + f
def man(v):
    if v >= 10000:
        y, r = divmod(v, 10000)
        return f"{y}億{r:,}萬円" if r else f"{y}億円"
    return f"{v:,}萬円"

INK = "#3a2f27"; BROWN = "#4a3b30"; GOLD = "#9a7b4c"; RED = "#a3262f"; MUT = "#6f6256"; RULE = "#ddd2c2"; PAPER = "#fbf8f2"; DESK = "#efe9df"
SERIF = "'Noto Serif TC','Songti TC','PMingLiU',serif"
SANS = "'Noto Sans TC','PingFang TC','Microsoft JhengHei',Arial,sans-serif"

HERO = dict(id="hatanodai3", n=1, kicker="年末限定｜新築一戶建 剛降價，周周再降 500 萬", name="品川區・旗の台 3 丁目",
    one="旗の台站徒步 4 分、荏原町站 2 分，3 層樓、LDK 約 28.7 帖。已經完工、可即時交屋。年末大放送找周周才有的限時價格。",
    price=17480, orig=17980, deal="売主（自社物件）")
PICKS = [
    dict(id="yutaka4-p3", n=1, badge=("年末限定 直降 2,000 萬", "#a3262f"), area="品川區・豐町（下神明站 6 分）", d="新築一戶建・LDK 約 24 帖・已完工｜年末限定直降 2,000 萬（原價 1億8,980萬）", price=16980, deal="売主（自社物件）"),
    # 12/4 周周：三軒茶屋 505 已下架 → 換南阿佐谷 402（12/3 降 300 萬、12/13 再降 500 萬）；オーベル渋谷 12/3 降到 6,998 萬
    dict(id="vintage-minamiasagaya402", n=1, badge=("站 3 分・剛降價", "#4d7a5a"), area="杉並區・南阿佐谷站 3 分", d="2LDK 53.46㎡・LDK 約 14 帖・10 月全新翻新・可即時交屋", price=7199, orig=7999, deal="仲介"),
    dict(id="ober-shibuya107", n=1, badge=("角間・剛降價", "#2f5d7c"), area="目黑區・神泉站 7 分／澀谷站 13 分", d="2012 年築角間 1LDK 39.10㎡・10 月全新翻新", price=6998, orig=7298, deal="仲介"),
]

def btn(href, label, bg=BROWN, fg="#ffffff"):
    return (f'<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="{bg}" style="border-radius:999px;">'
            f'<a href="{href}" target="_blank" style="display:inline-block;padding:11px 22px;font-family:{SANS};font-size:15px;font-weight:700;color:{fg};text-decoration:none;border-radius:999px;">{label}</a></td></tr></table>')

def badge(t, c):
    return f'<span style="display:inline-block;background:{c};color:#ffffff;font-family:{SANS};font-size:11.5px;font-weight:700;padding:3px 9px;border-radius:3px;">{t}</span>'

# 年底月曆：12/26〜1/5。type：w=週末 h=法務局・區公所休（銀行有開） x=全部休 l=年內最後營業日 o=開工
CAL = [("26","六","w"),("27","日","w"),("28","一","l"),("29","二","h"),("30","三","h"),("31","四","x"),("1","五","x"),("2","六","x"),("3","日","x"),("4","一","o"),("5","二","")]
CALC = {"w":("#ebe5da",MUT,""),"h":("#f3d9a8","#7a5a1c","區休"),"x":("#e8b4ae","#8a1f1f","全休"),"l":("#4a3b30","#ffffff","最後"),"o":("#cfe3d2","#2f5a3a","開工"),"":("#ffffff",INK,"")}
def calendar():
    cells = ""
    for d, wd, t in CAL:
        bg, fg, tag = CALC[t]
        cells += (f'<td align="center" bgcolor="{bg}" style="background:{bg};border:2px solid {PAPER};padding:6px 0;font-family:{SANS};color:{fg};">'
                  f'<div style="font-size:12px;font-weight:700;line-height:1.2;">{d}</div><div style="font-size:10.5px;line-height:1.3;">{wd}</div>'
                  f'<div style="font-size:9.5px;font-weight:700;line-height:1.3;height:13px;">{tag}</div></td>')
    leg = "".join(f'<span style="display:inline-block;margin-right:10px;"><span style="display:inline-block;width:10px;height:10px;background:{CALC[k][0]};vertical-align:-1px;"></span> {t}</span>'
                  for k, t in [("l", "年內最後能交屋"), ("h", "法務局・區公所休（銀行有開）"), ("x", "銀行也休"), ("o", "1/4 開工")])
    return (f'<tr><td style="padding:4px 28px 4px;"><div style="font-family:{SANS};font-size:12px;font-weight:700;color:{BROWN};padding:0 0 4px 2px;">12 月 26 日 → 1 月 5 日</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="table-layout:fixed;"><tr>{cells}</tr></table>'
            f'<div style="font-family:{SANS};font-size:11px;color:{MUT};padding-top:6px;line-height:1.8;">{leg}</div></td></tr>')

NEWS = [
    ("登記", "#2f5d7c", "買房登記要申報國籍", "2026 年 10 月起，辦所有權登記時要申報國籍等資料（日本人也一樣），外國人的姓名也要附羅馬字。文件我會先幫你準備好。", "contract", "簽約要帶什麼 →"),
    ("土地", "#4d7a5a", "外國人買土地會不會被限制？", "政府今年在研議外國人取得土地的新規則，重點放在安全保障相關的土地；依報導，一般住宅公寓目前沒有新的取得限制。有正式決定我會第一時間告訴你。", "", ""),
    ("簽證", "#9a7b4c", "經營管理簽證門檻提高", "2025 年 10 月 16 日起，新申請要資本金 3,000 萬日圓以上、常勤員工 1 人以上等條件，已持有的人有到 2028 年 10 月的過渡期。買房本身通常不等於取得簽證，要另外規劃。", "visa", "簽證怎麼規劃 →"),
    ("利率", "#a3262f", "日銀 12 月再升息，政策金利到 1.5%", "日銀 12 月 18 日決定再升息 0.25%，政策金利從 1.25% 調到 1.5% 左右（12 月 21 日起適用），之後大型銀行的變動利率可能跟著調高。打算貸款買房的話，我可以幫你先算「利率再升一點」的月付。", "", ""),
]
def news_card(tag, c, title, text, link, label):
    a = f' <a href="{LINKS[link]}" target="_blank" style="color:{c};font-weight:700;">{label}</a>' if link else ""
    return (f'<tr><td style="padding:0 28px 10px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f5efe5" style="background:#f5efe5;border-left:5px solid {c};"><tr>'
            f'<td style="padding:13px 16px 14px;font-family:{SANS};">'
            f'<span style="display:inline-block;background:{c};color:#ffffff;font-size:11px;font-weight:700;padding:2px 8px;border-radius:3px;">{tag}</span>'
            f'<div style="font-family:{SERIF};font-size:16.5px;font-weight:700;color:{INK};padding-top:6px;line-height:1.45;">{title}</div>'
            f'<div style="font-size:14px;line-height:1.8;color:{INK};padding-top:4px;">{text}{a}</div></td></tr></table></td></tr>')

def section_title(en, zh):
    return (f'<tr><td style="padding:26px 28px 10px;"><div style="font-family:Georgia,serif;font-size:11px;letter-spacing:3px;color:{GOLD};">{en}</div>'
            f'<div style="font-family:{SERIF};font-size:20px;font-weight:700;color:{BROWN};padding-top:2px;">{zh}</div></td></tr>')

def trend_block():
    def row(x, c):
        return (f'<tr><td style="padding:5px 0;border-bottom:1px solid {RULE};font-family:{SANS};font-size:14px;color:{INK};">{x[0]}</td>'
                f'<td align="right" width="64" style="padding:5px 0;border-bottom:1px solid {RULE};font-family:{SERIF};font-size:16px;font-weight:700;color:{c};">{x[2]:+.1f}%</td></tr>')
    col = lambda title, rows, c: (f'<td width="46%" valign="top" style="font-family:{SANS};"><div style="font-size:12px;font-weight:700;color:{c};padding-bottom:4px;">{title}</div>'
                                  f'<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">{"".join(row(x, c) for x in rows)}</table></td>')
    up_txt = "23 區全部往上" if MS_UP == len(MS) else f"23 區裡有 {MS_UP} 區往上"
    core = ("千代田", "中央", "港", "澀谷")
    top_txt = ("漲最多的反而不是港區、澀谷這些都心區，是價格比較親民的區。" if not any(x[0].startswith(core) for x in MS[:3]) else "")
    down = HS_DOWN[0] if HS_DOWN else None
    house_line = (f"一戶建這邊，{down[0]}是 23 區裡少數比去年低的（{down[2]:+.1f}%），其他區也是往上。" if down
                  else "一戶建這邊，23 區也都是往上。")
    return f'''<tr><td style="padding:18px 28px 4px;font-family:{SANS};font-size:14px;line-height:1.8;color:{INK};"><b style="font-family:{SERIF};font-size:16px;color:{BROWN};">這一年，哪一區漲最多？</b><br>
中古公寓的成交價，這一年{up_txt}。{top_txt}</td></tr>
<tr><td style="padding:4px 28px 4px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
{col("漲最多", MS[:3], RED)}<td width="28" style="font-size:0;">&nbsp;</td>{col("漲最少", MS[-3:][::-1], "#2f5d7c")}
</tr></table></td></tr>
<tr><td style="padding:6px 28px 2px;font-family:{SANS};font-size:14px;line-height:1.8;color:{INK};">{house_line}</td></tr>
<tr><td style="padding:0 28px 4px;font-family:{SANS};font-size:11px;line-height:1.7;color:{MUT};">中古公寓每坪成交均價，最近 4 季（{_PM["latest"]} 為止）跟前 4 季比；只算成交 100 筆以上的區。資料：國土交通省 不動產情報庫（不動産情報ライブラリ）。均價會受當期成交的物件組成影響，不代表個別物件的漲跌。</td></tr>'''

def pick(p):
    href = utm(ppage(p["id"]), p["id"])
    return f'''<tr><td style="padding:0 28px 14px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-bottom:1px solid {RULE};"><tr>
<td width="42%" valign="top" style="padding:0 0 14px;"><a href="{href}" target="_blank"><img src="{img(p['id'], p['n'])}" width="220" alt="{p['area']}" style="display:block;width:100%;max-width:220px;height:auto;border:0;"></a></td>
<td valign="top" style="padding:0 0 14px 14px;font-family:{SANS};">
{badge(*p['badge']) if p.get('badge') else ''}<div style="font-family:{SERIF};font-size:16px;font-weight:700;color:{INK};line-height:1.4;padding-top:5px;">{p['area']}</div>
<div style="font-size:13px;color:{MUT};line-height:1.6;padding-top:3px;">{p['d']}</div>
<div style="font-family:{SERIF};font-size:19px;font-weight:700;color:{RED};padding-top:5px;">{('<span style="font-family:' + SANS + ';font-size:12px;font-weight:400;color:' + MUT + ';text-decoration:line-through;">' + man(p['orig']) + '</span> ') if p.get('orig') else ''}{man(p['price'])}<span style="font-family:{SANS};font-size:11px;font-weight:400;color:{MUT};">（含稅）</span></div>
<div style="font-size:11px;color:{MUT};padding-top:1px;">取引態様：{p['deal']}</div>
<div style="padding-top:6px;"><a href="{href}" target="_blank" style="font-size:13px;font-weight:700;color:{BROWN};">看照片與格局 →</a></div>
</td></tr></table></td></tr>'''

hero_href = utm(ppage(HERO["id"]), HERO["id"])
mag_href = utm(f"magazine-{ISSUE}.html", "magazine")
tax_href = utm("japan-property-buying-guide.html", "tip-yearend")
map_href = utm("tokyo-price-map.html", "pricemap")
tax1_href = utm("first-year-home-tax-return-furusato-japan.html", "tip-tax")  # 周周 2026-12-07：a78 當 12 月小知識
contract_href = utm("japan-property-contract-documents.html", "news-registry")
visa_href = utm("japan-business-manager-visa.html", "news-visa")
rent_href = utm("properties.html", "rent").replace("?utm", "?cat=rent&utm")
LINKS = {"contract": contract_href, "visa": visa_href}
all_href = utm("properties.html", "all")

BODY = f'''<div style="display:none;max-height:0;overflow:hidden;font-size:1px;line-height:1px;color:{DESK};">年末大放送：旗の台、豐町兩間新築一戶建限時直降，到 12/31。另有三軒茶屋、神泉全新翻新公寓。</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="{DESK}" style="background:{DESK};"><tr><td align="center" style="padding:20px 10px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" bgcolor="{PAPER}" style="width:100%;max-width:600px;background:{PAPER};border:1px solid {RULE};">

<tr><td align="center" style="padding:26px 28px 12px;">
<div style="font-family:Georgia,serif;font-size:10px;letter-spacing:4px;color:{GOLD};">THE TOKYO PROPERTY TIMES</div>
<div style="font-family:{SERIF};font-size:32px;font-weight:900;letter-spacing:6px;color:{BROWN};padding-top:4px;">周周房市新報</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1.5px solid {BROWN};border-bottom:1px solid {BROWN};margin-top:10px;"><tr>
<td style="font-family:{SANS};font-size:12px;color:{MUT};padding:5px 0;">2026 年 {MONTH} 月號</td>
<td align="right" style="font-family:{SANS};font-size:12px;color:{MUT};padding:5px 0;">會員限定</td></tr></table>
</td></tr>

<tr><td style="padding:2px 28px 12px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="{RED}" style="background:{RED};"><tr>
<td align="center" style="padding:9px 10px;font-family:{SANS};font-size:15px;font-weight:700;letter-spacing:2px;color:#ffffff;">年末大放送　限時到 12/31</td></tr></table></td></tr>

<tr><td style="padding:6px 28px 14px;font-family:{SANS};font-size:15px;line-height:1.8;color:{INK};">
{{{{ contact.FIRSTNAME | default : '' }}}} 你好，我是周周。<br>12 月是我們的「年末大放送」：兩間已經蓋好的新築一戶建，找我才有的限時價格，只到 12/31。
</td></tr>

<tr><td style="padding:0 28px;"><a href="{hero_href}" target="_blank"><img src="{img(HERO['id'], HERO['n'])}" width="544" alt="旗の台 新築一戶建" style="display:block;width:100%;max-width:544px;height:auto;border:0;"></a></td></tr>
<tr><td style="padding:14px 28px 4px;font-family:{SANS};">
<div style="font-family:Georgia,serif;font-size:11px;letter-spacing:2px;color:{GOLD};">{HERO['kicker']}</div>
<div style="font-family:{SERIF};font-size:24px;font-weight:900;color:{BROWN};padding-top:3px;">{HERO['name']}</div>
<div style="font-size:15px;line-height:1.8;color:{INK};padding-top:6px;">{HERO['one']}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#fbeae6" style="background:#fbeae6;border:1px solid #e8b4ae;margin-top:12px;"><tr>
<td style="padding:12px 16px;font-family:{SANS};">
<div style="font-size:13px;color:{MUT};">原價 <span style="text-decoration:line-through;">{man(HERO['orig'])}</span>　{badge("直降 " + format(HERO['orig'] - HERO['price'], ',') + " 萬", RED)}</div>
<div style="font-family:{SERIF};font-size:30px;font-weight:900;color:{RED};padding-top:2px;">{man(HERO['price'])}<span style="font-family:{SANS};font-size:12px;font-weight:400;color:{MUT};">（含稅）</span></div>
<div style="font-size:11px;color:{MUT};">取引態様：{HERO['deal']}｜價格到 12/31</div></td></tr></table>
</td></tr>
<tr><td style="padding:12px 28px 6px;">{btn(hero_href, "看照片與格局 →")}</td></tr>

{section_title("SELECTION", "周周精選 3 間")}
{"".join(pick(p) for p in PICKS)}
<tr><td align="right" style="padding:0 28px 6px;font-family:{SANS};"><a href="{all_href}" target="_blank" style="font-size:13px;font-weight:700;color:{BROWN};">看全部在售物件 →</a></td></tr>

{section_title("TIPS", "年底想買房，時間要抓好")}
<tr><td style="padding:0 28px 6px;font-family:{SANS};font-size:14.5px;line-height:1.85;color:{INK};">
日本的法務局、區公所 12/29～1/3 休息，銀行 12/31～1/3 也不營業。交屋那天要同時匯款和登記，所以年底這段時間<b>沒辦法交屋</b>，通常是排在年底前，或是 1 月第一個上班週之後。<br>
如果想在年底前交屋，貸款審查、契約這些都要往前推。有興趣的物件早點跟我說，時程我幫你倒推排好。<br>
</td></tr>
{calendar()}
<tr><td style="padding:6px 28px 6px;font-family:{SANS};font-size:14px;"><a href="{tax_href}" target="_blank" style="color:{BROWN};font-weight:700;">日本買房流程一次看懂 →</a></td></tr>

<tr><td style="padding:16px 28px 6px;font-family:{SANS};font-size:14.5px;line-height:1.85;color:{INK};">
<b>今年交屋的人：明年 2～3 月要自己報稅</b><br>
房貸減稅的第一年，公司的年末調整處理不了，要自己做確定申告；一報稅，故鄉納稅的一站式申請也會失效，要一起寫進去。兩個一起扣住民稅，故鄉納稅的額度可能比額度表少，捐之前先試算。實際稅額請由稅理士確認。
</td></tr>
<tr><td style="padding:0 28px;"><a href="{tax1_href}" target="_blank"><img src="{SITE if MODE != 'art' else ''}img/tax-3things.webp" width="544" alt="第一年買房：房貸減稅、年末調整、故鄉納稅，第一年和第二年差在哪" style="display:block;width:100%;max-width:544px;height:auto;border:0;"></a></td></tr>
<tr><td style="padding:6px 28px 6px;font-family:{SANS};font-size:14px;"><a href="{tax1_href}" target="_blank" style="color:{BROWN};font-weight:700;">報稅三件事，用圖一次看懂 →</a></td></tr>

{section_title("NEWS", "外國人在日本買房，這個月要知道的事")}
{"".join(news_card(*n) for n in NEWS)}
<tr><td style="padding:0 28px 6px;font-family:{SANS};font-size:11px;line-height:1.7;color:{MUT};">資料：法務省 不動產登記規則修正（2026 年 10 月施行）、內閣府「外國人政策」相關報導（日本經濟新聞・東京新聞，2026 年）、出入國在留管理廳 經營・管理基準修正（2025 年 10 月 16 日施行）、時事通信 2026 年 12 月報導。政策與審查依官方最新公告為準。</td></tr>

{section_title("NEW", "物件專區多了「租屋」")}
<tr><td style="padding:0 28px 6px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td width="40%" valign="top"><a href="{rent_href}" target="_blank"><img src="{asset('prop/prop-rent-nishinippori702-1.webp')}" width="210" alt="日暮里 新築租屋" style="display:block;width:100%;max-width:210px;height:auto;border:0;"></a><div style="font-family:{SANS};font-size:10px;color:{MUT};padding-top:3px;">日暮里・家具為佈置示意</div></td>
<td valign="top" style="padding-left:14px;font-family:{SANS};">{badge("新築・租屋", "#2f5d7c")}
<div style="font-size:14px;line-height:1.8;color:{INK};padding-top:6px;">我也有接租屋。西新宿、吉祥寺、櫻新町、王子、日暮里都有新築或屋齡很新的房間，有的可以養寵物、免押金禮金，自己住、或是家人小孩來東京念書都可以問我。租屋動得很快，空房請直接私訊我確認。</div>
<div style="padding-top:6px;"><a href="{rent_href}" target="_blank" style="font-size:13px;font-weight:700;color:{BROWN};">看租屋物件 →</a></div></td></tr></table></td></tr>

{section_title("MARKET", "本月數字")}
<tr><td style="padding:0 28px 6px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td width="50%" valign="top" bgcolor="#e9eff3" style="background:#e9eff3;border-top:4px solid #2f5d7c;padding:12px 14px;font-family:{SANS};"><div style="font-size:12px;font-weight:700;color:{INK};">Flat35 房貸利率</div><div style="font-family:{SERIF};font-size:26px;font-weight:900;color:#2f5d7c;">{F35}%</div><div style="font-size:11px;color:{MUT};">{F35Y} 年 {F35M} 月最頻利率</div></td>
<td width="8" style="font-size:0;">&nbsp;</td>
<td width="50%" valign="top" bgcolor="#f6ecd9" style="background:#f6ecd9;border-top:4px solid {GOLD};padding:12px 14px;font-family:{SANS};"><div style="font-size:12px;font-weight:700;color:{INK};">日圓 → 台幣</div><div style="font-family:{SERIF};font-size:26px;font-weight:900;color:{BROWN};">{FX or "寄信前填"}</div><div style="font-size:11px;color:{MUT};">臺灣銀行即期賣出{("（" + FXDATE + "）") if FXDATE else ""}</div></td>
</tr></table></td></tr>
{trend_block()}
<tr><td style="padding:16px 28px 4px;"><a href="{map_href}" target="_blank"><img src="{asset('img/nl-2026-12-wards.jpg')}" width="544" alt="23 區中古公寓每坪成交價" style="display:block;width:100%;max-width:544px;height:auto;border:1px solid {RULE};"></a></td></tr>
<tr><td style="padding:8px 28px 4px;font-family:{SANS};font-size:14px;line-height:1.8;color:{INK};">這張是區的平均。還不知道要看哪一區的話，可以打開我做的<b>東京房價地圖</b>：預算抓得到哪些町、哪一帶這幾年漲最多，一路放大到町都看得到，資料每週更新。</td></tr>
<tr><td style="padding:8px 28px 6px;">{btn(map_href, "打開東京房價地圖 →", bg="#2f5d7c")}</td></tr>

<tr><td style="padding:22px 28px 8px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f1ebe0" style="background:#f1ebe0;border-left:4px solid {GOLD};"><tr><td style="padding:16px 18px;font-family:{SANS};">
<div style="font-family:{SERIF};font-size:17px;font-weight:700;color:{BROWN};">喜歡哪一間，傳個訊息給周周就好</div>
<div style="font-size:13.5px;line-height:1.7;color:{MUT};padding:4px 0 12px;">預算、想住的區告訴我，我從手上的物件幫你挑 3 間。在其他網站看到的物件，也可以直接貼給我。</div>
{btn(LINE, "加 LINE 問周周", bg="#06c755")}
</td></tr></table></td></tr>

<tr><td align="center" style="padding:16px 28px 22px;font-family:{SANS};">
<div style="font-size:13px;color:{MUT};padding-bottom:8px;">想看更多照片？這個月的完整版做成可以翻頁的電子雜誌</div>
{btn(mag_href, "翻頁看本月電子雜誌 →", bg="#ffffff", fg=BROWN).replace('bgcolor="#ffffff" style="border-radius:999px;"', 'bgcolor="#ffffff" style="border-radius:999px;border:1.5px solid ' + BROWN + ';"')}
</td></tr>

<tr><td style="padding:16px 28px 22px;border-top:1px solid {RULE};font-family:{SANS};font-size:11px;line-height:1.75;color:{MUT};">
<b style="font-family:{SERIF};font-size:12.5px;color:{BROWN};">周周・日本房仲</b>　株式会社アンドプラス 住宅営業部<br>
東京都渋谷区鶯谷町3-1 ＳＵビル301号｜宅地建物取引業 東京都知事(2)第102938号<br>
<a href="{SITE}" style="color:{MUT};">chouchouinjapan.com</a>｜<a href="{LINE}" style="color:{MUT};">LINE</a><br><br>
價格含稅，為 {ASOF} 時點，物件可能已售出或變動，以最新資料為準。照片為實景拍攝，家具為展示用、不含在售價內。
能不能貸款、可貸成數依銀行審查為準；稅額請由稅理士確認，登記與契約由司法書士・宅地建物取引士確認。<br><br>
這封信寄給在周周網站註冊會員、並同意收到電子報的你。不想再收到的話，可以<a href="{{{{ unsubscribe }}}}" style="color:{MUT};">按這裡取消訂閱</a>。
</td></tr>

</table></td></tr></table>'''

if MODE == "hand":
    # 手貼版：拿掉 Brevo 標籤，頁首換成「給周周的朋友」，頁尾不放取消訂閱連結（個人寄信，回覆一聲就好）
    body = (BODY.replace("{{ contact.FIRSTNAME | default : '' }} 你好，我是周周。", "你好，我是周周。")
                .replace(">會員限定</td>", ">周周的客戶限定</td>"))
    a = body.index("這封信寄給在周周網站註冊會員")
    b = body.index("</td></tr>", a)
    body = body[:a] + "這封信是周周寄給曾經聊過買房、租屋的你。不想再收到的話，回我一聲就好。<br>想第一時間收到新物件，也可以到網站加入會員：" + f'<a href="{utm("member.html", "join")}" style="color:{MUT};">加入周周會員</a>。' + body[b:]
    assert "{{" not in body
    out = SP + f"/周周房市新報-{ISSUE}-手貼版.html"
    html = f'''<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>手貼版｜周周房市新報 {MONTH} 月號</title>
<style>#bar{{position:sticky;top:0;z-index:9;background:#2f5d7c;color:#fff;font:14px/1.6 {SANS};padding:10px 16px;display:flex;gap:12px;align-items:center;flex-wrap:wrap}}
#bar button{{font:700 15px {SANS};background:#fff;color:#2f5d7c;border:0;border-radius:999px;padding:8px 18px;cursor:pointer}}#ok{{font-weight:700;color:#ffe9a8}}</style></head>
<body style="margin:0;padding:0;background:{DESK};">
<div id="bar"><button id="cp">複製信件</button><span>按了之後到 Gmail 開新郵件，在內文按「貼上」（Ctrl＋V／⌘V）。主旨建議：周周房市新報 {MONTH} 月號｜年末大放送到 12/31</span><span id="ok"></span></div>
<div id="mail">{body}</div>
<script>document.getElementById("cp").onclick=function(){{var r=document.createRange();r.selectNodeContents(document.getElementById("mail"));var s=getSelection();s.removeAllRanges();s.addRange(r);
var ok=false;try{{ok=document.execCommand("copy")}}catch(e){{}}document.getElementById("ok").textContent=ok?"✓ 已複製，去 Gmail 貼上":"已經幫你全選了，請按 Ctrl＋C（⌘C）複製";if(ok)s.removeAllRanges();}};</script>
</body></html>'''
    open(out, "w", encoding="utf-8").write(html)
    print("ok", out)
    # LINE 文字版（LINE 不吃 HTML；一則訊息 5,000 字以內）
    MODE = "line"
    yen = lambda v: man(v).replace("萬円", "萬").replace("億円", "億") + "日圓"
    L = [f"📰 周周房市新報｜{MONTH} 月號", "",
         "你好，我是周周～",
         "12 月是「年末大放送」：兩間已經蓋好的新築一戶建，找我才有的限時價格，到 12/31 為止。", "",
         f"🏠 {HERO['name']}｜新築一戶建",
         "旗の台站徒步 4 分・LDK 約 28.7 帖・已完工可即時交屋",
         f"原價 {yen(HERO['orig'])} → {yen(HERO['price'])}（含稅）",
         utm(ppage(HERO["id"]), HERO["id"]), ""]
    SHORT = {"yutaka4-p3": "新築一戶建・LDK 約 24 帖・已完工｜限時直降 2,000 萬",
             "vintage-minamiasagaya402": "2LDK 53.46㎡・10 月全新翻新・可即時交屋",
             "ober-shibuya107": "角間 1LDK 39.10㎡・10 月全新翻新"}
    for p_ in PICKS:
        pr = (f"{yen(p_['orig'])} → " if p_.get("orig") else "") + f"{yen(p_['price'])}（含稅）"
        L += [f"🏠 {p_['area']}", SHORT.get(p_["id"], p_["d"]), pr, utm(ppage(p_["id"]), p_["id"]), ""]
    L += ["📌 年底交屋提醒",
          "法務局、區公所 12/29～1/3 休息，銀行 12/31～1/3 也休，年內能交屋的最後一天是 12/28（一）。想年前交屋，貸款和契約要早點開始，我幫你倒推時程。", "",
          "🧾 今年交屋的人：明年 2～3 月要自己報稅（房貸減稅第一年、故鄉納稅一站式會失效）。三件事用圖整理好了：", utm("first-year-home-tax-return-furusato-japan.html", "tip-tax"), "",
          "🌏 外國人買房，這個月要知道的事"]
    L += ["・" + n[0] + "｜" + {"登記": "2026/10 起，所有權登記要申報國籍（日本人也一樣）", "土地": "政府在研議，依報導一般住宅公寓目前沒有新限制",
                               "簽證": "經營管理簽證要資本金 3,000 萬日圓起；買房本身不等於取得簽證", "利率": "日銀 12/18 再升息到 1.5%，房貸變動利率可能跟著調高"}[n[0]] for n in NEWS]
    L += ["", f"📈 這一年哪一區漲最多？中古公寓成交價 23 區{"全部往上" if MS_UP == len(MS) else f"有 {MS_UP} 區往上"}，漲最多：" + "、".join(f"{x[0]} {x[2]:+.1f}%" for x in MS[:3])
          + "；漲最少：" + "、".join(f"{x[0]} {x[2]:+.1f}%" for x in MS[-3:][::-1]) + "（國交省成交資料，近 4 季 vs 前 4 季）"]
    L += ["", "🗺 還不知道要看哪一區？東京房價地圖：預算抓得到哪些町、哪一帶漲最多，每週更新", utm("tokyo-price-map.html", "pricemap"), "",
          "🔑 租屋也可以找我：西新宿、吉祥寺、櫻新町、王子、日暮里有新築的房間（空房請私訊確認）", utm("properties.html", "rent").replace("?utm", "?cat=rent&utm"), "",
          "有興趣的直接回我訊息就好，在其他網站看到的物件也可以丟給我 🙌", "",
          f"※ 價格含稅、為 {ASOF} 時點，可能已售出或變動。旗の台・豐町為売主（自社物件），其他為仲介。貸款依銀行審查為準。",
          "株式会社アンドプラス｜宅地建物取引業 東京都知事(2)第102938号"]
    txt = "\n".join(L)
    assert len(txt) < 5000, len(txt)
    out2 = SP + f"/周周房市新報-{ISSUE}-LINE.txt"
    open(out2, "w", encoding="utf-8").write(txt)
    print("ok", out2, len(txt), "字")
    sys.exit(0)
elif MODE == "art":
    out = SP + "/mail-art/email.html"
    html = '<title>電子報寄信版 ' + MONTH + ' 月號</title>\n<style>body{margin:0;background:' + DESK + '}</style>\n' + BODY.replace("{{ contact.FIRSTNAME | default : '' }}", '（會員名字）').replace('{{ unsubscribe }}', '#')
    for f in set(USED):
        os.makedirs(os.path.dirname(SP + "/mail-art/" + f), exist_ok=True)
        shutil.copy(REPO + f, SP + "/mail-art/" + f)
    json.dump({f: f for f in sorted(set(USED))}, open(SP + "/mail-art/files.json", "w"))
else:
    out = SP + f"/周周房市新報-{ISSUE}-email.html"
    html = f'''<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>周周房市新報 2026 年 {MONTH} 月號</title></head><body style="margin:0;padding:0;background:{DESK};">{BODY}</body></html>'''
os.makedirs(os.path.dirname(out), exist_ok=True)
open(out, "w", encoding="utf-8").write(html)
print("ok", out, len(set(USED)), "images")
