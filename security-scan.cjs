#!/usr/bin/env node
/* security-scan.cjs — 每晚 21:00 資安掃描（周周 2026-11-29：「安全的部分加開每天掃描，每天晚上21點回報給我」）
 *
 *   node security-scan.cjs                    # 掃描（離開碼 0＝沒有 FAIL）
 *   node security-scan.cjs --update-baseline  # 確認過的變動，存成新基準線
 *
 * 只讀取、不改任何檔案（--update-baseline 只寫 security-baseline.json）。
 * 跟 patrol.cjs 分開：patrol 管「網站有沒有壞」，這支只管「有沒有被入侵、有沒有東西外洩」。
 *
 *   S1 資料庫門鎖：沒登入的人讀 members／leads／comments 一定要被擋（403）
 *   S2 金鑰／密碼／個資外洩：掃 repo 每一個文字檔（不只根目錄）
 *   S3 外部程式來源：網頁載入的外部 JS 網域，跟基準線比，多出新網域就示警（被植入惡意程式最常見的樣子）
 *   S4 重要設定有沒有被改：網域 CNAME、GA 追蹤碼、翻譯機 Worker、Firestore 規則、GitHub Actions
 *   S5 最近 24 小時進到 main 的提交：誰推的、刪了什麼、有沒有碰敏感檔
 *   S6 線上網站健檢（GitHub 機器每 6 小時打一次：回應碼、SSL 憑證）
 */
const fs = require("fs"), path = require("path"), cp = require("child_process");
const ROOT = __dirname;
const BASE_FILE = path.join(ROOT, "security-baseline.json");
const UPDATE = process.argv.includes("--update-baseline");
const sh = c => { try { return cp.execSync(c, { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 << 20 }).trim(); } catch (e) { return ""; } };
const sha = s => require("crypto").createHash("sha256").update(s).digest("hex").slice(0, 16);
const read = f => { try { return fs.readFileSync(path.join(ROOT, f), "utf8"); } catch (e) { return ""; } };

const out = [];
const add = (id, name, status, msg, detail = []) => out.push({ id, name, status, msg, detail });
let base = {}; try { base = JSON.parse(fs.readFileSync(BASE_FILE, "utf8")); } catch (e) { }
const now = {};

/* ── S1 資料庫門鎖 ── */
function s1() {
  const targets = [
    ["chouchou-homepage", "members", "會員資料"],
    ["chouchou-homepage", "leads", "定位分析紀錄"],
    ["chouchou-homepage", "views", "點閱數"],
    ["chouchou-comments", "comments", "留言"],
  ];
  const bad = [], res = [];
  for (const [proj, col, label] of targets) {
    const code = sh(`curl -s -o /dev/null -w "%{http_code}" -m 15 "https://firestore.googleapis.com/v1/projects/${proj}/databases/(default)/documents/${col}?pageSize=1"`) || "000";
    res.push(`${label} ${code}`);
    if (code === "200") bad.push(`${label}（${col}）沒登入就讀得到！要立刻檢查 Firebase 規則與 App Check`);
    else if (code !== "403" && code !== "401") bad.push(`${label} 回 ${code}（連不上，無法判定）`);
  }
  const fail = bad.some(x => x.includes("讀得到"));
  add("S1", "資料庫門鎖", fail ? "FAIL" : (bad.length ? "WARN" : "OK"), res.join("／"), bad);
}

/* ── S2 金鑰／密碼／個資外洩 ── */
const TEXT_FILES = sh("git ls-files").split("\n").filter(f => f && !/\.(webp|jpe?g|png|gif|pdf|ico|woff2?|ttf|otf|mp4|mov|zip)$/i.test(f));
function s2() {
  const probes = [
    // [名稱, 樣式, 允許出現的檔案]
    ["Brevo 金鑰", /xkeysib-[0-9a-f]{20,}/],
    ["GitHub 權杖", /\b(ghp|gho|ghs|ghu)_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}/],
    ["AWS 金鑰", /\bAKIA[0-9A-Z]{16}\b/],
    ["Anthropic／OpenAI 金鑰", /\bsk-(ant-)?[A-Za-z0-9_-]{32,}/],
    ["Google OAuth 密鑰", /GOCSPX-[A-Za-z0-9_-]{20,}/],
    ["Slack 權杖", /\bxox[baprs]-[A-Za-z0-9-]{10,}/],
    ["私鑰", /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/],
    ["國交省 API 金鑰標頭", /Ocp-Apim-Subscription-Key["']?\s*[:=]\s*["'][0-9a-f]{20,}/i],
    ["ADMIN_TOKEN 明文", /zz159357/, f => f === "patrol.cjs"],
    ["翻譯機解鎖碼", /ZHOUZHOU/, f => /^translate|^patrol\.cjs$|^CLAUDE\.md$|^PROJECT_STATUS\.md$/.test(f)],
    ["公司信箱明文（垃圾信爬蟲會抓）", /s-syu@and-p\.jp/, f => f === "patrol.cjs"],
  ];
  // 允許公開的手機號碼：周周對外的工作手機（首頁聯絡資訊）、會員頁的填寫範例
  const PHONE_OK = new Set(["080-7232-9598", "090-1234-5678"]);
  const MAIL_OK = (m, f) => false;   // 2026-11-29 起 firestore.rules 也已遮掉，任何個人信箱出現都算外洩
  const hits = [], info = [];
  for (const f of TEXT_FILES) {
    if (f === "security-scan.cjs") continue;
    const s = read(f); if (!s || s.length > 8e6) continue;
    for (const [name, re, allow] of probes) if (re.test(s) && !(allow && allow(f))) hits.push(`${name} → ${f}`);
    for (const m of new Set(s.match(/\b0[789]0-?\d{4}-?\d{4}\b/g) || [])) {
      if (!PHONE_OK.has(m) && !PHONE_OK.has(m.replace(/^(\d{3})(\d{4})(\d{4})$/, "$1-$2-$3")))
        hits.push(`手機號碼 ${m.slice(0, 7)}…（供應商／客戶電話不可放進 repo）→ ${f}`);
    }
    for (const m of new Set(s.match(/\bjanny00[a-z0-9]*\b/gi) || [])) {
      if (m.toLowerCase() !== "janny00143") hits.push(`周周的私人帳號名稱 ${m.slice(0, 7)}… → ${f}`);
    }
    for (const m of new Set(s.match(/[A-Za-z0-9._%+-]+@(gmail|yahoo|hotmail|outlook|icloud)\.[a-z.]{2,}/gi) || [])) {
      if (!MAIL_OK(m, f)) hits.push(`個人信箱 ${m.replace(/^(.{3}).*@/, "$1…@")} → ${f}`);
    }
  }
  // 網站用的 Firebase 網頁金鑰本來就是公開的（Google 設計如此，安全靠規則與 App Check），只確認沒有多出別把
  const fkeys = [...new Set(TEXT_FILES.flatMap(f => read(f).match(/AIza[0-9A-Za-z_-]{35}/g) || []))];
  now.firebaseKeys = fkeys.map(sha).sort();
  if (base.firebaseKeys && fkeys.length > base.firebaseKeys.length) hits.push(`多出一把 Google API 金鑰（原本 ${base.firebaseKeys.length} 把，現在 ${fkeys.length} 把）`);
  add("S2", "金鑰／密碼／個資外洩", hits.length ? "FAIL" : (info.length ? "INFO" : "OK"),
    hits.length ? `發現 ${hits.length} 處` : `${TEXT_FILES.length} 個檔 → 沒有金鑰、密碼、供應商或客戶電話`, hits.concat(info));
}

/* ── S3 外部程式來源 ── */
function s3() {
  const hosts = new Set();
  const RE = /(?:<script[^>]*\ssrc\s*=\s*|import\(\s*|\.src\s*=\s*|<iframe[^>]*\ssrc\s*=\s*)["'`]https?:\/\/([^/"'`\s]+)/gi;
  for (const f of TEXT_FILES) {
    if (!/\.(html|js|cjs)$/i.test(f) || /^node_modules\//.test(f)) continue;
    const s = read(f); let m; RE.lastIndex = 0;
    while ((m = RE.exec(s))) if (!m[1].includes("${")) hosts.add(m[1].toLowerCase());
  }
  now.scriptHosts = [...hosts].sort();
  const known = new Set(base.scriptHosts || []);
  const added = now.scriptHosts.filter(h => !known.has(h));
  const first = !base.scriptHosts;
  add("S3", "外部程式來源", added.length && !first ? "WARN" : "OK",
    `${now.scriptHosts.length} 個網域${first ? "（第一次，建立基準線）" : added.length ? `，新出現 ${added.length} 個` : "，跟基準線一樣"}`,
    first ? [now.scriptHosts.join("、")] : added.map(h => `新網域：${h}（確認是不是自己加的；不是的話可能被植入程式）`));
}

/* ── S4 重要設定有沒有被改 ── */
function s4() {
  const bad = [], warn = [];
  const cname = read("CNAME").trim();
  if (cname !== "chouchouinjapan.com") bad.push(`網域設定 CNAME 變成「${cname || "（空）"}」，網站可能被導走`);
  const ga = new Set(TEXT_FILES.filter(f => /\.html$/.test(f)).flatMap(f => read(f).match(/G-[A-Z0-9]{8,12}\b/g) || []));
  if (ga.size !== 1 || !ga.has("G-XN785WJLZ3")) bad.push(`GA 追蹤碼不是只有 G-XN785WJLZ3：${[...ga].join("、") || "（找不到）"}（流量可能被導去別人的 GA）`);
  if (!read("translate.html").includes("sparkling-darkness-3cb1.janny00143.workers.dev")) bad.push("翻譯機的 Worker 網址被改掉了");
  const watch = ["firestore.rules", "CNAME", "imgguard.js", "member-core.js", "views.js", ...TEXT_FILES.filter(f => f.startsWith(".github/"))];
  now.fileHash = {};
  for (const f of watch) now.fileHash[f] = sha(read(f));
  if (base.fileHash) {
    for (const f of new Set([...Object.keys(now.fileHash), ...Object.keys(base.fileHash)])) {
      if (base.fileHash[f] === now.fileHash[f]) continue;
      const last = sh(`git log -1 --format="%h %ad %s" --date=format:%m/%d -- "${f}"`);
      warn.push(`${f} ${!base.fileHash[f] ? "是新的" : !fs.existsSync(path.join(ROOT, f)) ? "被刪了" : "有改"}｜${last.slice(0, 90)}`);
    }
  }
  add("S4", "重要設定", bad.length ? "FAIL" : (warn.length ? "WARN" : "OK"),
    bad.length ? `${bad.length} 項異常` : warn.length ? `${warn.length} 個敏感檔有變動（確認是不是我們自己改的）` : "網域／GA／翻譯機／資料庫規則／自動化流程都沒變",
    bad.concat(warn));
}

/* ── S5 最近 24 小時進到 main 的提交 ── */
function s5() {
  sh("git fetch -q origin main");
  const log = sh(`git log origin/main --since="24 hours ago" --format="%h|%an|%ae|%s"`);
  const commits = log ? log.split("\n") : [];
  const odd = [], del = [], touch = [], auto = [];
  for (const line of commits) {
    const [h, an, ae, s] = line.split("|");
    // GitHub 自己的自動排程（ward-gomi.yml 等）不算陌生人，但它動到的檔案照樣檢查（名字可以假冒，所以只放行、不跳過檢查）
    if (an === "github-actions[bot]" && ae === "41898282+github-actions[bot]@users.noreply.github.com") auto.push(h);
    else if (!(ae === "noreply@anthropic.com" || /janny00143/i.test(ae + an))) odd.push(`${h} 由「${an}」推的：${(s || "").slice(0, 60)}`);
    const files = sh(`git show --name-status --format= ${h}`).split("\n").filter(Boolean);
    for (const x of files) {
      const [st, f] = x.split("\t");
      if (/^D/.test(st)) del.push(`${h} 刪除 ${f}`);
      if (/^(\.github\/|CNAME$|firestore\.rules$)/.test(f || "")) touch.push(`${h} 動到 ${f}`);
    }
  }
  const status = odd.length ? "FAIL" : (touch.length ? "WARN" : (del.length ? "INFO" : "OK"));
  add("S5", "最近 24 小時的提交", status,
    `${commits.length} 個提交${auto.length ? `（其中 ${auto.length} 個是 GitHub 自動排程）` : ""}${odd.length ? `，${odd.length} 個不是我們推的` : "，都是我（各工作階段）推的"}${del.length ? `，刪除 ${del.length} 個檔` : "，沒有刪檔"}`,
    odd.map(x => "⚠️ " + x).concat(touch, del.slice(0, 15), del.length > 15 ? [`…另外 ${del.length - 15} 個`] : []));
}

/* ── S6 線上網站健檢 ── */
function s6() {
  const raw = sh(`curl -s -m 20 "https://api.github.com/repos/janny00143/chouchou-homepage/actions/workflows/uptime.yml/runs?per_page=5"`);
  let runs = []; try { runs = JSON.parse(raw).workflow_runs || []; } catch (e) { }
  const r = runs.find(x => x.status === "completed");
  if (!r) { add("S6", "線上網站健檢", "WARN", "查不到健檢結果（網路受限），需人工確認"); return; }
  const ageH = Math.round((Date.now() - new Date(r.created_at).getTime()) / 3600000);
  const ok = r.conclusion === "success";
  add("S6", "線上網站健檢", ok ? (ageH > 12 ? "WARN" : "OK") : "FAIL",
    `${ok ? "正常" : "失敗"}（${ageH} 小時前，含 SSL 憑證與網域檢查）`,
    ok ? (ageH > 12 ? [`健檢已經 ${ageH} 小時沒跑`] : []) : ["線上網站或 SSL 憑證有問題：" + (r.html_url || "")]);
}

s1(); s2(); s3(); s4(); s5(); s6();

const ICON = { OK: "✅", INFO: "ℹ️", WARN: "⚠️", FAIL: "🚨" };
console.log(`資安掃描 ${new Date().toLocaleString("zh-TW", { timeZone: "Asia/Tokyo", hour12: false })}（JST）`);
for (const r of out) {
  console.log(`${ICON[r.status]} ${r.id} ${r.name}：${r.msg}`);
  for (const d of r.detail) console.log(`     · ${d}`);
}
const fails = out.filter(r => r.status === "FAIL").length, warns = out.filter(r => r.status === "WARN").length;
console.log(`\n結論：${fails ? `🚨 ${fails} 項要立刻處理` : warns ? `⚠️ ${warns} 項要確認` : "✅ 沒有異常"}`);

if (UPDATE || !fs.existsSync(BASE_FILE)) {
  fs.writeFileSync(BASE_FILE, JSON.stringify({ updated: new Date().toISOString().slice(0, 10), ...now }, null, 2) + "\n");
  console.log(`（基準線已${UPDATE ? "更新" : "建立"}：security-baseline.json）`);
}
process.exit(fails ? 1 : 0);
