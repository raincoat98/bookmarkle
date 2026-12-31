const DEFAULT_URL = "https://www.bookmarkle.app";

const titleEl = document.getElementById("statusTitle");
const descEl = document.getElementById("statusDesc");
const actionsEl = document.getElementById("offlineActions");
const retryBtn = document.getElementById("retryBtn");
const optionsBtn = document.getElementById("optionsBtn");

let currentTargetUrl = DEFAULT_URL;

function showFallback(message) {
  titleEl.textContent = "오프라인이거나 연결이 지연됩니다";
  descEl.textContent = message;
  actionsEl.hidden = false;
}

function redirectTo(targetUrl) {
  currentTargetUrl = targetUrl;
  actionsEl.hidden = true;
  titleEl.textContent = "북마클 여는 중…";
  descEl.textContent = "저장한 대시보드로 이동하고 있습니다.";

  if (!navigator.onLine) {
    showFallback("인터넷 연결을 확인한 뒤 다시 시도해주세요.");
    return;
  }

  // 연결 지연으로 흰 화면에 갇히는 상황을 방지하기 위한 안내 타이머
  const fallbackTimer = setTimeout(() => {
    showFallback(`${targetUrl} 응답이 늦어지고 있습니다.`);
  }, 4000);

  window.addEventListener("pagehide", () => clearTimeout(fallbackTimer), { once: true });
  window.location.replace(targetUrl);
}

retryBtn.addEventListener("click", () => redirectTo(currentTargetUrl));
optionsBtn.addEventListener("click", () => {
  if (chrome.runtime.openOptionsPage) {
    chrome.runtime.openOptionsPage();
  }
});

chrome.storage.local.get(["customNewTabUrl"], (result) => {
  const customUrl = result.customNewTabUrl?.trim() || "";
  let targetUrl = DEFAULT_URL;
  if (customUrl) {
    try {
      const parsed = new URL(customUrl);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        targetUrl = parsed.href;
      }
    } catch {
      targetUrl = DEFAULT_URL;
    }
  }
  redirectTo(targetUrl);
});
