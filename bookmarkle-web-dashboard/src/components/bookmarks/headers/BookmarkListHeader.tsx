import { useState, type ReactNode } from "react";
import { Check, CheckSquare, LayoutGrid, List, Pencil, SlidersHorizontal } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { SortOption } from "../../../types";
import { bookmarkSortOptions } from "../../../utils/bookmarkSortOptions";
import { WorkspaceDialog } from "../../common/WorkspaceDialog";
import { BookmarkSort } from "../filters/BookmarkSort";
import { TagChoices, type TagFilterProps } from "../filters/TagFilter";

export interface BookmarkListControls extends TagFilterProps {
  collectionLabel: string;
  loading: boolean;
  currentSort: SortOption;
  onSortChange: (sort: SortOption) => void;
  viewMode: "grid" | "list";
  onViewModeChange: (mode: "grid" | "list") => void;
}

interface BookmarkListHeaderProps extends BookmarkListControls {
  wide: boolean;
  totalCount: number;
  isEditMode: boolean;
  onToggleEditMode?: () => void;
  selectionMode?: boolean;
  onToggleSelectionMode?: () => void;
  children?: ReactNode;
}

const views = [
  { mode: "grid", icon: LayoutGrid, label: "bookmarks.gridView" },
  { mode: "list", icon: List, label: "bookmarks.listView" },
] as const;

export const BookmarkListHeader = ({
  wide, totalCount, collectionLabel, loading, currentSort, onSortChange,
  viewMode, onViewModeChange, isEditMode, onToggleEditMode, selectionMode, onToggleSelectionMode, children, ...tagProps
}: BookmarkListHeaderProps) => {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const editLabel = t(isEditMode ? "common.done" : "common.edit");
  const selectLabel = t(selectionMode ? "common.done" : "bookmarks.select");
  const viewButtons = views.map(({ mode, icon: Icon, label }) => (
    <button
      key={mode} type="button" onClick={() => onViewModeChange(mode)}
      title={t(label)} aria-label={t(label)} aria-pressed={viewMode === mode}
      className={wide
        ? "control-target grid size-[var(--control-size)] place-items-center rounded-xl border-2 border-transparent bg-clip-padding text-[var(--muted)] hover:aria-[pressed=false]:bg-[var(--subtle)] aria-pressed:bg-[var(--selected)] aria-pressed:text-[var(--accent)]"
        : "settings-choice flex-1 justify-center px-2 py-1.5"}
    >
      <Icon size={17} className="shrink-0" />{!wide && t(label)}
    </button>
  ));

  return (
    <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-3">
      <div className="flex min-w-0 flex-[1_1_8rem] items-center gap-2.5">
        <h1 className="min-w-0 text-xl font-semibold tracking-tight [overflow-wrap:anywhere] sm:text-2xl">{collectionLabel}</h1>
        <span role="status" className="shrink-0 text-sm tabular-nums text-[var(--muted)]">
          {!loading && <>
            <span aria-hidden="true">{t("bookmarks.count", { count: totalCount })}</span>
            <span className="sr-only">{t("bookmarks.totalBookmarks", { count: totalCount })}</span>
          </>}
        </span>
      </div>
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        {children}
        {onToggleSelectionMode && totalCount > 0 && (
          <button
            type="button"
            onClick={onToggleSelectionMode}
            aria-pressed={!!selectionMode}
            aria-label={selectLabel}
            title={selectLabel}
            className={`${selectionMode ? "primary-button" : "tool-button"} px-2.5 text-[13px]`}
          >
            <CheckSquare size={15} />
            <span className="hidden sm:inline">{selectLabel}</span>
          </button>
        )}
        {onToggleEditMode && !selectionMode && (
          <button type="button" onClick={onToggleEditMode} aria-pressed={isEditMode} aria-label={editLabel} title={editLabel}
            className={`${isEditMode ? "primary-button" : "tool-button"} min-w-[var(--control-size)] px-0`}>
            {isEditMode ? <Check size={15} /> : <Pencil size={15} />}
          </button>
        )}
        {wide ? <>
          <BookmarkSort currentSort={currentSort} onSortChange={onSortChange} />
          <div role="group" aria-label={t("bookmarks.viewOptions")} className="flex rounded-xl bg-[var(--panel)] ring-1 ring-inset ring-[var(--rule)]">
            {viewButtons}
          </div>
        </> : <>
          <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className="tool-button px-2.5">
            <SlidersHorizontal size={16} />{t("bookmarks.viewOptions")}
          </button>
          {open && (
            <WorkspaceDialog
              mobileSheet
              title={t("bookmarks.viewOptions")}
              onClose={() => setOpen(false)}
              footer={<button type="button" className="primary-button button-large w-full" onClick={() => setOpen(false)}>{t("common.done")}</button>}
            >
              <div className="flex gap-2">{viewButtons}</div>
              <fieldset className="mt-5 min-w-0">
                <legend className="mb-2 text-sm font-semibold">{t("bookmarks.sort")}</legend>
                <div className="grid grid-cols-2 gap-1 rounded-xl bg-[var(--subtle)] p-1">
                  {bookmarkSortOptions.map((option) => (
                    <button key={option.label} type="button" aria-pressed={option === currentSort} onClick={() => onSortChange(option)}
                      className="flex min-h-[var(--control-size)] items-center justify-between gap-1 rounded-lg px-2 text-left text-[13px] text-[var(--muted)] aria-pressed:bg-[var(--panel)] aria-pressed:font-semibold aria-pressed:text-[var(--accent)]">
                      {t(option.label)}{option === currentSort && <Check className="shrink-0" size={15} />}
                    </button>
                  ))}
                </div>
              </fieldset>
              {(tagProps.tags.length > 0 || tagProps.selectedTags.length > 0 || tagProps.untaggedOnly) && (
                <fieldset className="mt-5 min-w-0">
                  <legend className="mb-2 text-sm font-semibold">{t("bookmarks.filterByTag")}</legend>
                  <TagChoices {...tagProps} />
                </fieldset>
              )}
            </WorkspaceDialog>
          )}
        </>}
      </div>
    </header>
  );
};
