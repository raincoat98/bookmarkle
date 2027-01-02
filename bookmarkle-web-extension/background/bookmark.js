import { ensureFreshToken } from "./auth.js";
import { currentUser, currentIdToken } from "./state.js";
import { addFirestoreDocument, runFirestoreQuery } from "./firestore.js";
import { sendBookmarkSavedNotification } from "./notifications.js";
import { resolveFaviconUrl } from "./utils.js";

const staleTarget = { success: false, errorKey: "duplicate.staleTarget" };
const confirmationKey = (tabId) => `bookmarkDuplicate:${tabId}`;
let saveQueue = Promise.resolve();

function canonicalHttpUrl(value) {
  const input = value?.trim();
  if (!input) return null;
  // Legacy imports can store a bare address; interpret it the same way as the dashboard.
  const url = /^[a-z][a-z0-9+.-]*:(?!\d)/i.test(input) ? input : `https://${input}`;
  if (!/^https?:\/\//i.test(url)) return null;
  try {
    return new URL(url).href;
  } catch {
    return null;
  }
}

async function getMatchingTab(tabId, url) {
  try {
    const tab = await chrome.tabs.get(tabId);
    return tab.url === url ? tab : null;
  } catch {
    return null;
  }
}

async function findDuplicate(url, userId, idToken) {
  const canonical = canonicalHttpUrl(url);
  if (!canonical) return null;

  // Older records may store unnormalized URLs, so a Firestore URL equality
  // filter would miss some matches. Read only the owner's fields we need.
  const rows = await runFirestoreQuery("bookmarks", "userId", "EQUAL", userId, idToken, {
    fields: ["url", "deletedAt", "title", "collection"],
  });
  for (const { document } of rows) {
    const fields = document?.fields;
    const savedUrl = fields?.url?.stringValue;
    if (!savedUrl || fields.deletedAt?.timestampValue || canonicalHttpUrl(savedUrl) !== canonical) {
      continue;
    }

    const collectionId = fields.collection?.stringValue || null;
    let collectionName = null;
    if (collectionId) {
      const collections = await runFirestoreQuery("collections", "userId", "EQUAL", userId, idToken, {
        fields: ["name"],
      });
      collectionName = collections.find(({ document: collection }) =>
        collection?.name.split("/").pop() === collectionId
      )?.document.fields?.name?.stringValue || null;
    }

    return {
      title: fields.title?.stringValue || savedUrl,
      url: savedUrl,
      collectionId,
      collectionName,
    };
  }
  return null;
}

function buildBookmarkData(tab, userId, extraData = {}) {
  const now = new Date();
  return {
    title: tab.title,
    url: tab.url,
    description: extraData.description || "",
    favicon:
      typeof extraData.favicon === "string" && extraData.favicon.trim()
        ? extraData.favicon.trim()
        : resolveFaviconUrl(tab.url, tab.favIconUrl),
    collection:
      typeof extraData.collection === "string" && extraData.collection.length
        ? extraData.collection
        : null,
    order: 0,
    userId,
    createdAt: now,
    updatedAt: now,
    tags: Array.isArray(extraData.tags)
      ? extraData.tags.filter(
          (tag) => typeof tag === "string" && tag.trim().length > 0
        )
      : [],
    isFavorite: false,
  };
}

async function persistBookmark(tab, userId, extraData) {
  const data = buildBookmarkData(tab, userId, extraData);
  const response = await addFirestoreDocument("bookmarks", data, currentIdToken);
  return { success: true, bookmarkId: response.name?.split("/").pop(), savedTab: tab, userId };
}

async function saveInOrder(save) {
  // Keep check and write ordered across both extension entry points.
  const next = saveQueue.then(save);
  saveQueue = next.then(() => {}, () => {});
  try {
    const { savedTab, userId, ...result } = await next;
    if (savedTab && currentUser?.uid === userId) {
      await sendBookmarkSavedNotification(result.bookmarkId, savedTab.title, savedTab.url);
    }
    return result;
  } catch (error) {
    console.error("❌ 북마크 저장 실패:", error);
    return { success: false, error: error.message };
  }
}

export function saveBookmark({ tabId, url, bookmarkData = {} }) {
  return saveInOrder(async () => {
    if (!(await ensureFreshToken()) || !currentUser?.uid || !currentIdToken) {
      return {
        success: false,
        error: !currentUser
          ? "확장 프로그램에서 먼저 로그인해주세요."
          : "인증이 만료되었습니다. 다시 로그인해주세요.",
      };
    }

    const userId = currentUser.uid;
    const idToken = currentIdToken;
    const tab = await getMatchingTab(tabId, url);
    if (!tab) return staleTarget;
    if (!tab.url || !tab.title) {
      return { success: false, errorKey: "common.pageInfoError" };
    }
    if (/^(chrome|edge|about):/.test(tab.url)) {
      return { success: false, errorKey: "duplicate.unsupportedPage" };
    }

    if (currentUser?.uid !== userId) return staleTarget;
    const source = {
      url: tab.url,
      title: tab.title,
      windowId: tab.windowId,
      favIconUrl: typeof tab.favIconUrl === "string" ? tab.favIconUrl : "",
    };
    const duplicate = await findDuplicate(source.url, userId, idToken);
    if (currentUser?.uid !== userId) return staleTarget;
    if (!duplicate) return persistBookmark(source, userId, bookmarkData);

    const id = crypto.randomUUID();
    await chrome.storage.session.set({
      [confirmationKey(tabId)]: { id, userId, source, bookmarkData, duplicate },
    });
    return { success: false, duplicate, confirmationId: id };
  });
}

async function readConfirmation(tabId, confirmationId) {
  const key = confirmationKey(tabId);
  const pending = (await chrome.storage.session.get(key))[key];
  return pending?.id === confirmationId ? pending : null;
}

export async function getBookmarkDuplicate(tabId, confirmationId) {
  const pending = await readConfirmation(tabId, confirmationId);
  if (!pending || !(await ensureFreshToken()) || pending.userId !== currentUser?.uid) {
    return staleTarget;
  }
  return { duplicate: pending.duplicate };
}

export function resolveBookmarkDuplicate({ tabId, confirmationId, choice }) {
  return saveInOrder(async () => {
    const pending = await readConfirmation(tabId, confirmationId);
    if (!pending) return staleTarget;
    await chrome.storage.session.remove(confirmationKey(tabId));
    if (choice === "cancel") return { success: true };

    if (!(await ensureFreshToken()) || pending.userId !== currentUser?.uid || !currentIdToken) {
      return staleTarget;
    }

    if (choice === "open") {
      const url = canonicalHttpUrl(pending.duplicate.url);
      if (!url) return staleTarget;
      await chrome.tabs.create({ url, windowId: pending.source.windowId });
      return { success: true };
    }

    if (choice === "save" && await getMatchingTab(tabId, pending.source.url)) {
      return persistBookmark(pending.source, pending.userId, pending.bookmarkData);
    }
    return staleTarget;
  });
}

export function clearBookmarkDuplicate(tabId) {
  return chrome.storage.session.remove(confirmationKey(tabId));
}

export function saveLinkBookmark({ url, title, windowId }) {
  return saveInOrder(async () => {
    if (!(await ensureFreshToken()) || !currentUser?.uid || !currentIdToken) {
      return {
        success: false,
        error: !currentUser
          ? "확장 프로그램에서 먼저 로그인해주세요."
          : "인증이 만료되었습니다. 다시 로그인해주세요.",
      };
    }

    const userId = currentUser.uid;
    const idToken = currentIdToken;
    const canonical = canonicalHttpUrl(url);
    if (!canonical) {
      return { success: false, errorKey: "duplicate.unsupportedPage" };
    }

    const duplicate = await findDuplicate(canonical, userId, idToken);
    if (duplicate) {
      return { success: false, duplicate };
    }

    const cleanTitle = (typeof title === "string" && title.trim()) ? title.trim() : canonical;
    return persistBookmark({ url: canonical, title: cleanTitle, windowId }, userId, {});
  });
}

let bookmarkSearchCache = { userId: null, loadedAt: 0, items: [] };
const SEARCH_CACHE_TTL_MS = 60_000;

export async function searchUserBookmarks(queryText, limit = 6) {
  if (!(await ensureFreshToken()) || !currentUser?.uid || !currentIdToken) {
    return [];
  }

  const userId = currentUser.uid;
  const now = Date.now();
  if (
    bookmarkSearchCache.userId !== userId ||
    now - bookmarkSearchCache.loadedAt > SEARCH_CACHE_TTL_MS
  ) {
    const rows = await runFirestoreQuery("bookmarks", "userId", "EQUAL", userId, currentIdToken, {
      fields: ["title", "url", "deletedAt", "tags"],
    });
    const items = [];
    for (const { document } of rows) {
      const fields = document?.fields;
      const url = fields?.url?.stringValue;
      if (!url || fields.deletedAt?.timestampValue) continue;
      items.push({
        title: fields.title?.stringValue || url,
        url,
        tags: fields.tags?.arrayValue?.values?.map((v) => v.stringValue).filter(Boolean) || [],
      });
    }
    bookmarkSearchCache = { userId, loadedAt: now, items };
  }

  const terms = (queryText || "").toLowerCase().match(/\S+/g);
  if (!terms) {
    return bookmarkSearchCache.items.slice(0, limit);
  }

  return bookmarkSearchCache.items
    .filter((item) => {
      const hay = `${item.title} ${item.url} ${item.tags.join(" ")}`.toLowerCase();
      return terms.every((term) => hay.includes(term));
    })
    .slice(0, limit);
}
