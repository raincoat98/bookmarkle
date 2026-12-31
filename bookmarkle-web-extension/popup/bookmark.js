import { elements } from "./dom.js";
import { t } from "./i18n.js";
import { updateStatus } from "./status.js";
import { loadCurrentTabInfo } from "./tabs.js";
import { getTags } from "./tags.js";
import { getCollections, showCollectionModal } from "./collection.js";
import { bookmarkErrorMessage, confirmDuplicate } from "./duplicate.js";

let isSaving = false;
let userIsLoggedIn = false;

export function setUserLoggedIn(isLoggedIn) {
  userIsLoggedIn = isLoggedIn;
}

export function setSaveButtonState() {
  const { saveBookmarkBtn } = elements;
  if (!saveBookmarkBtn) return;
  saveBookmarkBtn.disabled = !userIsLoggedIn || isSaving;
}

export async function saveCurrentPageBookmark() {
  if (isSaving) return;
  if (!userIsLoggedIn) {
    updateStatus(await t("common.loginRequired"), "error");
    return;
  }

  isSaving = true;
  setSaveButtonState();
  const { saveBookmarkBtn } = elements;

  try {
    const tab = await loadCurrentTabInfo();
    if (!tab?.url || !tab.title) {
      updateStatus(await t("common.pageInfoError"), "error");
      return;
    }

    const { selectedCollectionId, collectionInput, memoTextarea } = elements;
    let collectionId = selectedCollectionId?.value || null;
    let collectionName = collectionInput?.value?.trim() || "";

    if (collectionName) {
      const parts = collectionName.split(/\s+/);
      // 첫 번째 부분이 단일 emoji/기호인 경우(surrogate pair 포함) 아이콘으로 간주
      if (parts.length > 1 && Array.from(parts[0]).length === 1) {
        collectionName = parts.slice(1).join(" ");
      }
    }

    if (collectionName && !collectionId) {
      const existingCollection = getCollections().find(
        (col) => col.name.toLowerCase() === collectionName.toLowerCase()
      );

      if (!existingCollection) {
        updateStatus(await t("common.collectionRequired"), "error");
        showCollectionModal(collectionName);
        return;
      }
      collectionId = existingCollection.id;
    }

    const bookmarkData = {
      description: memoTextarea?.value?.trim() || "",
      collection: collectionId,
      tags: getTags(),
    };

    saveBookmarkBtn.textContent = await t("bookmark.saving");
    let response = await chrome.runtime.sendMessage({
      type: "SAVE_BOOKMARK",
      tabId: tab.id,
      url: tab.url,
      bookmarkData,
    });

    let choice = "save";
    if (response?.duplicate) {
      ({ result: response, choice } = await confirmDuplicate(tab.id, response));
    }

    if (!response?.success) {
      updateStatus(await bookmarkErrorMessage(response), "error");
    } else if (choice === "save") {
      updateStatus(await t("common.bookmarkSaved"), "success");
    }
  } catch (error) {
    console.error("북마크 저장 실패:", error);
    updateStatus(await bookmarkErrorMessage(error), "error");
  } finally {
    saveBookmarkBtn.textContent = await t("bookmark.saveBookmark");
    isSaving = false;
    setSaveButtonState();
    if (!document.activeElement || document.activeElement === document.body) {
      saveBookmarkBtn.focus();
    }
  }
}

export async function copyCurrentUrl() {
  const { currentPageInput } = elements;
  if (!currentPageInput || !currentPageInput.value) {
    updateStatus(await t("common.urlCopyError"), "error");
    return;
  }

  navigator.clipboard
    .writeText(currentPageInput.value)
    .then(async () => updateStatus(await t("common.urlCopied"), "success"))
    .catch(async (error) => {
      console.error("URL 복사 실패:", error);
      updateStatus(await t("common.urlCopyFailed"), "error");
    });
}

export async function loadCurrentTabInfoToInput() {
  try {
    const currentTabInfo = await loadCurrentTabInfo();
    if (currentTabInfo && elements.currentPageInput) {
      elements.currentPageInput.value = currentTabInfo.url || "";
    }
  } catch (error) {
    console.error("현재 탭 정보 로드 실패:", error);
    updateStatus("현재 탭 정보를 가져오지 못했습니다.", "error");
  }
}
