import assert from "node:assert/strict";
import test from "node:test";
import type { Bookmark } from "../types/index.ts";
import {
  collectDomainCounts,
  collectTagCounts,
  extractDomain,
  filterBookmarks,
  getCanonicalUrlKey,
} from "./bookmarkFilter.ts";
import { findDuplicateBookmarkGroups } from "./duplicateBookmarks.ts";

const NOW = new Date("2027-01-01T00:00:00Z").getTime();

function makeBookmark(id: string, overrides: Partial<Bookmark> = {}): Bookmark {
  return {
    id,
    title: `Title ${id}`,
    url: `https://example.com/${id}`,
    description: "",
    collection: null,
    order: 0,
    userId: "u1",
    createdAt: new Date(NOW),
    updatedAt: new Date(NOW),
    tags: [],
    isFavorite: false,
    deletedAt: null,
    ...overrides,
  };
}

test("extractDomain strips www and handles bare URLs", () => {
  assert.equal(extractDomain("https://www.Example.COM/path?a=1"), "example.com");
  assert.equal(extractDomain("docs.github.com/en"), "docs.github.com");
  assert.equal(extractDomain("javascript:alert(1)"), "");
});

test("filterBookmarks supports multi-word search, multi-tag AND, domain, dateRange, and untagged", () => {
  const list = [
    makeBookmark("1", {
      title: "React Performance Guide",
      url: "https://react.dev/perf",
      tags: ["react", "perf"],
      createdAt: new Date(NOW - 2 * 86_400_000),
    }),
    makeBookmark("2", {
      title: "React Testing",
      url: "https://react.dev/test",
      tags: ["react"],
      createdAt: new Date(NOW - 20 * 86_400_000),
    }),
    makeBookmark("3", {
      title: "Untagged Note",
      url: "https://notes.app/1",
      tags: [],
      createdAt: new Date(NOW - 60 * 86_400_000),
    }),
  ];

  assert.deepEqual(
    filterBookmarks(list, {
      searchTerm: "react guide",
      selectedTags: ["react", "perf"],
      domain: "react.dev",
      dateRange: "7d",
      now: NOW,
    }).map((b) => b.id),
    ["1"]
  );

  assert.deepEqual(
    filterBookmarks(list, {
      searchTerm: "",
      selectedTags: [],
      domain: null,
      dateRange: "30d",
      now: NOW,
    }).map((b) => b.id),
    ["1", "2"]
  );

  assert.deepEqual(
    filterBookmarks(list, {
      searchTerm: "",
      selectedTags: [],
      domain: null,
      dateRange: "all",
      untaggedOnly: true,
      now: NOW,
    }).map((b) => b.id),
    ["3"]
  );
});

test("collectDomainCounts and collectTagCounts sort descending and respect limit", () => {
  const list = [
    makeBookmark("1", { url: "https://www.a.com/1", tags: ["x", "y"] }),
    makeBookmark("2", { url: "https://a.com/2", tags: ["x"] }),
    makeBookmark("3", { url: "https://b.com/1", tags: ["z"] }),
  ];

  assert.deepEqual(collectDomainCounts(list, 1), [{ domain: "a.com", count: 2 }]);
  assert.deepEqual(collectTagCounts(list, 2), [
    { tag: "x", count: 2 },
    { tag: "y", count: 1 },
  ]);
});

test("findDuplicateBookmarkGroups matches canonical URLs and excludes trashed items", () => {
  assert.equal(
    getCanonicalUrlKey("HTTPS://EXAMPLE.COM:443/post?x=1"),
    "https://example.com/post?x=1"
  );
  const groups = findDuplicateBookmarkGroups([
    makeBookmark("a", { url: "https://example.com/post?x=1", createdAt: new Date(NOW - 5000) }),
    makeBookmark("b", { url: "EXAMPLE.COM:443/post?x=1", isFavorite: true, createdAt: new Date(NOW) }),
    makeBookmark("c", { url: "https://example.com/post?x=1", deletedAt: new Date(NOW) }),
    makeBookmark("d", { url: "https://other.com/post" }),
  ]);

  assert.equal(groups.length, 1);
  assert.deepEqual(
    groups[0].bookmarks.map((b) => b.id),
    ["b", "a"]
  );
});
