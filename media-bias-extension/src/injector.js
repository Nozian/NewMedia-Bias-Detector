// injector.js v5.0 — 2段階ホバー / 黒グレー基調

// ━━ AI定義 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const AI_LIST = [
  { id:"chatgpt",    name:"ChatGPT",    icon:"✦", bg:"#10a37f", desc:"文章読解",          url:p=>"https://chatgpt.com/?q="+encodeURIComponent(p) },
  { id:"perplexity", name:"Perplexity", icon:"◎", bg:"#20808d", desc:"ソース付き検索",    url:p=>"https://www.perplexity.ai/?q="+encodeURIComponent(p) },
  { id:"grok",       name:"Grok",       icon:"𝕏", bg:"#1a1a1a", desc:"リアルタイム情報",  url:p=>"https://grok.com/?q="+encodeURIComponent(p) },
];
const SEARCH_LIST = [
  { id:"google",     name:"Google",     icon:"G", bg:"#4285f4", desc:"検索で調べる",            url:q=>"https://www.google.com/search?q="+encodeURIComponent(q) },
  { id:"duckduckgo", name:"DuckDuckGo", icon:"D", bg:"#de5833", desc:"プライバシー重視の検索",  url:q=>"https://duckduckgo.com/?q="+encodeURIComponent(q) },
];

// ━━ プロンプト & 検索クエリ ━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const BIAS_PROMPT = (t,u) =>
`以下のニュース記事の政治的バイアスを分析してください。

【タイトル】${t}
【URL】${u}

① 政治的立場の判定（極左〜極右）と確信度(%)
② バイアスの根拠（語彙・フレーミング・強調点を3点）
③ フレーミング分析
④ 欠けている視点
⑤ 感情的・偏向的な語句
⑥ このメディアの一般的な傾向
※バイアスの有無と事実の正確さは別問題です。`;

const FACT_PROMPT = (t,u) =>
`以下のニュース記事のファクトチェックをしてください。

【タイトル】${t}
【URL】${u}

① 主要な主張の検証（根拠とともに評価）
② 誤解を招く可能性のある表現
③ 重要なのに省かれている情報
④ 情報源の信頼性
⑤ 総合評価（真実／概ね真実／部分的に真実／誤解を招く／虚偽）
⑥ 検証に役立つ一次情報源`;

const CLAIM_PROMPT = (h,x) =>
`以下のXの投稿について、主張のバイアスと事実性を分析してください。

【投稿者】${h}
【投稿内容】
${x}

① 主要な主張・立場の整理
② 政治的バイアスの分析
③ 事実確認が必要な主張
④ 使われている論法・レトリック
⑤ 反論・別の視点
⑥ 総合的な信頼性の評価`;

const SUMMARY_PROMPT = (t,u) =>
`以下のニュース記事を要約してください。

【タイトル】${t}
【URL】${u}

① 3行サマリー（最も重要なポイントを簡潔に）
② 5W1H（いつ・どこで・誰が・何を・なぜ・どのように）
③ 詳細の要点（箇条書きで5点以内）
④ この記事のポイント・注目点
⑤ 背景・前提知識（必要な場合）`;

const TWEET_SUMMARY_PROMPT = (h,x) =>
`以下のXの投稿（スレッドの場合は全体）を要約してください。

【投稿者】${h}
【投稿内容】
${x}

① 一言サマリー
② 主要なポイント（箇条書き）
③ 投稿の意図・文脈`;

const BIAS_QUERY  = (t)   => `${t} メディア 政治的立場 バイアス`;
const FACT_QUERY  = (t)   => `${t} ファクトチェック 事実確認`;
const CLAIM_QUERY = (h,x) => `${h} ${x.slice(0,40)} 事実確認`;
const SUMMARY_QUERY = (t) => `${t} 要約 まとめ`;

// ━━ UI生成 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// AI/検索の1行
function makeAiItem(item, payload) {
  const el = document.createElement("a");
  el.className = "mba-ai-item";
  el.href = "#";
  el.innerHTML = `
    <span class="mba-ai-icon" style="background:${item.bg}">${item.icon}</span>
    <span class="mba-ai-text">
      <span class="mba-ai-name">${item.name}</span>
      <span class="mba-ai-desc">${item.desc}</span>
    </span>
  `;
  el.addEventListener("click", e => {
    e.preventDefault(); e.stopPropagation();
    window.open(item.url(payload), "_blank", "noopener");
  });
  return el;
}

// トリガーボタン（ホバーでサブメニュー展開）
// prompt: AI用 / query: 検索用
// サブメニューはbody直下にfixedで配置し、座標をJSで計算する
// （Xなどのスタッキングコンテキストに埋もれるのを防ぐ）
function makeTrigger(label, icon, prompt, query) {
  const trigger = document.createElement("div");
  trigger.className = "mba-trigger";
  trigger.innerHTML = `<em class="mba-trigger-icon">${icon}</em>${label}<em class="mba-trigger-caret">▾</em>`;

  // サブメニューはbody直下に置く
  const submenu = document.createElement("div");
  submenu.className = "mba-submenu";
  AI_LIST.forEach(ai => submenu.appendChild(makeAiItem(ai, prompt)));
  const sep = document.createElement("div");
  sep.className = "mba-ai-sep";
  submenu.appendChild(sep);
  SEARCH_LIST.forEach(s => submenu.appendChild(makeAiItem(s, query)));
  document.body.appendChild(submenu);

  let hideTimer = null;

  const positionAndOpen = () => {
    clearTimeout(hideTimer);
    // 一旦表示してサイズを測る
    submenu.style.visibility = "hidden";
    submenu.classList.add("mba-open");
    const tRect = trigger.getBoundingClientRect();
    const mW = submenu.offsetWidth || 210;
    const mH = submenu.offsetHeight || 200;

    // 横位置：基本はトリガー左端、右端で切れるなら右寄せ
    let left = tRect.left;
    if (left + mW > window.innerWidth - 8) {
      left = tRect.right - mW;
    }
    if (left < 8) left = 8;

    // 縦位置：基本はトリガー下、下が切れるなら上に出す
    let top = tRect.bottom + 5;
    let flipUp = false;
    if (top + mH > window.innerHeight - 8) {
      top = tRect.top - mH - 5;
      flipUp = true;
    }
    if (top < 8) top = 8;

    submenu.style.left = left + "px";
    submenu.style.top = top + "px";
    submenu.classList.toggle("mba-flip-up", flipUp);
    submenu.style.visibility = "";
  };

  const scheduleHide = () => {
    hideTimer = setTimeout(() => submenu.classList.remove("mba-open"), 250);
  };

  trigger.addEventListener("mouseenter", positionAndOpen);
  trigger.addEventListener("mouseleave", scheduleHide);
  submenu.addEventListener("mouseenter", () => clearTimeout(hideTimer));
  submenu.addEventListener("mouseleave", scheduleHide);

  // トリガーが削除されたらサブメニューも消す（DOM掃除）
  trigger._mbaSubmenu = submenu;

  return trigger;
}

function makeWrap(extraClass = "") {
  const wrap = document.createElement("div");
  wrap.className = "mba-wrap" + (extraClass ? " " + extraClass : "");
  wrap.setAttribute("data-mba", "1");
  return wrap;
}

// 記事用
function makeArticlePanel(title, url, extraClass = "") {
  const wrap = makeWrap(extraClass);
  wrap.appendChild(makeTrigger("要約", "📄", SUMMARY_PROMPT(title, url), SUMMARY_QUERY(title)));
  wrap.appendChild(makeTrigger("バイアス分析", "⚖", BIAS_PROMPT(title, url), BIAS_QUERY(title)));
  wrap.appendChild(makeTrigger("ファクトチェック", "✓", FACT_PROMPT(title, url), FACT_QUERY(title)));
  return wrap;
}

// ツイート用
function makeTweetPanel(handle, text, linkUrl, linkTitle) {
  const wrap = makeWrap("mba-tweet-wrap");
  wrap.appendChild(makeTrigger("要約", "📄", TWEET_SUMMARY_PROMPT(handle, text), SUMMARY_QUERY(text.slice(0,40))));
  wrap.appendChild(makeTrigger("主張を分析", "💬", CLAIM_PROMPT(handle, text), CLAIM_QUERY(handle, text)));
  if (linkUrl) {
    const t = linkTitle || text.slice(0, 80);
    wrap.appendChild(makeTrigger("記事を分析", "⚖", BIAS_PROMPT(t, linkUrl), BIAS_QUERY(t)));
  }
  return wrap;
}

// ━━ ホバー制御 ━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function attachHover(triggerEl, wrapEl) {
  let timer = null;
  const show = () => { clearTimeout(timer); wrapEl.classList.add("mba-visible"); };
  const hide = () => { timer = setTimeout(() => wrapEl.classList.remove("mba-visible"), 350); };
  triggerEl.addEventListener("mouseenter", show);
  triggerEl.addEventListener("mouseleave", hide);
  wrapEl.addEventListener("mouseenter", show);
  wrapEl.addEventListener("mouseleave", hide);
}

function alreadyDone(el) { return !!el.querySelector("[data-mba]"); }

// ━━ サイト別インジェクト ━━━━━━━━━━━━━━━━━━━━━━━━━━━━

function injectGoogleNews() {
  document.querySelectorAll("article").forEach(article => {
    if (alreadyDone(article)) return;
    const a = article.querySelector("a[href]");
    if (!a) return;
    const title =
      article.querySelector("h3, h4, [class*='DY5T1d'], [class*='JtKRv']")?.textContent?.trim() || a.textContent?.trim();
    const url = a.href;
    if (!title || title.length < 3 || !url?.startsWith("http")) return;
    const p = makeArticlePanel(title, url);
    article.appendChild(p);
    attachHover(article, p);
  });
  document.querySelectorAll("a[href*='./articles/'], a[href*='/articles/'], a[data-n-tid]").forEach(a => {
    const card = a.closest("[jsname], [jscontroller], [data-ved]");
    if (!card || alreadyDone(card) || a.closest("article")) return;
    const title = a.querySelector("h3, h4, [class*='JtKRv']")?.textContent?.trim() || a.textContent?.trim();
    const url = a.href;
    if (!title || title.length < 3 || !url?.startsWith("http")) return;
    const p = makeArticlePanel(title, url);
    card.appendChild(p);
    attachHover(card, p);
  });
}

function injectYahooNews() {
  [".newsFeed_item","li[class*='topicsList']","[class*='Card']",".topics_item","[class*='gridItem']","[class*='StreamItem']","li[class*='sc-']"].forEach(sel => {
    document.querySelectorAll(sel).forEach(item => {
      if (alreadyDone(item)) return;
      const a = item.querySelector("a[href*='/articles/'], a[href*='news.yahoo'], a[href*='headlines']");
      if (!a) return;
      const title = item.querySelector("strong, p, [class*='title'], [class*='Title'], h3, h2")?.textContent?.trim() || a.textContent?.trim();
      const url = a.href;
      if (!title || title.length < 3 || !url?.startsWith("http")) return;
      const p = makeArticlePanel(title, url);
      item.appendChild(p);
      attachHover(item, p);
    });
  });
}

function injectTwitter() {
  document.querySelectorAll("article[data-testid='tweet']").forEach(tweet => {
    if (alreadyDone(tweet)) return;
    const text = tweet.querySelector("[data-testid='tweetText']")?.textContent?.trim() || "";
    if (!text) return;
    const handle = tweet.querySelector("[data-testid='User-Name']")?.textContent?.trim()?.split("\n")?.[0] || "不明";
    const extLink = [...tweet.querySelectorAll("a[href]")].find(a => {
      const h = a.href;
      return h.startsWith("http") && !h.includes("twitter.com") && !h.includes("x.com") && !h.includes("/photo/");
    });
    const cardTitle = tweet.querySelector("[data-testid='card.wrapper'] [data-testid='app-text-transition-container'] span")?.textContent?.trim();
    const p = makeTweetPanel(handle, text, extLink?.href, cardTitle);
    const actionBar = tweet.querySelector("[role='group']");
    if (actionBar) actionBar.parentNode.insertBefore(p, actionBar);
    else tweet.appendChild(p);
    attachHover(tweet, p);
  });
}

function injectGoogleSearch() {
  document.querySelectorAll("#search .g").forEach(block => {
    if (alreadyDone(block)) return;
    const a = block.querySelector("a[href]:not([href^='/search']):not([href^='#'])");
    if (!a) return;
    const title = block.querySelector("h3")?.textContent?.trim() || a.textContent?.trim();
    const url = a.href;
    if (!title || !url?.startsWith("http") || url.includes("google.com")) return;
    const p = makeArticlePanel(title, url);
    block.appendChild(p);
    attachHover(block, p);
  });
}

// ━━ フローティングバー ━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const NEWS_DOMAINS = [
  "sankei.com","asahi.com","mainichi.jp","yomiuri.co.jp","nhk.or.jp",
  "nikkei.com","jiji.com","kyodo.co.jp","reuters.com","bloomberg.co.jp",
  "bbc.com","cnn.co.jp","huffingtonpost.jp","buzzfeed.com",
  "47news.jp","tokyo-np.co.jp","nikkan-gendai.com","bunshun.jp",
  "president.jp","newsweekjapan.jp","forbesjapan.com","news.yahoo.co.jp",
];

function injectFloatingBar() {
  if (document.querySelector(".mba-floating")) return;
  const host = location.hostname.replace(/^www\./, "");
  const isYahooArticle = host === "news.yahoo.co.jp" && location.pathname.includes("/articles/");
  const isNewsSite = NEWS_DOMAINS.some(d => host.includes(d) && d !== "news.yahoo.co.jp");
  if (!isYahooArticle && !isNewsSite) return;

  const title = document.title;
  const url = location.href;

  const bar = document.createElement("div");
  bar.className = "mba-floating";

  const label = document.createElement("span");
  label.className = "mba-floating-label";
  label.textContent = "Analyze";
  bar.appendChild(label);

  const wrap = makeWrap();
  wrap.appendChild(makeTrigger("要約", "📄", SUMMARY_PROMPT(title, url), SUMMARY_QUERY(title)));
  wrap.appendChild(makeTrigger("バイアス分析", "⚖", BIAS_PROMPT(title, url), BIAS_QUERY(title)));
  wrap.appendChild(makeTrigger("ファクトチェック", "✓", FACT_PROMPT(title, url), FACT_QUERY(title)));
  bar.appendChild(wrap);

  const close = document.createElement("button");
  close.className = "mba-floating-close";
  close.textContent = "×";
  close.addEventListener("click", () => bar.remove());
  bar.appendChild(close);

  document.body.appendChild(bar);
}

// ━━ エントリーポイント ━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const INJECT_MAP = {
  "news.google.com":  injectGoogleNews,
  "news.yahoo.co.jp": injectYahooNews,
  "twitter.com":      injectTwitter,
  "x.com":            injectTwitter,
  "www.google.com":   injectGoogleSearch,
};

function run() {
  const fn = INJECT_MAP[location.hostname];
  if (fn) {
    fn();
    let t = null;
    new MutationObserver(() => { clearTimeout(t); t = setTimeout(fn, 400); })
      .observe(document.body, { childList: true, subtree: true });
  }
  injectFloatingBar();

  // 孤児サブメニュー掃除：対応するトリガーがDOMから消えたサブメニューを除去
  setInterval(() => {
    document.querySelectorAll(".mba-submenu").forEach(menu => {
      // openでないサブメニューのうち、トリガーが切れたものは消す
      const stillLinked = [...document.querySelectorAll(".mba-trigger")]
        .some(tr => tr._mbaSubmenu === menu);
      if (!stillLinked && !menu.classList.contains("mba-open")) {
        menu.remove();
      }
    });
  }, 3000);

  // スクロール時は開いてるサブメニューを閉じる（位置ズレ防止）
  window.addEventListener("scroll", () => {
    document.querySelectorAll(".mba-submenu.mba-open").forEach(m => m.classList.remove("mba-open"));
  }, { passive: true });
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run);
else run();
