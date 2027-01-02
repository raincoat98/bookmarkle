import { useCallback, useEffect, useRef, type PointerEvent } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Bookmark } from "../../../types";
import { BookmarkControls, BookmarkIcon, BookmarkSite } from "../items/BookmarkItem";
import type { SectionOptions } from "./BookmarkSection";

interface IconProps {
  bookmark: Bookmark;
  options: SectionOptions;
}

const SortableIcon = ({ bookmark, options }: IconProps) => {
  const { t } = useTranslation();
  const {
    isEditMode,
    onEditModeChange,
    onActions,
    onDelete,
    onToggleFavorite,
    faviconLoadingStates,
    selectionMode,
    selectedIds,
    onToggleSelect,
  } = options;
  const selected = !!selectedIds?.has(bookmark.id);
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: bookmark.id,
    disabled: !isEditMode || !!selectionMode,
  });
  const timer = useRef<number | undefined>(undefined);
  const origin = useRef({ x: 0, y: 0 });
  const longPress = useRef(false);
  const cancelPress = useCallback(() => window.clearTimeout(timer.current), []);
  useEffect(() => cancelPress, [cancelPress]);

  const startPress = (event: PointerEvent<HTMLAnchorElement>) => {
    if (!event.isPrimary || event.button !== 0) return;
    longPress.current = false;
    if (!options.canReorder || isEditMode || selectionMode) return;
    origin.current = { x: event.clientX, y: event.clientY };
    timer.current = window.setTimeout(() => {
      longPress.current = true;
      onEditModeChange(true);
    }, 500);
  };

  return (
    <div
      ref={setNodeRef}
      onClick={selectionMode && onToggleSelect ? (e) => onToggleSelect(bookmark.id, e.shiftKey) : undefined}
      className={`surface relative flex flex-col gap-2 px-1.5 py-2.5 min-[360px]:px-2.5 ${
        selectionMode ? "cursor-pointer select-none" : ""
      } ${selected ? "ring-2 ring-[var(--accent)]" : ""} ${isDragging ? "z-10 opacity-80" : ""}`}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      {selectionMode && onToggleSelect ? (
        <div className="flex items-center justify-between">
          <BookmarkIcon bookmark={bookmark} faviconLoading={!!faviconLoadingStates[bookmark.id]} />
          <input
            type="checkbox"
            checked={selected}
            onChange={() => undefined}
            onClick={(e) => {
              e.stopPropagation();
              onToggleSelect(bookmark.id, e.shiftKey);
            }}
            aria-label={bookmark.title}
            className="workspace-checkbox"
          />
        </div>
      ) : isEditMode ? (
        <div className="flex items-center justify-between">
          <button type="button" ref={setActivatorNodeRef} {...attributes} {...listeners}
            className="icon-button cursor-grab touch-none bg-[var(--selected)] text-[var(--accent)]"
            aria-label={`${t("common.drag")}: ${bookmark.title}`}>
            <GripVertical size={18} />
          </button>
          <button type="button" className="icon-button text-[var(--danger)]" onClick={() => onDelete(bookmark)}
            aria-label={`${t("common.delete")}: ${bookmark.title}`}><X size={17} /></button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-y-1">
          <BookmarkIcon bookmark={bookmark} faviconLoading={!!faviconLoadingStates[bookmark.id]} />
          <BookmarkControls bookmark={bookmark} onToggleFavorite={onToggleFavorite} onActions={onActions} />
        </div>
      )}
      <a
        href={isEditMode || selectionMode ? undefined : bookmark.url}
        target="_blank" rel="noopener noreferrer"
        className="block min-h-[var(--control-size-compact)] min-w-0 flex-1 touch-manipulation select-none rounded-lg text-sm font-medium"
        title={bookmark.title}
        onContextMenu={(event) => event.preventDefault()}
        onPointerDown={startPress}
        onPointerMove={(event) => {
          if (Math.abs(event.clientX - origin.current.x) > 8 || Math.abs(event.clientY - origin.current.y) > 8) cancelPress();
        }}
        onPointerCancel={cancelPress}
        onPointerLeave={cancelPress}
        onPointerUp={cancelPress}
        onClick={(event) => { if (longPress.current || isEditMode || selectionMode) event.preventDefault(); }}
      >
        <span className="line-clamp-2 leading-5 [overflow-wrap:anywhere]">{bookmark.title}</span>
        <BookmarkSite bookmark={bookmark} />
      </a>
    </div>
  );
};

export const MobileIconView = ({ bookmarks, options }: { bookmarks: Bookmark[]; options: SectionOptions }) => (
  <>
    {bookmarks.map((bookmark) => <SortableIcon key={bookmark.id} bookmark={bookmark} options={options} />)}
  </>
);
