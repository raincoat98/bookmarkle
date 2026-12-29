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

export const SortableBookmarkCard = ({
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
      className={`surface relative flex min-w-0 flex-col gap-3 px-4 pb-2 pt-4 hover:border-[var(--muted)] ${isDragging ? "z-10 opacity-80" : ""}`}
    >
      <a
        href={bookmark.url}
        target="_blank"
        rel="noopener noreferrer"
        className="group block min-w-0 rounded-lg"
        title={bookmark.title}
      >
        <span className="flex min-w-0 items-center gap-2.5 pr-[4.25rem]">
          <BookmarkIcon bookmark={bookmark} faviconLoading={faviconLoading} />
          <BookmarkSite bookmark={bookmark} />
        </span>
        <h2 className="mt-3 line-clamp-2 text-[15px] font-semibold leading-[1.45] text-[var(--ink)] [overflow-wrap:anywhere] group-hover:text-[var(--accent)]">
          {bookmark.title}
        </h2>
      </a>
      <div className="absolute right-2 top-4">
        <BookmarkControls bookmark={bookmark} onToggleFavorite={onToggleFavorite} onActions={onActions} />
      </div>
      {bookmark.description && (
        <p className="-mt-1 line-clamp-2 text-[13px] leading-5 text-[var(--muted)] [overflow-wrap:anywhere]" title={bookmark.description}>
          {bookmark.description}
        </p>
      )}
      <div className="mt-auto space-y-2">
        <BookmarkTags bookmark={bookmark} />
        <div className="flex items-center gap-1 border-t border-[var(--rule)] pt-1">
          <BookmarkMetadata bookmark={bookmark} collections={collections} />
          <div className="-mr-2"><DragHandle bookmark={bookmark} sortable={sortable} /></div>
        </div>
      </div>
    </article>
  );
};
