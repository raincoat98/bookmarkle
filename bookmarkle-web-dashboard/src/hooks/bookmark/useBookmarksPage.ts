import { useState, useMemo, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import { useShallow } from "zustand/react/shallow";
import toast from "react-hot-toast";
import {
  useAuthStore,
  useBookmarkStore,
  useCollectionStore,
} from "../../stores";
import type {
  Bookmark,
  BookmarkFormData,
  Collection,
  SortOption,
} from "../../types";
import { auth } from "../../firebase";
import { usePasteBookmark } from "./usePasteBookmark";
import { useFilteredBookmarks } from "./useFilteredBookmarks";
import {
  gateAddBookmark,
  gateAddSubCollection,
  showLimitToast,
} from "../../utils/planAccess";

export const useBookmarksPage = () => {
  const { user, isActive, loading: authLoading, hasCachedSession } = useAuthStore(
    useShallow((state) => ({
      user: state.user,
      isActive: state.isActive,
      loading: state.loading,
      hasCachedSession: state.hasCachedSession,
    }))
  );
  const { t } = useTranslation();

  const { state } = useLocation();
  const [selection, setSelection] = useState<string | null>(state?.collection ?? null);
  const [currentSort, setCurrentSort] = useState<SortOption>({
    field: "order",
    direction: "asc",
    label: t("bookmarks.sortByUserOrder"),
  });

  const {
    collections,
    addCollection,
    updateCollection,
    deleteCollection,
    setPinned,
    subscribeToCollections,
  } = useCollectionStore(
    useShallow((state) => ({
      collections: state.collections,
      addCollection: state.addCollection,
      updateCollection: state.updateCollection,
      deleteCollection: state.deleteCollection,
      setPinned: state.setPinned,
      subscribeToCollections: state.subscribeToCollections,
    }))
  );

  const {
    addBookmark,
    updateBookmark,
    deleteBookmark,
    reorderBookmarks,
    moveBookmarkToCollection,
    toggleFavorite,
    updateBookmarkFavicon,
    subscribeToBookmarks,
    setSelectedCollection: setBookmarkSelectedCollection,
    setCollections: setBookmarkCollections,
    loading: bookmarksLoading,
  } = useBookmarkStore(
    useShallow((state) => ({
      addBookmark: state.addBookmark,
      updateBookmark: state.updateBookmark,
      deleteBookmark: state.deleteBookmark,
      reorderBookmarks: state.reorderBookmarks,
      moveBookmarkToCollection: state.moveBookmarkToCollection,
      toggleFavorite: state.toggleFavorite,
      updateBookmarkFavicon: state.updateBookmarkFavicon,
      subscribeToBookmarks: state.subscribeToBookmarks,
      setSelectedCollection: state.setSelectedCollection,
      setCollections: state.setCollections,
      loading: state.loading,
    }))
  );

  // A pinned collection is a default, not an override of an explicit selection.
  const selectedCollection = selection ?? collections.find((col) => col.isPinned)?.id ?? "all";
  const bookmarks = useBookmarkStore(useShallow((store) => store.getFilteredBookmarks()));
  const isAuthPrefetching = authLoading && hasCachedSession;

  useEffect(() => {
    setBookmarkSelectedCollection(selectedCollection);
    setBookmarkCollections(collections);
  }, [selectedCollection, collections, setBookmarkSelectedCollection, setBookmarkCollections]);

  useEffect(() => {
    if (!user?.uid) return;
    return subscribeToCollections(user.uid);
  }, [user?.uid, subscribeToCollections]);

  useEffect(() => {
    if (!user?.uid) return;
    const currentUser = auth.currentUser;
    if (!currentUser || currentUser.uid !== user.uid) return;
    return subscribeToBookmarks(user.uid);
  }, [user?.uid, subscribeToBookmarks]);

  const [deferredLoading, setDeferredLoading] = useState(false);
  useEffect(() => {
    if (!bookmarksLoading) {
      setDeferredLoading(false);
      return;
    }
    const timer = setTimeout(() => setDeferredLoading(true), 400);
    return () => clearTimeout(timer);
  }, [bookmarksLoading]);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingBookmark, setEditingBookmark] = useState<Bookmark | null>(null);
  const [viewMode, setViewMode] = useState<"grid" | "list">(() => {
    const saved = localStorage.getItem("bookmarkViewMode");
    return saved === "grid" || saved === "list" ? saved : "grid";
  });

  useEffect(() => {
    localStorage.setItem("bookmarkViewMode", viewMode);
  }, [viewMode]);

  const [searchTerm, setSearchTerm] = useState<string>(state?.searchTerm ?? "");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const setSelectedCollection = (id: string) => {
    setSelection(id);
    setSelectedTag(null);
  };
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCollection, setEditingCollection] = useState<Collection | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [targetCollectionId, setTargetCollectionId] = useState<string | null>(null);
  const [targetCollectionName, setTargetCollectionName] = useState<string>("");
  const [deletingCollectionId, setDeletingCollectionId] = useState<string | null>(null);
  const [isAddCollectionModalOpen, setIsAddCollectionModalOpen] = useState(false);
  const [isAddSubCollectionModalOpen, setIsAddSubCollectionModalOpen] = useState(false);
  const [subCollectionParentId, setSubCollectionParentId] = useState<string | null>(null);
  const [deleteBookmarkModal, setDeleteBookmarkModal] = useState<{
    isOpen: boolean;
    bookmark: Bookmark | null;
  }>({ isOpen: false, bookmark: null });
  const [isDeletingBookmark, setIsDeletingBookmark] = useState(false);

  const filteredBookmarksData = useFilteredBookmarks(
    bookmarks,
    searchTerm,
    selectedCollection,
    selectedTag,
    collections
  );

  const bookmarksToDisplay = useMemo<Bookmark[]>(() => {
    if (filteredBookmarksData.isGrouped) {
      return [
        ...filteredBookmarksData.selectedCollectionBookmarks,
        ...filteredBookmarksData.groupedBookmarks.flatMap((g) => g.bookmarks),
      ];
    }
    return filteredBookmarksData.bookmarks ?? [];
  }, [filteredBookmarksData]);

  const visibleTags = useMemo(() => {
    const tags = new Set<string>();
    if (selectedTag) tags.add(selectedTag);
    bookmarksToDisplay.forEach((b) => b.tags?.forEach((tag) => tags.add(tag)));
    return Array.from(tags).sort();
  }, [bookmarksToDisplay, selectedTag]);

  const getCollectionDepth = useCallback(
    (id: string | null): number => {
      let depth = 0;
      let current = collections.find((col) => col.id === id);
      while (current?.parentId) {
        depth++;
        const parent = collections.find((col) => col.id === current!.parentId);
        if (!parent) break;
        current = parent;
      }
      return depth;
    },
    [collections]
  );

  const handleAddCollection = async (
    name: string,
    description: string,
    icon: string,
    parentId?: string | null,
    isPinned?: boolean
  ) => {
    if (parentId && getCollectionDepth(parentId) >= 2) {
      toast.error(t("collections.maxDepthExceeded"));
      return;
    }
    const gate = gateAddSubCollection(user, parentId ?? null, collections);
    if (!gate.ok) {
      showLimitToast(gate.reason);
      return;
    }
    try {
      const collectionId = await addCollection(
        { name, description, icon, parentId: parentId ?? null, isPinned: isPinned ?? false },
        user?.uid || ""
      );
      if (isPinned && collectionId) await setPinned(collectionId, true);
      toast.success(t("collections.collectionAdded"));
    } catch (error) {
      console.error("Error adding collection:", error);
      toast.error(t("collections.collectionAddError"));
    }
  };

  const handleAddBookmark = async (bookmarkData: BookmarkFormData) => {
    const gate = gateAddBookmark(user, useBookmarkStore.getState().rawBookmarks.length);
    if (!gate.ok) {
      showLimitToast(gate.reason);
      return;
    }
    try {
      await addBookmark(
        { ...bookmarkData, isFavorite: bookmarkData.isFavorite || false },
        user?.uid || ""
      );
      setIsAddModalOpen(false);
      toast.success(t("bookmarks.bookmarkAdded"));
    } catch (error) {
      console.error("Error adding bookmark:", error);
      const message = error instanceof Error ? error.message : "알 수 없는 오류";
      toast.error(`${t("bookmarks.bookmarkAddError")}: ${message}`);
    }
  };

  usePasteBookmark({
    onAddBookmark: handleAddBookmark,
    onOpenModal: () => setIsAddModalOpen(true),
    enabled: !!user && isActive !== false,
  });

  const handleUpdateBookmark = async (id: string, bookmarkData: BookmarkFormData) => {
    try {
      await updateBookmark(
        id,
        { ...bookmarkData, isFavorite: bookmarkData.isFavorite || false },
        user?.uid || ""
      );
      setEditingBookmark(null);
      toast.success(t("bookmarks.bookmarkUpdated"));
    } catch (error) {
      console.error("Error updating bookmark:", error);
      toast.error(t("bookmarks.bookmarkUpdateError"));
    }
  };

  const handleDeleteBookmark = async (id: string) => {
    setIsDeletingBookmark(true);
    try {
      await deleteBookmark(id);
      setDeleteBookmarkModal({ isOpen: false, bookmark: null });
      toast.success(t("bookmarks.bookmarkDeleted"));
    } catch (error) {
      console.error("Error deleting bookmark:", error);
      toast.error(t("bookmarks.bookmarkDeleteError"));
    } finally {
      setIsDeletingBookmark(false);
    }
  };

  const handleToggleFavorite = async (id: string, isFavorite: boolean) => {
    try {
      await toggleFavorite(id, isFavorite, user?.uid || "");
      toast.success(
        isFavorite ? t("bookmarks.addToFavorites") : t("bookmarks.removeFromFavorites")
      );
    } catch (error) {
      console.error("Error toggling favorite:", error);
      toast.error(t("bookmarks.favoriteToggleError"));
    }
  };

  const handleRefreshFavicon = async (bookmarkId: string, url: string) => {
    try {
      const newFavicon = await updateBookmarkFavicon(bookmarkId, url, user?.uid || "");
      toast.success(t("bookmarks.faviconRefreshed"));
      return newFavicon;
    } catch (error) {
      console.error("Error refreshing favicon:", error);
      toast.error(t("bookmarks.faviconRefreshError"));
      throw error;
    }
  };

  const handleDeleteCollection = useCallback(
    async (collectionId: string) => {
      setDeletingCollectionId(collectionId);
      try {
        await deleteCollection(collectionId, user?.uid || "");
        if (selectedCollection === collectionId) {
          setSelection("all");
          setSelectedTag(null);
        }
        toast.success(t("collections.collectionDeleted"));
        setDeletingCollectionId(null);
        setShowDeleteModal(false);
      } catch (error) {
        console.error("Error deleting collection:", error);
        toast.error(t("collections.collectionDeleteError"));
        setDeletingCollectionId(null);
      }
    },
    [deleteCollection, selectedCollection, user?.uid, t]
  );

  useEffect(() => {
    if (!showDeleteModal || !targetCollectionId) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Enter") {
        e.preventDefault();
        if (deletingCollectionId !== targetCollectionId) {
          handleDeleteCollection(targetCollectionId);
        }
      } else if (e.key === "Escape") {
        e.preventDefault();
        setShowDeleteModal(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showDeleteModal, targetCollectionId, deletingCollectionId, handleDeleteCollection]);

  const handleUpdateCollection = async (
    collectionId: string,
    collectionData: Partial<Collection>
  ) => {
    try {
      if ("isPinned" in collectionData) {
        await setPinned(collectionId, collectionData.isPinned || false);
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { isPinned: _, ...rest } = collectionData;
        if (Object.keys(rest).length > 0) await updateCollection(collectionId, rest);
      } else {
        await updateCollection(collectionId, collectionData);
      }
      toast.success(t("collections.collectionUpdated"));
      setShowEditModal(false);
      setEditingCollection(null);
    } catch (error) {
      console.error("Error updating collection:", error);
      toast.error(t("collections.collectionUpdateError"));
    }
  };

  const handleReorderBookmarks = async (newBookmarks: Bookmark[]) => {
    try {
      await reorderBookmarks(newBookmarks, user?.uid || "");
    } catch (error) {
      console.error("Error reordering bookmarks:", error);
      toast.error(t("bookmarks.reorderError"));
    }
  };

  const handleMoveBookmarkToCollection = async (
    bookmarkId: string,
    newCollectionId: string | null,
    allBookmarksNewOrder: Bookmark[]
  ) => {
    try {
      await moveBookmarkToCollection(bookmarkId, newCollectionId, allBookmarksNewOrder);
    } catch (error) {
      console.error("Error moving bookmark:", error);
      toast.error(t("bookmarks.reorderError"));
    }
  };

  const openDeleteCollectionModal = useCallback((id: string, name: string) => {
    setTargetCollectionId(id);
    setTargetCollectionName(name);
    setShowDeleteModal(true);
  }, []);

  const openEditCollectionModal = useCallback((collection: Collection) => {
    setEditingCollection(collection);
    setShowEditModal(true);
  }, []);

  return {
    user,
    isActive,
    collections,
    bookmarks,
    deferredLoading,
    isAuthPrefetching,
    selectedCollection,
    setSelectedCollection,
    viewMode,
    setViewMode,
    searchTerm,
    setSearchTerm,
    selectedTag,
    setSelectedTag,
    currentSort,
    setCurrentSort,
    isAddModalOpen,
    setIsAddModalOpen,
    editingBookmark,
    setEditingBookmark,
    deleteBookmarkModal,
    setDeleteBookmarkModal,
    isDeletingBookmark,
    showEditModal,
    editingCollection,
    setEditingCollection,
    showDeleteModal,
    setShowDeleteModal,
    targetCollectionId,
    targetCollectionName,
    deletingCollectionId,
    isAddCollectionModalOpen,
    setIsAddCollectionModalOpen,
    isAddSubCollectionModalOpen,
    setIsAddSubCollectionModalOpen,
    subCollectionParentId,
    setSubCollectionParentId,
    filteredBookmarksData,
    bookmarksToDisplay,
    visibleTags,
    handleAddBookmark,
    handleUpdateBookmark,
    handleDeleteBookmark,
    handleToggleFavorite,
    handleRefreshFavicon,
    handleDeleteCollection,
    handleUpdateCollection,
    handleReorderBookmarks,
    handleMoveBookmarkToCollection,
    handleAddCollection,
    openDeleteCollectionModal,
    openEditCollectionModal,
  };
};
