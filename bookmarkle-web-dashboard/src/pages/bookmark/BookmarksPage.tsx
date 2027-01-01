import React from "react";
import { useTranslation } from "react-i18next";
import { Drawer } from "../../components/layout/Drawer";
import { BookmarkList } from "../../components/bookmarks/views/BookmarkList";
import { BookmarksTopBar } from "../../components/bookmarks/headers/BookmarksTopBar";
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
    selectedTags,
    toggleTag,
    clearTags,
    selectedDomain,
    setSelectedDomain,
    dateRange,
    setDateRange,
    untaggedOnly,
    setUntaggedOnly,
    resetAllFilters,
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
    visibleDomains,
    handleRefreshFavicon,
    handleDeleteCollection,
    handleUpdateCollection,
    handleReorderBookmarks,
    handleMoveBookmarkToCollection,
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
        <BookmarkList
          toolbar={
            <BookmarksTopBar
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              onAddCollection={() => setIsAddCollectionModalOpen(true)}
              onAddBookmark={dialogs.openAdd}
            />
          }
          data={filteredBookmarksData}
          collections={collections}
          selectedCollection={selectedCollection}
          collectionLabel={
            selectedCollection === "all"
              ? t("settings.totalBookmarks")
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
          hasTag={selectedTags.length > 0 || !!selectedDomain || dateRange !== "all" || untaggedOnly}
          onResetFilters={resetAllFilters}
          onAdd={dialogs.openAdd}
          onEdit={dialogs.openEdit}
          onDelete={dialogs.openDelete}
          onToggleFavorite={dialogs.handleToggleFavorite}
          onReorder={handleReorderBookmarks}
          onMoveBookmark={handleMoveBookmarkToCollection}
          onRefreshFavicon={handleRefreshFavicon}
          tags={visibleTags}
          selectedTags={selectedTags}
          onToggleTag={toggleTag}
          onClearTags={clearTags}
          domains={visibleDomains}
          selectedDomain={selectedDomain}
          onSelectDomain={setSelectedDomain}
          dateRange={dateRange}
          onDateRangeChange={setDateRange}
          untaggedOnly={untaggedOnly}
          onToggleUntagged={() => setUntaggedOnly((prev) => !prev)}
        />
      </div>

      <AddBookmarkModal
        isOpen={dialogs.isAddOpen}
        initialUrl={dialogs.initialUrl}
        onClose={dialogs.close}
        onAdd={dialogs.handleAdd}
        initialCollection={collections.find((c) => c.id === selectedCollection)?.id}
        collections={collections}
      />
      <EditBookmarkModal
        isOpen={!!dialogs.editing}
        onClose={dialogs.close}
        onUpdate={dialogs.handleUpdate}
        bookmark={dialogs.editing}
        collections={collections}
      />
      <DeleteBookmarkModal
        isOpen={!!dialogs.deleting}
        onClose={dialogs.close}
        onDelete={dialogs.handleDelete}
        bookmark={dialogs.deleting}
        isDeleting={dialogs.isDeleting}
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
        onAdd={dialogs.handleAddCollection}
        collections={collections}
      />

      <AddCollectionModal
        isOpen={isAddSubCollectionModalOpen}
        onClose={() => {
          setIsAddSubCollectionModalOpen(false);
          setSubCollectionParentId(null);
        }}
        onAdd={dialogs.handleAddCollection}
        collections={collections}
        parentId={subCollectionParentId}
      />
    </Drawer>
  );
};
