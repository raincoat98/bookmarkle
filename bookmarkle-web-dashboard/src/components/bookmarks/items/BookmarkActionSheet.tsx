import { ExternalLink, Pencil, RefreshCw, Trash2 } from "lucide-react";
import { WorkspaceDialog } from "../../common/WorkspaceDialog";
import { useTranslation } from "react-i18next";
import type { Bookmark } from "../../../types";
import { BookmarkIcon, BookmarkMetadata, FavoriteButton, type BookmarkItemProps } from "./BookmarkItem";

interface BookmarkActionSheetProps extends Omit<BookmarkItemProps, "onActions" | "canReorder"> {
  onClose: () => void;
  onEdit: (bookmark: Bookmark) => void;
  onDelete: (bookmark: Bookmark) => void;
  onRefreshFavicon: (bookmark: Bookmark) => Promise<void>;
}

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
    <WorkspaceDialog
      mobileSheet title={bookmark.title} onClose={onClose}
      footer={
        <div className="flex items-center gap-2">
          <FavoriteButton bookmark={bookmark} onToggleFavorite={(id, favorite) => {
            onClose();
            onToggleFavorite(id, favorite);
          }} />
          <button
            type="button" className="icon-button" title={t("common.delete")} aria-label={t("common.delete")}
            onClick={() => { onClose(); onDelete(bookmark); }}
          >
            <Trash2 size={17} className="text-[var(--danger)]" />
          </button>
          <button type="button" className="primary-button ml-auto min-w-28 max-sm:flex-1" onClick={() => { onClose(); onEdit(bookmark); }}>
            <Pencil size={16} />{t("common.edit")}
          </button>
        </div>
      }
    >
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <a
            href={bookmark.url} target="_blank" rel="noopener noreferrer" onClick={onClose}
            title={bookmark.url} aria-label={`${t("common.visit")}: ${bookmark.url}`}
            className="control-target flex min-w-0 flex-1 items-center gap-2.5 rounded-lg text-sm text-[var(--accent)] hover:underline"
          >
            <BookmarkIcon bookmark={bookmark} faviconLoading={faviconLoading} />
            <span dir="ltr" className="min-w-0 truncate">{bookmark.url}</span>
            <ExternalLink size={15} className="shrink-0" />
          </a>
          <button
            type="button" className="icon-button" disabled={faviconLoading}
            aria-label={t("common.refreshFavicon")} title={t("common.refreshFavicon")}
            onClick={() => { onClose(); void onRefreshFavicon(bookmark); }}
          >
            <RefreshCw size={16} />
          </button>
        </div>
        {bookmark.description && (
          <p className="whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">{bookmark.description}</p>
        )}
        <BookmarkMetadata bookmark={bookmark} collections={collections} />
        {bookmark.tags?.length > 0 && (
          <p className="text-[13px] text-[var(--muted)] [overflow-wrap:anywhere]">#{bookmark.tags.join(" #")}</p>
        )}
      </div>
    </WorkspaceDialog>
  );
};
