import { useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import type { Bookmark, Collection } from "../../../types";
import type { FilteredBookmarksData } from "../../../hooks/bookmark/useFilteredBookmarks";
import { useBookmarkActions } from "../../../hooks/bookmark/useBookmarkActions";
import { sortBookmarks } from "../../../utils/sortBookmarks";
import { EmptyBookmarkState, type BookmarkEmptyProps } from "../EmptyBookmarkState";
import { BookmarkListHeader, type BookmarkListControls } from "../headers/BookmarkListHeader";
import { BookmarkActionSheet } from "../items/BookmarkActionSheet";
import { SubCollectionToggle } from "../SubCollectionToggle";
import { BookmarkGridView, type BookmarkDragActions } from "./BookmarkGridView";
import { BookmarkSection, type SectionOptions } from "./BookmarkSection";
import { GroupedBookmarkView } from "./GroupedBookmarkView";

interface BookmarkListProps extends BookmarkListControls, BookmarkEmptyProps, BookmarkDragActions {
  data: FilteredBookmarksData;
  collections: Collection[];
  children: ReactNode;
  onEdit: (bookmark: Bookmark) => void;
  onDelete: (bookmark: Bookmark) => void;
  onToggleFavorite: (id: string, isFavorite: boolean) => void;
  onRefreshFavicon: (bookmarkId: string, url: string) => Promise<string>;
}

// Only mount one sortable tree, including when switching between desktop and touch layouts.
const desktop = window.matchMedia("(min-width: 640px)");
const subscribe = (notify: () => void) => {
  desktop.addEventListener("change", notify);
  return () => desktop.removeEventListener("change", notify);
};

export const BookmarkList = ({
  data,
  collections,
  children,
  onEdit,
  onDelete,
  onToggleFavorite,
  onReorder,
  onMoveBookmark,
  onRefreshFavicon,
  viewMode,
  onViewModeChange,
  currentSort,
  onSortChange,
  loading,
  collectionLabel,
  ...emptyProps
}: BookmarkListProps) => {
  const { t } = useTranslation();
  const wide = useSyncExternalStore(subscribe, () => desktop.matches);
  const layout = !wide && viewMode === "grid" ? "icons" : viewMode;
  const [isEditMode, setIsEditMode] = useState(false);
  const [actionTarget, setActionTarget] = useState<Bookmark | null>(null);
  const [showChildren, setShowChildren] = useState(() => localStorage.getItem("showSubCollections") !== "false");
  const { faviconLoadingStates, handleRefreshFavicon } = useBookmarkActions({ onRefreshFavicon });

  const { parent, groups, visible, total } = useMemo(() => {
    const parent = sortBookmarks(
      data.isGrouped ? data.selectedCollectionBookmarks : data.bookmarks,
      currentSort
    );
    const groups = data.isGrouped ? data.groupedBookmarks : [];
    if (!showChildren || groups.length === 0) {
      const total = groups.reduce((count, group) => count + group.bookmarks.length, parent.length);
      return { parent, groups, visible: parent, total };
    }
    const sortedGroups = groups.map((group) => ({
      ...group,
      bookmarks: sortBookmarks(group.bookmarks, currentSort),
    }));
    const visible = parent.concat(...sortedGroups.map((group) => group.bookmarks));
    return { parent, groups: sortedGroups, visible, total: visible.length };
  }, [data, currentSort, showChildren]);

  const toggleChildren = () => {
    localStorage.setItem("showSubCollections", String(!showChildren));
    setShowChildren(!showChildren);
  };
  const options: SectionOptions = {
    layout,
    collections,
    faviconLoadingStates,
    isEditMode,
    onEditModeChange: setIsEditMode,
    onActions: setActionTarget,
    onDelete,
    onToggleFavorite,
  };

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <BookmarkListHeader
        collectionLabel={collectionLabel}
        totalCount={total}
        loading={loading}
        currentSort={currentSort}
        onSortChange={onSortChange}
        viewMode={viewMode}
        onViewModeChange={(mode) => {
          setIsEditMode(false);
          onViewModeChange(mode);
        }}
        isEditMode={isEditMode}
        onToggleEditMode={
          layout === "icons" && (visible.length > 0 || isEditMode)
            ? () => setIsEditMode(!isEditMode)
            : undefined
        }
      >
        {groups.length > 0 && (
          <div className="max-w-full max-sm:basis-full [&_button]:h-9 [&_button>span:first-of-type]:inline [&_button>span:last-of-type]:hidden">
            <SubCollectionToggle
              showSubCollections={showChildren}
              onToggle={toggleChildren}
              hasSubCollections
            />
          </div>
        )}
      </BookmarkListHeader>
      {children}
      {loading ? (
        <BookmarkSection bookmarks={parent} options={options} loading />
      ) : !total ? (
        <EmptyBookmarkState {...emptyProps} />
      ) : (
        <BookmarkGridView
          bookmarks={visible}
          grouped={data.isGrouped}
          layout={layout}
          onReorder={onReorder}
          onMoveBookmark={onMoveBookmark}
        >
          <div className="space-y-7">
            {layout === "icons" && visible.length > 0 && (
              <p className="text-[13px] text-[var(--muted)]">
                {isEditMode ? `${t("bookmarks.editMode")} · ${t("common.drag")}` : t("bookmarks.longPressHint")}
              </p>
            )}
            {parent.length > 0 && <BookmarkSection bookmarks={parent} options={options} />}
            {groups.length > 0 && (
              <GroupedBookmarkView
                groups={groups}
                options={options}
                hiddenCount={total - visible.length}
                onShow={toggleChildren}
              />
            )}
          </div>
        </BookmarkGridView>
      )}
      {actionTarget && (
        <BookmarkActionSheet
          bookmark={actionTarget}
          collections={collections}
          faviconLoading={!!faviconLoadingStates[actionTarget.id]}
          onClose={() => setActionTarget(null)}
          onEdit={onEdit}
          onDelete={onDelete}
          onToggleFavorite={onToggleFavorite}
          onRefreshFavicon={handleRefreshFavicon}
        />
      )}
    </div>
  );
};
