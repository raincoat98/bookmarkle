import assert from "node:assert/strict";
import test from "node:test";
import type { Bookmark, BookmarkFormData, Collection, CollectionFormData } from "../types/index.ts";
import {
  collectionsInParentOrder,
  mergeBookmarkImport,
  parseBookmarkImport,
} from "./bookmarkImport.ts";
import { buildCollectionPath } from "./collectionPath.ts";
import { getFaviconCandidates } from "./favicon.ts";
import { sortBookmarks } from "./sortBookmarks.ts";

const BASE_TIME = new Date("2027-01-01T00:00:00Z").getTime();

function makeBookmark(id: string, overrides: Partial<Bookmark> = {}): Bookmark {
  return {
    id,
    title: `Title ${id}`,
    url: `https://example.com/${id}`,
    description: "",
    collection: null,
    order: 0,
    userId: "u1",
    createdAt: new Date(BASE_TIME),
    updatedAt: new Date(BASE_TIME),
    tags: [],
    isFavorite: false,
    deletedAt: null,
    ...overrides,
  };
}

function makeCollection(id: string, name: string, parentId: string | null = null): Collection {
  return {
    id,
    name,
    description: "",
    icon: "Folder",
    parentId,
    userId: "u1",
    createdAt: new Date(BASE_TIME),
    updatedAt: new Date(BASE_TIME),
  };
}

test("sortBookmarks sorts by order, title, dates, and favorites without mutating input", () => {
  const input = [
    makeBookmark("b", { title: "나", order: 2, createdAt: new Date(BASE_TIME - 1000), updatedAt: new Date(BASE_TIME + 5000), isFavorite: false }),
    makeBookmark("a", { title: "가", order: 1, createdAt: new Date(BASE_TIME - 5000), updatedAt: new Date(BASE_TIME + 1000), isFavorite: true }),
    makeBookmark("c", { title: "다", order: 1, createdAt: new Date(BASE_TIME - 2000), updatedAt: new Date(BASE_TIME + 2000), isFavorite: false }),
  ];
  const snapshot = input.map((item) => item.id);

  assert.deepEqual(
    sortBookmarks(input, { field: "order", direction: "asc", label: "manual" }).map((item) => item.id),
    ["c", "a", "b"]
  );
  assert.deepEqual(
    sortBookmarks(input, { field: "title", direction: "asc", label: "title" }).map((item) => item.id),
    ["a", "b", "c"]
  );
  assert.deepEqual(
    sortBookmarks(input, { field: "title", direction: "desc", label: "title" }).map((item) => item.id),
    ["c", "b", "a"]
  );
  assert.deepEqual(
    sortBookmarks(input, { field: "createdAt", direction: "desc", label: "createdAt" }).map((item) => item.id),
    ["b", "c", "a"]
  );
  assert.deepEqual(
    sortBookmarks(input, { field: "updatedAt", direction: "asc", label: "updatedAt" }).map((item) => item.id),
    ["a", "c", "b"]
  );
  assert.deepEqual(
    sortBookmarks(input, { field: "isFavorite", direction: "asc", label: "favorite" }).map((item) => item.id),
    ["a", "b", "c"]
  );
  assert.deepEqual(input.map((item) => item.id), snapshot);
});

test("buildCollectionPath returns full hierarchy from root to target", () => {
  const collections = [
    makeCollection("root", "개발"),
    makeCollection("child", "프론트엔드", "root"),
    makeCollection("grand", "React", "child"),
  ];

  assert.deepEqual(buildCollectionPath("grand", collections).map((c) => c.name), [
    "개발",
    "프론트엔드",
    "React",
  ]);
  assert.deepEqual(buildCollectionPath("root", collections).map((c) => c.name), ["개발"]);
  assert.deepEqual(buildCollectionPath("missing", collections), []);
  assert.deepEqual(buildCollectionPath(null, collections), []);
});

test("parseBookmarkImport validates structure and filters invalid entries", () => {
  assert.equal(parseBookmarkImport(null), null);
  assert.equal(parseBookmarkImport({ bookmarks: [] }), null);

  const parsed = parseBookmarkImport({
    exportedAt: "2027-01-01T00:00:00Z",
    collections: [
      { id: "c1", name: "Work", icon: "Briefcase" },
      { id: "c2", name: "   " },
    ],
    bookmarks: [
      { title: "Docs", url: "https://docs.example.com", collection: "c1", tags: ["ref", 42], isFavorite: true },
      { title: "Empty URL", url: "  " },
    ],
  });

  assert.ok(parsed);
  assert.equal(parsed.collections.length, 1);
  assert.equal(parsed.collections[0].icon, "Briefcase");
  assert.equal(parsed.bookmarks.length, 1);
  assert.deepEqual(parsed.bookmarks[0].tags, ["ref"]);
  assert.equal(parsed.bookmarks[0].isFavorite, true);
});

test("collectionsInParentOrder emits parents before children and breaks cycles", () => {
  const ordered = Array.from(
    collectionsInParentOrder([
      { id: "child", parentId: "parent" },
      { id: "parent", parentId: "missing" },
      { id: "cycleA", parentId: "cycleB" },
      { id: "cycleB", parentId: "cycleA" },
    ])
  );

  assert.deepEqual(
    ordered.map((entry) => [entry.collection.id, entry.parentId]),
    [
      ["parent", null],
      ["child", "parent"],
      ["cycleB", null],
      ["cycleA", null],
    ]
  );
});

test("mergeBookmarkImport reuses existing folders, remaps child ids, and skips duplicate URLs", async () => {
  const addedCollections: Array<CollectionFormData & { id: string }> = [];
  const addedBookmarks: BookmarkFormData[] = [];
  let seq = 0;

  await mergeBookmarkImport(
    {
      collections: [
        { id: "src-child", name: "React", description: "", icon: "Folder", parentId: "src-root" },
        { id: "src-root", name: "Dev", description: "", icon: "Folder", parentId: null },
      ],
      bookmarks: [
        { title: "Existing", url: "https://dup.example.com", collection: "src-root", tags: [], isFavorite: false },
        { title: "New", url: "https://new.example.com", collection: "src-child", tags: ["react"], isFavorite: true },
      ],
    },
    {
      bookmarks: [{ url: "https://dup.example.com" }],
      collections: [{ id: "existing-dev", name: "Dev", parentId: null }],
      addCollection: async (col) => {
        const id = `new-${++seq}`;
        addedCollections.push({ ...col, id });
        return id;
      },
      addBookmark: async (bookmark) => {
        addedBookmarks.push(bookmark);
        return `bm-${addedBookmarks.length}`;
      },
    }
  );

  assert.equal(addedCollections.length, 1);
  assert.equal(addedCollections[0].name, "React");
  assert.equal(addedCollections[0].parentId, "existing-dev");
  assert.equal(addedBookmarks.length, 1);
  assert.equal(addedBookmarks[0].url, "https://new.example.com");
  assert.equal(addedBookmarks[0].collection, "new-1");
});

test("getFaviconCandidates deduplicates saved favicon, google s2, and icon.horse fallback", () => {
  assert.deepEqual(
    getFaviconCandidates("https://docs.example.com/guide", "https://cdn.example.com/favicon.svg"),
    [
      "https://cdn.example.com/favicon.svg",
      "https://www.google.com/s2/favicons?domain=docs.example.com&sz=32",
      "https://icon.horse/icon/docs.example.com",
    ]
  );
  assert.deepEqual(
    getFaviconCandidates(
      "https://docs.example.com/guide",
      "https://www.google.com/s2/favicons?domain=docs.example.com&sz=32"
    ),
    [
      "https://www.google.com/s2/favicons?domain=docs.example.com&sz=32",
      "https://icon.horse/icon/docs.example.com",
    ]
  );
  assert.deepEqual(getFaviconCandidates("https://docs.example.com/guide", ""), [
    "https://www.google.com/s2/favicons?domain=docs.example.com&sz=32",
    "https://icon.horse/icon/docs.example.com",
  ]);
});
