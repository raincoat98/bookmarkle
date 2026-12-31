import type { Bookmark, BookmarkFormData, Collection, CollectionFormData } from "../types";

type ImportCollection = CollectionFormData & { id?: string };

export interface ImportPreviewData {
  exportedAt?: string;
  bookmarks: BookmarkFormData[];
  collections: ImportCollection[];
}

const asRecord = (value: unknown): Record<string, unknown> | undefined =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;

const asString = (value: unknown): string | undefined =>
  typeof value === "string" ? value : undefined;

export const parseBookmarkImport = (data: unknown): ImportPreviewData | null => {
  const source = asRecord(data);
  if (!source || !Array.isArray(source.bookmarks) || !Array.isArray(source.collections)) {
    return null;
  }

  const bookmarks: BookmarkFormData[] = [];
  for (const value of source.bookmarks) {
    const bookmark = asRecord(value);
    if (!bookmark || typeof bookmark.url !== "string" || !bookmark.url.trim()) continue;
    bookmarks.push({
      title: asString(bookmark.title) ?? "",
      url: bookmark.url,
      description: asString(bookmark.description) ?? "",
      favicon: asString(bookmark.favicon) ?? "",
      collection: asString(bookmark.collection) ?? "",
      tags: Array.isArray(bookmark.tags)
        ? bookmark.tags.filter((tag): tag is string => typeof tag === "string")
        : [],
      isFavorite: bookmark.isFavorite === true,
    });
  }

  const collections: ImportCollection[] = [];
  for (const value of source.collections) {
    const folder = asRecord(value);
    if (!folder || typeof folder.name !== "string" || !folder.name.trim()) continue;
    collections.push({
      id: asString(folder.id) || undefined,
      name: folder.name,
      description: asString(folder.description) ?? "",
      icon: asString(folder.icon) || "Folder",
      parentId: asString(folder.parentId) || null,
    });
  }

  return { exportedAt: asString(source.exportedAt), bookmarks, collections };
};

/** Visit parents before children, treating missing parents and cycle members as roots. */
export function* collectionsInParentOrder<T extends Pick<ImportCollection, "id" | "parentId">>(
  collections: readonly T[]
) {
  const byId = new Map<string, T>();
  for (const folder of collections) {
    if (folder.id && !byId.has(folder.id)) byId.set(folder.id, folder);
  }

  const emitted = new Set<string>();
  const path = new Map<string, number>();
  const chain: T[] = [];
  for (const folder of collections) {
    if (folder.id && (byId.get(folder.id) !== folder || emitted.has(folder.id))) continue;

    let current: T | undefined = folder;
    let cycleStart: number | undefined;
    while (current && (!current.id || !emitted.has(current.id))) {
      if (current.id) {
        cycleStart = path.get(current.id);
        if (cycleStart !== undefined) break;
        path.set(current.id, chain.length);
      }
      chain.push(current);
      current = current.parentId ? byId.get(current.parentId) : undefined;
    }

    for (let i = chain.length - 1; i >= 0; i--) {
      const collection = chain[i];
      const parentId = (cycleStart === undefined || i < cycleStart) &&
        collection.parentId && emitted.has(collection.parentId)
        ? collection.parentId
        : null;
      yield { collection, parentId };
      if (collection.id) emitted.add(collection.id);
    }
    chain.length = 0;
    path.clear();
  }
}

interface ImportDestination {
  bookmarks: readonly Pick<Bookmark, "url">[];
  collections: readonly Pick<Collection, "id" | "name" | "parentId">[];
  addCollection: (collection: CollectionFormData) => Promise<string>;
  addBookmark: (bookmark: BookmarkFormData) => Promise<string>;
}

export const mergeBookmarkImport = async (data: ImportPreviewData, destination: ImportDestination) => {
  const foldersByParent = new Map<string | null, Map<string, string>>();
  const namesIn = (parentId: string | null) => {
    let names = foldersByParent.get(parentId);
    if (!names) {
      names = new Map();
      foldersByParent.set(parentId, names);
    }
    return names;
  };

  for (const folder of destination.collections) {
    const names = namesIn(folder.parentId || null);
    const current = names.get(folder.name);
    // If the destination already has duplicate siblings, choose a stable match.
    if (current === undefined || folder.id < current) names.set(folder.name, folder.id);
  }

  const actualIds = new Map<string, string>();
  for (const { collection: folder, parentId: sourceParentId } of collectionsInParentOrder(data.collections)) {
    const parentId = sourceParentId ? actualIds.get(sourceParentId) ?? null : null;
    const names = namesIn(parentId);
    let actualId = names.get(folder.name);
    if (actualId === undefined) {
      actualId = await destination.addCollection({
        name: folder.name,
        description: folder.description,
        icon: folder.icon,
        parentId,
      });
      names.set(folder.name, actualId);
    }
    if (folder.id) actualIds.set(folder.id, actualId);
  }

  const seenUrls = new Set<string>();
  for (const bookmark of destination.bookmarks) seenUrls.add(bookmark.url);
  for (const bookmark of data.bookmarks) {
    if (seenUrls.has(bookmark.url)) continue;
    await destination.addBookmark({
      ...bookmark,
      collection: actualIds.get(bookmark.collection) ?? "",
    });
    seenUrls.add(bookmark.url);
  }
};
