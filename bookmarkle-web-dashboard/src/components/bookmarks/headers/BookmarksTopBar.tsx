import { useRef } from "react";
import { BookmarkPlus, FolderPlus, Search, X } from "lucide-react";
import { useTranslation } from "react-i18next";

interface BookmarksTopBarProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  onAddCollection: () => void;
  onAddBookmark: () => void;
}

export const BookmarksTopBar = ({
  searchTerm,
  onSearchChange,
  onAddCollection,
  onAddBookmark,
}: BookmarksTopBarProps) => {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);

  return (
    <div className="sticky top-0 z-20 -mt-2 flex items-center gap-2 bg-[var(--canvas)] pb-4 pt-2 sm:gap-3 sm:pb-6">
      <div role="search" className="relative mr-auto min-w-0 max-w-xl flex-1">
        <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--muted)]" />
        <input
          ref={input}
          type="text"
          aria-label={t("bookmarks.searchPlaceholder")}
          placeholder={t("bookmarks.searchPlaceholder")}
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape" && !e.nativeEvent.isComposing) onSearchChange("");
          }}
          className={`h-10 w-full rounded-xl border border-[var(--rule)] bg-[var(--panel)] pl-9 text-base text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus-visible:outline-[var(--accent)] sm:text-sm ${searchTerm ? "pr-10" : "pr-2"}`}
        />
        {searchTerm && (
          <button
            type="button"
            className="icon-button absolute right-0.5 top-0.5"
            aria-label={`${t("common.search")} ${t("dashboard.reset")}`}
            onClick={() => {
              onSearchChange("");
              input.current?.focus();
            }}
          >
            <X size={16} />
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={onAddCollection}
        title={t("collections.addCollection")}
        aria-label={t("collections.addCollection")}
        className="tool-button h-10 w-10 shrink-0 px-0 md:w-auto md:px-3"
      >
        <FolderPlus size={17} />
        <span className="hidden md:inline">{t("collections.addCollection")}</span>
      </button>
      <button
        type="button"
        onClick={onAddBookmark}
        title={t("bookmarks.addBookmark")}
        aria-label={t("bookmarks.addBookmark")}
        className="primary-button h-10 w-10 shrink-0 px-0 min-[480px]:w-auto min-[480px]:px-4"
      >
        <BookmarkPlus size={17} />
        <span className="hidden min-[480px]:inline">{t("bookmarks.addBookmark")}</span>
      </button>
    </div>
  );
};
