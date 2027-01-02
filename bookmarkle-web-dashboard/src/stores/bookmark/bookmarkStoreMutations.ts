import {
  addDoc,
  deleteDoc,
  onSnapshot,
  query,
  updateDoc,
  where,
  writeBatch,
  Timestamp,
} from "firebase/firestore";
import { db } from "../../firebase";
import { manualSort } from "../../utils/bookmarkSortOptions";
import { sortBookmarks } from "../../utils/sortBookmarks";
import type { Bookmark, BookmarkFormData } from "../../types";
import { getFaviconUrl, refreshFavicon } from "../../utils/favicon";
import { createBookmarkNotification } from "../../utils/notificationCenter";
import type {
  BookmarkActions,
  BookmarkStoreGet,
  BookmarkStoreSet,
} from "./bookmarkStoreTypes";
import {
  bookmarkDocRef,
  bookmarksCollection,
  convertSnapshotToBookmark,
  createAddedBookmarkNotification,
  isIndexBuildingError,
  markLocalAdd,
} from "./bookmarkStoreHelpers";

type BookmarkMutationActions = Pick<
  BookmarkActions,
  | "addBookmark"
  | "updateBookmark"
  | "deleteBookmark"
  | "restoreBookmark"
  | "bulkMoveToCollection"
  | "bulkUpdateTags"
  | "bulkSetFavorite"
  | "bulkUpdateFavicons"
  | "bulkDeleteBookmarks"
  | "bulkRestoreBookmarks"
  | "permanentlyDeleteBookmark"
  | "emptyTrash"
  | "cleanupOldTrash"
  | "reorderBookmarks"
  | "moveBookmarkToCollection"
  | "toggleFavorite"
  | "updateBookmarkFavicon"
>;

const requireUserId = (userId: string) => {
  if (!userId) throw new Error("사용자가 로그인되지 않았습니다.");
};

const normalizeBookmarkUrl = (url: string) => {
  const trimmedUrl = url.trim();
  new URL(trimmedUrl.startsWith("http") ? trimmedUrl : `https://${trimmedUrl}`);
  return trimmedUrl;
};

const createBookmarkPayload = (
  bookmarkData: BookmarkFormData,
  userId: string,
  order: number
) => {
  const trimmedTitle = bookmarkData.title?.trim();
  const trimmedUrl = bookmarkData.url?.trim();

  if (!trimmedTitle) throw new Error("북마크 제목은 필수입니다.");
  if (!trimmedUrl) throw new Error("북마크 URL은 필수입니다.");

  try {
    normalizeBookmarkUrl(trimmedUrl);
  } catch {
    throw new Error("올바른 URL 형식이 아닙니다.");
  }

  const favicon = bookmarkData.favicon || getFaviconUrl(trimmedUrl) || "";
  const now = new Date();

  return {
    payload: {
      title: trimmedTitle,
      url: trimmedUrl,
      description: bookmarkData.description || "",
      favicon,
      collection: bookmarkData.collection || null,
      order: bookmarkData.order ?? order,
      userId,
      createdAt: now,
      updatedAt: now,
      tags: Array.isArray(bookmarkData.tags) ? bookmarkData.tags : [],
      isFavorite: Boolean(bookmarkData.isFavorite),
    },
    title: trimmedTitle,
  };
};

const removeTrashBookmark = (set: BookmarkStoreSet, bookmarkId: string) => {
  set((state) => ({
    trashBookmarks: state.trashBookmarks.filter(
      (bookmark) => bookmark.id !== bookmarkId
    ),
  }));
};

// Replace only the slots occupied by the visible subset in the global manual order.
async function saveBookmarkOrder(
  all: Bookmark[],
  reordered: Bookmark[],
  move?: { id: string; collection: string | null }
) {
  const visible = new Set(reordered.map((bookmark) => bookmark.id));
  const batch = writeBatch(db);
  let next = 0;
  sortBookmarks(all, manualSort).forEach((original, order) => {
    const item = visible.has(original.id) ? reordered[next++] : original;
    if (item.id === move?.id) {
      batch.update(bookmarkDocRef(item.id), { order, collection: move.collection, updatedAt: new Date() });
    } else if (item.order !== order) {
      batch.update(bookmarkDocRef(item.id), { order });
    }
  });
  // The existing onSnapshot listener applies both local writes and server rollbacks.
  await batch.commit();
}

export const createBookmarkMutations = (
  set: BookmarkStoreSet,
  get: BookmarkStoreGet
): BookmarkMutationActions => ({
  addBookmark: async (bookmarkData: BookmarkFormData, userId: string) => {
    const { rawBookmarks } = get();
    requireUserId(userId);

    const { payload, title } = createBookmarkPayload(
      bookmarkData,
      userId,
      rawBookmarks.reduce((next, item) => Math.max(next, item.order + 1), 0)
    );
    const docRef = await addDoc(bookmarksCollection(), payload);

    markLocalAdd(docRef.id);
    createAddedBookmarkNotification(userId, docRef.id, title);

    return docRef.id;
  },

  updateBookmark: async (
    bookmarkId: string,
    bookmarkData: BookmarkFormData,
    userId: string
  ) => {
    requireUserId(userId);

    const favicon =
      bookmarkData.favicon ||
      (bookmarkData.url ? getFaviconUrl(bookmarkData.url) : "") ||
      "";

    await updateDoc(bookmarkDocRef(bookmarkId), {
      title: bookmarkData.title,
      url: bookmarkData.url,
      description: bookmarkData.description || "",
      favicon,
      collection: bookmarkData.collection || null,
      updatedAt: new Date(),
      tags: bookmarkData.tags || [],
      isFavorite: Boolean(bookmarkData.isFavorite),
    });

    createBookmarkNotification(userId, "bookmark_updated", {
      bookmarkId,
      message: `"${bookmarkData.title}" 북마크가 수정되었습니다`,
    });
  },

  deleteBookmark: async (bookmarkId: string) => {
    const { rawBookmarks } = get();
    const bookmarkToDelete = rawBookmarks.find((b) => b.id === bookmarkId);
    const now = Timestamp.now();

    await updateDoc(bookmarkDocRef(bookmarkId), {
      deletedAt: now,
      updatedAt: now,
    });

    if (bookmarkToDelete?.userId) {
      createBookmarkNotification(bookmarkToDelete.userId, "bookmark_deleted", {
        bookmarkId,
        message: `"${bookmarkToDelete.title}" 북마크가 삭제되었습니다`,
      });
    }
  },

  restoreBookmark: async (bookmarkId: string) => {
    await updateDoc(bookmarkDocRef(bookmarkId), {
      deletedAt: null,
      updatedAt: Timestamp.now(),
    });
    removeTrashBookmark(set, bookmarkId);
  },

  bulkMoveToCollection: async (bookmarkIds: string[], collectionId: string | null) => {
    if (!bookmarkIds.length) return;
    const now = Timestamp.now();
    for (let offset = 0; offset < bookmarkIds.length; offset += 400) {
      const batch = writeBatch(db);
      bookmarkIds.slice(offset, offset + 400).forEach((id) => {
        batch.update(bookmarkDocRef(id), {
          collection: collectionId || null,
          updatedAt: now,
        });
      });
      await batch.commit();
    }
  },

  bulkUpdateTags: async (bookmarkIds: string[], addTags: string[], removeTags: string[] = []) => {
    if (!bookmarkIds.length) return;
    const byId = new Map(get().rawBookmarks.map((b) => [b.id, b]));
    const cleanAdd = addTags.map((tag) => tag.trim()).filter(Boolean);
    const removeSet = new Set(removeTags.map((tag) => tag.trim()).filter(Boolean));
    const now = Timestamp.now();

    for (let offset = 0; offset < bookmarkIds.length; offset += 400) {
      const batch = writeBatch(db);
      bookmarkIds.slice(offset, offset + 400).forEach((id) => {
        const bookmark = byId.get(id);
        if (!bookmark) return;
        const nextSet = new Set((bookmark.tags ?? []).filter((tag) => !removeSet.has(tag)));
        cleanAdd.forEach((tag) => nextSet.add(tag));
        batch.update(bookmarkDocRef(id), {
          tags: Array.from(nextSet),
          updatedAt: now,
        });
      });
      await batch.commit();
    }
  },

  bulkSetFavorite: async (bookmarkIds: string[], isFavorite: boolean) => {
    if (!bookmarkIds.length) return;
    const now = Timestamp.now();
    for (let offset = 0; offset < bookmarkIds.length; offset += 400) {
      const batch = writeBatch(db);
      bookmarkIds.slice(offset, offset + 400).forEach((id) => {
        batch.update(bookmarkDocRef(id), { isFavorite, updatedAt: now });
      });
      await batch.commit();
    }
  },

  bulkUpdateFavicons: async (updates: Array<{ id: string; favicon: string }>) => {
    const clean = updates.filter((item) => item.id && item.favicon);
    if (!clean.length) return;
    const now = Timestamp.now();
    for (let offset = 0; offset < clean.length; offset += 400) {
      const batch = writeBatch(db);
      clean.slice(offset, offset + 400).forEach(({ id, favicon }) => {
        batch.update(bookmarkDocRef(id), { favicon, updatedAt: now });
      });
      await batch.commit();
    }
  },

  bulkDeleteBookmarks: async (bookmarkIds: string[]) => {
    if (!bookmarkIds.length) return;
    const now = Timestamp.now();
    for (let offset = 0; offset < bookmarkIds.length; offset += 400) {
      const batch = writeBatch(db);
      bookmarkIds.slice(offset, offset + 400).forEach((id) => {
        batch.update(bookmarkDocRef(id), { deletedAt: now, updatedAt: now });
      });
      await batch.commit();
    }
  },

  bulkRestoreBookmarks: async (bookmarkIds: string[]) => {
    if (!bookmarkIds.length) return;
    const now = Timestamp.now();
    for (let offset = 0; offset < bookmarkIds.length; offset += 400) {
      const batch = writeBatch(db);
      bookmarkIds.slice(offset, offset + 400).forEach((id) => {
        batch.update(bookmarkDocRef(id), { deletedAt: null, updatedAt: now });
      });
      await batch.commit();
    }
    const idSet = new Set(bookmarkIds);
    set((state) => ({
      trashBookmarks: state.trashBookmarks.filter((b) => !idSet.has(b.id)),
    }));
  },

  permanentlyDeleteBookmark: async (bookmarkId: string) => {
    await deleteDoc(bookmarkDocRef(bookmarkId));
    removeTrashBookmark(set, bookmarkId);
  },

  emptyTrash: async (userId: string) => {
    requireUserId(userId);

    const { trashBookmarks } = get();
    if (!trashBookmarks.length) {
      set({ trashBookmarks: [], trashLoading: false });
      return;
    }

    const batch = writeBatch(db);
    trashBookmarks.forEach((bookmark) => {
      batch.delete(bookmarkDocRef(bookmark.id));
    });

    await batch.commit();
    set({ trashBookmarks: [], trashLoading: false });
  },

  cleanupOldTrash: async (userId: string) => {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const q = query(
      bookmarksCollection(),
      where("userId", "==", userId),
      where("deletedAt", "!=", null)
    );

    return new Promise<void>((resolve, reject) => {
      const unsubscribe = onSnapshot(
        q,
        async (querySnapshot) => {
          const batch = writeBatch(db);
          let deletedCount = 0;

          querySnapshot.forEach((docSnapshot) => {
            const bookmark = convertSnapshotToBookmark(docSnapshot);
            const deletedAt = bookmark?.deletedAt;

            if (deletedAt && deletedAt < thirtyDaysAgo) {
              batch.delete(bookmarkDocRef(docSnapshot.id));
              deletedCount++;
            }
          });

          if (deletedCount > 0) {
            try {
              await batch.commit();
            } catch (error) {
              console.error("휴지통 정리 오류:", error);
              unsubscribe();
              reject(error);
              return;
            }
          }

          unsubscribe();
          resolve();
        },
        (error: unknown) => {
          if (isIndexBuildingError(error)) {
            unsubscribe();
            resolve();
            return;
          }
          console.error("휴지통 정리 오류:", error);
          unsubscribe();
          reject(error);
        }
      );
    });
  },

  reorderBookmarks: async (newBookmarks, userId) => {
    requireUserId(userId);
    await saveBookmarkOrder(get().rawBookmarks, newBookmarks);
  },

  moveBookmarkToCollection: async (id, collection, reordered) => {
    await saveBookmarkOrder(get().rawBookmarks, reordered, { id, collection });
  },

  toggleFavorite: async (
    bookmarkId: string,
    isFavorite: boolean,
    userId: string
  ) => {
    requireUserId(userId);

    await updateDoc(bookmarkDocRef(bookmarkId), {
      isFavorite,
      updatedAt: new Date(),
    });
  },

  updateBookmarkFavicon: async (
    bookmarkId: string,
    url: string,
    userId: string
  ) => {
    requireUserId(userId);

    const newFavicon = await refreshFavicon(url);
    await updateDoc(bookmarkDocRef(bookmarkId), {
      favicon: newFavicon,
      updatedAt: new Date(),
    });
    return newFavicon;
  },
});
