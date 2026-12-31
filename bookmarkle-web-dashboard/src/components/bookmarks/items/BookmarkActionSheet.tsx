import { ExternalLink, Pencil, RefreshCw, Star, Trash2 } from "lucide-react";
import { WorkspaceDialog } from "../../common/WorkspaceDialog";
import { useTranslation } from "react-i18next";
import type { Bookmark } from "../../../types";
import { BookmarkIcon, BookmarkMetadata, type BookmarkItemProps } from "./BookmarkItem";

interface BookmarkActionSheetProps extends Omit<BookmarkItemProps, "onActions" | "canReorder"> {
  onClose: () => void;
  onEdit: (bookmark: Bookmark) => void;
  onDelete: (bookmark: Bookmark) => void;
  onRefreshFavicon: (bookmark: Bookmark) => Promise<void>;
}

const actionClass = "flex min-h-[var(--control-size)] w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium hover:bg-[var(--subtle)] [&>svg]:shrink-0";

export const BookmarkActionSheet = ({
  bookmark,
  collections,
  faviconLoading,
  onClose,
  onEdit,
  onDelete,
  onRefreshFavicon,
  onToggleFavorite,
}: BookmarkActionSheetProps) => {
  const { t } = useTranslation();

  return (
    <WorkspaceDialog mobileSheet title={bookmark.title} onClose={onClose}>
      <div>
        <div className="space-y-3 border-b border-[var(--rule)] pb-4">
          <div className="flex items-center gap-3">
            <BookmarkIcon bookmark={bookmark} faviconLoading={faviconLoading} />
            <p dir="ltr" title={bookmark.url} className="min-w-0 truncate text-[13px] text-[var(--muted)]">{bookmark.url}</p>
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
    </WorkspaceDialog>
  );
};
