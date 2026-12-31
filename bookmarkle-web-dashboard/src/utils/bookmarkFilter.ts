import type { Bookmark } from "../types";

export type DateRangeFilter = "all" | "7d" | "30d" | "90d";

export interface BookmarkFilterCriteria {
  searchTerm: string;
  selectedTags: string[];
  domain: string | null;
  dateRange: DateRangeFilter;
  untaggedOnly?: boolean;
  now?: number;
}

const DAY_MS = 86_400_000;

export function extractDomain(url: string): string {
  const input = url.trim();
  if (!input) return "";
  const candidate = /^[a-z][a-z0-9+.-]*:(?!\d)/i.test(input) ? input : `https://${input}`;
  if (!/^https?:\/\//i.test(candidate)) return "";
  try {
    return new URL(candidate).hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return "";
  }
}

export function getCanonicalUrlKey(value: string): string | null {
  const input = value.trim();
  if (!input) return null;
  const candidate = /^[a-z][a-z0-9+.-]*:(?!\d)/i.test(input) ? input : `https://${input}`;
  if (!/^https?:\/\//i.test(candidate)) return null;
  try {
    return new URL(candidate).href;
  } catch {
    return null;
  }
}

function getDateCutoff(range: DateRangeFilter, now: number): number | null {
  switch (range) {
    case "7d": return now - 7 * DAY_MS;
    case "30d": return now - 30 * DAY_MS;
    case "90d": return now - 90 * DAY_MS;
    default: return null;
  }
}

export function filterBookmarks(
  bookmarks: readonly Bookmark[],
  criteria: BookmarkFilterCriteria
): Bookmark[] {
  const terms = criteria.searchTerm.toLowerCase().match(/\S+/g);
  const hasTags = criteria.selectedTags.length > 0;
  const targetDomain = criteria.domain?.toLowerCase() || null;
  const cutoff = getDateCutoff(criteria.dateRange, criteria.now ?? Date.now());
  const untaggedOnly = Boolean(criteria.untaggedOnly);

  if (!terms && !hasTags && !targetDomain && cutoff === null && !untaggedOnly) {
    return [...bookmarks];
  }

  return bookmarks.filter((bookmark) => {
    if (untaggedOnly && bookmark.tags && bookmark.tags.length > 0) return false;
    if (hasTags && !criteria.selectedTags.every((tag) => bookmark.tags?.includes(tag))) {
      return false;
    }
    if (targetDomain && extractDomain(bookmark.url) !== targetDomain) {
      return false;
    }
    if (cutoff !== null) {
      const createdMs = bookmark.createdAt instanceof Date
        ? bookmark.createdAt.getTime()
        : new Date(bookmark.createdAt).getTime();
      if (!Number.isFinite(createdMs) || createdMs < cutoff) return false;
    }
    if (!terms) return true;

    const title = bookmark.title.toLowerCase();
    const url = bookmark.url.toLowerCase();
    const description = bookmark.description?.toLowerCase();
    let tags: string | undefined;
    return terms.every(
      (term) =>
        title.includes(term) ||
        url.includes(term) ||
        description?.includes(term) ||
        (tags ??= bookmark.tags?.join("\n").toLowerCase() ?? "").includes(term)
    );
  });
}

export function collectDomainCounts(
  bookmarks: readonly Bookmark[],
  limit?: number
): { domain: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const bookmark of bookmarks) {
    const domain = extractDomain(bookmark.url);
    if (!domain) continue;
    counts.set(domain, (counts.get(domain) ?? 0) + 1);
  }
  const rows = Array.from(counts.entries())
    .map(([domain, count]) => ({ domain, count }))
    .sort((a, b) => b.count - a.count || a.domain.localeCompare(b.domain));
  return typeof limit === "number" ? rows.slice(0, limit) : rows;
}

export function collectTagCounts(
  bookmarks: readonly Bookmark[],
  limit?: number
): { tag: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const bookmark of bookmarks) {
    for (const tag of bookmark.tags ?? []) {
      const trimmed = tag.trim();
      if (!trimmed) continue;
      counts.set(trimmed, (counts.get(trimmed) ?? 0) + 1);
    }
  }
  const rows = Array.from(counts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
  return typeof limit === "number" ? rows.slice(0, limit) : rows;
}
