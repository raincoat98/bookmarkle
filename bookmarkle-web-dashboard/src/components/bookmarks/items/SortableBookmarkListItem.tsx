import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  BookmarkControls,
  BookmarkIcon,
  BookmarkMetadata,
  BookmarkSite,
  BookmarkTags,
  DragHandle,
  type BookmarkItemProps,
} from "./BookmarkItem";

export const SortableBookmarkListItem = ({
  bookmark,
  canReorder,
  collections,
  faviconLoading,
  onToggleFavorite,
  onActions,
  selectionMode,
  selected,
  onToggleSelect,
}: BookmarkItemProps) => {
  const sortable = useSortable({ id: bookmark.id, disabled: !canReorder || selectionMode });
  const { setNodeRef, transform, transition, isDragging } = sortable;

  return (
    <article
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      onClick={selectionMode && onToggleSelect ? (e) => onToggleSelect(bookmark.id, e.shiftKey) : undefined}
      className={`relative flex min-w-0 items-center gap-1 rounded-[10px] px-1 py-2.5 sm:gap-3 sm:px-2 ${
        selectionMode ? "cursor-pointer select-none" : ""
      } ${
        selected
          ? "bg-[var(--selected)]"
          : "bg-[var(--panel)] hover:bg-[var(--subtle)] focus-within:bg-[var(--subtle)]"
      } ${isDragging ? "z-10 opacity-80" : ""}`}
    >
      {selectionMode && onToggleSelect && (
        <input
          type="checkbox"
          checked={!!selected}
          onChange={() => undefined}
          onClick={(e) => {
            e.stopPropagation();
            onToggleSelect(bookmark.id, e.shiftKey);
          }}
          aria-label={bookmark.title}
          className="workspace-checkbox ml-1.5"
        />
      )}
      <a
        href={selectionMode ? undefined : bookmark.url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={selectionMode ? (e) => e.preventDefault() : undefined}
        className="group flex min-h-[var(--control-size-compact)] min-w-0 flex-1 items-center gap-2 self-stretch rounded-lg pl-1 sm:gap-3"
        title={bookmark.title}
      >
        <BookmarkIcon bookmark={bookmark} faviconLoading={faviconLoading} />
        <div className="min-w-0 space-y-0.5">
          <h2 className="line-clamp-2 text-[15px] font-medium leading-5 [overflow-wrap:anywhere] group-hover:text-[var(--accent)]">
            {bookmark.title}
          </h2>
          <BookmarkSite bookmark={bookmark} />
        </div>
      </a>
      <div className="hidden w-1/3 min-w-0 max-w-sm space-y-1 sm:block">
        <BookmarkMetadata bookmark={bookmark} collections={collections} />
        <BookmarkTags bookmark={bookmark} />
      </div>
      {!selectionMode && (
        <div className="flex shrink-0 items-center">
          <BookmarkControls bookmark={bookmark} onToggleFavorite={onToggleFavorite} onActions={onActions} />
          {canReorder && <DragHandle bookmark={bookmark} sortable={sortable} />}
        </div>
      )}
    </article>
  );
};
