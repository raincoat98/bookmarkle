import type { Bookmark } from "../types";
import { getCanonicalUrlKey } from "./bookmarkFilter.ts";

export interface DuplicateGroup {
  key: string;
  bookmarks: Bookmark[];
}

export function findDuplicateBookmarkGroups(
  bookmarks: readonly Bookmark[]
): DuplicateGroup[] {
  const groups = new Map<string, Bookmark[]>();
  for (const bookmark of bookmarks) {
    if (bookmark.deletedAt) continue;
    const key = getCanonicalUrlKey(bookmark.url);
    if (!key) continue;
    const list = groups.get(key);
    if (list) list.push(bookmark);
    else groups.set(key, [bookmark]);
  }

  return Array.from(groups.entries())
    .filter(([, list]) => list.length > 1)
    .map(([key, list]) => ({
      key,
      bookmarks: [...list].sort((a, b) => {
        if (a.isFavorite !== b.isFavorite) return a.isFavorite ? -1 : 1;
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }),
    }))
    .sort((a, b) => b.bookmarks.length - a.bookmarks.length || a.key.localeCompare(b.key));
}
