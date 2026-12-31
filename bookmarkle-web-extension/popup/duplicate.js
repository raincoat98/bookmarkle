import { getCurrentLanguage, t } from "./i18n.js";

export function bookmarkErrorMessage(response, fallback = "common.bookmarkSaveError", lang) {
  if (response?.errorKey) return t(response.errorKey, lang);
  return response?.error || response?.message || t(fallback, lang);
}

async function chooseDuplicate(duplicate, lang) {
  document.documentElement.lang = lang;
  const dialog = document.getElementById("duplicateDialog");
  const collection = duplicate.collectionName || await t(
    duplicate.collectionId ? "duplicate.missingCollection" : "duplicate.unfiled",
    lang
  );
  const labels = {
    duplicateHeading: await t("duplicate.heading", lang),
    duplicateTitle: duplicate.title,
    duplicateCollectionLabel: await t("bookmark.collection", lang),
    duplicateCollection: collection,
    openDuplicateBtn: await t("duplicate.open", lang),
    saveDuplicateBtn: await t("duplicate.saveAnyway", lang),
    cancelDuplicateBtn: await t("collection.cancel", lang),
  };
  for (const [id, text] of Object.entries(labels)) {
    document.getElementById(id).textContent = text;
  }

  dialog.returnValue = "cancel";
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener("close", () => resolve(dialog.returnValue), { once: true });
  });
}

async function resolveDuplicate(tabId, confirmationId, choice) {
  let result;
  try {
    result = await chrome.runtime.sendMessage({
      type: "RESOLVE_BOOKMARK_DUPLICATE",
      tabId,
      confirmationId,
      choice,
    });
  } catch (error) {
    console.error("북마크 확인 요청 실패:", error);
  }
  if (choice === "cancel") return { success: true };
  if (choice === "open" && !result?.success && !result?.errorKey) {
    return { success: false, errorKey: "duplicate.openError" };
  }
  return result;
}

export async function confirmDuplicate(tabId, { duplicate, confirmationId }) {
  const choice = await chooseDuplicate(duplicate, await getCurrentLanguage());
  return { choice, result: await resolveDuplicate(tabId, confirmationId, choice) };
}

export async function showQuickDuplicate(tabId, confirmationId) {
  const status = document.getElementById("quickDuplicateStatus");
  document.body.classList.add("quick-duplicate-page");
  const lang = await getCurrentLanguage();
  document.documentElement.lang = lang;
  document.title = await t("duplicate.heading", lang);
  status.textContent = await t("common.loading", lang);
  status.hidden = false;

  try {
    const response = await chrome.runtime.sendMessage({
      type: "GET_BOOKMARK_DUPLICATE",
      tabId,
      confirmationId,
    });
    if (!response?.duplicate) {
      status.textContent = await bookmarkErrorMessage(response, "common.bookmarkSaveError", lang);
      status.classList.add("error");
      return;
    }

    status.hidden = true;
    const choice = await chooseDuplicate(response.duplicate, lang);
    status.textContent = await t(choice === "save" ? "bookmark.saving" : "common.loading", lang);
    status.hidden = false;
    const result = await resolveDuplicate(tabId, confirmationId, choice);
    if (result?.success) {
      window.close();
    } else {
      status.textContent = await bookmarkErrorMessage(
        result, choice === "open" ? "duplicate.openError" : "common.bookmarkSaveError", lang
      );
      status.classList.add("error");
    }
  } catch (error) {
    console.error("빠른 실행 모드 북마크 확인 실패:", error);
    status.textContent = await t("common.bookmarkSaveError", lang);
    status.classList.add("error");
    status.hidden = false;
  }
}
