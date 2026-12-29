import type { ReactNode } from "react";
import { Check, LayoutGrid, List, Pencil } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { SortOption } from "../../../types";
import { BookmarkSort } from "../filters/BookmarkSort";

export interface BookmarkListControls {
  collectionLabel: string;
  loading: boolean;
  currentSort: SortOption;
  onSortChange: (sort: SortOption) => void;
  viewMode: "grid" | "list";
  onViewModeChange: (mode: "grid" | "list") => void;
}

interface BookmarkListHeaderProps extends BookmarkListControls {
  totalCount: number;
  isEditMode: boolean;
  onToggleEditMode?: () => void;
  children?: ReactNode;
}

const views = [
  { mode: "grid", icon: LayoutGrid, label: "bookmarks.gridView" },
  { mode: "list", icon: List, label: "bookmarks.listView" },
] as const;

export const BookmarkListHeader = ({
  totalCount,
  collectionLabel,
  loading,
  currentSort,
  onSortChange,
  viewMode,
  onViewModeChange,
  isEditMode,
  onToggleEditMode,
  children,
}: BookmarkListHeaderProps) => {
  const { t } = useTranslation();

  return (
    <header className="flex flex-wrap items-center gap-x-4 gap-y-3">
      <div className="flex min-w-0 basis-full items-center gap-3 sm:grow sm:basis-48">
        <h1 className="min-w-0 text-2xl font-semibold tracking-tight text-[var(--ink)] [overflow-wrap:anywhere] sm:text-[28px]">
          {collectionLabel}
        </h1>
        <span role="status" className="shrink-0 text-sm tabular-nums text-[var(--muted)]">
          {loading ? t("common.loading") : (
            <>
              <span aria-hidden="true">{t("bookmarks.count", { count: totalCount })}</span>
              <span className="sr-only">{t("bookmarks.totalBookmarks", { count: totalCount })}</span>
            </>
          )}
        </span>
      </div>
      <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto">
        {children}
        {onToggleEditMode && (
          <button
            type="button"
            onClick={onToggleEditMode}
            aria-pressed={isEditMode}
            className={isEditMode ? "primary-button" : "tool-button"}
          >
            {isEditMode ? <Check size={15} /> : <Pencil size={15} />}
            {isEditMode ? t("common.done") : t("common.edit")}
          </button>
        )}
        <BookmarkSort currentSort={currentSort} onSortChange={onSortChange} />
        <div className="ml-auto flex shrink-0 rounded-xl border border-[var(--rule)] bg-[var(--panel)] p-0.5">
          {views.map(({ mode, icon: Icon, label }) => (
            <button
              key={mode}
              type="button"
              onClick={() => onViewModeChange(mode)}
              title={t(label)}
              aria-label={t(label)}
              aria-pressed={viewMode === mode}
              className="icon-button aria-pressed:bg-[var(--selected)] aria-pressed:text-[var(--accent)]"
            >
              <Icon size={17} />
            </button>
          ))}
        </div>
      </div>
    </header>
  );
};
