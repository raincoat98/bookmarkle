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
  Collection,
  SortOption,
} from "../../types";
import { auth } from "../../firebase";
import { useBookmarkDialogs } from "./useBookmarkDialogs";
import { useFilteredBookmarks } from "./useFilteredBookmarks";
import { bookmarkSortOptions, manualSort, sortKey } from "../../utils/bookmarkSortOptions";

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
  const [currentSort, setCurrentSort] = useState<SortOption>(() => {
    const saved = localStorage.getItem("bookmarkSort");
    return bookmarkSortOptions.find((option) => sortKey(option) === saved) ?? manualSort;
  });

  const {
    collections,
    updateCollection,
    deleteCollection,
    setPinned,
    subscribeToCollections,
  } = useCollectionStore(
    useShallow((state) => ({
      collections: state.collections,
      updateCollection: state.updateCollection,
      deleteCollection: state.deleteCollection,
      setPinned: state.setPinned,
      subscribeToCollections: state.subscribeToCollections,
    }))
  );

  const {
    reorderBookmarks,
    moveBookmarkToCollection,
    updateBookmarkFavicon,
    subscribeToBookmarks,
    setSelectedCollection: setBookmarkSelectedCollection,
    setCollections: setBookmarkCollections,
    loading: bookmarksLoading,
  } = useBookmarkStore(
    useShallow((state) => ({
      reorderBookmarks: state.reorderBookmarks,
      moveBookmarkToCollection: state.moveBookmarkToCollection,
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

  const [viewMode, setViewMode] = useState<"grid" | "list">(() => {
    const saved = localStorage.getItem("bookmarkViewMode");
    return saved === "grid" ? "grid" : "list";
  });

  useEffect(() => {
    localStorage.setItem("bookmarkViewMode", viewMode);
  }, [viewMode]);

  useEffect(() => {
    localStorage.setItem("bookmarkSort", sortKey(currentSort));
  }, [currentSort]);

  const [searchTerm, setSearchTerm] = useState<string>(state?.searchTerm ?? "");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const setSelectedCollection = (id: string) => {
    setSelection(id);
    setSelectedTag(null);
  };
  const [editingCollection, setEditingCollection] = useState<Collection | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [targetCollectionId, setTargetCollectionId] = useState<string | null>(null);
  const [targetCollectionName, setTargetCollectionName] = useState<string>("");
  const [deletingCollectionId, setDeletingCollectionId] = useState<string | null>(null);
  const [isAddCollectionModalOpen, setIsAddCollectionModalOpen] = useState(false);
  const [isAddSubCollectionModalOpen, setIsAddSubCollectionModalOpen] = useState(false);
  const [subCollectionParentId, setSubCollectionParentId] = useState<string | null>(null);
  const dialogs = useBookmarkDialogs(
    user, isActive !== false && !showDeleteModal && !editingCollection && !isAddCollectionModalOpen && !isAddSubCollectionModalOpen
  );

  const filteredBookmarksData = useFilteredBookmarks(
    bookmarks,
    searchTerm,
    selectedCollection,
    selectedTag,
    collections
  );

  const visibleTags = useMemo(() => {
    const tags = new Set<string>();
    for (const bookmark of bookmarks) {
      bookmark.tags?.forEach((tag) => tags.add(tag));
    }
    return Array.from(tags).sort();
  }, [bookmarks]);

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
      } catch {
        setDeletingCollectionId(null);
        toast.error(t("collections.collectionDeleteError"));
      }
    },
    [deleteCollection, selectedCollection, user?.uid, t]
  );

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
      setEditingCollection(null);
    } catch {
      throw new Error(t("collections.collectionSaveError"));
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
    dialogs,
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
    visibleTags,
    handleRefreshFavicon,
    handleDeleteCollection,
    handleUpdateCollection,
    handleReorderBookmarks,
    handleMoveBookmarkToCollection,
    openDeleteCollectionModal,
    openEditCollectionModal,
  };
};
