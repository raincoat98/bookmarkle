import { useTranslation } from "react-i18next";
import { WorkspaceDialog } from "../../common/WorkspaceDialog";
import type { Bookmark } from "../../../types";

interface DeleteBookmarkModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDelete: (id: string) => void | Promise<void>;
  bookmark: Bookmark | null;
  isDeleting: boolean;
}

export const DeleteBookmarkModal = ({
  isOpen,
  onClose,
  onDelete,
  bookmark,
  isDeleting,
}: DeleteBookmarkModalProps) => {
  const { t } = useTranslation();
  if (!isOpen || !bookmark) return null;

  return (
    <WorkspaceDialog
      title={t("bookmarks.deleteBookmark")}
      onClose={onClose}
      busy={isDeleting}
      compact
    >
      <div className="space-y-4">
        <p className="text-sm text-[var(--muted)]">
          {t("bookmarks.deleteBookmarkConfirm")}
        </p>
        <div className="surface p-3 sm:p-4">
          <h4 className="break-words font-medium text-[var(--ink)]">
            {bookmark.title}
          </h4>
          <p dir="ltr" className="mt-1 break-all text-xs text-[var(--muted)]">
            {bookmark.url}
          </p>
          {bookmark.description && (
            <p className="mt-2 break-words text-xs text-[var(--muted)]">
              {bookmark.description}
            </p>
          )}
        </div>
        <div className="ml-auto grid w-full max-w-64 grid-cols-2 gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onClose}
            className="tool-button button-large whitespace-normal text-center"
            disabled={isDeleting}
            title={t("bookmarks.cancelWithEsc")}
          >
            {t("common.cancel")}
          </button>
          <button
            type="button"
            onClick={() => onDelete(bookmark.id)}
            className="danger-button button-large whitespace-normal text-center"
            disabled={isDeleting}
          >
            {isDeleting ? t("bookmarks.deleting") : t("common.delete")}
          </button>
        </div>
      </div>
    </WorkspaceDialog>
  );
};
