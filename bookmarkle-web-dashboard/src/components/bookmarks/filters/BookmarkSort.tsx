import { ArrowUpDown, ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { SortOption } from "../../../types";

interface BookmarkSortProps {
  currentSort: SortOption;
  onSortChange: (sort: SortOption) => void;
}

const options = [
  { field: "order", direction: "asc", label: "bookmarks.sortByUserOrder" },
  { field: "title", direction: "asc", label: "bookmarks.sortByTitleAZ" },
  { field: "title", direction: "desc", label: "bookmarks.sortByTitleZA" },
  { field: "url", direction: "asc", label: "bookmarks.sortByUrlAZ" },
  { field: "url", direction: "desc", label: "bookmarks.sortByUrlZA" },
  { field: "createdAt", direction: "desc", label: "bookmarks.sortByNewest" },
  { field: "createdAt", direction: "asc", label: "bookmarks.sortByOldest" },
  { field: "updatedAt", direction: "desc", label: "bookmarks.sortByRecentlyModified" },
  { field: "updatedAt", direction: "asc", label: "bookmarks.sortByOldestModified" },
  { field: "isFavorite", direction: "asc", label: "bookmarks.sortByFavorite" },
] satisfies SortOption[];

export const BookmarkSort = ({ currentSort, onSortChange }: BookmarkSortProps) => {
  const { t } = useTranslation();
  const selected = options.findIndex(
    ({ field, direction }) => field === currentSort.field && direction === currentSort.direction
  );

  return (
    <label className="tool-button relative min-w-0 max-w-[7rem] focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--accent)] min-[375px]:max-w-[9rem] sm:max-w-none">
      <ArrowUpDown className="hidden shrink-0 min-[375px]:block" size={15} aria-hidden="true" />
      <span aria-hidden="true" className="truncate">{t(options[selected].label)}</span>
      <ChevronDown className="shrink-0 text-[var(--muted)]" size={14} aria-hidden="true" />
      <select
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        aria-label={t("bookmarks.sort")}
        value={selected}
        onChange={(e) => {
          const option = options[e.currentTarget.selectedIndex];
          onSortChange({ ...option, label: t(option.label) });
        }}
      >
        {options.map(({ label }, index) => (
          <option key={label} value={index}>{t(label)}</option>
        ))}
      </select>
    </label>
  );
};
