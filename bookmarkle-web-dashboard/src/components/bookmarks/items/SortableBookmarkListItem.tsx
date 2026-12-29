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
  collections,
  faviconLoading,
  onToggleFavorite,
  onActions,
}: BookmarkItemProps) => {
  const sortable = useSortable({ id: bookmark.id });
  const { setNodeRef, transform, transition, isDragging } = sortable;

  return (
    <article
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`relative flex min-w-0 items-center gap-1 bg-[var(--panel)] px-1 py-3 first:rounded-t-2xl last:rounded-b-2xl hover:bg-[var(--subtle)] sm:gap-3 sm:px-3 ${isDragging ? "z-10 opacity-80" : ""}`}
    >
      <DragHandle bookmark={bookmark} sortable={sortable} />
      <a
        href={bookmark.url}
        target="_blank"
        rel="noopener noreferrer"
        className="group flex min-w-0 flex-1 items-center gap-2 rounded-lg sm:gap-3"
        title={bookmark.title}
      >
        <BookmarkIcon bookmark={bookmark} faviconLoading={faviconLoading} />
        <div className="min-w-0 space-y-0.5">
          <h2 className="line-clamp-2 text-sm font-semibold leading-5 text-[var(--ink)] [overflow-wrap:anywhere] group-hover:text-[var(--accent)] sm:text-[15px]">
            {bookmark.title}
          </h2>
          <BookmarkSite bookmark={bookmark} />
        </div>
      </a>
      <div className="hidden w-1/3 min-w-0 max-w-sm space-y-1 sm:block">
        <BookmarkMetadata bookmark={bookmark} collections={collections} />
        <BookmarkTags bookmark={bookmark} />
      </div>
      <BookmarkControls bookmark={bookmark} onToggleFavorite={onToggleFavorite} onActions={onActions} />
    </article>
  );
};
