import { useState } from "react";
import { ChevronUp, Tags, X } from "lucide-react";
import { useTranslation } from "react-i18next";

interface TagFilterProps {
  tags: string[];
  selectedTag: string | null;
  onSelectTag: (tag: string | null) => void;
}

const previewCount = 4;

export const TagFilter = ({ tags, selectedTag, onSelectTag }: TagFilterProps) => {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  if (!tags.length && selectedTag === null) return null;

  const others = selectedTag === null ? tags : tags.filter((tag) => tag !== selectedTag);
  const visible = expanded ? others : others.slice(0, previewCount);

  return (
    <div role="group" aria-label={t("bookmarks.filterByTag")} className="flex flex-wrap items-center gap-1.5 text-[13px]">
      <button
        type="button"
        onClick={() => onSelectTag(null)}
        aria-pressed={selectedTag === null}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 font-medium text-[var(--muted)] hover:bg-[var(--panel)] aria-pressed:bg-[var(--selected)] aria-pressed:text-[var(--accent)]"
      >
        <Tags size={15} />
        {t("bookmarks.allTags")}
      </button>
      {selectedTag !== null && (
        <button
          type="button"
          onClick={() => onSelectTag(null)}
          aria-pressed="true"
          title={`#${selectedTag}`}
          className="inline-flex h-9 max-w-full items-center gap-2 rounded-lg bg-[var(--selected)] px-2.5 font-medium text-[var(--accent)]"
        >
          <span className="truncate">#{selectedTag}</span>
          <X size={14} className="shrink-0" />
        </button>
      )}
      {visible.map((tag) => (
        <button
          key={tag}
          type="button"
          onClick={() => onSelectTag(tag)}
          title={`#${tag}`}
          aria-pressed="false"
          className="h-9 max-w-[min(100%,12rem)] truncate rounded-lg px-2.5 text-[var(--muted)] hover:bg-[var(--panel)] hover:text-[var(--ink)]"
        >
          #{tag}
        </button>
      ))}
      {others.length > previewCount && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={expanded ? t("bookmarks.hide") : t("bookmarks.show")}
          onClick={() => setExpanded(!expanded)}
          className="tool-button px-2.5 tabular-nums"
        >
          {expanded ? <ChevronUp size={16} /> : `+${others.length - previewCount}`}
        </button>
      )}
    </div>
  );
};
