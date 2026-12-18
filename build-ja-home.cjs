/* 產生日文首頁 ja.html（完整版 SPA，跟 index.html / index-cn.html 同架構、同圖片，只是內容翻成自然商務日文）。
   用法：node build-ja-home.cjs （在 repo 根目錄執行，需要先有 index.html 與 ja-content.json）
   來源：index.html 的 STYLE / ART / SLUG / CATS，加上這支腳本內建的日文 UI 文案（JA）。
   每次 index.html 的服務項目／流程／FAQ 等靜態文案有改動時，這支腳本裡對應的日文也要跟著手動更新一次。 */
const fs = require("fs");
const ROOT = __dirname;
const BASE = "https://chouchouinjapan.com/";

const src = fs.readFileSync(ROOT + "/index.html", "utf8");
const ART = eval("[" + src.match(/const ART=\[([\s\S]*?)\n\];/)[1] + "]");
const CATS = eval(src.match(/const CATS=(\[[\s\S]*?\]);/)[1]);
const SLUG = eval("(" + src.match(/const SLUG=(\{[\s\S]*?\});/)[1] + ")");
const STYLE = src.match(/<style>[\s\S]*?<\/style>/)[0]
  .replace("font-family:'Noto Sans TC',system-ui,sans-serif", "font-family:'Noto Sans JP',system-ui,sans-serif")
  + (src.match(/<style id="hero2">[\s\S]*?<\/style>/) || [""])[0].replace(/'Noto Serif TC'/g, "'Noto Serif JP'");

const jaContent = JSON.parse(fs.readFileSync(ROOT + "/ja-content.json", "utf8"));

const JA_CAT_NAME = {
  foreign: "外国人の不動産購入", live: "暮らし・住まいガイド", invest: "投資・収益物件",
  minpaku: "民泊関連法規", area: "エリア紹介", travel: "観光スポット",
  loan: "ローン・税金", life: "生活情報", knowhow: "不動産購入の知識"
};
const CATS_JA = CATS.map(c => ({ id: c.id, name: JA_CAT_NAME[c.id] || c.name, g: c.g, c: c.c }));

const A4_JA = {
  title: "2026年最新｜日本の民泊関連法規まとめ",
  ex: "民泊を始めたい方へ。年間180日の上限や届出義務、2026年の新しい規制動向まで、この記事でまとめてご紹介します。",
  tags: ["民泊", "民泊新法", "法規"]
};

const ART_JA = ART.map(a => {
  const j = a.id === "a4" ? A4_JA : jaContent[a.id];
  if (!j) { console.warn("日文翻譯內容尚未提供，略過此文章: " + a.id); return null; }
  // a4（民泊）不走 JS 文章渲染，而是 url 直接跳到獨立頁。ART 裡寫的是繁中的 minpaku.html，
  // 日文首頁照抄的話，日本訪客點下去會被丟到繁中頁（2026-09-24 發現）。有 -ja 版就換過去。
  const url = a.url && fs.existsSync(ROOT + "/" + a.url.replace(/\.html$/, "-ja.html"))
    ? a.url.replace(/\.html$/, "-ja.html") : a.url;
  return { id: a.id, cat: a.cat, date: a.date, title: j.title, tags: j.tags, cover: a.cover, video: a.video, ex: j.ex, url, body: [j.ex] };
}).filter(Boolean);

const PROCESS_JA = [
  ["初回ヒアリング", "まずはご希望や予算、スケジュールをお伺いし、方向性を確認します。"],
  ["ご予算・融資可能性の確認", "自己資金と借入条件を踏まえ、実際に購入可能な範囲を把握します。"],
  ["物件の選定", "ご希望条件に合う物件を選び、問題のある物件は事前に除外します。"],
  ["内見／オンライン内見", "台湾にいらっしゃってもオンラインで内見でき、物件の状態を実際に確認できます。"],
  ["購入申込", "気に入った物件が見つかったら購入申込書を提出し、価格交渉を始めます。"],
  ["融資事前審査", "銀行に事前審査を申請し、借入可能額を確認します。"],
  ["ご契約・重要事項説明", "宅地建物取引士が法律上のポイントや権利関係をご説明し、全て中国語で通訳・確認します。"],
  ["融資本審査", "銀行の本審査を通過し、融資条件が確定します。"],
  ["決済・引き渡し", "残代金をお支払いいただき、引き渡しが完了、鍵をお渡しします。"],
  ["登記・その後の管理", "所有権の登記を完了し、その後の管理についてもサポートします。"]
];
const LIVE_JA = [
  "日本で働いていて、賃貸から購入への切り替えを考えている",
  "今後長期的に日本に住む予定がある",
  "東京や神奈川でマイホームの購入を検討している",
  "自分がローンを組めるか確認したい",
  "予算的にどのエリアが買えるのか分からない",
  "日本語の契約書の内容が理解できるか不安"
];
const INV_JA = [
  "賃料相場", "利回り", "空室リスク", "管理費・修繕積立金",
  "エリアの賃貸需要", "将来の売却のしやすさ", "長期保有に適した物件かどうか", "非居住者の購入・送金に関する注意点"
];
const FAQ_JA = [
  ["外国人でも日本の不動産は購入できますか？", "はい、外国人の方でも原則として日本の不動産を購入できます。ただし、融資・送金・税金・保有目的については別途確認が必要です。"],
  ["日本の不動産を購入すればビザが取得できますか？", "不動産の購入自体が、通常は日本のビザや移住資格の取得につながるわけではありません。長期滞在をご希望の場合は、適した在留資格を別途ご確認いただく必要があります。"],
  ["日本非居住者でも融資を受けられますか？", "可能性はありますが、日本居住者よりも条件は厳しくなります。実際の借入可能額や条件は、各金融機関の審査によります。"],
  ["気になる物件を先に見てもらうことはできますか？", "もちろんです。気になる物件があれば周周まで直接お送りください。基本条件や注意すべき点を確認いたします。"],
  ["台湾に住んでいても、リモートで日本の不動産を購入できますか？", "可能です。多くの海外のお客様は委任状や郵送書類を通じてご契約されています。一部の書類については台湾でサイン証明が必要になる場合もあり、実際の必要書類は宅地建物取引士・司法書士の指示に従います。"],
  ["内見から引き渡しまで、どのくらいの期間がかかりますか？", "現金でのご購入は比較的早く進み、ローンをご利用の場合は審査に時間がかかるため、一般的には1〜2か月程度です。実際の期間は案件やローン審査、諸手続きの状況によって異なります。"],
  ["物件価格以外に、どのくらいの諸費用が必要ですか？", "仲介手数料、登記費用・司法書士報酬、印紙税、不動産取得税、火災保険料などの「諸費用」が必要になります。目安として物件価格の約6〜9%程度（物件やローンの有無によって異なります）。実際の金額は各種見積もりや税理士・司法書士にご確認ください。"],
  ["築年数の古い中古物件でも購入・融資は可能ですか？", "可能です。ただし築年数はローンの返済期間や借入可能額に影響します。重要なのは築年数そのものより管理・メンテナンスの状態です。実際の融資条件は各金融機関の審査によります。"],
  ["日本の不動産を保有すると、毎年どんな税金がかかりますか？", "主に固定資産税・都市計画税がかかります。マンションの場合は毎月の管理費・修繕積立金も必要です。賃貸に出す場合は別途所得税の申告が必要になります。実際の税額は税理士にご確認ください。"],
  ["日本語ができなくても購入できますか？周周は何をサポートしてくれますか？", "大丈夫です。周周が中国語で物件確認や日本側の仲介会社・司法書士とのやり取りを全面的にサポートします。ご契約や法律書類は日本側の専門家（宅地建物取引士・司法書士）が確認しますので、言葉の面はご安心ください。"],
  ["台湾（海外）在住ですが、購入資金はどのように日本へ送金すればよいですか？", "日本での不動産購入では、売主や司法書士など複数の相手に個別送金する必要があり、海外から一件ずつ送金するのは手間がかかります。周周では送金をまとめて代行するサービスもご用意しており、複数回の海外送金の手間を減らすことができます。具体的な送金方法・流れ・費用については、LINEで周周までお気軽にご確認ください。"]
];
const BIO_JA = [
  "周周と申します。日本の不動産の現場で日々物件を担当している台湾出身のエージェントです。東京を中心に、神奈川・千葉・横浜周辺でも対応しております。中国語（繁体字）・台湾語はネイティブレベル、日本語も日々の業務で問題なく対応しておりますので、どちらの言語でも安心してご相談いただけます。お客様の多くは、日本でマイホームの購入や投資用物件をお探しの中国語圏の方々です。",
  "日本での購入の流れ、ローン、税金、契約は台湾とは大きく異なり、初めての方はつまずきやすいものです。私の仕事は物件をご案内するだけでなく、ご予算・通勤・生活環境・ローン・将来の売却のしやすさまで、一緒に確認していくことです。",
  "日本の不動産は、価格の安さや利回りの高さだけで判断するものではありません。安定して貸せるか、将来売りやすいかのほうが、より大切なポイントです。"
];
const REVIEWS_JA = [
  { text: "初めての日本での内見で、出発前は少し緊張していました。日本語の図面を見るだけでも疑問だらけでした。当日は周周さんにいくつか案内していただき、売主さんにしか聞けないと思っていたこと、たとえば過去の修繕箇所や引渡し前に何を対応してもらえるかまで、一つひとつ確認してくださいました。台湾に戻って家族と相談したとき、どの物件が気に入って、どこで迷っているのかをようやくきちんと説明できました。", who: "台湾のお客様（初めての日本での内見）", reply: "初めての内見は緊張して当然です🥹 図面が読めなくても、何を聞けばいいか分からなくても、私が代わりに確認します！ご家族にしっかり説明できたと伺い、本当に嬉しいです❤️ またいつでもご相談ください。" },
  { text: "私たちは台湾にいるので、オンライン内見では間取りくらいしか分からないと思っていました。ところが周周さんは窓を開けて外の音を聞かせてくれたり、玄関からエレベーターまでの道のりも撮影してくれたりしました。一番笑ったのは、夫が冷蔵庫が入るかどうかをずっと気にしていたら、わざわざ戻って測り直してくれたことです。おかげで、次に日本へ行くときにどの物件を見に行くべきかがはっきりしました。", who: "台湾在住のご夫妻（オンライン内見）", reply: "冷蔵庫は本当に大事です😆 オンライン内見では、現地なら気になることを代わりにしっかり確認するのが私の役目です。次の来日では、見る価値のある物件に絞ってご案内しますね🫶🏻" },
  { text: "子どもを連れて内見に行き、最初は広さばかり比べていました。でも周周さんと駅から物件まで歩いてみて、毎日お迎えや買い物の帰りに通るこの道の歩きやすさの方が大事かもしれないと気づきました。家に帰って子どもに聞いたら、一番気に入っていたのは近くに公園がある物件でした。この日の内見で、夫と物件探しの条件にようやく優先順位をつけることができました。", who: "台湾のご家族（お子様連れの内見）", reply: "お子様の目は鋭いですね😆 毎日歩く道は、広さが少し違うことよりも暮らしに影響することが多いです。条件の優先順位が決まれば、次の物件探しはずっとスムーズになります❤️" },
  { text: "ネットでずっと気になっていた物件があり、現地で気に入ったらすぐ申し込むつもりでした。実際に見て本当に気に入ったのですが、周周さんと管理費・修繕積立金・毎月のローン返済を合わせて計算してみると、想定より少し高いことに気づきました。結局、もう少し検討することにしました。その日に「この月々の支払いはちょっと負担です」と素直に言えて、一緒に予算を考え直せたことがとても良かったです。", who: "自宅購入をご検討のお客様（内見）", reply: "率直に話してくださってありがとうございます🥹 住まいは、気に入ったから即決ではなく、安心して払い続けられることが大切です。予算が固まったので、ぴったりの一軒を一緒にじっくり探しましょう☺️" },
  { text: "インスタグラムで東京の物件紹介の動画を拝見し、周周さんに内見をお願いいたしました。ご紹介いただいた物件は、エリア・条件・ご予算の方向性ともに私の希望によく合っておりました。ご相談の際も専門的で親しみやすく、住環境を実際に確かめることができ、より多角的に検討する助けとなりました。全体を通してとても良い体験でした。周周さん、ご紹介とサポートをありがとうございました！👍", who: "台湾 M様（内見）", reply: "ご満足いただけたことが、私にとって何よりの励みでございます❤️ 写真や動画では伝わりきらない暮らしの感覚は、やはり実際に足を運んでこそ。住環境をしっかりご確認いただき、より納得してご検討いただけるようお手伝いすることこそ、私が一番大切にしていることでございます。何かございましたら、いつでも周周までお気軽にお声がけくださいませ☺️" },
  { text: "この度は、周周さんに大変お世話になりました。専門的なアドバイスと積極的なお取りまとめのおかげで、日本での住宅購入がこんなにもスムーズに、円満に成約できました。特に成約後も変わらずきめ細やかに、根気強く各種の手続きをサポートしてくださり、とても安心できました。改めて、ご尽力に心より感謝いたします！安心して取引できるので、他の台湾の友人にもぜひおすすめしたいです😊", who: "台湾の W 様", reply: "こちらこそ、ありがとうございます🥰 大切な人生の節目を信頼してお任せいただき、本当に感謝しています。内見から契約、お引渡し、その後の大小さまざまなことまで、ご一緒できたことが私の誇りです。このお家が、これからずっと幸せと素敵な思い出をもたらしてくれますように！何かあればいつでも周周にご連絡くださいね、ずっとここにいますよ😊✨❤️" },
  { text: "物件のご提案からオンライン内見・オンライン立会いまで、周さんに親身に対応いただきました。現地に行けない私たちのために家の細部まで丁寧に確認してくださり、引渡し後も全く違いがありませんでした。日本語が堪能で意思疎通もスムーズ、終始丁寧で誠実。引渡し後も煩雑な手続きを数多く手伝ってくださいました。本当に得難い方で、心から感謝しています。", who: "オンラインで内見・購入されたお客様", reply: "心のこもったお言葉、本当にありがとうございます🥹❤️ 現地にいらっしゃれない分、一回一回の内見・確認で代わりにもう一つでも多く確かめ、安心してお受け取りいただけたら——その一心でした😆 大切な節目をお任せいただき感謝しています🫶🏻 新しいお住まいでの幸せな毎日をお祈りしています🏡✨" },
  { text: "周周のおかげで日本で初めてのマイホームを購入できました。最初から最後まで中国語で対応いただき、とても丁寧で助かりました。今後また不動産の売買があれば必ずお願いしたいです。", who: "台湾 T様（初めての購入）", reply: "ご信頼いただきありがとうございます🥹 日本での初めてのマイホーム、私もとても嬉しいです！購入・売却はもちろん、生活のことでも何かあればいつでもご連絡ください☺️" },
  { text: "私たちはアメリカ在住で、オンライン内見からご契約まで全て周周にリモートでサポートしていただきました。とても安心でき、引き渡し後の細かい手続きまでしっかり対応していただきました。", who: "アメリカ K様ご夫妻（リモート内見）", reply: "海を越えてのご信頼、ありがとうございます❤️ リモートは何より「安心できるか」が大切。米国からでも安心してお引渡しを迎えていただけたことが私の一番の願いでした。またいつでもどうぞ😆" },
  { text: "購入後も、周周に電気・ガス・水道の手続きや管理会社とのやり取り、鍵の交換まで対応していただきました。アフターサービスが本当に素晴らしく、心から感謝しています。", who: "日本在住 T様（自宅購入・アフターサポート）", reply: "とても嬉しいお言葉です😆 購入はスタートで、入居後の細々したことまでお手伝いできることこそ大切だと思っています❤️ 今後も遠慮なくご連絡ください〜" },
  { text: "初めて日本で一戸建てを購入しました。土地探しから内見、ご契約まで、周周が丁寧に説明してくださったおかげで、台湾にいながら安心して決断できました。", who: "台湾 J様ご夫妻（初めての一戸建て購入）", reply: "初めての戸建ては確認事項も多く、信じてくださり感謝です🫶🏻 台湾にいながら安心してご決断いただけたこと、本当に嬉しく思います。新居での毎日が順調でありますように🏡✨" },
  { text: "千葉で土地を購入する際は確認事項が多かったのですが、周周が用途地域や権利関係、現況までしっかり確認してくれました。プロセスが透明で丁寧、とても専門的でした。", who: "台湾 H様（千葉の土地購入）", reply: "土地は確認することが特に多く、ご信頼ありがとうございます❤️ 用途地域・権利関係・現況までしっかり確認し、安心してご購入いただくのが私の仕事です。またいつでもどうぞ☺️" },
  { text: "還暦を迎えてから、思い立って日本への移住を実現しました。異国の地で新しいことを学び、自分自身を大切にしながら、心身ともに自由を取り戻すことができました。周周には最初から最後までサポートしていただき、すべて順調に進みました。", who: "日本へ移住されたC様（退職後の移住）", reply: "人生の大切な一歩に関わらせていただき光栄です🥹 日本での新しい暮らしが健やかで自由なものでありますように❤️ 生活で何かあればいつでもご連絡ください〜" }
];

const JA_UI = {
  brand: "周周・日本の不動産",
  lineBtn: "LINE で相談する",
  heroTitle: "こんにちは、周周です 👋",
  heroBody: "東京を拠点に活動する台湾出身の不動産エージェントです。中国語（繁体字）・台湾語はもちろん、日本語でのご相談も完全に対応いたします。物件購入・自宅探し・投資・ご契約までトータルにサポートしています。<br>物件探しやローン、ご契約のことなど、どんなことでもお気軽にご相談ください！",
  heroLinkServices: "→ 周周にできることを見る",
  heroArea: "📍 東京23区を中心に、横浜・神奈川・千葉エリアにも対応しております！",
  altSakura: "東京の桜の季節",
  altVideo: "周周の動画",
  altStreet: "日本の街並みの遊歩道",
  toolCard: { title: "🧮 購入シミュレーションツール", desc: "住宅ローンの月々返済額、諸費用、利回り、為替レートまでまとめて計算", cta: "シミュレーションを始める →" },
  translateCard: { title: "🏠 不動産資料翻訳ツール", desc: "日本語の物件資料が読めない方に。JPG画像をアップロードするだけで中国語に翻訳・要点整理", cta: "今すぐ使う →" },
  listBanner: { title: "周周の日本不動産購入ノート", sub: "購入・自宅・投資・ローン・エリアまで、記事でわかりやすく解説" },
  searchPlaceholder: "記事を検索…",
  noResults: "該当する記事がありません",
  reviewsTitle: "お客様の声 💬",
  reviewsSub: "ご成約の一つひとつが、日本での新しい生活の始まりです。以下は実際にいただいたお客様のお声です。",
  reviewsNote: "💛 お客様からよくいただくお声：中国語でのフルサポート、電気・ガス・水道や携帯電話、管理会社、土地購入・新築のご相談まで対応するアフターサービス、遠方でも自ら足を運ぶ姿勢。<br><br>物件購入はゴールではなく、安心して暮らせることが本当に大切なポイントです。",
  homeCta: { title: "日本の不動産購入について知りたい方へ", body: "ご自宅用でも投資用でも、まずはLINEで周周にお気軽にご相談ください。気になる物件があれば、そのまま送っていただいても構いません。" },
  servicesTitle: "周周にできること",
  servicesSub: "物件探し、内見、価格交渉から、ローン、契約、引き渡し、アフターサポートまで、日本の不動産購入に関わることを周周が中国語・台湾語・日本語で全てサポートします。東京でのお部屋探し（賃貸）のご相談も承ります。",
  servicePanels: [
    { h: "🏠 日本の不動産売買", items: ["新築・中古住宅", "マンション・タワーマンション・一戸建て", "土地売買", "投資用不動産", "自宅・別荘・資産形成のご相談"] },
    { h: "🔑 東京の賃貸仲介（NEW）", items: ["ご自宅・留学・赴任向けの賃貸物件のご紹介・選定", "オンライン内見・現地内見の手配", "入居申込・保証会社審査のサポート", "賃貸借契約・重要事項説明の中国語でのご説明", "初期費用・入居までの流れのご説明", "入居後の電気・ガス・水道・インターネット手続きのサポート"] },
    { h: "📝 購入全プロセスサポート", items: ["ご予算・ご希望条件のヒアリング", "物件の選定・ご提案・市場調査", "オンライン内見・現地内見の手配", "買付価格のご提案・交渉・購入申込", "銀行融資のご相談・お申し込みサポート", "契約書類の中国語翻訳・重要事項のご説明", "ご契約・海外送金・引き渡しまでの調整", "日本の税金・保有コストのご説明", "司法書士・火災保険・リフォーム業者のご紹介", "ご購入後の管理・アフターサポート"] },
    { h: "🌏 海外在住のお客様向けサービス", items: ["中国語・日本語のバイリンガル対応", "海外からのオンライン内見・購入サポート", "購入書類・海外送金の流れのご説明", "日本での資産形成・投資・民泊に関する情報提供", "サブリース・管理会社のご紹介", "一棟投資向け管理会社のご紹介", "税理士・納税管理人のご紹介"] }
  ],
  servicePanel4: {
    h: "💬 その他の有料相談サービス",
    sub: "不動産購入とは直接関係のないご相談は、以下の内容で有料相談を承っております：",
    items: ["中国語・日本語の通訳、書類翻訳", "日本での就職活動・履歴書・面接に関するご相談", "日本での仕事・生活情報に関するご相談", "ビザに関する基礎情報の整理・専門家のご紹介"],
    note: "※ 不動産のご購入に伴う翻訳・手続きサポートは、仲介サービスの一環として提供いたします。<br>※ 翻訳のみ、就職相談、生活相談などは別途有料サービスとなります。"
  },
  servicesCta: "どのサービスが合うか知りたい方はこちら",
  processTitle: "外国人の日本不動産購入の流れ",
  processSub: "こうした手続きは、周周が一つひとつ一緒に確認しながら進めますので、日本語の資料を自分で読んで頭を抱える必要はありません。",
  processCta: "最初の一歩は、LINEでのご相談から",
  processCtaSub: "残りの工程も、私が一緒に進めます。",
  liveTitle: "マイホーム購入サポート",
  liveSub: "日本で暮らしていて、賃貸から購入へのステップアップを考えている方へ。",
  liveH3: "こんな方におすすめです",
  liveNote: "ご予算、通勤時間、生活環境、ローン、将来の売却のしやすさまで一緒に見ていきます。物件をご案内するだけではありません。",
  liveCta: "どのエリアが買えるか知りたい方はこちら",
  investTitle: "投資・収益物件サポート",
  investSub: "日本で安定した家賃収入を得たい投資家の方へ。",
  investH3: "こんなポイントを一緒に確認します",
  investNote: "日本の不動産は価格や利回りの高さだけで判断せず、安定して貸せるか、将来売りやすいかがより重要なポイントです。",
  investCta: "気になる物件があればぜひ見せてください",
  faqTitle: "よくあるご質問",
  faqSub: "よくいただくご質問にお答えします。",
  aboutTitle: "周周について",
  aboutRole: "周欣妤（シュウ・シンユウ）｜台湾出身・東京の不動産エージェント｜中国語・台湾語・日本語対応",
  aboutAreas: ["📍 東京23区（メインエリア）", "横浜", "神奈川", "千葉近郊"],
  contactHeading: "📞 お問い合わせ",
  qrCaption: "QRコードを読み取って、または長押しで LINE を追加",
  companyHeading: "🏢 会社情報",
  companyLabels: { company: "会社名", advisor: "日本不動産アドバイザー", license: "宅建業免許", addr: "所在地", mobile: "携帯", tel: "会社電話", fax: "FAX", email: "メール", hp: "公式サイト" },
  footerArea: "東京23区を中心に、横浜・神奈川・千葉近郊エリアにも対応しております",
  footerNav: { feedback: "ご意見・ご要望", tools: "計算ツール", videos: "動画", translate: "不動産資料翻訳ツール" },
  footerSeo: "周周（シュウ・シンユウ）は東京を拠点に活動する台湾出身の不動産エージェントです。中国語（繁体字）・台湾語・日本語のトリリンガルで、日本での不動産購入・自宅探し・投資・住宅ローン・契約までトータルにサポートしています。対応エリアは東京23区を中心に、横浜・神奈川・千葉近郊。日本の不動産購入や住み替えを検討している中国語圏のお客様はもちろん、日本語でのご相談も安心です。お気軽にLINEでご相談ください。",
  backToList: "← 記事一覧に戻る",
  byline: "執筆者：周周",
  articleHelpful: "この記事はお役に立ちましたか？ご質問はお気軽にどうぞ",
  articleHelpfulSub: "気になる物件があれば、ぜひ周周まで直接お送りください。",
  nav: { home: "ホーム", services: "サービス内容", process: "購入の流れ", live: "マイホーム購入", invest: "投資・収益物件", translate: "不動産資料翻訳", videos: "動画", faq: "よくあるご質問", about: "会社概要", feedback: "ご意見・ご要望" },
  navddSvc: "サービス ▾", navddTool: "ツール ▾",
  tools: [["🔮 住まい診断", "tokyo-home-match-ja.html"], ["成約価格マップ", "tokyo-price-map-ja.html"], ["🏦 住宅ローン試算", "tool-loan-ja.html"], ["💴 購入費用", "tool-cost-ja.html"], ["🤝 仲介手数料", "tool-agent-ja.html"], ["📈 利回り試算", "tool-yield-ja.html"], ["💱 為替レート", "tool-fx-ja.html"], ["📐 坪・畳換算", "tool-area-ja.html"]],
  mobileLabels: { services: "サービス", tools: "ツール" },
  catAll: "📚 すべての記事"
};

const escJs = s => String(s).replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");

const head = `<!-- 周周・日本語ランディングページ（完整版 SPA，跟繁中/簡中同架構）。由 build-ja-home.cjs 自動產生，勿手改。 -->
<html lang="ja">
<meta charset="utf-8">
<script>/* 防複製守門：頁面若被開在非本站網域(有人抄走掛在別處)，在GA啟動前跳回正牌站 */(function(){var h=location.hostname;if(h&&h!=="chouchouinjapan.com"&&h!=="www.chouchouinjapan.com"&&h!=="janny00143.github.io"&&h!=="localhost"&&h!=="127.0.0.1"){location.replace("https://chouchouinjapan.com"+location.pathname);}})();</script>
<!--langredir--><script>(function(){try{var p=location.pathname.split('/').pop()||'index.html';if(p!=='ja.html'){var isCn=p.slice(-8)==='-cn.html';var L=localStorage.getItem('lang');if(L==='cn'&&!isCn){location.replace(p.slice(0,-5)+'-cn.html');return;}if(L==='tw'&&isCn){location.replace(p.slice(0,-8)+'.html');return;}}}catch(e){}document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('[data-lang]');if(!a)return;var l=a.getAttribute('data-lang');if(l==='tw'||l==='cn'){try{localStorage.setItem('lang',l);}catch(_){}}},true);})();</script>
<script>(function(){var css="html[data-fs=s]{--fs:1}html[data-fs=m]{--fs:1.1}html[data-fs=l]{--fs:1.22}.fsctl{position:fixed;left:14px;bottom:16px;z-index:60;display:flex;gap:2px;background:#fff;border:1px solid #e7e5e4;border-radius:999px;padding:3px;box-shadow:0 4px 14px rgba(0,0,0,.12)}.fsctl button{border:none;background:none;cursor:pointer;font-size:13px;font-weight:700;color:#78716c;padding:5px 9px;border-radius:999px;font-family:inherit;line-height:1}.fsctl button.on{background:#f43f5e;color:#fff}";var st=document.createElement("style");st.textContent=css;(document.head||document.documentElement).appendChild(st);var f="m";try{f=localStorage.getItem("fs")||"m";}catch(e){}document.documentElement.setAttribute("data-fs",f);window.setFS=function(x){document.documentElement.setAttribute("data-fs",x);try{localStorage.setItem("fs",x);}catch(e){}u();};function u(){var c=document.documentElement.getAttribute("data-fs"),bs=document.querySelectorAll(".fsctl button");for(var i=0;i<bs.length;i++){bs[i].className=(bs[i].getAttribute("data-f")===c?"on":"");}}function init(){if(document.querySelector(".fsctl"))return;var d=document.createElement("div");d.className="fsctl";d.setAttribute("aria-label","文字サイズ");var labels=["小","中","大"],keys=["s","m","l"];for(var i=0;i<3;i++){(function(k,t){var btn=document.createElement("button");btn.textContent=t;btn.setAttribute("data-f",k);btn.onclick=function(){setFS(k);};d.appendChild(btn);})(keys[i],labels[i]);}document.body.appendChild(d);u();}if(document.body){init();}else{document.addEventListener("DOMContentLoaded",init);}})();</script>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-XN785WJLZ3"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag("js",new Date());gtag("config","G-XN785WJLZ3");</script>
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#f43f5e">
<title>中国語・台湾語・日本語対応の不動産エージェント｜東京で日本の住まい探しをサポート｜周周</title>
<meta name="description" content="東京を拠点に、中国語（繁体字）・台湾語・日本語のトリリンガルで日本の不動産購入・賃貸・住み替え・投資・住宅ローン・契約をサポート。台湾出身のスタッフが日本語での対応も完全に問題なく行えるため、中国語圏のお客様はもちろん、日本語でのご相談も安心です。お気軽に LINE でご相談ください。台湾のお客様・中華圏のお客様・外国籍のお客様向けの窓口です。">
<meta name="keywords" content="台湾のお客様 不動産,中華圏のお客様,外国籍のお客様 不動産購入,華語 不動産仲介,中国語対応 不動産,台湾語 対応 不動産,バイリンガル 不動産エージェント,台湾人 不動産,中国語 不動産仲介,東京 不動産 中国語,繁体字 不動産,華語 不動産,台湾 不動産 東京,中国語対応 住宅購入,中国語 賃貸 購入 東京">
<link rel="canonical" href="https://chouchouinjapan.com/ja.html">
<link rel="alternate" hreflang="ja" href="https://chouchouinjapan.com/ja.html">
<link rel="alternate" hreflang="zh-Hant" href="https://chouchouinjapan.com/">
<link rel="alternate" hreflang="zh-Hans" href="https://chouchouinjapan.com/index-cn.html">
<link rel="alternate" hreflang="en" href="https://chouchouinjapan.com/en.html">
<link rel="alternate" hreflang="x-default" href="https://chouchouinjapan.com/">
<meta property="og:type" content="website">
<meta property="og:locale" content="ja_JP">
<meta property="og:title" content="中国語対応の不動産エージェント｜東京｜周周">
<meta property="og:description" content="中国語（繁体字・台湾）対応で、日本での不動産購入・投資・住宅ローン・契約をサポート。">
<meta property="og:url" content="https://chouchouinjapan.com/ja.html">
<meta property="og:image" content="https://chouchouinjapan.com/og-image.jpg">
<script type="application/ld+json">${JSON.stringify({
  "@context": "https://schema.org", "@type": "RealEstateAgent", "name": "周周・日本の不動産", "url": "https://chouchouinjapan.com/ja.html",
  "image": "https://chouchouinjapan.com/pexels-jakubzerdzicki-29521542.jpg",
  "description": "東京を拠点に活動する台湾出身の不動産エージェント。中国語（繁体字）・台湾語・日本語のトリリンガルで、日本の不動産購入・自宅探し・投資・住宅ローン・ご契約までサポートしています。",
  "areaServed": ["東京", "神奈川", "千葉", "横浜"], "telephone": "03-6451-2540", "address": { "@type": "PostalAddress", "streetAddress": "〒150-0032 東京都渋谷区鶯谷町3-1 ＳＵビル301号", "addressCountry": "JP" },
  "founder": { "@type": "Person", "name": "周欣妤（周周）", "jobTitle": "住宅営業・不動産エージェント", "worksFor": "株式会社アンドプラス 住宅営業部" },
  "sameAs": ["https://www.instagram.com/travelfish67/", "https://www.youtube.com/@travelfish67", "https://www.tiktok.com/@travelfish67", "https://www.threads.com/@travelfish.jp?igshid=NTc4MTIwNjQ2YQ==", "https://www.facebook.com/profile.php?id=100002070697066", "https://lin.ee/RscRWCp"]
})}</script>
<script type="application/ld+json">${JSON.stringify({
  "@context": "https://schema.org", "@type": "FAQPage",
  mainEntity: FAQ_JA.map(q => ({ "@type": "Question", name: q[0],
    acceptedAnswer: { "@type": "Answer", text: String(q[1]).replace(/<[^>]+>/g, "") } }))
})}</script>
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700;800&family=Noto+Serif+JP:wght@900&display=swap" rel="stylesheet">
${STYLE}<style>/* 日文選單字較長：1360px 以下改用選單鈕（2026-11-19 1240px 時 LINE 鈕被切掉） */@media(max-width:1359px){nav.main{display:none}.burger{display:flex}}</style>`;

const body = `<header>
  <div class="wrap hd">
    <a class="logo" href="#" onclick="show('home');return false"><img class="logo-emblem" src="logo-mark.webp" alt="${JA_UI.brand}" width="420" height="501"><span id="brand">${JA_UI.brand}</span></a>
    <nav class="main" id="mainnav"></nav>
    <div class="hd-right" style="flex:0 0 auto"><a class="mlink" id="mlinkTop" style="font-size:13px;font-weight:800;color:#e11d48;text-decoration:none;white-space:nowrap;padding:5px 2px;flex:0 0 auto" href="member-ja.html">ログイン</a><a class="btn btn-line" id="lineTop" target="_blank" rel='noopener' style="white-space:nowrap;flex:0 0 auto">${JA_UI.lineBtn}</a><button class="burger" onclick="document.getElementById('mnav').style.display=document.getElementById('mnav').style.display==='block'?'none':'block'" aria-label="メニュー"><span class="bg-t">メニュー</span><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button></div>
  </div>
  <div class="mnav" id="mnav"></div>
</header>
<script>try{if(localStorage.getItem('chou_member')==='1'){var _m=document.getElementById('mlinkTop');_m.textContent='♥ 会員';}}catch(e){}</script>

<main class="wrap">
  <section class="view on" id="v-home">
    <style>.herob .chips{gap:8px;flex-wrap:wrap}.herob .chip{font-size:13px;padding:7px 12px;gap:6px;white-space:nowrap}.herob .chip svg{width:15px;height:15px}@media(min-width:601px){.herob .chips{flex-wrap:nowrap}}
    @media(max-width:600px){.herob h1{font-size:18px!important;letter-spacing:0!important;margin-bottom:5px}.herob .sub{font-size:11px;line-height:1.55;letter-spacing:0}.herob .chips{gap:5px}.herob .chip{font-size:10.5px;padding:6px 1px 5px;gap:2px;white-space:nowrap}.herob .chip svg{width:15px;height:15px}.herob .b-case{font-size:12.5px;white-space:nowrap;padding:9px 4px}.herob .chips{margin-top:20px}}
    nav.main a,nav.main .navdd-b{padding:6px 6px;font-size:13px}nav.main .nsep{margin:0}
    @media(max-width:1210px){nav.main{display:none}.burger{display:flex}}
    .burger .bg-t{font-size:13.5px}
    @media(max-width:440px){header .logo{font-size:15px}header .logo-emblem{height:34px}}
    @media(max-width:389px){header .logo{font-size:13.5px}header .logo-emblem{height:30px}.burger .bg-t{font-size:12.5px}}
    @media(max-width:355px){header .logo{font-size:11.5px;gap:5px}header .logo-emblem{height:26px}.burger .bg-t{font-size:11px}.burger{gap:4px;padding-left:4px}}
    
    @media(max-width:480px){#mlinkTop{display:none!important}}
    @media(max-width:335px){header .hd{gap:6px}header .hd-right{gap:4px}header .logo{font-size:10.5px}header .logo-emblem{height:23px}}
.flowsec{margin:20px 16px 16px}
.flow-lead{color:var(--mut);font-size:14.5px;line-height:1.8;margin:-8px 0 12px}
.flow-grid{display:grid;grid-template-columns:repeat(5,1fr);gap:8px}
@media(max-width:1000px){.flow-grid{grid-template-columns:repeat(3,1fr)}}
@media(max-width:680px){.flow-grid{grid-template-columns:repeat(2,1fr);gap:7px}}

.fstep{display:flex;align-items:center;gap:8px;background:#fff;border:1px solid var(--line);border-radius:11px;padding:9px 11px;transition:box-shadow .15s,transform .15s}
.fstep:hover{box-shadow:0 8px 22px rgba(244,63,94,.10);transform:translateY(-2px)}
.fn{width:22px;height:22px;flex:0 0 auto;border-radius:999px;background:linear-gradient(135deg,var(--rose),#fb923c);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:13px}
.fb b{display:block;font-size:13px;font-weight:700;line-height:1.4}

.tl{display:inline-block;margin-left:0;margin-top:1px;font-size:11.5px;font-weight:700;color:#e11d48;background:#fff1f2;border-radius:999px;padding:1px 8px;vertical-align:1px;white-space:nowrap}
.step h3 .tl{font-size:12px}
.flow-note{font-size:12px;color:var(--mut);margin-top:10px;line-height:1.7}

.fstep{width:100%;text-align:left;font-family:inherit;cursor:pointer}
.fstep:hover{border-color:#f6adbe}
.fstep:focus-visible{outline:2px solid var(--rose);outline-offset:2px}
.smask{position:fixed;inset:0;background:rgba(41,37,36,.55);backdrop-filter:blur(2px);z-index:300;display:none;align-items:center;justify-content:center;padding:18px}
.smask.on{display:flex}
.smbox{background:#fff;border-radius:18px;max-width:460px;width:100%;padding:24px 24px 20px;position:relative;box-shadow:0 20px 50px rgba(0,0,0,.22);animation:smIn .18s ease-out}
@keyframes smIn{from{opacity:0;transform:translateY(10px) scale(.98)}to{opacity:1;transform:none}}
.smx{position:absolute;top:12px;right:12px;width:32px;height:32px;border:none;background:#f5f5f4;color:#78716c;border-radius:999px;font-size:19px;line-height:1;cursor:pointer;font-family:inherit}
.smx:hover{background:#e7e5e4;color:var(--ink)}
.smhd{display:flex;align-items:center;gap:11px;margin-bottom:12px;padding-right:34px}
.smn{width:34px;height:34px;flex:0 0 auto;border-radius:999px;background:linear-gradient(135deg,var(--rose),#fb923c);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:15px}
.smhd h3{font-size:17px;font-weight:900;line-height:1.45}
.smtx{font-size:14.5px;line-height:2;color:#44403c;margin-bottom:18px}
.smft{display:flex;align-items:center;justify-content:space-between;gap:10px;border-top:1px solid var(--line);padding-top:14px}
.smnav{border:1px solid var(--line);background:#fff;color:var(--ink);font-family:inherit;font-size:13.5px;font-weight:700;padding:8px 14px;border-radius:999px;cursor:pointer}
.smnav:hover:not(:disabled){border-color:var(--rose);color:#e11d48}
.smnav:disabled{opacity:.35;cursor:default}
.smpos{font-size:12.5px;color:var(--mut);font-weight:700}
.smline{display:block;text-align:center;margin-top:14px;background:#06c755;color:#fff;font-weight:700;font-size:14px;padding:11px;border-radius:999px}
.smline:hover{background:#05b34c}
@media(max-width:600px){.smbox{padding:20px 18px 16px}.smhd h3{font-size:16px}}
</style>
    <div class="herob"><div class="in">
  <div class="kick">TOKYO REAL ESTATE</div>
  <h1 style="font-size:clamp(23px,3.4vw,38px);letter-spacing:.5px">日本で<span class="hl">住まいを買う</span>、<br>理想の住まいを<span style="white-space:nowrap">見つけよう</span></h1>
  <div class="sub"><span class="s-u">東京の中国語対応 不動産エージェント</span><span class="s-b">｜</span><span class="s-u">マイホーム・投資・ローン・ご契約まで日本語と中国語で</span></div>
  <div class="chips"><span class="chip"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.7V21h14V9.7"/><path d="M9.5 21v-6h5v6"/></svg>自宅購入</span><span class="chip"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="1"/><path d="M9 7h1.5M13.5 7h1.5M9 11h1.5M13.5 11h1.5M9 15h1.5M13.5 15h1.5"/><path d="M10.5 21v-3h3v3"/></svg>投資物件</span><span class="chip"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="2"/><rect x="8" y="6" width="8" height="3" rx="0.5"/><path d="M8.5 13h.01M12 13h.01M15.5 13h.01M8.5 17h.01M12 17h.01M15.5 17h.01"/></svg>ローン相談</span><span class="chip"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H10l-4 4v-4H4z"/><path d="M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01"/></svg>日本語対応</span></div>
  <div class="hbtns"><a class="b-line" href="https://lin.ee/RscRWCp" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H10l-4 4v-4H4z"/><path d="M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01"/></svg>無料LINE相談</a><a class="b-case" onclick="var r=document.querySelector('.reviews');if(r)r.scrollIntoView({behavior:'smooth'});return false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M10 8l6 4-6 4z" fill="currentColor" stroke="none"/></svg>お客様のリアルな声</a><a class="b-case b-prop" href="properties-ja.html"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.7V21h14V9.7"/><path d="M9.5 21v-6h5v6"/></svg>販売中の物件を見る</a><a class="b-case b-map" href="tokyo-price-map-ja.html"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/></svg>成約価格マップ</a></div>
</div></div>
    <div class="trustbar">
      <div class="tb"><span class="ti"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 2.6v5.4c0 4.2-2.9 7.2-7 8.5-4.1-1.3-7-4.3-7-8.5V5.6z"/><rect x="9.6" y="8.6" width="4.8" height="6.9" rx="0.4"/><path d="M11 11h.01M13 11h.01M11 13.2h.01M13 13.2h.01"/></svg></span><div><b>日本の正規不動産会社</b><span>安心のお取引</span></div></div>
      <div class="tb"><span class="ti"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H10l-4 4v-4H4z"/><path d="M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01"/></svg></span><div><b>中国語フルサポート</b><span>言葉の心配なし</span></div></div>
      <div class="tb"><span class="ti"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.2"/><path d="M5.5 20c0-3.4 2.9-5.8 6.5-5.8s6.5 2.4 6.5 5.8"/></svg></span><div><b>999名以上をサポート</b><span>豊富な成約実績</span></div></div>
      <div class="tb"><span class="ti"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-6.3 7-11.5A7 7 0 1 0 5 9.5C5 14.7 12 21 12 21z"/><circle cx="12" cy="9" r="2.5"/></svg></span><div><b>東京23区に精通</b><span>神奈川・千葉も対応</span></div></div>
    </div>
    <div class="flowsec">
      <div class="hlp-head"><span class="hlp-sp"></span><h2>ご購入までの流れ</h2><a class="hlp-more" onclick="show('process');return false" href="javascript:void(0)">詳しく見る →</a></div>
      <p class="flow-lead">初回のご相談からお引き渡しまで全10ステップ、いずれの工程も日本語と中国語で対応いたします。</p>
      <div class="flow-grid" id="flowGrid"></div>
    </div>
    <div class="smask" id="stepModal" aria-hidden="true" onclick="if(event.target===this)closeStep()">
      <div class="smbox" role="dialog" aria-modal="true" aria-labelledby="smTitle">
        <button type="button" class="smx" id="smClose" onclick="closeStep()" aria-label="閉じる">×</button>
        <div class="smhd"><span class="smn" id="smNum"></span><h3 id="smTitle"></h3></div>
        <p class="smtx" id="smBody"></p>
        <div class="smft">
          <button type="button" class="smnav" id="smPrev" onclick="stepMove(-1)">← 前へ</button>
          <span class="smpos" id="smPos"></span>
          <button type="button" class="smnav" id="smNext" onclick="stepMove(1)">次へ →</button>
        </div>
        <a class="smline" href="https://lin.ee/RscRWCp" target="_blank" rel="noopener">この工程についてLINEで相談する</a>
      </div>
    </div>
    <button class="svc-toggle" id="svcToggle" onclick="toggleSvc()" aria-expanded="false"><span>サービス一覧</span><span class="svc-x">開く ▾</span></button>
    <div id="svcWrap">
    <div class="hlp">
      <div class="hlp-head"><span class="hlp-sp"></span><h2>私がお手伝いできること</h2><a class="hlp-more" onclick="show('services');return false" href="javascript:void(0)">もっと見る →</a></div>
      <div class="hlp-grid"><a class="hlp-card" onclick="show('live');return false" href="javascript:void(0)"><span class="si"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.7V21h14V9.7"/><path d="M9.5 21v-6h5v6"/></svg></span><b>自宅購入</b><p>理想の住まい探しから引き渡しまで</p></a><a class="hlp-card" onclick="show('invest');return false" href="javascript:void(0)"><span class="si"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="1"/><path d="M9 7h1.5M13.5 7h1.5M9 11h1.5M13.5 11h1.5M9 15h1.5M13.5 15h1.5"/><path d="M10.5 21v-3h3v3"/></svg></span><b>投資物件</b><p>高利回り物件の厳選・分析</p></a><a class="hlp-card" onclick="show('services');return false" href="javascript:void(0)"><span class="si"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="3" width="14" height="18" rx="2"/><rect x="8" y="6" width="8" height="3" rx="0.5"/><path d="M8.5 13h.01M12 13h.01M15.5 13h.01M8.5 17h.01M12 17h.01M15.5 17h.01"/></svg></span><b>ローン相談</b><p>銀行審査・ローン設計をサポート</p></a><a class="hlp-card" onclick="show('services');return false" href="javascript:void(0)"><span class="si"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M10 12h5M10 16h5"/></svg></span><b>書類翻訳</b><p>契約書・書類の代行と翻訳</p></a><a class="hlp-card" onclick="show('process');return false" href="javascript:void(0)"><span class="si"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 10 5l7 5.5"/><path d="M5 9.7V19h5.5"/><circle cx="16.5" cy="15.5" r="3.3"/><path d="M19 18l2.2 2.2"/></svg></span><b>内見・引き渡し</b><p>細部チェック・全工程サポート</p></a><a class="hlp-card" onclick="show('services');return false" href="javascript:void(0)"><span class="si"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="7" cy="6.5" r="2.6"/><path d="M2 20l6-7.5 4 5 3.5-4.5 6.5 7z"/></svg></span><b>日本生活相談</b><p>生活・就労情報で安心の暮らし</p></a></div>
    </div>
    </div>
    <div class="intro">
      <div class="intro-body" style="display:flex;gap:22px;align-items:center;flex-wrap:wrap">
      <div style="flex:1;min-width:240px">
        <h2 style="font-size:22px;margin-bottom:8px">${JA_UI.heroTitle}</h2>
        <p style="margin-bottom:14px">${JA_UI.heroBody}</p>
        <p style="margin-bottom:14px"><a onclick="show('services');return false" style="display:inline-block;background:var(--rose);color:#fff;padding:9px 18px;border-radius:999px;font-weight:600;cursor:pointer;text-decoration:none;box-shadow:0 3px 10px rgba(244,63,94,.3)">${JA_UI.heroLinkServices}</a></p>
        <p class="area" style="margin-bottom:16px">${JA_UI.heroArea}</p>
        <div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap">
          <a class="btn btn-line big" id="lineIntro" target="_blank" rel='noopener'>${JA_UI.lineBtn}</a>
          <span class="socs" id="introSocs"></span>
        </div>
      </div>
      <div class="homevid" style="width:180px;flex-shrink:0;aspect-ratio:9/16;border-radius:14px;overflow:hidden;box-shadow:0 6px 20px rgba(0,0,0,.15);background:#000">
        <div class="ytf" data-id="YwqJo7iZuQI"><img src="https://i.ytimg.com/vi/YwqJo7iZuQI/maxresdefault.jpg" onerror="this.onerror=null;this.src='https://i.ytimg.com/vi/YwqJo7iZuQI/hqdefault.jpg'" alt="${JA_UI.altVideo}" loading="lazy" width="1280" height="720"><span class="pbtn">▶</span></div>
      </div>
      </div>
    </div>
    <div style="display:flex;gap:16px;flex-wrap:wrap;margin-bottom:22px">
    <a href="tool-loan-ja.html" style="text-decoration:none;flex:1;min-width:260px"><div style="cursor:pointer;background:#fff;border:1px solid var(--line);border-radius:18px;padding:20px;height:100%;box-sizing:border-box;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap"><div><b style="font-size:18px">${JA_UI.toolCard.title}</b><p style="font-size:14px;color:var(--mut);margin-top:2px">${JA_UI.toolCard.desc}</p></div><span class="btn" style="background:var(--rose);color:#fff">${JA_UI.toolCard.cta}</span></div></a><a href="translate-ja.html" style="text-decoration:none;flex:1;min-width:260px"><div style="cursor:pointer;background:linear-gradient(135deg,#f43f5e,#fb923c);color:#fff;border-radius:18px;padding:20px;height:100%;box-sizing:border-box;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap">
      <div><b style="font-size:18px">${JA_UI.translateCard.title}</b><p style="font-size:14px;opacity:.95;margin-top:2px">${JA_UI.translateCard.desc}</p></div>
      <span class="btn" style="background:#fff;color:var(--rose)">${JA_UI.translateCard.cta}</span>
    </div></a>
    </div>
<!--HOME-PROPS--><!--/HOME-PROPS-->
    <div class="listbanner"><img src="步道.webp" alt="${JA_UI.altStreet}" loading="lazy" width="1600" height="1200"><div class="lb-cap"><span class="lb-t">${JA_UI.listBanner.title}</span><span class="lb-s">${JA_UI.listBanner.sub}</span></div></div>
    <div class="search" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;max-width:560px"><span id="catbar"></span><input id="q" placeholder="${JA_UI.searchPlaceholder}" oninput="render()" style="width:auto;flex:1;min-width:180px"></div>
    <div class="grid" id="grid"></div>\n    <div id="artMoreWrap" style="display:none;text-align:center;margin:10px 0 4px"><button id="artMore" onclick="moreArts()" style="background:#fff;border:1.5px solid var(--rose);color:var(--rose-d);font-family:inherit;font-weight:700;font-size:15px;padding:11px 28px;border-radius:999px;cursor:pointer">記事をもっと見る</button></div>
    <div class="reviews">
      <h2 class="rev-t">${JA_UI.reviewsTitle}</h2>
      <p class="rev-sub">${JA_UI.reviewsSub}</p>
      <div class="rev-social" style="display:flex;gap:10px;flex-wrap:wrap;margin:0 0 18px">
        <a href="https://www.facebook.com/permalink.php?story_fbid=pfbid0aSWfrgvFtkRPXmsho7kLmQwHiTyySopzWUQWZq6HuBpvneh7urnoArhYakQViTCal&id=100002070697066" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:7px;background:#1877F2;color:#fff;font-weight:700;font-size:14px;padding:9px 18px;border-radius:999px;text-decoration:none">📘 Facebookのお客様の声</a>
        <a href="https://www.instagram.com/p/DaZoAseTGGd/?utm_source=ig_web_button_share_sheet&igsh=MzRlODBiNWFlZA==" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:7px;background:linear-gradient(45deg,#f09433,#e6683c,#dc2743,#cc2366,#bc1888);color:#fff;font-weight:700;font-size:14px;padding:9px 18px;border-radius:999px;text-decoration:none">📷 Instagramのお客様の声</a>
        <a href="feedback-ja.html" style="display:inline-flex;align-items:center;gap:7px;background:#fff;color:var(--rose);box-shadow:inset 0 0 0 2px var(--rose);font-weight:700;font-size:14px;padding:9px 18px;border-radius:999px;text-decoration:none">✍️ ご感想を投稿</a>
      </div>
      <div class="rev-marq"><div class="rev-track" style="--rvdur:${REVIEWS_JA.length*8}s">
        ${REVIEWS_JA.map(r => `<div class="rev-card"><div class="rev-stars">★★★★★</div><p class="rev-text">「${r.text}」</p><p class="rev-who">— ${r.who}</p>${r.reply?`<div class="rev-reply"><p class="rev-reply-who"><span class="rev-av">周</span>周周より</p><p class="rev-reply-text">${r.reply}</p></div>`:""}</div>`).join("\n        ")}
        ${REVIEWS_JA.map(r => `<div class="rev-card" aria-hidden="true"><div class="rev-stars">★★★★★</div><p class="rev-text">「${r.text}」</p><p class="rev-who">— ${r.who}</p>${r.reply?`<div class="rev-reply"><p class="rev-reply-who"><span class="rev-av">周</span>周周より</p><p class="rev-reply-text">${r.reply}</p></div>`:""}</div>`).join("\n        ")}
      </div></div>
      <script src="rev-marquee.js" defer></script><p style="text-align:center;font-size:12.5px;color:var(--mut);margin-top:6px">自動でゆっくり流れます。スマホは指で左右にスワイプして読めます（PCはカーソルを合わせると一時停止）</p>
      <div class="note" style="background:#fffbeb;border:2px solid #f59e0b;max-width:none;margin-top:16px">${JA_UI.reviewsNote}</div>
      <div id="cmts" data-slug="home-reviews" data-lang="ja" data-title="ご感想をお聞かせください ♡" data-sub="フォームでなくても大丈夫です。Googleアカウントでログインすれば、この場でそのまま投稿でき、送信後すぐに表示されます。個別のご相談は上のフォームからどうぞ。"></div>
    </div>
    <div class="cta"><h2>${JA_UI.homeCta.title}</h2><p>${JA_UI.homeCta.body}</p><a class="btn btn-line big" id="lineHome" target="_blank" rel='noopener'>${JA_UI.lineBtn}</a></div>
  </section>

  <section class="view" id="v-services">
    <h2 class="t">${JA_UI.servicesTitle}</h2>
    <p class="sub">${JA_UI.servicesSub}</p>
    <div class="svcsec">
      ${JA_UI.servicePanels.map(p => `<div class="panel">
        <h2>${p.h}</h2>
        <div class="svc">
          ${p.items.map(it => `<div class="it"><span class="ck">✓</span>${it}</div>`).join("\n          ")}
        </div>
      </div>`).join("\n      ")}
      <div class="panel" style="background:#fffbeb;border-color:#fde68a">
        <h2>${JA_UI.servicePanel4.h}</h2>
        <p style="font-size:14px;color:#57534e;margin-bottom:12px">${JA_UI.servicePanel4.sub}</p>
        <div class="svc">
          ${JA_UI.servicePanel4.items.map(it => `<div class="it" style="background:#fffdf5"><span class="ck">✓</span>${it}</div>`).join("\n          ")}
        </div>
        <p style="font-size:13px;color:var(--mut);margin-top:14px">${JA_UI.servicePanel4.note}</p>
      </div>
    </div>
    <div class="cta" style="margin-top:24px"><h2>${JA_UI.servicesCta}</h2><a class="btn btn-line big" id="lineSvc" target="_blank" rel='noopener'>${JA_UI.lineBtn}</a></div>
  </section>

  <section class="view" id="v-article"><div class="art" id="artBox"></div></section>

  <section class="view" id="v-process">
    <h2 class="t">${JA_UI.processTitle}</h2><p class="sub">${JA_UI.processSub}</p>
    <div id="steps"></div>
    <div class="cta" style="margin-top:24px"><h2>${JA_UI.processCta}</h2><p style="font-size:14.5px;color:#d6d3d1;margin-bottom:14px">${JA_UI.processCtaSub}</p><a class="btn btn-line big" id="lineP" target="_blank" rel='noopener'>${JA_UI.lineBtn}</a></div>
  </section>

  <section class="view" id="v-live">
    <h2 class="t">${JA_UI.liveTitle}</h2><p class="sub">${JA_UI.liveSub}</p>
    <h3 style="margin-bottom:12px">${JA_UI.liveH3}</h3><div class="svc" id="liveSvc"></div>
    <div class="note" style="background:#eff6ff;border:2px solid #60a5fa">${JA_UI.liveNote}</div>
    <div class="cta" style="margin-top:24px"><h2>${JA_UI.liveCta}</h2><a class="btn btn-line big" id="lineL" target="_blank" rel='noopener'>${JA_UI.lineBtn}</a></div>
  </section>

  <section class="view" id="v-invest">
    <h2 class="t">${JA_UI.investTitle}</h2><p class="sub">${JA_UI.investSub}</p>
    <h3 style="margin-bottom:12px">${JA_UI.investH3}</h3><div class="svc" id="invSvc"></div>
    <div class="note" style="background:#ecfdf5;border:2px solid #34d399">${JA_UI.investNote}</div>
    <div class="cta" style="margin-top:24px"><h2>${JA_UI.investCta}</h2><a class="btn btn-line big" id="lineI" target="_blank" rel='noopener'>${JA_UI.lineBtn}</a></div>
  </section>

  <section class="view" id="v-faq"><h2 class="t">${JA_UI.faqTitle}</h2><p class="sub">${JA_UI.faqSub}</p><div id="faqs"></div></section>

  <section class="view" id="v-about">
    <div class="about">
      <div class="panel profile-card">
        <div class="cover"><img src="櫻花.webp" alt="${JA_UI.altSakura}" loading="lazy" width="1600" height="1067"></div>
        <div class="profile">
        <div class="av">周</div>
        <div class="pinfo">
          <h2 class="pname">${JA_UI.aboutTitle}</h2>
          <p class="prole">${JA_UI.aboutRole}</p>
          <div class="areas"><span class="main">${JA_UI.aboutAreas[0]}</span><span>${JA_UI.aboutAreas[1]}</span><span>${JA_UI.aboutAreas[2]}</span><span>${JA_UI.aboutAreas[3]}</span></div>
          <div id="bio"></div>
          <div style="margin-top:18px"><a class="btn btn-line" id="lineA" target="_blank" rel='noopener'>${JA_UI.lineBtn}</a> <span class="socs" id="aboutSocs"></span></div>
        </div>
        <div class="vidcol" style="width:175px;flex-shrink:0;aspect-ratio:9/16;border-radius:14px;overflow:hidden;box-shadow:0 6px 20px rgba(0,0,0,.15);background:#000">
          <div class="ytf" data-id="YwqJo7iZuQI"><img src="https://i.ytimg.com/vi/YwqJo7iZuQI/maxresdefault.jpg" onerror="this.onerror=null;this.src='https://i.ytimg.com/vi/YwqJo7iZuQI/hqdefault.jpg'" alt="${JA_UI.altVideo}" loading="lazy" width="1280" height="720"><span class="pbtn">▶</span></div>
        </div>
        </div>
      </div>
      <div class="two">
        <div class="panel"><h2 style="margin-bottom:14px;text-align:left">${JA_UI.contactHeading}</h2><p style="text-align:left">LINE ID：<b id="lineId"></b></p><div class="qr"><img id="qr" width="150" height="150" alt="LINE QR"><p style="font-size:12px;color:var(--mut);margin-top:8px">${JA_UI.qrCaption}</p></div></div>
        <div class="panel"><h2 style="margin-bottom:6px;text-align:left">${JA_UI.companyHeading}</h2><div class="coinfo" id="company"></div></div>
      </div>
    </div>
  </section>
</main>
<a class="line-float" id="lineFloat" target="_blank" rel='noopener'><span class="ic">💬</span>${JA_UI.lineBtn}</a>

<footer>
  <div class="wrap row"><div><p style="font-weight:700" id="fName">${JA_UI.brand}</p><p style="font-size:14px;color:var(--mut)">📍 ${JA_UI.footerArea}</p></div><div style="display:flex;align-items:center;gap:8px"><span class="socs" id="footSocs"></span><a class="btn btn-line" id="lineFoot" target="_blank" rel='noopener'>${JA_UI.lineBtn}</a></div></div>
  <div class="wrap" style="padding:0 16px 10px;display:flex;flex-wrap:wrap;gap:14px;font-size:13px"><a href="buy-property-in-japan-ja.html" style="color:var(--mut)">記事一覧</a><a href="properties-ja.html" style="color:var(--mut)">物件情報</a><a href="japan-real-estate-agent-for-taiwanese-ja.html" style="color:var(--mut)">中華圏のお客様の購入窓口</a><a href="sell-your-property-ja.html" style="color:var(--mut)">売却をお考えの方へ</a><a href="tokyo-price-map-ja.html" style="color:var(--mut)">相場マップ</a><a href="feedback-ja.html" style="color:var(--mut)">${JA_UI.footerNav.feedback}</a><a href="tool-loan-ja.html" style="color:var(--mut)">${JA_UI.footerNav.tools}</a><a href="videos-ja.html" style="color:var(--mut)">${JA_UI.footerNav.videos}</a><a href="translate-ja.html" style="color:var(--mut)">${JA_UI.footerNav.translate}</a><a href="about-ja.html" style="color:var(--mut)">周欣妤について</a><a href="en.html" hreflang="en" style="color:var(--mut)">English</a><a href="privacy-ja.html" style="color:var(--mut)">プライバシーポリシー</a>
</div><div class="wrap" style="padding:0 16px 12px;font-size:12px;color:var(--mut);line-height:1.85">${JA_UI.footerSeo}</div><div class="wrap cp" id="cp"></div>
</footer>

<script>
const S = ${JSON.stringify({
  brand: JA_UI.brand,
  bio: BIO_JA,
  line: "https://lin.ee/RscRWCp", lineId: "@202dzwok",
  ig: "https://www.instagram.com/travelfish67/", yt: "https://www.youtube.com/@travelfish67", tiktok: "https://www.tiktok.com/@travelfish67", threads: "https://www.threads.com/@travelfish.jp?igshid=NTc4MTIwNjQ2YQ==", fb: "https://www.facebook.com/profile.php?id=100002070697066",
  company: { license: "東京都知事 (2) 第102938号", addr: "〒150-0032 東京都渋谷区鶯谷町3-1 ＳＵビル301号", mobile: "080-7232-9598", tel: "03-6451-2540", fax: "03-6452-5910", email: "s-syu\u0040and-p.jp", hp: "https://and-p.jp" }
}).replace(/s-syu@/g, "s-syu\\u0040")};   // 信箱不要以明文出現在原始碼（防垃圾信爬蟲）
const CATS=${JSON.stringify(CATS_JA)};
const ART=${JSON.stringify(ART_JA)};
const PROCESS=${JSON.stringify(PROCESS_JA)};
const LIVE=${JSON.stringify(LIVE_JA)};
const INV=${JSON.stringify(INV_JA)};
const FAQ=${JSON.stringify(FAQ_JA)};
const SLUG=${JSON.stringify(SLUG)};
let curCat=null;
const cat=id=>CATS.find(c=>c.id===id)||{name:"未分類",g:"linear-gradient(135deg,#a8a29e,#d6d3d1)",c:"#a8a29e"};
const ytEmbed=u=>{if(!u)return"";const m=u.match(/(?:youtu\\.be\\/|v=|\\/embed\\/|shorts\\/)([\\w-]{11})/);return m?"https://www.youtube.com/embed/"+m[1]:""};
const cov=a=>{var u=/^https?:\\/\\//.test(a.cover)?a.cover:'https://chouchouinjapan.com/'+a.cover;return a.cover?"background-image:url('"+u+"'),"+cat(a.cat).g+(a.cpos?';background-position:'+a.cpos:''):"background-image:"+cat(a.cat).g;};
function jaHref(a){var u=a.url||(SLUG[a.id]+'.html');return u.replace(/\\.html$/,'-ja.html');}
function socHTML(){let s="";if(S.ig)s+=\`<a href="\${S.ig}" target="_blank" title="Instagram" style="background:linear-gradient(45deg,#f09433,#dc2743,#bc1888)" rel='noopener'>IG</a>\`;if(S.yt)s+=\`<a href="\${S.yt}" target="_blank" title="YouTube" style="background:#ff0000" rel='noopener'>YT</a>\`;if(S.tiktok)s+=\`<a href="\${S.tiktok}" target="_blank" title="TikTok" style="background:#111" rel='noopener'>抖</a>\`;if(S.threads)s+=\`<a href="\${S.threads}" target="_blank" title="Threads" style="background:#111" rel='noopener'>脆</a>\`;if(S.fb)s+=\`<a href="\${S.fb}" target="_blank" title="Facebook" style="background:#1877f2" rel='noopener'>FB</a>\`;return s}
function show(v,id){if(v==='translate'){location.href='translate-ja.html';return;}if(v==='tools'){location.href='tools-ja.html';return;}if(v==='videos'){location.href='videos-ja.html';return;}if(v==='feedback'){location.href='feedback-ja.html';return;}document.querySelectorAll('.view').forEach(e=>e.classList.remove('on'));document.getElementById('v-'+v).classList.add('on');if(v!=='article'){try{history.replaceState(null,'',v==='home'?location.pathname+location.search:location.pathname+location.search+'#'+v);}catch(e){}}document.querySelectorAll('#mainnav a').forEach(a=>a.classList.toggle('on',a.dataset.v===v));document.getElementById('mnav').style.display='none';if(v==='article'&&id)openArt(id);window.scrollTo({top:0,behavior:'smooth'});}
/* ja.html?#faq のように開かれたときは該当タブを開く（繁体字版と同じ） */
(function(){var go=function(){var h=(location.hash||'').replace(/^#/,'');if(h&&h!=='article'&&document.getElementById('v-'+h))show(h);};go();window.addEventListener('hashchange',go);})();
function setCat(c){curCat=c;const sel=document.getElementById('catSelect');if(sel)sel.value=c||"";show('home');render();const g=document.getElementById('grid');if(g)window.scrollTo({top:g.getBoundingClientRect().top+window.scrollY-100,behavior:'smooth'});}
function lazyCov(){const els=document.querySelectorAll('.cov[data-cov]');const set=el=>{const a=ART.find(x=>x.id===el.dataset.cov);if(a)el.style.cssText=cov(a);};if(!('IntersectionObserver'in window)){els.forEach(set);return;}const io=new IntersectionObserver((ents,o)=>{ents.forEach(e=>{if(e.isIntersecting){set(e.target);o.unobserve(e.target);}});},{rootMargin:'300px'});els.forEach(el=>io.observe(el));}
function _isMob(){return window.matchMedia('(max-width:600px)').matches;}
function artInit(){return 15;}
function artStep(){return _isMob()?10:15;}
var artShown=artInit(),_lastSig="";
function render(){const q=(document.getElementById('q').value||"").toLowerCase();const list=ART.filter(a=>(!curCat||a.cat===curCat)&&(!q||(a.title+a.ex+(a.body||[]).join("")+a.tags.join("")).toLowerCase().includes(q))).sort((a,b)=>(b.date||"").localeCompare(a.date||""));var PIN=(!curCat&&!q&&Date.now()<Date.parse("2027-01-05T00:00:00+09:00"))?"a78":"";if(PIN){var _pi=list.findIndex(a=>a.id===PIN);if(_pi>0)list.unshift(list.splice(_pi,1)[0]);}var sig=(curCat||"")+"|"+q;if(sig!==_lastSig){artShown=artInit();_lastSig=sig;}var vis=list.slice(0,artShown);document.getElementById('grid').innerHTML=vis.map(a=>\`<a class="card" href="\${jaHref(a)}"><div class="cov" data-cov="\${a.id}" style="background-image:\${cat(a.cat).g}">\${a.video?'<span class="vbadge">▶ 動画</span>':''}</div><div class="body"><span class="tagcat" style="background:\${cat(a.cat).c}">\${cat(a.cat).name}</span><h3>\${a.title}</h3><p class="ex">\${a.ex}</p><p class="meta">\${a.date}\${a.id===PIN?' ・ 12月のおすすめ':''}</p></div></a>\`).join("")||'<p style="color:var(--mut)">${JA_UI.noResults}</p>';var mw=document.getElementById('artMoreWrap');if(mw){if(list.length>artShown){mw.style.display='block';var btn=document.getElementById('artMore');if(btn)btn.textContent='記事をもっと見る（残り '+(list.length-artShown)+' 件）';}else{mw.style.display='none';}}lazyCov();}
function moreArts(){artShown+=artStep();render();}

/* ご購入までの流れ：ステップをクリックすると詳細を表示 */
var _stepI=-1,_stepPrevFocus=null;
function openStep(i){
  if(i<0||i>=PROCESS.length)return;
  _stepI=i;
  var m=document.getElementById('stepModal');if(!m)return;
  if(_stepPrevFocus===null)_stepPrevFocus=document.activeElement;
  document.getElementById('smNum').textContent=i+1;
  document.getElementById('smTitle').textContent=PROCESS[i][0];
  document.getElementById('smBody').textContent=PROCESS[i][1];
  document.getElementById('smPos').textContent=(i+1)+' / '+PROCESS.length;
  document.getElementById('smPrev').disabled=(i===0);
  document.getElementById('smNext').disabled=(i===PROCESS.length-1);
  m.classList.add('on');m.setAttribute('aria-hidden','false');
  document.body.style.overflow='hidden';
  document.getElementById('smClose').focus();
}
function stepMove(d){openStep(_stepI+d);}
function closeStep(){
  var m=document.getElementById('stepModal');if(!m)return;
  m.classList.remove('on');m.setAttribute('aria-hidden','true');
  document.body.style.overflow='';
  if(_stepPrevFocus&&_stepPrevFocus.focus)_stepPrevFocus.focus();
  _stepPrevFocus=null;_stepI=-1;
}
document.addEventListener('keydown',function(e){
  var m=document.getElementById('stepModal');
  if(!m||!m.classList.contains('on'))return;
  if(e.key==='Escape')closeStep();
  else if(e.key==='ArrowLeft')stepMove(-1);
  else if(e.key==='ArrowRight')stepMove(1);
});
function toggleSvc(){var w=document.getElementById('svcWrap'),b=document.getElementById('svcToggle');if(!w||!b)return;var op=w.classList.toggle('open');b.setAttribute('aria-expanded',op);var x=b.querySelector('.svc-x');if(x)x.textContent=op?'閉じる ▴':'開く ▾';}
function openArt(id){const a=ART.find(x=>x.id===id);if(!a)return;const em=ytEmbed(a.video);document.getElementById('artBox').innerHTML=\`<span class="back" onclick="show('home')">${JA_UI.backToList}</span><div class="acov" style="\${cov(a)}"><span>\${cat(a.cat).name}</span></div><h1 class="atitle">\${a.title}</h1><div class="am"><span>${JA_UI.byline}</span><span>\${a.date}</span></div><p>\${a.ex}</p>\${em?\`<div class="vid"><iframe src="\${em}" allowfullscreen></iframe></div>\`:''}<div class="ablock"><div><b>${JA_UI.articleHelpful}</b><br><span style="color:var(--mut);font-size:14px">${JA_UI.articleHelpfulSub}</span></div><a class="btn btn-line" href="\${S.line}" target="_blank" rel='noopener'>${JA_UI.lineBtn}</a></div>\`;}

document.getElementById('brand').textContent=S.brand;document.getElementById('fName').textContent=S.brand;
const TOOLDD='<div class="navdd"><button class="navdd-b">${JA_UI.navddTool}</button><div class="navdd-m"><a href="translate-ja.html">${JA_UI.nav.translate}</a>'+${JSON.stringify(JA_UI.tools)}.map(function(t){return '<a href="'+t[1]+'">'+t[0]+'</a>';}).join("")+'</div></div>';
const SVCDD=\`<div class="navdd"><button class="navdd-b">${JA_UI.navddSvc}</button><div class="navdd-m"><a onclick="show('services');return false">${JA_UI.nav.services}</a><a onclick="show('process');return false">${JA_UI.nav.process}</a><a onclick="show('live');return false">${JA_UI.nav.live}</a><a onclick="show('invest');return false">${JA_UI.nav.invest}</a></div></div>\`;
const ABOUTDD=\`<div class="navdd"><button class="navdd-b">会社案内 ▾</button><div class="navdd-m"><a onclick="show('videos');return false">${JA_UI.nav.videos}</a><a data-v="about" onclick="show('about');return false">${JA_UI.nav.about}</a></div></div>\`;
document.getElementById('mainnav').innerHTML=[\`<a data-v="home" onclick="show('home');return false">${JA_UI.nav.home}</a>\`,\`<a href="properties-ja.html">物件情報</a>\`,\`<a href="tokyo-price-map-ja.html">相場マップ</a>\`,SVCDD,TOOLDD,\`<a data-v="faq" onclick="show('faq');return false">${JA_UI.nav.faq}</a>\`,\`<a onclick="show('feedback');return false">${JA_UI.nav.feedback}</a>\`,ABOUTDD].join('<span class="nsep">｜</span>');
function mi(p){return '<span class="mi"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+p+'</svg></span>';}
const MIC={home:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.7V21h14V9.7"/><path d="M9.5 21v-6h5v6"/>',bldg:'<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M9 7h1.5M13.5 7h1.5M9 11h1.5M13.5 11h1.5M9 15h1.5M13.5 15h1.5"/><path d="M10.5 21v-3h3v3"/>',pin:'<path d="M12 21s7-6.3 7-11.5A7 7 0 1 0 5 9.5C5 14.7 12 21 12 21z"/><circle cx="12" cy="9" r="2.5"/>',svc:'<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4V3h6v1"/><path d="M9 10h6M9 14h6M9 18h3"/>',tool:'<rect x="5" y="3" width="14" height="18" rx="2"/><rect x="8" y="6" width="8" height="3" rx="0.5"/><path d="M8.5 13h.01M12 13h.01M15.5 13h.01M8.5 17h.01M12 17h.01M15.5 17h.01"/>',faq:'<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.6 2.2c-.8.4-1.2 1-1.2 1.9"/><path d="M12 17h.01"/>',user:'<circle cx="12" cy="8" r="3.4"/><path d="M5 20c0-3.6 3.1-5.6 7-5.6s7 2 7 5.6"/>',chat:'<path d="M4 5h16v11H10l-4 4v-4H4z"/><path d="M8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01"/>'};
function mgrp(icon,label,items){return '<div class="mgroup"><button class="mg-h" type="button" onclick="this.parentNode.classList.toggle(\\'open\\')"><span class="mg-l">'+mi(icon)+label+'</span><span class="mg-a">▾</span></button><div class="mg-b">'+items+'</div></div>';}
document.getElementById('mnav').innerHTML=\`<a href="member-ja.html" style="color:#e11d48;font-weight:800">♥ ログイン／無料会員登録</a><a onclick="show('home');return false">\${mi(MIC.home)}${JA_UI.nav.home}</a><a href="properties-ja.html">\${mi(MIC.bldg)}物件情報</a><a href="tokyo-price-map-ja.html">\${mi(MIC.pin)}相場マップ</a>\`+mgrp(MIC.svc,'${JA_UI.mobileLabels.services}',\`<a onclick="show('services');return false">${JA_UI.nav.services}</a><a onclick="show('process');return false">${JA_UI.nav.process}</a><a onclick="show('live');return false">${JA_UI.nav.live}</a><a onclick="show('invest');return false">${JA_UI.nav.invest}</a>\`)+mgrp(MIC.tool,'${JA_UI.mobileLabels.tools}',[["${JA_UI.nav.translate}","translate-ja.html"],["住宅ローン試算","tool-loan-ja.html"],["購入費用","tool-cost-ja.html"],["仲介手数料","tool-agent-ja.html"],["利回り試算","tool-yield-ja.html"],["為替レート","tool-fx-ja.html"],["坪・畳換算","tool-area-ja.html"]].map(function(t){return '<a href="'+t[1]+'">'+t[0]+'</a>';}).join(""))+\`<a onclick="show('faq');return false">\${mi(MIC.faq)}${JA_UI.nav.faq}</a>\`+mgrp(MIC.user,'会社案内',\`<a onclick="show('videos');return false">${JA_UI.nav.videos}</a><a onclick="show('about');return false">${JA_UI.nav.about}</a>\`)+\`<a href="feedback-ja.html">\${mi(MIC.chat)}${JA_UI.nav.feedback}</a><a class="m-line" href="\${S.line}" target="_blank" rel='noopener'>\${mi(MIC.chat)}${JA_UI.lineBtn}</a>\`;
document.addEventListener('click',function(e){var f=e.target.closest&&e.target.closest('.ytf');if(f&&!f.dataset.l){f.dataset.l=1;f.innerHTML='<iframe src="https://www.youtube.com/embed/'+f.dataset.id+'?autoplay=1" title="${JA_UI.altVideo}" allow="autoplay;fullscreen" allowfullscreen style="width:100%;height:100%;border:0;display:block"></iframe>';}});
document.getElementById('catbar').innerHTML=\`<select class="catsel" id="catSelect" onchange="setCat(this.value||null)"><option value="">${JA_UI.catAll}</option>\`+CATS.map(c=>\`<option value="\${c.id}">\${c.name}</option>\`).join("")+\`</select>\`;
['lineTop','lineIntro','lineHome','lineP','lineL','lineI','lineA','lineFoot','lineSvc','lineFloat'].forEach(i=>{const e=document.getElementById(i);if(e)e.href=S.line;});
document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a");if(a&&a.href&&a.href.indexOf("lin.ee")>-1&&typeof gtag==="function"){gtag("event","line_click",{link_id:a.id||"",page:location.pathname});}});
document.getElementById('introSocs').innerHTML=socHTML();document.getElementById('aboutSocs').innerHTML=socHTML();document.getElementById('footSocs').innerHTML=socHTML();
document.getElementById('bio').innerHTML=S.bio.map(p=>\`<p style="margin-bottom:12px;color:#44403c">\${p}</p>\`).join("");
document.getElementById('lineId').textContent=S.lineId;
document.getElementById('qr').src="https://api.qrserver.com/v1/create-qr-code/?size=180x180&data="+encodeURIComponent(S.line);
const c=S.company;const ci=(l,v)=>\`<div class="ci"><span class="cl">\${l}</span><span class="cv">\${v}</span></div>\`;document.getElementById('company').innerHTML=ci('${JA_UI.companyLabels.company}','株式会社アンドプラス')+ci('${JA_UI.companyLabels.advisor}','周 欣妤 ／ Syu ShinYu ／ シュウ シンユウ')+ci('${JA_UI.companyLabels.license}',c.license)+ci('${JA_UI.companyLabels.addr}',c.addr)+ci('${JA_UI.companyLabels.mobile}',\`<a href="tel:\${c.mobile.replace(/[^0-9]/g,"")}">\${c.mobile}</a>\`)+ci('${JA_UI.companyLabels.tel}',\`<a href="tel:\${c.tel.replace(/[^0-9]/g,"")}">\${c.tel}</a>\`)+ci('${JA_UI.companyLabels.fax}',c.fax)+ci('${JA_UI.companyLabels.email}',\`<a href="mailto:\${c.email}">\${c.email}</a>\`)+ci('${JA_UI.companyLabels.hp}',\`<a href="\${c.hp}" target="_blank" rel='noopener'>\${c.hp}</a>\`);
document.getElementById('cp').textContent="© "+S.brand;
document.getElementById('steps').innerHTML=PROCESS.map((s,i)=>\`<div class="step"><span class="n">\${i+1}</span><div><h3>\${s[0]}</h3><p style="color:var(--mut);font-size:14px">\${s[1]}</p></div></div>\`).join("");
var hf=document.getElementById('flowGrid');
if(hf)hf.innerHTML=PROCESS.map((s,i)=>\`<button type="button" class="fstep" onclick="openStep(\${i})" aria-haspopup="dialog"><span class="fn">\${i+1}</span><div class="fb"><b>\${s[0]}</b></div></button>\`).join("");
document.getElementById('liveSvc').innerHTML=LIVE.map(t=>\`<div class="it"><span class="ck">✓</span>\${t}</div>\`).join("");
document.getElementById('invSvc').innerHTML=INV.map(t=>\`<div class="it"><span class="ck">✓</span>\${t}</div>\`).join("");
document.getElementById('faqs').innerHTML=FAQ.map(q=>\`<details class="faq"><summary>Q：\${q[0]}</summary><p>A：\${q[1]}</p></details>\`).join("");
render();
</script>

<!--comments--><script type="module" src="comments.js"></script>

<!--langswitch--><script>(function(){var p=location.pathname.split('/').pop()||'index.html';var isJa=(p==='ja.html');var isCn=(!isJa&&p.slice(-8)==='-cn.html');var twHref,cnHref;if(isJa){twHref='index.html';cnHref='index-cn.html';}else if(isCn){twHref=p.slice(0,-8)+'.html';cnHref=p;}else{twHref=p;cnHref=p.slice(0,-5)+'-cn.html';}var jaHrefSw='ja.html';var cur=isJa?'ja':(isCn?'cn':'tw');function mk(label,href,key){var a=document.createElement('a');a.href=href;a.target='_blank';a.rel='noopener';a.textContent=label;a.setAttribute('data-lang',key);var active=(key===cur);a.style.cssText='display:block;padding:9px 14px;font-size:14px;text-decoration:none;border-radius:8px;white-space:nowrap;'+(active?'color:#f43f5e;font-weight:700;background:#fff1f2':'color:#292524');if(active)a.setAttribute('aria-current','page');return a;}var wrap=document.createElement('div');wrap.style.cssText='position:relative;flex:0 0 auto';var btn=document.createElement('button');btn.type='button';btn.textContent=(innerWidth<=420?'':'🌐 ')+'Language';setTimeout(function(){if(innerWidth<=420){btn.style.padding=innerWidth<=380?'4px 6px':'5px 9px';btn.style.fontSize=innerWidth<=380?'11px':'12px'}},0);btn.setAttribute('aria-label','切換語言 / Language / 语言');btn.style.cssText='background:#fff;border:1px solid #e7e5e4;border-radius:999px;font-size:13px;font-weight:700;color:#57534e;padding:6px 12px;cursor:pointer;font-family:inherit;white-space:nowrap';var menu=document.createElement('div');menu.style.cssText='display:none;position:absolute;top:calc(100% + 6px);right:0;background:#fff;border:1px solid #e7e5e4;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.12);padding:6px;min-width:130px;z-index:200';menu.appendChild(mk('繁體中文',twHref,'tw'));menu.appendChild(mk('简体中文',cnHref,'cn'));menu.appendChild(mk('日本語',jaHrefSw,'ja'));menu.appendChild(mk('English','en.html','en'));btn.onclick=function(e){e.stopPropagation();menu.style.display=(menu.style.display==='block')?'none':'block';};document.addEventListener('click',function(){menu.style.display='none';});wrap.appendChild(btn);wrap.appendChild(menu);function insertInto(container,beforeEl){if(beforeEl&&beforeEl.parentNode===container){container.insertBefore(wrap,beforeEl);}else{container.appendChild(wrap);}}var hdRight=document.querySelector('header .hd-right');if(hdRight){var line2=hdRight.querySelector('.btn-line');insertInto(hdRight,line2);return;}var sbarRow=document.querySelector('.sbar .wrap')||document.querySelector('.sbar .in');if(sbarRow){sbarRow.appendChild(wrap);return;}wrap.style.cssText+=';position:fixed;top:10px;right:12px;z-index:210';document.body.appendChild(wrap);})();</script>`;

fs.writeFileSync(ROOT + "/ja.html", head + "\n" + body + "\n");
console.log("ja.html 已產生（完整版 SPA，" + ART_JA.length + " 篇文章）");
