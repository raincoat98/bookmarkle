import { useTranslation } from "react-i18next";
import { WorkspaceDialog } from "../../common/WorkspaceDialog";

interface DeleteCollectionModalProps {
  isOpen: boolean;
  collectionName: string;
  isDeleting: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export const DeleteCollectionModal = ({
  isOpen,
  collectionName,
  isDeleting,
  onConfirm,
  onClose,
}: DeleteCollectionModalProps) => {
  const { t } = useTranslation();
  if (!isOpen) return null;

  return (
    <WorkspaceDialog
      title={t("collections.deleteCollection")}
      onClose={onClose}
      busy={isDeleting}
      compact
    >
      <p className="text-sm leading-relaxed text-[var(--muted)]">
        <span className="font-semibold text-[var(--ink)]">{collectionName}</span>{" "}
        {t("collections.deleteConfirmation")}
      </p>
      <p className="mt-3 rounded-xl bg-[color-mix(in_oklch,var(--danger)_12%,transparent)] p-3 text-sm font-medium text-[var(--danger)]">
        {t("collections.deleteWarning")}
      </p>
      <div className="ml-auto mt-5 grid w-full max-w-64 grid-cols-2 gap-2">
        <button type="button" className="tool-button button-large whitespace-normal text-center" disabled={isDeleting} onClick={onClose}>
          {t("common.cancel")}
        </button>
        <button type="button" className="danger-button button-large whitespace-normal text-center" disabled={isDeleting} onClick={onConfirm}>
          {isDeleting ? t("common.processing") : t("common.delete")}
        </button>
      </div>
    </WorkspaceDialog>
  );
};
