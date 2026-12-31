import { useCallback, useState } from "react";
import type { User } from "firebase/auth";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { useBookmarkStore, useCollectionStore } from "../../stores";
import type { Bookmark, BookmarkFormData } from "../../types";
import { bookmarkUrlKey } from "../../utils/bookmarkUrl";
import { gateAddBookmark, gateAddSubCollection } from "../../utils/planAccess";
import { showUndoToast } from "../../components/common/UndoToast";
import { usePasteBookmark } from "./usePasteBookmark";

type Dialog = { kind: "add"; url?: string } | { kind: "edit" | "delete"; bookmark: Bookmark };

function findDuplicateBookmark(bookmarks: Bookmark[], userId: string, key: string | undefined) {
  if (!key) return;
  return bookmarks.find(
    item => item.userId === userId && !item.deletedAt && bookmarkUrlKey(item.url) === key
  );
}

export function useBookmarkDialogs(user: User | null, enabled: boolean) {
  const { t } = useTranslation();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [isDeleting, setDeleting] = useState(false);
  const uid = user?.uid ?? "";
  const openAdd = () => setDialog({ kind: "add" });
  const close = () => setDialog(null);

  const handleAdd = async (data: BookmarkFormData, allowDuplicate: boolean) => {
    const { rawBookmarks, addBookmark } = useBookmarkStore.getState();
    if (!allowDuplicate) {
      const existing = findDuplicateBookmark(rawBookmarks, uid, bookmarkUrlKey(data.url));
      if (existing) return existing;
    }

    const gate = gateAddBookmark(user, rawBookmarks.length);
    if (!gate.ok) throw new Error(gate.reason);
    try {
      await addBookmark(data, uid);
    } catch {
      throw new Error(t("bookmarks.bookmarkAddError"));
    }
    toast.success(t("bookmarks.bookmarkAdded"));
  };
  const openPastedUrl = useCallback((url: string) => setDialog({ kind: "add", url }), []);
  usePasteBookmark(!!user && enabled && !dialog, openPastedUrl);

  const handleUpdate = async (id: string, data: BookmarkFormData, allowDuplicate: boolean) => {
    const { rawBookmarks, updateBookmark } = useBookmarkStore.getState();
    if (!allowDuplicate) {
      const current = rawBookmarks.find(item => item.id === id);
      const key = bookmarkUrlKey(data.url);
      if (current && bookmarkUrlKey(current.url) !== key) {
        const existing = findDuplicateBookmark(rawBookmarks, uid, key);
        if (existing) return existing;
      }
    }

    try {
      await updateBookmark(id, data, uid);
    } catch {
      throw new Error(t("bookmarks.bookmarkUpdateError"));
    }
    toast.success(t("bookmarks.bookmarkUpdated"));
  };

  const handleDelete = async (id: string) => {
    setDeleting(true);
    try {
      await useBookmarkStore.getState().deleteBookmark(id);
      close();
      showUndoToast({
        message: t("bookmarks.bookmarkDeleted"),
        undoLabel: t("bookmarks.undo", { defaultValue: "실행 취소" }),
        onUndo: async () => {
          try {
            await useBookmarkStore.getState().restoreBookmark(id);
            toast.success(t("settings.restoreSuccess"));
          } catch {
            toast.error(t("settings.restoreError"));
          }
        },
      });
    } catch {
      toast.error(t("bookmarks.bookmarkDeleteError"));
    } finally {
      setDeleting(false);
    }
  };

  const handleToggleFavorite = async (id: string, isFavorite: boolean) => {
    try {
      await useBookmarkStore.getState().toggleFavorite(id, isFavorite, uid);
    } catch {
      toast.error(t("bookmarks.favoriteToggleError"));
    }
  };

  const handleAddCollection = async (
    name: string, description: string, icon: string, parentId: string | null = null, isPinned = false
  ) => {
    const { collections, addCollection, setPinned } = useCollectionStore.getState();
    const gate = gateAddSubCollection(user, parentId, collections);
    if (!gate.ok) throw new Error(gate.reason);
    if (parentId) {
      const parent = collections.find((c) => c.id === parentId);
      if (parent?.parentId && collections.find((c) => c.id === parent.parentId)?.parentId) {
        throw new Error(t("collections.maxDepthExceeded"));
      }
    }
    let id: string;
    try {
      id = await addCollection({ name, description, icon, parentId }, uid);
    } catch {
      throw new Error(t("collections.collectionSaveError"));
    }
    toast.success(t("collections.collectionAdded"));
    if (isPinned) {
      try { await setPinned(id, true); } catch { toast.error(t("settings.settingsSaveError")); }
    }
  };

  return {
    isAddOpen: dialog?.kind === "add",
    initialUrl: dialog?.kind === "add" ? dialog.url : undefined,
    editing: dialog?.kind === "edit" ? dialog.bookmark : null,
    deleting: dialog?.kind === "delete" ? dialog.bookmark : null,
    isDeleting, close, openAdd,
    openAddWithUrl: openPastedUrl,
    openEdit: (bookmark: Bookmark) => setDialog({ kind: "edit", bookmark }),
    openDelete: (bookmark: Bookmark) => setDialog({ kind: "delete", bookmark }),
    handleAdd, handleUpdate, handleDelete, handleToggleFavorite, handleAddCollection,
  };
}
