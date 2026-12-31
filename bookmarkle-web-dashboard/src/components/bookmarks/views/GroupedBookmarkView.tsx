import { Folder } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { FilteredBookmarksData } from "../../../hooks/bookmark/useFilteredBookmarks";
import { renderCollectionIcon } from "../../../utils/iconRenderer";
import { BookmarkSection, type SectionOptions } from "./BookmarkSection";

interface GroupedBookmarkViewProps {
  groups: Extract<FilteredBookmarksData, { isGrouped: true }>["groupedBookmarks"];
  options: SectionOptions;
  hiddenCount: number;
  onShow: () => void;
}

export const GroupedBookmarkView = ({ groups, options, hiddenCount, onShow }: GroupedBookmarkViewProps) => {
  const { t } = useTranslation();

  if (hiddenCount) {
    return (
      <div className="surface flex flex-wrap items-center gap-3 p-4 text-sm text-[var(--muted)]">
        <Folder className="shrink-0" size={17} />
        <p className="min-w-0 flex-[1_1_9rem]">{t("bookmarks.hiddenSubCollectionBookmarks", { count: hiddenCount })}</p>
        <button type="button" className="tool-button ml-auto shrink-0" onClick={onShow}>
          {t("bookmarks.show")}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {groups.map(({ collectionId, collectionName, bookmarks }) => {
        const collection = options.collections.find(({ id }) => id === collectionId);
        return (
          <section key={collectionId}>
            <div className="mb-3 flex items-center gap-2 text-[var(--muted)]">
              {renderCollectionIcon(collection?.icon ?? "", "size-4 shrink-0")}
              <h2 className="min-w-0 text-base font-semibold text-[var(--ink)] [overflow-wrap:anywhere]">
                {collectionName}
              </h2>
              <span className="shrink-0 text-[13px] tabular-nums">
                {t("bookmarks.count", { count: bookmarks.length })}
              </span>
              <span aria-hidden="true" className="ml-1 h-px flex-1 bg-[var(--rule)]" />
            </div>
            <BookmarkSection bookmarks={bookmarks} options={options} />
          </section>
        );
      })}
    </div>
  );
};
