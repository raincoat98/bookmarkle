import type { Bookmark } from "../../../types";
import type { BookmarkItemProps } from "../items/BookmarkItem";
import { SortableBookmarkCard } from "../items/SortableBookmarkCard";
import { SortableBookmarkListItem } from "../items/SortableBookmarkListItem";
import { BookmarkCardSkeleton } from "../skeletons/BookmarkCardSkeleton";
import { BookmarkListItemSkeleton } from "../skeletons/BookmarkListItemSkeleton";
import { MobileIconSkeleton } from "../skeletons/MobileIconSkeleton";
import { MobileIconView } from "./MobileIconView";

export interface SectionOptions extends Omit<BookmarkItemProps, "bookmark" | "faviconLoading" | "selected"> {
  layout: "grid" | "list" | "icons";
  isEditMode: boolean;
  onEditModeChange: (value: boolean) => void;
  onDelete: (bookmark: Bookmark) => void;
  faviconLoadingStates: Record<string, boolean>;
  selectedIds?: Set<string>;
}

interface BookmarkSectionProps {
  bookmarks: Bookmark[];
  options: SectionOptions;
  loading?: boolean;
}

const layouts = {
  grid: "grid grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))] gap-4",
  list: "surface p-1.5 sm:p-2",
  icons: "grid grid-cols-2 gap-2 min-[510px]:grid-cols-3",
};

const skeletons = {
  grid: BookmarkCardSkeleton,
  list: BookmarkListItemSkeleton,
  icons: MobileIconSkeleton,
};

export const BookmarkSection = ({ bookmarks, options, loading = false }: BookmarkSectionProps) => {
  const { layout, collections, onActions, onToggleFavorite, faviconLoadingStates } = options;
  const Skeleton = skeletons[layout];
  const Item = layout === "grid" ? SortableBookmarkCard : SortableBookmarkListItem;

  return (
    <div className={layouts[layout]} aria-busy={loading}>
      {loading ? (
        Array.from({ length: layout === "icons" ? 9 : 6 }, (_, i) => <Skeleton key={i} />)
      ) : layout === "icons" ? (
        <MobileIconView bookmarks={bookmarks} options={options} />
      ) : bookmarks.map((bookmark) => (
        <Item
          key={bookmark.id}
          bookmark={bookmark}
          canReorder={options.canReorder}
          collections={collections}
          faviconLoading={!!faviconLoadingStates[bookmark.id]}
          onActions={onActions}
          onToggleFavorite={onToggleFavorite}
          selectionMode={options.selectionMode}
          selected={!!options.selectedIds?.has(bookmark.id)}
          onToggleSelect={options.onToggleSelect}
        />
      ))}
    </div>
  );
};
