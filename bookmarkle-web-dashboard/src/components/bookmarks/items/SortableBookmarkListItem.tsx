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
}: BookmarkItemProps) => {
  const sortable = useSortable({ id: bookmark.id, disabled: !canReorder });
  const { setNodeRef, transform, transition, isDragging } = sortable;

  return (
    <article
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`relative flex min-w-0 items-center gap-1 rounded-[10px] bg-[var(--panel)] px-1 py-2.5 hover:bg-[var(--subtle)] focus-within:bg-[var(--subtle)] sm:gap-3 sm:px-2 ${isDragging ? "z-10 opacity-80" : ""}`}
    >
      <a
        href={bookmark.url}
        target="_blank"
        rel="noopener noreferrer"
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
      <div className="flex shrink-0 items-center">
        <BookmarkControls bookmark={bookmark} onToggleFavorite={onToggleFavorite} onActions={onActions} />
        {canReorder && <DragHandle bookmark={bookmark} sortable={sortable} />}
      </div>
    </article>
  );
};
