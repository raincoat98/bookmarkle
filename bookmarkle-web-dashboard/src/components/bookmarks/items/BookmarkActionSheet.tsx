import { useEffect, useRef } from "react";
import { ExternalLink, Pencil, RefreshCw, Star, Trash2, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Bookmark } from "../../../types";
import { BookmarkIcon, BookmarkMetadata, type BookmarkItemProps } from "./BookmarkItem";

interface BookmarkActionSheetProps extends Omit<BookmarkItemProps, "onActions"> {
  onClose: () => void;
  onEdit: (bookmark: Bookmark) => void;
  onDelete: (bookmark: Bookmark) => void;
  onRefreshFavicon: (bookmark: Bookmark) => Promise<void>;
}

const actionClass = "flex min-h-10 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium hover:bg-[var(--subtle)]";

export const BookmarkActionSheet = ({
  bookmark,
  collections,
  faviconLoading,
  onClose: dismiss,
  onEdit,
  onDelete,
  onRefreshFavicon,
  onToggleFavorite,
}: BookmarkActionSheetProps) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const { t } = useTranslation();

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  const onClose = () => {
    dialog.current?.close();
    dismiss();
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="bookmark-actions-title"
      onCancel={onClose}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="surface m-auto mb-0 max-h-[85dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-b-none p-0 text-[var(--ink)] backdrop:bg-black/40 sm:mb-auto sm:rounded-b-2xl"
    >
      <div className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="space-y-3 border-b border-[var(--rule)] px-2 pb-4 pt-1">
          <div className="flex items-start gap-3">
            <BookmarkIcon bookmark={bookmark} faviconLoading={faviconLoading} />
            <div className="min-w-0 flex-1">
              <h2 id="bookmark-actions-title" className="text-base font-semibold [overflow-wrap:anywhere]">{bookmark.title}</h2>
              <p dir="ltr" title={bookmark.url} className="truncate text-[13px] text-[var(--muted)]">{bookmark.url}</p>
            </div>
            <button type="button" className="icon-button shrink-0" onClick={onClose} aria-label={t("common.close")}>
              <X size={17} />
            </button>
          </div>
          <BookmarkMetadata bookmark={bookmark} collections={collections} />
          {bookmark.tags?.length > 0 && (
            <p className="text-[13px] text-[var(--muted)] [overflow-wrap:anywhere]">#{bookmark.tags.join(" #")}</p>
          )}
        </div>
        <div className="mt-2 space-y-1">
          <a className={actionClass} href={bookmark.url} target="_blank" rel="noopener noreferrer" onClick={onClose}>
            <ExternalLink size={17} /> {t("common.visit")}
          </a>
          <button type="button" className={actionClass} onClick={() => { onClose(); onToggleFavorite(bookmark.id, !bookmark.isFavorite); }}>
            <Star size={17} fill={bookmark.isFavorite ? "currentColor" : "none"} />
            {bookmark.isFavorite ? t("bookmarks.removeFromFavorites") : t("bookmarks.addToFavorites")}
          </button>
          <button type="button" className={actionClass} onClick={() => { onClose(); onEdit(bookmark); }}>
            <Pencil size={17} /> {t("common.edit")}
          </button>
          <button
            type="button"
            className={actionClass}
            disabled={faviconLoading}
            onClick={() => { onClose(); void onRefreshFavicon(bookmark); }}
          >
            <RefreshCw size={17} /> {t("common.refreshFavicon")}
          </button>
          <button type="button" className={`${actionClass} text-red-700 dark:text-red-400`} onClick={() => { onClose(); onDelete(bookmark); }}>
            <Trash2 size={17} /> {t("common.delete")}
          </button>
        </div>
      </div>
    </dialog>
  );
};
