import { useEffect, useState } from "react";
import type { FC } from "react";
import { DashboardOverview } from "../../components/dashboard/DashboardOverview";
import { useAuthStore, useBookmarkStore, useCollectionStore } from "../../stores";
import { DisabledUserMessage } from "../../components/common/DisabledUserMessage";
import { AddBookmarkModal } from "../../components/bookmarks/modals/AddBookmarkModal";
import { EditBookmarkModal } from "../../components/bookmarks/modals/EditBookmarkModal";
import { DeleteBookmarkModal } from "../../components/bookmarks/modals/DeleteBookmarkModal";
import { AddCollectionModal } from "../../components/collections/modals/AddCollectionModal";
import { Drawer } from "../../components/layout/Drawer";
import { useTranslation } from "react-i18next";
import { useBookmarkDialogs } from "../../hooks/bookmark/useBookmarkDialogs";
import { useShallow } from "zustand/react/shallow";
import { auth } from "../../firebase";

export const DashboardPage: FC = () => {
  const { user, isActive, loading: authLoading, hasCachedSession } = useAuthStore(
    useShallow((state) => ({
      user: state.user,
      isActive: state.isActive,
      loading: state.loading,
      hasCachedSession: state.hasCachedSession,
    }))
  );
  const { t } = useTranslation();
  const {
    bookmarks,
    subscribeToBookmarks,
    loading: bookmarksLoading,
  } = useBookmarkStore(
    useShallow((state) => ({
      bookmarks: state.rawBookmarks,
      subscribeToBookmarks: state.subscribeToBookmarks,
      loading: state.loading,
    }))
  );
  const {
    collections,
    subscribeToCollections,
    loading: collectionsLoading,
  } = useCollectionStore(
    useShallow((state) => ({
      collections: state.collections,
      subscribeToCollections: state.subscribeToCollections,
      loading: state.loading,
    }))
  );
  const [isAddCollectionModalOpen, setIsAddCollectionModalOpen] = useState(false);
  const dialogs = useBookmarkDialogs(user, isActive !== false && !isAddCollectionModalOpen);
  const isAuthPrefetching = authLoading && hasCachedSession;


  // 컬렉션 및 북마크 데이터 병렬 로드
  useEffect(() => {
    if (!user?.uid) return;
    const currentUser = auth.currentUser;
    if (!currentUser || currentUser.uid !== user.uid) return;

    const unsubscribeCollections = subscribeToCollections(user.uid);
    const unsubscribeBookmarks = subscribeToBookmarks(user.uid);

    return () => {
      unsubscribeCollections();
      unsubscribeBookmarks();
    };
  }, [user?.uid, subscribeToCollections, subscribeToBookmarks]);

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

  // Wait for a confirmed login before mounting the widget grid: rendering with a placeholder
  // uid first and remounting on the real uid briefly flashes the default widget order.
  if (!user) return null;

  return (
    <Drawer>
      <div className="workspace-page dashboard-page">
        <DashboardOverview
          key={user?.uid}
          bookmarks={bookmarks}
          collections={collections}
          onEdit={dialogs.openEdit}
          onDelete={(id) => {
            const bookmark = bookmarks.find((b) => b.id === id);
            if (bookmark) dialogs.openDelete(bookmark);
          }}
          onAddBookmark={dialogs.openAdd}
          onAddCollection={() => setIsAddCollectionModalOpen(true)}
          onToggleFavorite={dialogs.handleToggleFavorite}
          userId={user?.uid || ""}
          bookmarksLoading={bookmarksLoading}
          collectionsLoading={collectionsLoading}
        />
        <AddBookmarkModal
          isOpen={dialogs.isAddOpen}
          initialUrl={dialogs.initialUrl}
          onClose={dialogs.close}
          onAdd={dialogs.handleAdd}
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
        <AddCollectionModal
          isOpen={isAddCollectionModalOpen}
          onClose={() => setIsAddCollectionModalOpen(false)}
          onAdd={dialogs.handleAddCollection}
          collections={collections}
        />
      </div>
    </Drawer>
  );
};
