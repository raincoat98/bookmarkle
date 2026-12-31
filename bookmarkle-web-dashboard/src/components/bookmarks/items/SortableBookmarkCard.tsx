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
      className={`surface relative flex min-w-0 flex-col gap-3 px-4 pb-3 pt-4 hover:border-[var(--muted)] ${isDragging ? "z-10 opacity-80" : ""}`}
    >
      <div className="-mr-2 flex items-start gap-2">
        <a
          href={bookmark.url}
          target="_blank"
          rel="noopener noreferrer"
          className="group flex min-h-[var(--control-size-compact)] min-w-0 flex-1 items-start gap-3 rounded-lg"
          title={bookmark.title}
        >
          <BookmarkIcon bookmark={bookmark} faviconLoading={faviconLoading} />
          <div className="min-w-0">
            <h2 className="line-clamp-2 text-[15px] font-semibold leading-5 [overflow-wrap:anywhere] group-hover:text-[var(--accent)]">{bookmark.title}</h2>
            <BookmarkSite bookmark={bookmark} />
          </div>
        </a>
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
          {canReorder && <div className="-mr-2"><DragHandle bookmark={bookmark} sortable={sortable} /></div>}
        </div>
      </div>
    </article>
  );
};
