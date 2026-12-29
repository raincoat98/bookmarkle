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
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button className="tool-button" disabled={isDeleting} onClick={onClose}>
          {t("common.cancel")}
        </button>
        <button className="danger-button" disabled={isDeleting} onClick={onConfirm}>
          {isDeleting ? t("common.processing") : t("common.delete")}
        </button>
      </div>
    </WorkspaceDialog>
  );
};
