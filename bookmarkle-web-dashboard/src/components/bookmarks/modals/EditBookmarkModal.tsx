import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { WorkspaceDialog } from "../../common/WorkspaceDialog";
import { BookmarkForm } from "./BookmarkForm";
import type { Bookmark, BookmarkFormData, Collection } from "../../../types";

interface EditBookmarkModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (id: string, bookmarkData: BookmarkFormData) => Promise<void>;
  bookmark: Bookmark | null;
  collections: Collection[];
}

export const EditBookmarkModal = ({
  isOpen,
  onClose,
  onUpdate,
  bookmark,
  collections,
}: EditBookmarkModalProps) => {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) setError(null);
  }, [isOpen]);

  const handleSubmit = async (data: BookmarkFormData) => {
    if (!bookmark) return;
    setError(null);
    setBusy(true);
    try {
      await onUpdate(bookmark.id, data);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("bookmarks.bookmarkUpdateError"));
    } finally {
      setBusy(false);
    }
  };

  if (!isOpen || !bookmark) return null;

  return (
    <WorkspaceDialog
      mobileSheet
      title={t("bookmarks.editBookmark")}
      onClose={onClose}
      busy={busy}
    >
      <BookmarkForm
        bookmark={bookmark}
        collections={collections}
        busy={busy}
        error={error}
        onSubmit={handleSubmit}
      />
    </WorkspaceDialog>
  );
};
