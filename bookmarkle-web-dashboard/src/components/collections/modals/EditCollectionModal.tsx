import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { WorkspaceDialog } from "../../common/WorkspaceDialog";
import { CollectionForm } from "../CollectionForm";
import type { Collection, CollectionFormData } from "../../../types";

interface EditCollectionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onUpdate: (
    collectionId: string,
    collectionData: CollectionFormData
  ) => Promise<void>;
  collection: Collection | null;
  collections: Collection[];
}

function getDescendantIds(collections: Collection[], targetId: string): string[] {
  return collections
    .filter((c) => c.parentId === targetId)
    .flatMap((c) => [c.id, ...getDescendantIds(collections, c.id)]);
}

export const EditCollectionModal = ({
  isOpen,
  onClose,
  onUpdate,
  collection,
  collections,
}: EditCollectionModalProps) => {
  const { t } = useTranslation();
  const [value, setValue] = useState<CollectionFormData>({
    name: "",
    description: "",
    icon: "Folder",
    parentId: null,
    isPinned: false,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (collection) {
      setValue({
        name: collection.name,
        description: collection.description || "",
        icon: collection.icon,
        parentId: collection.parentId,
        isPinned: collection.isPinned || false,
      });
      setError(null);
    }
  }, [collection]);

  if (!isOpen || !collection) return null;

  const descendantIds = getDescendantIds(collections, collection.id);
  const availableParents = collections.filter(
    (col) => col.id !== collection.id && !descendantIds.includes(col.id)
  );
  const isSubCollection = collection.parentId !== null;
  // 최상위 컬렉션은 부모 변경 숨김; 하위 컬렉션은 부모 변경 허용.
  const showParentSelect = isSubCollection && availableParents.length > 0;

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);
    try {
      await onUpdate(collection.id, value);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : t("collections.collectionSaveError"));
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setError(null);
    onClose();
  };

  return (
    <WorkspaceDialog
      mobileSheet
      title={t("collections.editCollection")}
      onClose={handleCancel}
      busy={loading}
    >
      <CollectionForm
        value={value}
        onChange={setValue}
        loading={loading}
        error={error}
        showParentSelect={showParentSelect}
        availableParents={availableParents}
        submitLabel={t("common.save")}
        onSubmit={handleSubmit}
        onCancel={handleCancel}
        autoFocusName
      />
    </WorkspaceDialog>
  );
};
