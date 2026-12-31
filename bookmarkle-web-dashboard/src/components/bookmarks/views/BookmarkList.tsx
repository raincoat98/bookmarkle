import { useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { X } from "lucide-react";
import { TagFilter } from "../filters/TagFilter";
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
  toolbar: ReactNode;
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
  tags,
  selectedTag,
  onSelectTag,
  toolbar,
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
  const canReorder = currentSort.field === "order" && visible.length > 1;
  const editing = canReorder && layout === "icons" && isEditMode;
  const options: SectionOptions = {
    layout,
    collections,
    faviconLoadingStates,
    canReorder,
    isEditMode: editing,
    onEditModeChange: setIsEditMode,
    onActions: setActionTarget,
    onDelete,
    onToggleFavorite,
  };

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <BookmarkListHeader
        key={wide ? "desktop" : "mobile"}
        wide={wide}
        tags={tags}
        selectedTag={selectedTag}
        onSelectTag={onSelectTag}
        collectionLabel={collectionLabel}
        totalCount={total}
        loading={loading}
        currentSort={currentSort}
        onSortChange={(sort) => {
          setIsEditMode(false);
          onSortChange(sort);
        }}
        viewMode={viewMode}
        onViewModeChange={(mode) => {
          setIsEditMode(false);
          onViewModeChange(mode);
        }}
        isEditMode={editing}
        onToggleEditMode={
          layout === "icons" && canReorder
            ? () => setIsEditMode(!isEditMode)
            : undefined
        }
      >
        {groups.length > 0 && (
          <SubCollectionToggle showSubCollections={showChildren} onToggle={toggleChildren} />
        )}
      </BookmarkListHeader>
      <div className="sticky top-0 z-20 -my-2 bg-[var(--canvas)] py-2">{toolbar}</div>
      {wide ? (
        <TagFilter tags={tags} selectedTag={selectedTag} onSelectTag={onSelectTag} />
      ) : (selectedTag || currentSort.field !== "order" || (layout === "icons" && canReorder)) && (
        <div className="flex flex-wrap items-center gap-2 text-[13px] text-[var(--muted)]">
          {currentSort.field !== "order" ? t(currentSort.label) : layout === "icons" && canReorder && (
            <span>{editing ? `${t("bookmarks.editMode")} · ${t("common.drag")}` : t("bookmarks.longPressHint")}</span>
          )}
          {selectedTag && (
            <button type="button" onClick={() => onSelectTag(null)} aria-label={`${t("dashboard.reset")}: #${selectedTag}`} className="control-target flex max-w-full items-center gap-2 rounded-lg bg-[var(--selected)] px-3 text-[var(--accent)]">
              <span className="truncate">#{selectedTag}</span><X size={14} className="shrink-0" />
            </button>
          )}
        </div>
      )}
      {loading ? (
        <BookmarkSection bookmarks={parent} options={options} loading />
      ) : !total ? (
        <EmptyBookmarkState {...emptyProps} />
      ) : (
        <BookmarkGridView
          bookmarks={visible}
          canReorder={canReorder}
          grouped={data.isGrouped}
          layout={layout}
          onReorder={onReorder}
          onMoveBookmark={onMoveBookmark}
        >
          <div className="space-y-4">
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
