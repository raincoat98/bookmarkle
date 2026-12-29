import React from "react";
import { useTranslation } from "react-i18next";
import { Drawer } from "../../components/layout/Drawer";
import { BookmarkList } from "../../components/bookmarks/views/BookmarkList";
import { BookmarksTopBar } from "../../components/bookmarks/headers/BookmarksTopBar";
import { TagFilter } from "../../components/bookmarks/filters/TagFilter";
import { AddBookmarkModal } from "../../components/bookmarks/modals/AddBookmarkModal";
import { EditBookmarkModal } from "../../components/bookmarks/modals/EditBookmarkModal";
import { DeleteBookmarkModal } from "../../components/bookmarks/modals/DeleteBookmarkModal";
import { AddCollectionModal } from "../../components/collections/modals/AddCollectionModal";
import { EditCollectionModal } from "../../components/collections/modals/EditCollectionModal";
import { DeleteCollectionModal } from "../../components/collections/modals/DeleteCollectionModal";
import { DisabledUserMessage } from "../../components/common/DisabledUserMessage";
import { useBookmarksPage } from "../../hooks/bookmark/useBookmarksPage";

export const BookmarksPage: React.FC = () => {
  const { t } = useTranslation();
  const {
    user,
    isActive,
    collections,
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
  } = useBookmarksPage();

  if (!user && !isAuthPrefetching) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--canvas)] p-6">
        <div className="text-center">
          <h1 className="mb-3 text-2xl font-semibold text-[var(--ink)]">
            {t("auth.loginRequired")}
          </h1>
          <p className="text-[var(--muted)]">
            {t("auth.loginRequiredDescription")}
          </p>
        </div>
      </div>
    );
  }

  if (isActive === false) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--canvas)] p-6">
        <DisabledUserMessage />
      </div>
    );
  }

  return (
    <Drawer
      collections={collections}
      selectedCollection={selectedCollection}
      onCollectionChange={setSelectedCollection}
      onDeleteCollectionRequest={openDeleteCollectionModal}
      onEditCollection={openEditCollectionModal}
      onOpenAddCollectionModal={() => setIsAddCollectionModalOpen(true)}
      onOpenAddSubCollectionModal={(parentId) => {
        setSubCollectionParentId(parentId);
        setIsAddSubCollectionModalOpen(true);
      }}
    >
      <div className="workspace-page min-w-0">
        <BookmarksTopBar
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          onAddCollection={() => setIsAddCollectionModalOpen(true)}
          onAddBookmark={() => setIsAddModalOpen(true)}
        />
        <BookmarkList
          data={filteredBookmarksData}
          collections={collections}
          collectionLabel={
            selectedCollection === "all"
              ? t("bookmarks.title")
              : selectedCollection === "favorites"
              ? t("bookmarks.favorites")
              : selectedCollection === "none"
              ? t("collections.noCollection")
              : collections.find((c) => c.id === selectedCollection)?.name ??
                t("collections.selectedCollection")
          }
          favoritesOnly={selectedCollection === "favorites"}
          loading={deferredLoading}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          currentSort={currentSort}
          onSortChange={setCurrentSort}
          hasSearch={!!searchTerm}
          hasTag={selectedTag !== null}
          onResetFilters={() => {
            setSearchTerm("");
            setSelectedTag(null);
          }}
          onAdd={() => setIsAddModalOpen(true)}
          onEdit={setEditingBookmark}
          onDelete={(bookmark) =>
            setDeleteBookmarkModal({ isOpen: true, bookmark })
          }
          onToggleFavorite={handleToggleFavorite}
          onReorder={handleReorderBookmarks}
          onMoveBookmark={handleMoveBookmarkToCollection}
          onRefreshFavicon={handleRefreshFavicon}
        >
          <TagFilter
            tags={visibleTags}
            selectedTag={selectedTag}
            onSelectTag={setSelectedTag}
          />
        </BookmarkList>
      </div>

      <AddBookmarkModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={({ title, url, description, collection, tags, isFavorite }) =>
          handleAddBookmark({
            title,
            url,
            description: description || "",
            collection: collection || "",
            tags,
            isFavorite,
          })
        }
        collections={collections}
      />

      <EditBookmarkModal
        isOpen={!!editingBookmark}
        onClose={() => setEditingBookmark(null)}
        onUpdate={handleUpdateBookmark}
        bookmark={editingBookmark}
        collections={collections}
      />

      <DeleteBookmarkModal
        isOpen={deleteBookmarkModal.isOpen}
        onClose={() => setDeleteBookmarkModal({ isOpen: false, bookmark: null })}
        onDelete={handleDeleteBookmark}
        bookmark={deleteBookmarkModal.bookmark}
        isDeleting={isDeletingBookmark}
      />

      <EditCollectionModal
        isOpen={!!editingCollection}
        onClose={() => {
          setEditingCollection(null);
        }}
        onUpdate={handleUpdateCollection}
        collection={editingCollection}
        collections={collections}
      />

      <DeleteCollectionModal
        isOpen={showDeleteModal}
        collectionName={targetCollectionName}
        isDeleting={deletingCollectionId === targetCollectionId}
        onConfirm={() =>
          targetCollectionId && handleDeleteCollection(targetCollectionId)
        }
        onClose={() => setShowDeleteModal(false)}
      />

      <AddCollectionModal
        isOpen={isAddCollectionModalOpen}
        onClose={() => setIsAddCollectionModalOpen(false)}
        onAdd={handleAddCollection}
      />

      <AddCollectionModal
        isOpen={isAddSubCollectionModalOpen}
        onClose={() => {
          setIsAddSubCollectionModalOpen(false);
          setSubCollectionParentId(null);
        }}
        onAdd={handleAddCollection}
        parentId={subCollectionParentId}
      />
    </Drawer>
  );
};
