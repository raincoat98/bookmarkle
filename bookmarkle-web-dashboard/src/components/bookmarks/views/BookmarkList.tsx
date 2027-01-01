import { useCallback, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Globe, X } from "lucide-react";
import toast from "react-hot-toast";
import { TagFilter } from "../filters/TagFilter";
import type { Bookmark, Collection } from "../../../types";
import type { FilteredBookmarksData } from "../../../hooks/bookmark/useFilteredBookmarks";
import { useBookmarkActions } from "../../../hooks/bookmark/useBookmarkActions";
import { useBookmarkStore } from "../../../stores";
import { sortBookmarks } from "../../../utils/sortBookmarks";
import { showUndoToast } from "../../common/UndoToast";
import { BookmarkBulkBar } from "../BookmarkBulkBar";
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
  selectedCollection?: string;
  toolbar: ReactNode;
  onEdit: (bookmark: Bookmark) => void;
  onDelete: (bookmark: Bookmark) => void;
  onToggleFavorite: (id: string, isFavorite: boolean) => void;
  onRefreshFavicon: (bookmarkId: string, url: string) => Promise<string>;
}

const desktop = window.matchMedia("(min-width: 640px)");
const subscribe = (notify: () => void) => {
  desktop.addEventListener("change", notify);
  return () => desktop.removeEventListener("change", notify);
};

export const BookmarkList = ({
  data,
  collections,
  selectedCollection,
  tags,
  selectedTags,
  onToggleTag,
  onClearTags,
  domains,
  selectedDomain,
  onSelectDomain,
  dateRange,
  onDateRangeChange,
  untaggedOnly,
  onToggleUntagged,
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
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [prevCollection, setPrevCollection] = useState(selectedCollection);
  if (prevCollection !== selectedCollection) {
    setPrevCollection(selectedCollection);
    setSelectedIds(new Set());
    setSelectionMode(false);
    setIsEditMode(false);
  }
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

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
    setSelectionMode(false);
  }, []);

  const activeSelectedIds = useMemo(() => {
    const visibleSet = new Set(visible.map((b) => b.id));
    const filtered = Array.from(selectedIds).filter((id) => visibleSet.has(id));
    return filtered;
  }, [selectedIds, visible]);

  const handleBulkMove = async (collectionId: string | null) => {
    try {
      await useBookmarkStore.getState().bulkMoveToCollection(activeSelectedIds, collectionId);
      toast.success(t("bookmarks.bulkMoveSuccess", { count: activeSelectedIds.length, defaultValue: `${activeSelectedIds.length}개 북마크를 이동했습니다.` }));
      clearSelection();
    } catch {
      toast.error(t("bookmarks.reorderError"));
    }
  };

  const handleBulkTags = async (addTags: string[], removeTags: string[]) => {
    try {
      await useBookmarkStore.getState().bulkUpdateTags(activeSelectedIds, addTags, removeTags);
      toast.success(t("bookmarks.bulkTagsSuccess", { count: activeSelectedIds.length, defaultValue: `${activeSelectedIds.length}개 북마크의 태그를 수정했습니다.` }));
      clearSelection();
    } catch {
      toast.error(t("bookmarks.bookmarkUpdateError"));
    }
  };

  const handleBulkFavorite = async (isFavorite: boolean) => {
    try {
      await useBookmarkStore.getState().bulkSetFavorite(activeSelectedIds, isFavorite);
      toast.success(t("bookmarks.bulkFavoriteSuccess", { count: activeSelectedIds.length, defaultValue: `${activeSelectedIds.length}개 북마크를 즐겨찾기에 추가했습니다.` }));
      clearSelection();
    } catch {
      toast.error(t("bookmarks.favoriteToggleError"));
    }
  };

  const handleBulkDelete = async () => {
    const ids = [...activeSelectedIds];
    try {
      await useBookmarkStore.getState().bulkDeleteBookmarks(ids);
      clearSelection();
      showUndoToast({
        message: t("bookmarks.bulkDeleted", { count: ids.length, defaultValue: `${ids.length}개 북마크를 휴지통으로 이동했습니다.` }),
        undoLabel: t("bookmarks.undo", { defaultValue: "실행 취소" }),
        onUndo: async () => {
          try {
            await useBookmarkStore.getState().bulkRestoreBookmarks(ids);
            toast.success(t("settings.restoreSuccess"));
          } catch {
            toast.error(t("settings.restoreError"));
          }
        },
      });
    } catch {
      toast.error(t("bookmarks.bookmarkDeleteError"));
    }
  };

  const canReorder = currentSort.field === "order" && visible.length > 1 && !selectionMode;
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
    selectionMode,
    selectedIds,
    onToggleSelect: toggleSelect,
  };

  const hasMobileFilters =
    selectedTags.length > 0 ||
    !!selectedDomain ||
    (!!dateRange && dateRange !== "all") ||
    !!untaggedOnly ||
    currentSort.field !== "order" ||
    (layout === "icons" && canReorder);

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <BookmarkListHeader
        key={wide ? "desktop" : "mobile"}
        wide={wide}
        tags={tags}
        selectedTags={selectedTags}
        onToggleTag={onToggleTag}
        onClearTags={onClearTags}
        domains={domains}
        selectedDomain={selectedDomain}
        onSelectDomain={onSelectDomain}
        dateRange={dateRange}
        onDateRangeChange={onDateRangeChange}
        untaggedOnly={untaggedOnly}
        onToggleUntagged={onToggleUntagged}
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
        selectionMode={selectionMode}
        onToggleSelectionMode={() => {
          setIsEditMode(false);
          if (selectionMode) clearSelection();
          else setSelectionMode(true);
        }}
      >
        {groups.length > 0 && (
          <SubCollectionToggle showSubCollections={showChildren} onToggle={toggleChildren} />
        )}
      </BookmarkListHeader>
      <div className="sticky top-0 z-20 -my-2 bg-[var(--canvas)] py-2">{toolbar}</div>
      {wide ? (
        <TagFilter
          tags={tags}
          selectedTags={selectedTags}
          onToggleTag={onToggleTag}
          onClearTags={onClearTags}
          domains={domains}
          selectedDomain={selectedDomain}
          onSelectDomain={onSelectDomain}
          dateRange={dateRange}
          onDateRangeChange={onDateRangeChange}
          untaggedOnly={untaggedOnly}
          onToggleUntagged={onToggleUntagged}
        />
      ) : hasMobileFilters && (
        <div className="flex flex-wrap items-center gap-2 text-[13px] text-[var(--muted)]">
          {currentSort.field !== "order" ? t(currentSort.label) : layout === "icons" && canReorder && (
            <span>{editing ? `${t("bookmarks.editMode")} · ${t("common.drag")}` : t("bookmarks.longPressHint")}</span>
          )}
          {untaggedOnly && onToggleUntagged && (
            <button type="button" onClick={onToggleUntagged} className="control-target flex items-center gap-1.5 rounded-lg bg-[var(--selected)] px-3 text-[var(--accent)]">
              <span>{t("bookmarks.untaggedOnly", { defaultValue: "태그 없음" })}</span><X size={14} className="shrink-0" />
            </button>
          )}
          {selectedTags.map((tag) => (
            <button key={tag} type="button" onClick={() => onToggleTag(tag)} aria-label={`${t("dashboard.reset")}: #${tag}`} className="control-target flex max-w-full items-center gap-2 rounded-lg bg-[var(--selected)] px-3 text-[var(--accent)]">
              <span className="truncate">#{tag}</span><X size={14} className="shrink-0" />
            </button>
          ))}
          {selectedDomain && onSelectDomain && (
            <button type="button" onClick={() => onSelectDomain(null)} className="control-target flex max-w-full items-center gap-1.5 rounded-lg bg-[var(--selected)] px-3 text-[var(--accent)]">
              <Globe size={13} className="shrink-0" /><span className="truncate">{selectedDomain}</span><X size={14} className="shrink-0" />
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
      {selectionMode && activeSelectedIds.length > 0 && (
        <BookmarkBulkBar
          selectedCount={activeSelectedIds.length}
          totalVisibleCount={visible.length}
          collections={collections}
          onSelectAll={() => setSelectedIds(new Set(visible.map((b) => b.id)))}
          onClearSelection={clearSelection}
          onBulkMove={handleBulkMove}
          onBulkTags={handleBulkTags}
          onBulkFavorite={handleBulkFavorite}
          onBulkDelete={handleBulkDelete}
        />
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
