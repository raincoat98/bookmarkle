import { useState } from "react";
import { Calendar, ChevronDown, Globe, Search, Tags, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { DateRangeFilter } from "../../../utils/bookmarkFilter";
import { WorkspaceDialog } from "../../common/WorkspaceDialog";

export interface TagFilterProps {
  tags: string[];
  selectedTags: string[];
  onToggleTag: (tag: string) => void;
  onClearTags: () => void;
  domains?: { domain: string; count: number }[];
  selectedDomain?: string | null;
  onSelectDomain?: (domain: string | null) => void;
  dateRange?: DateRangeFilter;
  onDateRangeChange?: (range: DateRangeFilter) => void;
  untaggedOnly?: boolean;
  onToggleUntagged?: () => void;
}

const DATE_RANGES: { value: DateRangeFilter; key: string; fallback: string }[] = [
  { value: "all", key: "bookmarks.dateAll", fallback: "전체 기간" },
  { value: "7d", key: "bookmarks.date7d", fallback: "최근 7일" },
  { value: "30d", key: "bookmarks.date30d", fallback: "최근 30일" },
  { value: "90d", key: "bookmarks.date90d", fallback: "최근 90일" },
];

export function TagChoices({ tags, selectedTags, onToggleTag, onClearTags, untaggedOnly, onToggleUntagged }: TagFilterProps) {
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
      <button
        type="button"
        className="settings-choice max-w-full px-3 py-1.5 text-[13px]"
        aria-pressed={selectedTags.length === 0 && !untaggedOnly}
        onClick={() => { onClearTags(); if (untaggedOnly && onToggleUntagged) onToggleUntagged(); setQuery(""); }}
      >
        <span className="truncate">{t("bookmarks.allTags")}</span>
      </button>
      {onToggleUntagged && (
        <button
          type="button"
          className="settings-choice max-w-full px-3 py-1.5 text-[13px]"
          aria-pressed={!!untaggedOnly}
          onClick={() => { onClearTags(); onToggleUntagged(); setQuery(""); }}
        >
          <span className="truncate">{t("bookmarks.untaggedOnly", { defaultValue: "태그 없음" })}</span>
        </button>
      )}
      {matches.map((tag) => (
        <button
          type="button"
          className="settings-choice max-w-full px-3 py-1.5 text-[13px]"
          key={tag}
          aria-pressed={selectedTags.includes(tag)}
          onClick={() => {
            if (untaggedOnly && onToggleUntagged) onToggleUntagged();
            onToggleTag(tag);
          }}
        >
          <span className="truncate">#{tag}</span>
        </button>
      ))}
      {!matches.length && <p className="py-2 text-sm text-[var(--muted)]">{t("collections.noSearchResults")}</p>}
    </div>
  </>;
}

export function TagFilter(props: TagFilterProps) {
  const {
    tags,
    selectedTags,
    onToggleTag,
    onClearTags,
    domains = [],
    selectedDomain = null,
    onSelectDomain,
    dateRange = "all",
    onDateRangeChange,
    untaggedOnly = false,
    onToggleUntagged,
  } = props;
  const { t } = useTranslation();
  const [openModal, setOpenModal] = useState<"tags" | "domain" | null>(null);
  const hasAnyContent =
    tags.length > 0 ||
    selectedTags.length > 0 ||
    domains.length > 0 ||
    !!selectedDomain ||
    dateRange !== "all" ||
    untaggedOnly;
  if (!hasAnyContent) return null;

  return (
    <div role="group" aria-label={t("bookmarks.filterByTag")} className="flex min-w-0 flex-wrap items-center gap-2 text-[13px]">
      {(tags.length > 0 || selectedTags.length > 0 || untaggedOnly) && (
        <button type="button" onClick={() => setOpenModal("tags")} aria-haspopup="dialog" className="tool-button gap-1.5 px-2.5 text-[13px]">
          <Tags size={15} />
          {selectedTags.length > 0
            ? t("bookmarks.selectedTagsCount", { count: selectedTags.length, defaultValue: `태그 ${selectedTags.length}` })
            : untaggedOnly
            ? t("bookmarks.untaggedOnly", { defaultValue: "태그 없음" })
            : t("bookmarks.allTags")}
          <ChevronDown size={14} />
        </button>
      )}
      {domains.length > 0 && onSelectDomain && (
        <button
          type="button"
          onClick={() => setOpenModal("domain")}
          aria-haspopup="dialog"
          aria-pressed={!!selectedDomain}
          className={`tool-button gap-1.5 px-2.5 text-[13px] ${selectedDomain ? "!bg-[var(--selected)] !text-[var(--accent)]" : ""}`}
        >
          <Globe size={15} />
          <span className="max-w-36 truncate">{selectedDomain ?? t("bookmarks.allDomains", { defaultValue: "도메인" })}</span>
          <ChevronDown size={14} />
        </button>
      )}
      {onDateRangeChange && (
        <label className={`tool-button relative gap-1.5 px-2.5 text-[13px] ${dateRange !== "all" ? "!bg-[var(--selected)] !text-[var(--accent)]" : ""}`}>
          <Calendar size={15} className="shrink-0" />
          <select
            aria-label={t("bookmarks.dateFilter", { defaultValue: "기간 필터" })}
            value={dateRange}
            onChange={(e) => onDateRangeChange(e.target.value as DateRangeFilter)}
            className="cursor-pointer appearance-none bg-transparent pr-3 outline-none"
          >
            {DATE_RANGES.map((opt) => (
              <option key={opt.value} value={opt.value} className="bg-[var(--panel)] text-[var(--ink)]">
                {t(opt.key, { defaultValue: opt.fallback })}
              </option>
            ))}
          </select>
          <ChevronDown size={13} className="pointer-events-none -ml-3 shrink-0" />
        </label>
      )}

      {/* 선택된 필터 칩 */}
      {untaggedOnly && onToggleUntagged && (
        <button
          type="button"
          onClick={onToggleUntagged}
          className="control-target flex items-center gap-1.5 rounded-[10px] bg-[var(--selected)] px-3 font-medium text-[var(--accent)]"
        >
          <span>{t("bookmarks.untaggedOnly", { defaultValue: "태그 없음" })}</span>
          <X size={14} className="shrink-0" />
        </button>
      )}
      {selectedTags.map((tag) => (
        <button
          type="button"
          key={tag}
          onClick={() => onToggleTag(tag)}
          title={`#${tag}`}
          aria-label={`${t("dashboard.reset")}: #${tag}`}
          className="control-target flex max-w-44 items-center gap-1.5 rounded-[10px] bg-[var(--selected)] px-3 font-medium text-[var(--accent)]"
        >
          <span className="truncate">#{tag}</span>
          <X size={14} className="shrink-0" />
        </button>
      ))}
      {selectedDomain && onSelectDomain && (
        <button
          type="button"
          onClick={() => onSelectDomain(null)}
          className="control-target flex max-w-48 items-center gap-1.5 rounded-[10px] bg-[var(--selected)] px-3 font-medium text-[var(--accent)]"
        >
          <Globe size={13} className="shrink-0" />
          <span className="truncate">{selectedDomain}</span>
          <X size={14} className="shrink-0" />
        </button>
      )}
      {selectedTags.length === 0 && !untaggedOnly && !selectedDomain && tags.slice(0, 5).map((tag) => (
        <button
          type="button"
          key={tag}
          title={`#${tag}`}
          onClick={() => onToggleTag(tag)}
          className="control-target max-w-40 truncate rounded-lg px-2 text-[var(--muted)] hover:bg-[var(--subtle)] hover:text-[var(--ink)]"
        >
          #{tag}
        </button>
      ))}

      {openModal === "tags" && (
        <WorkspaceDialog compact title={t("bookmarks.filterByTag")} onClose={() => setOpenModal(null)}>
          <TagChoices {...props} onClearTags={() => { onClearTags(); setOpenModal(null); }} />
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" className="tool-button" onClick={() => { onClearTags(); setOpenModal(null); }}>
              {t("dashboard.reset")}
            </button>
            <button type="button" className="primary-button" onClick={() => setOpenModal(null)}>
              {t("common.done")}
            </button>
          </div>
        </WorkspaceDialog>
      )}
      {openModal === "domain" && onSelectDomain && (
        <WorkspaceDialog compact title={t("bookmarks.filterByDomain", { defaultValue: "도메인별 필터" })} onClose={() => setOpenModal(null)}>
          <div className="max-h-[45dvh] space-y-1 overflow-y-auto p-1">
            <button
              type="button"
              className="settings-choice w-full justify-between px-3 py-2 text-[13px]"
              aria-pressed={!selectedDomain}
              onClick={() => { onSelectDomain(null); setOpenModal(null); }}
            >
              <span>{t("bookmarks.allDomains", { defaultValue: "모든 도메인" })}</span>
            </button>
            {domains.map(({ domain, count }) => (
              <button
                key={domain}
                type="button"
                className="settings-choice w-full justify-between px-3 py-2 text-[13px]"
                aria-pressed={selectedDomain === domain}
                onClick={() => { onSelectDomain(selectedDomain === domain ? null : domain); setOpenModal(null); }}
              >
                <span className="truncate">{domain}</span>
                <span className="shrink-0 tabular-nums text-[var(--muted)]">{count}</span>
              </button>
            ))}
          </div>
        </WorkspaceDialog>
      )}
    </div>
  );
}
