import { useRef } from "react";
import { FolderPlus, Plus, Search, X } from "lucide-react";
import { useTranslation } from "react-i18next";

type BookmarksTopBarProps = {
  onAddCollection: () => void;
  onAddBookmark: () => void;
  loading?: boolean;
} & (
  | { searchTerm: string; onSearchChange: (value: string) => void; onSearch?: never }
  | { onSearch: (value: string) => void; searchTerm?: never; onSearchChange?: never }
);

export function BookmarksTopBar({ searchTerm, onSearchChange, onSearch, onAddBookmark, onAddCollection, loading }: BookmarksTopBarProps) {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const clear = () => {
    onSearchChange?.("");
    input.current?.focus();
  };
  return (
    <div className="flex flex-wrap gap-2 sm:gap-3">
      <form
        role="search"
        className="flex min-h-[var(--control-size)] min-w-0 flex-[1_1_280px] items-center rounded-[10px] bg-[var(--panel)] shadow-[inset_0_0_0_1px_var(--rule)] focus-within:ring-2 focus-within:ring-[var(--accent)]"
        onSubmit={(event) => {
          event.preventDefault();
          if (onSearch) onSearch(input.current!.value.trim());
          else input.current?.blur();
        }}
      >
        {onSearch ? (
          <button type="submit" className="icon-button ml-1" aria-label={t("common.search")}><Search size={18} /></button>
        ) : <Search className="mx-3 shrink-0 text-[var(--muted)]" size={18} />}
        <input ref={input} value={searchTerm} type="search" name="query" aria-label={t("dashboard.searchAll")}
          placeholder={t("dashboard.searchAll")} onChange={(event) => onSearchChange?.(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Escape" && !event.nativeEvent.isComposing && onSearchChange) clear(); }}
          className={`min-w-0 flex-1 self-stretch bg-transparent pr-2 text-base outline-none placeholder:text-[var(--muted)] sm:text-sm ${onSearchChange ? "[&::-webkit-search-cancel-button]:hidden" : ""}`} />
        {searchTerm && <button type="button" className="icon-button mr-1" aria-label={`${t("common.search")} ${t("dashboard.reset")}`} onClick={clear}><X size={16} /></button>}
      </form>
      <div className="flex gap-2 max-sm:w-full">
        <button type="button" className="tool-button max-sm:flex-1 max-sm:px-2" onClick={onAddCollection} disabled={loading}>
          <FolderPlus size={17} aria-hidden="true" /><span className="min-w-0">{t("dashboard.addCollection")}</span>
        </button>
        <button type="button" className="primary-button max-sm:flex-1 max-sm:px-2" onClick={onAddBookmark}>
          <Plus size={18} aria-hidden="true" /><span className="min-w-0">{t("dashboard.addBookmark")}</span>
        </button>
      </div>
    </div>
  );
}
