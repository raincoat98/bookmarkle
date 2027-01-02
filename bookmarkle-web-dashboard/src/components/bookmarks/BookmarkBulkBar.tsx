import { useMemo, useState } from "react";
import { CheckSquare, Copy, FolderInput, Star, Tags, Trash2, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Collection } from "../../types";
import { buildCollectionPath } from "../../utils/collectionPath";
import { WorkspaceDialog } from "../common/WorkspaceDialog";

interface BookmarkBulkBarProps {
  selectedCount: number;
  totalVisibleCount: number;
  collections: Collection[];
  availableTags: string[];
  removableTags: string[];
  allSelectedFavorite: boolean;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onCopyUrls: () => Promise<void>;
  onBulkMove: (collectionId: string | null) => Promise<void>;
  onBulkTags: (addTags: string[], removeTags: string[]) => Promise<void>;
  onBulkFavorite: (isFavorite: boolean) => Promise<void>;
  onBulkDelete: () => Promise<void>;
}

const parseTags = (input: string) =>
  input
    .split(",")
    .map((tag) => tag.trim().replace(/^#/, ""))
    .filter(Boolean);

const toggleTagInCsv = (input: string, tag: string) => {
  const list = parseTags(input);
  const exists = list.includes(tag);
  const next = exists ? list.filter((item) => item !== tag) : [...list, tag];
  return next.join(", ");
};

export function BookmarkBulkBar({
  selectedCount,
  totalVisibleCount,
  collections,
  availableTags,
  removableTags,
  allSelectedFavorite,
  onSelectAll,
  onClearSelection,
  onCopyUrls,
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

  const collectionOptions = useMemo(
    () =>
      collections
        .map((col) => {
          const path = buildCollectionPath(col.id, collections);
          return {
            id: col.id,
            label: path.length ? path.map((item) => item.name).join(" / ") : col.name,
          };
        })
        .sort((a, b) => a.label.localeCompare(b.label, "ko")),
    [collections]
  );

  const addSelectedSet = useMemo(() => new Set(parseTags(addTagsInput)), [addTagsInput]);
  const removeSelectedSet = useMemo(() => new Set(parseTags(removeTagsInput)), [removeTagsInput]);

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

  const favoriteLabel = allSelectedFavorite
    ? t("bookmarks.removeFromFavorites")
    : t("bookmarks.isFavorite");

  return (
    <>
      <div
        role="region"
        aria-label={t("bookmarks.bulkActions")}
        className="surface sticky bottom-4 z-30 flex flex-wrap items-center gap-2 border-[var(--accent)]/40 bg-[var(--panel)]/95 px-3 py-2.5 shadow-lg backdrop-blur-md"
      >
        <span className="mr-1 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent)]">
          <CheckSquare size={16} />
          {t("bookmarks.selectedCount", { count: selectedCount })}
        </span>
        {selectedCount < totalVisibleCount && (
          <button type="button" className="tool-button px-2.5 text-[13px]" onClick={onSelectAll} disabled={busy}>
            {t("bookmarks.selectAll")}
          </button>
        )}
        <div className="ml-auto flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            className="tool-button px-2.5 text-[13px]"
            onClick={() => void onCopyUrls()}
            disabled={busy}
            title={t("bookmarks.copyUrls")}
          >
            <Copy size={15} />
            <span className="hidden sm:inline">{t("bookmarks.copyUrls")}</span>
          </button>
          <button type="button" className="tool-button px-2.5 text-[13px]" onClick={() => setDialog("move")} disabled={busy}>
            <FolderInput size={15} />
            <span>{t("bookmarks.moveCollection")}</span>
          </button>
          <button type="button" className="tool-button px-2.5 text-[13px]" onClick={() => setDialog("tags")} disabled={busy}>
            <Tags size={15} />
            <span>{t("bookmarks.editTags")}</span>
          </button>
          <button
            type="button"
            className="tool-button px-2.5 text-[13px]"
            onClick={() => void runAction(() => onBulkFavorite(!allSelectedFavorite))}
            disabled={busy}
            title={favoriteLabel}
            aria-label={favoriteLabel}
          >
            <Star size={15} fill={allSelectedFavorite ? "currentColor" : "none"} className={allSelectedFavorite ? "text-[var(--accent)]" : undefined} />
            <span className="hidden sm:inline">{favoriteLabel}</span>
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
          title={t("bookmarks.bulkMoveTitle")}
          onClose={() => setDialog(null)}
          busy={busy}
        >
          <label className="block space-y-2 text-sm">
            <span className="text-[var(--muted)]">{t("bookmarks.selectCollection")}</span>
            <select
              value={targetCollection}
              onChange={(e) => setTargetCollection(e.target.value)}
              className="workspace-input"
            >
              <option value="">{t("collections.noCollection")}</option>
              {collectionOptions.map((col) => (
                <option key={col.id} value={col.id}>
                  {col.label}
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
              {t("bookmarks.moveCollection")}
            </button>
          </div>
        </WorkspaceDialog>
      )}

      {dialog === "tags" && (
        <WorkspaceDialog
          compact
          title={t("bookmarks.bulkTagsTitle")}
          onClose={() => setDialog(null)}
          busy={busy}
        >
          <div className="space-y-4 text-sm">
            <div className="space-y-2">
              <label className="block space-y-1.5">
                <span className="text-[var(--muted)]">{t("bookmarks.bulkAddTags")}</span>
                <input
                  type="text"
                  className="workspace-input"
                  placeholder="react, docs"
                  value={addTagsInput}
                  onChange={(e) => setAddTagsInput(e.target.value)}
                />
              </label>
              {availableTags.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs text-[var(--muted)]">{t("bookmarks.bulkTagsAvailable")}</p>
                  <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto p-0.5">
                    {availableTags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        aria-pressed={addSelectedSet.has(tag)}
                        onClick={() => setAddTagsInput((prev) => toggleTagInCsv(prev, tag))}
                        className="control-target rounded-lg border border-[var(--rule)] px-2.5 py-1 text-xs font-medium text-[var(--muted)] hover:bg-[var(--subtle)] hover:text-[var(--ink)] aria-pressed:border-[var(--accent)] aria-pressed:bg-[var(--selected)] aria-pressed:text-[var(--accent)]"
                      >
                        #{tag}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="block space-y-1.5">
                <span className="text-[var(--muted)]">{t("bookmarks.bulkRemoveTags")}</span>
                <input
                  type="text"
                  className="workspace-input"
                  placeholder="old, temp"
                  value={removeTagsInput}
                  onChange={(e) => setRemoveTagsInput(e.target.value)}
                />
              </label>
              {removableTags.length > 0 && (
                <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto p-0.5">
                  {removableTags.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={removeSelectedSet.has(tag)}
                      onClick={() => setRemoveTagsInput((prev) => toggleTagInCsv(prev, tag))}
                      className="control-target rounded-lg border border-[var(--rule)] px-2.5 py-1 text-xs font-medium text-[var(--muted)] hover:bg-[var(--subtle)] hover:text-[var(--ink)] aria-pressed:border-[var(--danger)] aria-pressed:bg-[var(--danger)]/10 aria-pressed:text-[var(--danger)]"
                    >
                      #{tag}
                    </button>
                  ))}
                </div>
              )}
            </div>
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
