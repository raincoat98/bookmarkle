import { useState } from "react";
import { CheckSquare, FolderInput, Star, Tags, Trash2, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Collection } from "../../types";
import { WorkspaceDialog } from "../common/WorkspaceDialog";

interface BookmarkBulkBarProps {
  selectedCount: number;
  totalVisibleCount: number;
  collections: Collection[];
  onSelectAll: () => void;
  onClearSelection: () => void;
  onBulkMove: (collectionId: string | null) => Promise<void>;
  onBulkTags: (addTags: string[], removeTags: string[]) => Promise<void>;
  onBulkFavorite: (isFavorite: boolean) => Promise<void>;
  onBulkDelete: () => Promise<void>;
}

export function BookmarkBulkBar({
  selectedCount,
  totalVisibleCount,
  collections,
  onSelectAll,
  onClearSelection,
  onBulkMove,
  onBulkTags,
  onBulkFavorite,
  onBulkDelete,
}: BookmarkBulkBarProps) {
  const { t } = useTranslation();
  const [dialog, setDialog] = useState<"move" | "tags" | null>(null);
  const [targetCollection, setTargetCollection] = useState<string>("");
  const [addTagsInput, setAddTagsInput] = useState("");
  const [removeTagsInput, setRemoveTagsInput] = useState("");
  const [busy, setBusy] = useState(false);

  const runAction = async (fn: () => Promise<void>) => {
    setBusy(true);
    try {
      await fn();
      setDialog(null);
      setAddTagsInput("");
      setRemoveTagsInput("");
    } finally {
      setBusy(false);
    }
  };

  const parseTags = (input: string) =>
    input
      .split(",")
      .map((tag) => tag.trim().replace(/^#/, ""))
      .filter(Boolean);

  return (
    <>
      <div
        role="region"
        aria-label={t("bookmarks.bulkActions", { defaultValue: "일괄 작업" })}
        className="surface sticky bottom-4 z-30 flex flex-wrap items-center gap-2 border-[var(--accent)]/40 bg-[var(--panel)]/95 px-3 py-2.5 shadow-lg backdrop-blur-md"
      >
        <span className="mr-1 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)]">
          <CheckSquare size={16} />
          {t("bookmarks.selectedCount", { count: selectedCount, defaultValue: `${selectedCount}개 선택됨` })}
        </span>
        {selectedCount < totalVisibleCount && (
          <button type="button" className="tool-button px-2.5 text-[13px]" onClick={onSelectAll} disabled={busy}>
            {t("bookmarks.selectAll", { defaultValue: "전체 선택" })}
          </button>
        )}
        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          <button type="button" className="tool-button px-2.5 text-[13px]" onClick={() => setDialog("move")} disabled={busy}>
            <FolderInput size={15} />
            <span>{t("bookmarks.moveCollection", { defaultValue: "이동" })}</span>
          </button>
          <button type="button" className="tool-button px-2.5 text-[13px]" onClick={() => setDialog("tags")} disabled={busy}>
            <Tags size={15} />
            <span>{t("bookmarks.editTags", { defaultValue: "태그" })}</span>
          </button>
          <button
            type="button"
            className="tool-button px-2.5 text-[13px]"
            onClick={() => void runAction(() => onBulkFavorite(true))}
            disabled={busy}
            title={t("bookmarks.addToFavorites")}
          >
            <Star size={15} />
            <span className="hidden sm:inline">{t("bookmarks.isFavorite")}</span>
          </button>
          <button
            type="button"
            className="tool-button px-2.5 text-[13px] !text-[var(--danger)]"
            onClick={() => void runAction(onBulkDelete)}
            disabled={busy}
          >
            <Trash2 size={15} />
            <span>{t("common.delete")}</span>
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={onClearSelection}
            aria-label={t("common.close")}
            title={t("common.close")}
            disabled={busy}
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {dialog === "move" && (
        <WorkspaceDialog
          compact
          title={t("bookmarks.bulkMoveTitle", { defaultValue: "선택한 북마크 이동" })}
          onClose={() => setDialog(null)}
          busy={busy}
        >
          <label className="block space-y-2 text-sm">
            <span className="text-[var(--muted)]">{t("bookmarks.selectCollection", { defaultValue: "이동할 컬렉션" })}</span>
            <select
              value={targetCollection}
              onChange={(e) => setTargetCollection(e.target.value)}
              className="workspace-input"
            >
              <option value="">{t("collections.noCollection")}</option>
              {collections.map((col) => (
                <option key={col.id} value={col.id}>
                  {col.name}
                </option>
              ))}
            </select>
          </label>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" className="tool-button" onClick={() => setDialog(null)} disabled={busy}>
              {t("common.cancel")}
            </button>
            <button
              type="button"
              className="primary-button"
              disabled={busy}
              onClick={() => void runAction(() => onBulkMove(targetCollection || null))}
            >
              {t("bookmarks.moveCollection", { defaultValue: "이동" })}
            </button>
          </div>
        </WorkspaceDialog>
      )}

      {dialog === "tags" && (
        <WorkspaceDialog
          compact
          title={t("bookmarks.bulkTagsTitle", { defaultValue: "태그 일괄 편집" })}
          onClose={() => setDialog(null)}
          busy={busy}
        >
          <div className="space-y-3 text-sm">
            <label className="block space-y-1.5">
              <span className="text-[var(--muted)]">{t("bookmarks.bulkAddTags", { defaultValue: "추가할 태그 (쉼표로 구분)" })}</span>
              <input
                type="text"
                className="workspace-input"
                placeholder="react, docs"
                value={addTagsInput}
                onChange={(e) => setAddTagsInput(e.target.value)}
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-[var(--muted)]">{t("bookmarks.bulkRemoveTags", { defaultValue: "제거할 태그 (쉼표로 구분)" })}</span>
              <input
                type="text"
                className="workspace-input"
                placeholder="old, temp"
                value={removeTagsInput}
                onChange={(e) => setRemoveTagsInput(e.target.value)}
              />
            </label>
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" className="tool-button" onClick={() => setDialog(null)} disabled={busy}>
              {t("common.cancel")}
            </button>
            <button
              type="button"
              className="primary-button"
              disabled={busy || (!addTagsInput.trim() && !removeTagsInput.trim())}
              onClick={() =>
                void runAction(() => onBulkTags(parseTags(addTagsInput), parseTags(removeTagsInput)))
              }
            >
              {t("common.save")}
            </button>
          </div>
        </WorkspaceDialog>
      )}
    </>
  );
}
