import { Bookmark, Plus, RotateCcw, SearchX, Star } from "lucide-react";
import { useTranslation } from "react-i18next";

export interface BookmarkEmptyProps {
  hasSearch: boolean;
  hasTag: boolean;
  favoritesOnly: boolean;
  onResetFilters: () => void;
  onAdd: () => void;
}

export const EmptyBookmarkState = ({
  hasSearch,
  hasTag,
  favoritesOnly,
  onResetFilters,
  onAdd,
}: BookmarkEmptyProps) => {
  const { t } = useTranslation();
  const filtered = hasSearch || hasTag;
  const Icon = filtered ? SearchX : favoritesOnly ? Star : Bookmark;

  return (
    <div className="surface flex flex-col items-center gap-3 px-5 py-12 text-center sm:py-20">
      <Icon size={28} className="text-[var(--muted)]" aria-hidden="true" />
      <h2 className="text-lg font-semibold text-[var(--ink)]">
        {filtered
          ? t("bookmarks.noBookmarksFound")
          : favoritesOnly ? t("bookmarks.noFavorites") : t("bookmarks.addFirstBookmark")}
      </h2>
      {hasSearch && <p className="text-sm text-[var(--muted)]">{t("bookmarks.noSearchResults")}</p>}
      {filtered ? (
        <button type="button" onClick={onResetFilters} className="tool-button mt-2">
          <RotateCcw size={15} /> {t("dashboard.reset")}
        </button>
      ) : (
        <button type="button" onClick={onAdd} className="primary-button mt-2">
          <Plus size={16} /> {t("bookmarks.addBookmark")}
        </button>
      )}
    </div>
  );
};
