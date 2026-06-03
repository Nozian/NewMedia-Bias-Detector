// content.js — ページから記事本文を抽出する

function extractArticleText() {
  const SELECTORS = [
    ".article-body", ".article_body", ".article-text", ".article-text-block",
    ".ArticleText", ".article-section", ".content--detail-body",
    ".article-body__text", ".article-body-inner",
    "article", '[role="main"]', ".article", ".post-body",
    ".entry-content", ".news-article", "main",
  ];

  let text = "";
  for (const sel of SELECTORS) {
    const el = document.querySelector(sel);
    if (el) {
      const candidate = el.innerText?.trim() || "";
      if (candidate.length > 200) { text = candidate; break; }
    }
  }

  if (!text || text.length < 200) {
    const clone = document.body.cloneNode(true);
    clone.querySelectorAll(
      "header,footer,nav,aside,script,style,noscript,.ad,.ads,.sidebar,.comment,.related,.recommend,.sns,.share,.breadcrumb,.menu"
    ).forEach(el => el.remove());
    text = clone.innerText?.replace(/\s{3,}/g, "\n\n").trim() || "";
  }

  return {
    url: location.href,
    title: document.title || "",
    text: text.slice(0, 3000), // ChatGPTのURL長さ制限を考慮して短めに
    textLength: text.length,
  };
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "EXTRACT_ARTICLE") {
    try {
      sendResponse({ success: true, data: extractArticleText() });
    } catch (e) {
      sendResponse({ success: false, error: e.message });
    }
  }
  return true;
});
