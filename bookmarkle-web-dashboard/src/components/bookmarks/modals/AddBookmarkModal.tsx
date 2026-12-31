import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { WorkspaceDialog } from "../../common/WorkspaceDialog";
import { BookmarkForm } from "./BookmarkForm";
import type { BookmarkFormData, Collection } from "../../../types";

interface AddBookmarkModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (bookmark: BookmarkFormData) => Promise<void>;
  collections: Collection[];
  initialCollection?: string;
}

export const AddBookmarkModal: React.FC<AddBookmarkModalProps> = ({
  isOpen,
  onClose,
  onAdd,
  collections,
  initialCollection,
}) => {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [seed, setSeed] = useState<{
    url?: string;
    title?: string;
    favicon?: string;
  }>({});

  useEffect(() => {
    if (!isOpen) {
      setError(null);
      setSeed({});
    }
  }, [isOpen]);

  // Preserve the paste-to-open autofill: the usePasteBookmark hook dispatches
  // a "pasteBookmarkUrl" window event right after opening this modal.
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ url: string; title: string; favicon: string }>).detail;
      if (detail) setSeed(detail);
    };
    window.addEventListener("pasteBookmarkUrl", handler as EventListener);
    return () => window.removeEventListener("pasteBookmarkUrl", handler as EventListener);
  }, [isOpen]);

  const handleSubmit = async (data: BookmarkFormData) => {
    setError(null);
    setBusy(true);
    try {
      await onAdd(data);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("bookmarks.bookmarkAddError"));
    } finally {
      setBusy(false);
    }
  };

  if (!isOpen) return null;

  return (
    <WorkspaceDialog
      mobileSheet
      title={t("bookmarks.addBookmark")}
      onClose={onClose}
      busy={busy}
    >
      <BookmarkForm
        collections={collections}
        initialCollection={initialCollection}
        seedUrl={seed.url}
        seedTitle={seed.title}
        seedFavicon={seed.favicon}
        busy={busy}
        error={error}
        onSubmit={handleSubmit}
      />
    </WorkspaceDialog>
  );
};
