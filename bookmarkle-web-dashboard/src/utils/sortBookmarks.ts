import type { Bookmark, SortOption } from "../types";

export const sortBookmarks = (
  bookmarks: Bookmark[],
  sortOption: SortOption
): Bookmark[] => {
  const { field, direction } = sortOption;

  return [...bookmarks].sort((a, b) => {
    let comparison = 0;

    switch (field) {
      case "title":
        comparison = a.title.localeCompare(b.title, "ko");
        break;
      case "url":
        comparison = a.url.localeCompare(b.url);
        break;
      case "createdAt":
        comparison =
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        break;
      case "updatedAt":
        comparison =
          new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
        break;
      case "isFavorite":
        // 즐겨찾기가 우선, 그 다음에 제목으로 정렬
        if (a.isFavorite !== b.isFavorite) {
          comparison = a.isFavorite ? -1 : 1;
        } else {
          comparison = a.title.localeCompare(b.title, "ko");
        }
        break;
      case "order":
        comparison = (a.order ?? 0) - (b.order ?? 0)
          || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          || a.id.localeCompare(b.id);
        break;
      default:
        comparison = 0;
    }

    return direction === "asc" ? comparison : -comparison;
  });
};
