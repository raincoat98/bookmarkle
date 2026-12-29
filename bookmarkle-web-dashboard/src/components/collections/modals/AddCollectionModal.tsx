import { useState } from "react";
import { useTranslation } from "react-i18next";
import { WorkspaceDialog } from "../../common/WorkspaceDialog";
import { CollectionForm } from "../CollectionForm";
import type { Collection, CollectionFormData } from "../../../types";

interface AddCollectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (
    name: string,
    description: string,
    icon: string,
    parentId?: string | null,
    isPinned?: boolean
  ) => Promise<void>;
  parentId?: string | null;
  collections?: Collection[];
}

export const AddCollectionModal = ({
  isOpen,
  onClose,
  onAdd,
  parentId = null,
  collections = [],
}: AddCollectionModalProps) => {
  const { t } = useTranslation();
  const [value, setValue] = useState<CollectionFormData>({
    name: "",
    description: "",
    icon: "Folder",
    parentId: parentId ?? null,
    isPinned: false,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isSubCollection = parentId !== null;
  if (!isOpen) return null;
  // 하위 컬렉션 추가 시: 부모 고정. 루트 추가 시: 다른 최상위 컬렉션을 부모로 선택 가능.
  const showParentSelect = !isSubCollection;
  const availableParents = showParentSelect
    ? collections.filter((c) => !c.parentId)
    : [];

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);
    try {
      await onAdd(
        value.name.trim(),
        (value.description ?? "").trim(),
        value.icon,
        parentId ?? value.parentId,
        value.isPinned ?? false
      );
      setValue({ name: "", description: "", icon: "Folder", parentId, isPinned: false });
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("collections.collectionSaveError"));
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setError(null);
    setValue({ name: "", description: "", icon: "Folder", parentId: null, isPinned: false });
    onClose();
  };

  const title = isSubCollection
    ? t("collections.addSubCollection")
    : t("collections.addCollection");

  return (
    <WorkspaceDialog mobileSheet title={title} onClose={handleCancel} busy={loading}>
      <CollectionForm
        value={value}
        onChange={setValue}
        loading={loading}
        error={error}
        showParentSelect={availableParents.length > 0}
        availableParents={availableParents}
        submitLabel={t("common.add")}
        onSubmit={handleSubmit}
        onCancel={handleCancel}
        autoFocusName
      />
    </WorkspaceDialog>
  );
};
