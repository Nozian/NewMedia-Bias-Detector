// popup.js — ポップアップからの手動分析（現在のページ）

const BIAS_PROMPT = (title, url, text) => `以下のニュース記事の政治的バイアスを分析してください。

【記事タイトル】${title}
【URL】${url}
【本文抜粋】
${text}

1. 政治的立場の判定（極左〜極右）と確信度
2. バイアスの根拠（語彙・フレーミング・強調点を3点）
3. フレーミング分析
4. 欠けている視点
5. 感情的・偏向的な語句
6. このメディアの傾向`;

const analyzeBtn = document.getElementById("analyzeBtn");
const statusEl   = document.getElementById("status");

analyzeBtn.addEventListener("click", async () => {
  analyzeBtn.disabled = true;
  setStatus("記事を取得中...", false);

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) throw new Error("タブが取得できませんでした");

    let extracted;
    try {
      extracted = await sendMsg(tab.id, { type: "EXTRACT_ARTICLE" });
    } catch {
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ["src/content.js"] });
      extracted = await sendMsg(tab.id, { type: "EXTRACT_ARTICLE" });
    }

    if (!extracted?.text || extracted.text.length < 80) {
      throw new Error("記事本文を取得できませんでした");
    }

    const prompt = BIAS_PROMPT(extracted.title, extracted.url, extracted.text.slice(0, 2000));
    window.open("https://chatgpt.com/?q=" + encodeURIComponent(prompt), "_blank");
    setStatus(`✓ ChatGPTで開きました`, true, "success");

  } catch (e) {
    setStatus(e.message || "エラーが発生しました", true, "error");
  } finally {
    analyzeBtn.disabled = false;
  }
});

function sendMsg(tabId, message) {
  return new Promise((resolve, reject) => {
    chrome.tabs.sendMessage(tabId, message, res => {
      if (chrome.runtime.lastError) reject(new Error(chrome.runtime.lastError.message));
      else if (!res?.success) reject(new Error(res?.error || "失敗"));
      else resolve(res.data);
    });
  });
}

function setStatus(msg, show, type = "") {
  statusEl.style.display = show ? "block" : "none";
  statusEl.className = "status " + type;
  statusEl.textContent = msg;
}
