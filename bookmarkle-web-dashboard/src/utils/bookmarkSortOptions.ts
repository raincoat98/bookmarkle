import type { SortOption } from "../types";

export const manualSort: SortOption = { field: "order", direction: "asc", label: "bookmarks.sortByUserOrder" };

export const bookmarkSortOptions: SortOption[] = [
  manualSort,
  { field: "title", direction: "asc", label: "bookmarks.sortByTitleAZ" },
  { field: "title", direction: "desc", label: "bookmarks.sortByTitleZA" },
  { field: "url", direction: "asc", label: "bookmarks.sortByUrlAZ" },
  { field: "url", direction: "desc", label: "bookmarks.sortByUrlZA" },
  { field: "createdAt", direction: "desc", label: "bookmarks.sortByNewest" },
  { field: "createdAt", direction: "asc", label: "bookmarks.sortByOldest" },
  { field: "updatedAt", direction: "desc", label: "bookmarks.sortByRecentlyModified" },
  { field: "updatedAt", direction: "asc", label: "bookmarks.sortByOldestModified" },
  { field: "isFavorite", direction: "asc", label: "bookmarks.sortByFavorite" },
];

export const sortKey = ({ field, direction }: SortOption) => `${field}:${direction}`;
