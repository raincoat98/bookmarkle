import { useState } from "react";
import { ChevronDown, Search, Tags, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { WorkspaceDialog } from "../../common/WorkspaceDialog";

export interface TagFilterProps {
  tags: string[];
  selectedTag: string | null;
  onSelectTag: (tag: string | null) => void;
}

export function TagChoices({ tags, selectedTag, onSelectTag }: TagFilterProps) {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase().replace(/^#/, "");
  const matches = term ? tags.filter((tag) => tag.toLowerCase().includes(term)) : tags;
  return <>
    {tags.length > 8 && (
      <label className="relative mb-2 block">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
        <input type="search" className="workspace-input pl-9" placeholder={t("common.search")} aria-label={t("bookmarks.filterByTag")} value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
    )}
    <div className="flex flex-wrap gap-2 p-1 sm:max-h-[32dvh] sm:overflow-y-auto">
      {[null, ...matches].map((tag) => (
        <button type="button" className="settings-choice max-w-full px-3 py-1.5 text-[13px]" key={tag ?? ""} aria-pressed={selectedTag === tag}
          onClick={() => { onSelectTag(selectedTag === tag ? null : tag); setQuery(""); }}>
          <span className="truncate">{tag === null ? t("bookmarks.allTags") : `#${tag}`}</span>
        </button>
      ))}
      {!matches.length && <p className="py-2 text-sm text-[var(--muted)]">{t("collections.noSearchResults")}</p>}
    </div>
  </>;
}

export function TagFilter({ tags, selectedTag, onSelectTag }: TagFilterProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  if (!tags.length && !selectedTag) return null;
  return (
    <div role="group" aria-label={t("bookmarks.filterByTag")} className="flex min-w-0 items-center gap-2 text-[13px]">
      <button type="button" onClick={() => setOpen(true)} aria-haspopup="dialog" className="tool-button gap-1.5 px-2.5 text-[13px]">
        <Tags size={15} />{t("bookmarks.allTags")}<ChevronDown size={14} />
      </button>
      {selectedTag ? (
        <button type="button" onClick={() => onSelectTag(null)} title={`#${selectedTag}`} aria-label={`${t("dashboard.reset")}: #${selectedTag}`} className="control-target flex items-center gap-2 rounded-[10px] bg-[var(--selected)] px-3 font-medium text-[var(--accent)]">
          <span className="truncate">#{selectedTag}</span><X size={14} className="shrink-0" />
        </button>
      ) : tags.slice(0, 5).map((tag) => (
        <button type="button" key={tag} title={`#${tag}`} onClick={() => onSelectTag(tag)} className="control-target max-w-40 truncate rounded-lg px-2 text-[var(--muted)] hover:bg-[var(--subtle)] hover:text-[var(--ink)]">
          #{tag}
        </button>
      ))}
      {open && (
        <WorkspaceDialog compact title={t("bookmarks.filterByTag")} onClose={() => setOpen(false)}>
          <TagChoices tags={tags} selectedTag={selectedTag} onSelectTag={(tag) => { onSelectTag(tag); setOpen(false); }} />
        </WorkspaceDialog>
      )}
    </div>
  );
}
