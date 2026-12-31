import type { Bookmark, Collection } from "../types";
import { collectionsInParentOrder, type ImportPreviewData } from "./bookmarkImport";

/**
 * Chrome 북마크 HTML 형식으로 내보내기
 * Netscape Bookmark File Format을 따름
 */
export const exportToChromeBookmarks = (
  bookmarks: Bookmark[],
  collections: Collection[]
): string => {
  const childrenByParent = new Map<string | null, Collection[]>();
  const collectionIds = new Set<string>();
  for (const { collection, parentId } of collectionsInParentOrder(collections)) {
    collectionIds.add(collection.id);
    const children = childrenByParent.get(parentId);
    if (children) children.push(collection);
    else childrenByParent.set(parentId, [collection]);
  }

  const bookmarksByCollection = new Map<string | null, Bookmark[]>();
  for (const bookmark of bookmarks) {
    const collectionId = bookmark.collection && collectionIds.has(bookmark.collection)
      ? bookmark.collection
      : null;
    const entries = bookmarksByCollection.get(collectionId);
    if (entries) entries.push(bookmark);
    else bookmarksByCollection.set(collectionId, [bookmark]);
  }

  // HTML 헤더
  let html = `<!DOCTYPE NETSCAPE-Bookmark-file-1>
<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">
<TITLE>Bookmarks</TITLE>
<H1>Bookmarks</H1>
<DL><p>
`;

  const writeBookmarks = (collectionId: string | null, indent: string) => {
    const entries = bookmarksByCollection.get(collectionId);
    if (!entries) return;
    for (const bookmark of entries) {
      const addDate = Math.floor(
        (bookmark.createdAt?.getTime() || Date.now()) / 1000
      );
      const href = escapeHtml(bookmark.url);
      const title = escapeHtml(bookmark.title);
      html += `${indent}<DT><A HREF="${href}" ADD_DATE="${addDate}">${title}</A>\n`;
    }
  };

  writeBookmarks(null, "    ");
  const levels = [{ folders: childrenByParent.get(null), next: 0 }];
  while (levels.length) {
    const level = levels[levels.length - 1];
    const indent = "    ".repeat(levels.length - 1);
    const folder = level.folders?.[level.next++];
    if (!folder) {
      html += `${indent}</DL><p>\n`;
      levels.pop();
      continue;
    }

    const entryIndent = `${indent}    `;
    const addDate = Math.floor(
      (folder.createdAt?.getTime() || Date.now()) / 1000
    );
    html += `${entryIndent}<DT><H3 ADD_DATE="${addDate}">${escapeHtml(folder.name)}</H3>\n`;
    html += `${entryIndent}<DL><p>\n`;
    writeBookmarks(folder.id, `${entryIndent}    `);
    levels.push({ folders: childrenByParent.get(folder.id), next: 0 });
  }

  return html;
};

/**
 * Chrome 북마크 HTML 파일을 파싱하여 북마크와 컬렉션 추출
 */
export const parseChromeBookmarks = (html: string): ImportPreviewData => {
  const result: ImportPreviewData = { bookmarks: [], collections: [] };
  const doc = new DOMParser().parseFromString(html, "text/html");

  const readList = (list: Element, parentId: string | null) => {
    let pendingFolderId: string | null = null;

    const readEntries = (container: Element, description = false) => {
      for (const entry of container.children) {
        switch (entry.tagName) {
          case "DT":
          case "P":
          case "DD":
            // An omitted </DT> can put the folder DL inside the DT instead of after it.
            readEntries(entry, description || entry.tagName === "DD");
            break;
          case "H3": {
            if (description) break;
            const name = entry.textContent?.trim();
            pendingFolderId = name ? `folder-${result.collections.length}` : null;
            if (name && pendingFolderId) {
              result.collections.push({ id: pendingFolderId, name, parentId, icon: "📁" });
            }
            break;
          }
          case "DL":
            readList(entry, pendingFolderId ?? parentId);
            pendingFolderId = null;
            break;
          case "A": {
            if (description) break;
            pendingFolderId = null;
            const url = entry.getAttribute("HREF");
            const title = entry.textContent?.trim();
            if (url && title) {
              result.bookmarks.push({
                title,
                url,
                collection: parentId ?? "",
                tags: [],
                isFavorite: false,
              });
            }
            break;
          }
          case "HR":
            pendingFolderId = null;
            break;
        }
      }
    };

    readEntries(list);
  };

  readList(doc.body, null);
  return result;
};

/**
 * HTML 특수 문자 이스케이프
 */
const escapeHtml = (text: string): string => {
  const map: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  };
  return text.replace(/[&<>"']/g, (m) => map[m]);
};

/**
 * Chrome 북마크 HTML 파일 다운로드
 */
export const downloadChromeBookmarks = (
  bookmarks: Bookmark[],
  collections: Collection[]
): void => {
  const html = exportToChromeBookmarks(bookmarks, collections);
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `bookmarks-${new Date().toISOString().split("T")[0]}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
