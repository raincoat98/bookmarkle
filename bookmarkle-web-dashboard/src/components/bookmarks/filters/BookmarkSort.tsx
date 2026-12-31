import { ArrowUpDown, ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { SortOption } from "../../../types";
import { bookmarkSortOptions, sortKey } from "../../../utils/bookmarkSortOptions";

interface BookmarkSortProps {
  currentSort: SortOption;
  onSortChange: (sort: SortOption) => void;
}

export const BookmarkSort = ({ currentSort, onSortChange }: BookmarkSortProps) => {
  const { t } = useTranslation();
  return (
    <label className="tool-button relative focus-within:outline focus-within:outline-2 focus-within:outline-[var(--accent)]">
      <ArrowUpDown size={15} aria-hidden="true" />
      <span aria-hidden="true">{t(currentSort.label)}</span>
      <ChevronDown className="text-[var(--muted)]" size={14} aria-hidden="true" />
      <select
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        aria-label={t("bookmarks.sort")}
        value={sortKey(currentSort)}
        onChange={(e) => onSortChange(bookmarkSortOptions[e.currentTarget.selectedIndex])}
      >
        {bookmarkSortOptions.map((option) => (
          <option key={option.label} value={sortKey(option)}>{t(option.label)}</option>
        ))}
      </select>
    </label>
  );
};
