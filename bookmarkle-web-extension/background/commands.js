import { restoreUserInfo } from "./auth.js";
import { DASHBOARD_URL } from "./constants.js";
import { currentUser } from "./state.js";
import { saveBookmark, saveLinkBookmark, searchUserBookmarks } from "./bookmark.js";

function showBadge(text, color) {
  chrome.action.setBadgeText({ text });
  chrome.action.setBadgeBackgroundColor({ color });
  setTimeout(() => chrome.action.setBadgeText({ text: "" }), 2000);
}

function escapeXml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function notify(title, message) {
  chrome.notifications.create({
    type: "basic",
    iconUrl: "icons/icon128.png",
    title,
    message,
  });
}

export async function quickSaveTab(tab) {
  if (!tab?.id || !tab.url) return;
  if (!currentUser) {
    await restoreUserInfo();
  }
  if (!currentUser?.uid) {
    notify("북마클", "확장 프로그램에서 먼저 로그인해주세요.");
    return;
  }

  const saveResult = await saveBookmark({ tabId: tab.id, url: tab.url });
  if (saveResult.duplicate) {
    const promptUrl = new URL(chrome.runtime.getURL("popup.html"));
    promptUrl.searchParams.set("tab", tab.id);
    promptUrl.searchParams.set("confirmation", saveResult.confirmationId);
    await chrome.windows.create({
      type: "popup",
      url: promptUrl.href,
      width: 390,
      height: 420,
      focused: true,
    });
  } else if (saveResult.success) {
    showBadge("✓", "#4CAF50");
  } else {
    showBadge("✕", "#F44336");
    if (saveResult.error) notify("북마클", saveResult.error);
  }
}

export async function quickSaveLink(url, title, windowId) {
  if (!url) return;
  if (!currentUser) {
    await restoreUserInfo();
  }
  if (!currentUser?.uid) {
    notify("북마클", "확장 프로그램에서 먼저 로그인해주세요.");
    return;
  }

  const result = await saveLinkBookmark({ url, title, windowId });
  if (result.duplicate) {
    showBadge("!", "#F59E0B");
    notify("북마클", `이미 저장된 링크입니다: ${result.duplicate.title}`);
  } else if (result.success) {
    showBadge("✓", "#4CAF50");
  } else {
    showBadge("✕", "#F44336");
    if (result.error) notify("북마클", result.error);
  }
}

export function setupCommandHandlers() {
  chrome.commands?.onCommand?.addListener(async (command) => {
    try {
      if (command === "save-current-page") {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (tab) await quickSaveTab(tab);
      } else if (command === "open-dashboard") {
        await chrome.tabs.create({ url: DASHBOARD_URL });
      }
    } catch (error) {
      console.error("단축키 처리 오류:", error);
      showBadge("✕", "#F44336");
    }
  });
}

export function setupOmniboxHandlers() {
  if (!chrome.omnibox) return;

  chrome.omnibox.setDefaultSuggestion({
    description: "북마클 검색: <match>%s</match> (Enter로 대시보드 검색)",
  });

  chrome.omnibox.onInputChanged.addListener(async (text, suggest) => {
    try {
      const results = await searchUserBookmarks(text, 6);
      suggest(
        results.map((item) => ({
          content: item.url,
          description: `${escapeXml(item.title)} <dim>— ${escapeXml(item.url)}</dim>`,
        }))
      );
    } catch (error) {
      console.warn("Omnibox 검색 오류:", error);
    }
  });

  chrome.omnibox.onInputEntered.addListener((text, disposition) => {
    const trimmed = (text || "").trim();
    const targetUrl = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `${DASHBOARD_URL}/bookmarks?q=${encodeURIComponent(trimmed)}`;

    if (disposition === "currentTab") {
      chrome.tabs.update({ url: targetUrl });
    } else {
      chrome.tabs.create({ url: targetUrl, active: disposition === "newForegroundTab" });
    }
  });
}
