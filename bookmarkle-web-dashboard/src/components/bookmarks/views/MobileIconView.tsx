import { useCallback, useEffect, useRef, type PointerEvent } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Bookmark } from "../../../types";
import { BookmarkIcon, FavoriteButton } from "../items/BookmarkItem";
import type { SectionOptions } from "./BookmarkSection";

interface IconProps {
  bookmark: Bookmark;
  options: SectionOptions;
}

const SortableIcon = ({ bookmark, options }: IconProps) => {
  const { t } = useTranslation();
  const { isEditMode, onEditModeChange, onActions, onDelete, onToggleFavorite, faviconLoadingStates } = options;
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: bookmark.id,
    disabled: !isEditMode,
  });
  const timer = useRef<number | undefined>(undefined);
  const origin = useRef({ x: 0, y: 0 });
  const longPress = useRef(false);
  const cancelPress = useCallback(() => window.clearTimeout(timer.current), []);
  useEffect(() => cancelPress, [cancelPress]);

  const startPress = (event: PointerEvent<HTMLButtonElement>) => {
    if (!event.isPrimary || event.button !== 0) return;
    longPress.current = false;
    if (isEditMode) return;
    origin.current = { x: event.clientX, y: event.clientY };
    timer.current = window.setTimeout(() => {
      longPress.current = true;
      onEditModeChange(true);
    }, 500);
  };

  return (
    <div
      ref={setNodeRef}
      className={`relative min-w-0 ${isDragging ? "z-10 opacity-80" : ""}`}
      style={{ transform: CSS.Transform.toString(transform), transition }}
    >
      <button
        type="button"
        ref={setActivatorNodeRef}
        className={`flex w-full select-none flex-col items-center gap-2 rounded-xl px-1 py-1 text-sm font-medium text-[var(--ink)] ${isEditMode ? "cursor-grab touch-none bg-[var(--selected)] active:cursor-grabbing" : "touch-manipulation hover:bg-[var(--subtle)]"}`}
        title={bookmark.title}
        aria-label={`${isEditMode ? t("common.drag") : t("common.moreActions")}: ${bookmark.title}`}
        aria-haspopup={isEditMode ? undefined : "dialog"}
        onContextMenu={(e) => e.preventDefault()}
        onPointerDownCapture={startPress}
        onPointerMove={(e) => {
          if (Math.abs(e.clientX - origin.current.x) > 8 || Math.abs(e.clientY - origin.current.y) > 8) cancelPress();
        }}
        onPointerCancel={cancelPress}
        onPointerLeave={cancelPress}
        onPointerUp={cancelPress}
        onClick={(e) => {
          if (!longPress.current || e.detail === 0) onActions(bookmark);
        }}
        {...(isEditMode ? attributes : undefined)}
        {...(isEditMode ? listeners : undefined)}
      >
        <BookmarkIcon bookmark={bookmark} faviconLoading={!!faviconLoadingStates[bookmark.id]} large />
        <span className="line-clamp-2 w-full text-center leading-[1.35] [overflow-wrap:anywhere]">{bookmark.title}</span>
        {isEditMode && <GripVertical size={16} className="absolute left-0 top-6 text-[var(--muted)]" />}
      </button>
      <div className="absolute -top-2 right-0 rounded-full bg-[var(--panel)]">
        {isEditMode ? (
          <button
            type="button"
            onClick={() => onDelete(bookmark)}
            className="icon-button"
            aria-label={`${t("common.delete")}: ${bookmark.title}`}
          >
            <X size={16} />
          </button>
        ) : (
          <FavoriteButton bookmark={bookmark} onToggleFavorite={onToggleFavorite} />
        )}
      </div>
    </div>
  );
};

export const MobileIconView = ({ bookmarks, options }: { bookmarks: Bookmark[]; options: SectionOptions }) => (
  <>
    {bookmarks.map((bookmark) => <SortableIcon key={bookmark.id} bookmark={bookmark} options={options} />)}
  </>
);
