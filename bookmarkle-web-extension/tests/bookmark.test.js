import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import test from "node:test";

globalThis.crypto ??= webcrypto;
Object.assign(globalThis, {
  __FIREBASE_PROJECT_ID__: "test-project",
  __FIREBASE_API_KEY__: "test-key",
  __SIGNIN_POPUP_URL__: "https://example.test/signin-popup",
});

const { getBookmarkDuplicate, resolveBookmarkDuplicate, saveBookmark } = await import("../background/bookmark.js");
const { setupQuickModeHandler } = await import("../background/quick-mode.js");
const { setCurrentIdToken, setCurrentUser } = await import("../background/state.js");

const uid = "test-user";
const token = `header.${Buffer.from(JSON.stringify({ sub: uid, exp: 4_000_000_000 })).toString("base64url")}.signature`;
const pageUrl = "https://example.test/Article?utm_source=mail#part";
const extensionUrl = "chrome-extension://extension-id/";
const legacyUrl = "HTTPS://EXAMPLE.TEST:443/Article?utm_source=mail#part";

const string = (stringValue) => ({ stringValue });
const row = (kind, id, fields) => ({ document: { name: `${kind}/${id}`, fields } });
const existing = (url, extra = {}) => row("bookmarks", "old", {
  url: string(url), title: string("Existing title"), ...extra,
});

function fixture(t, { bookmarks = [], collections = [], failLookup = false } = {}) {
  const source = { id: 7, windowId: 3, url: pageUrl, title: "Original tab" };
  const other = { id: 8, windowId: 3, url: "https://other.test/", title: "Other tab" };
  const pending = new Map();
  const writes = [];
  const opened = [];
  const prompts = [];
  const queries = [];
  let onActionClick;

  globalThis.chrome = {
    runtime: { getURL: (path) => `${extensionUrl}${path}` },
    action: { onClicked: { addListener: (listener) => { onActionClick = listener; } } },
    storage: {
      local: { get: async () => ({ quickMode: true }) },
      session: {
        get: async (key) => ({ [key]: structuredClone(pending.get(key)) }),
        set: async (values) => {
          for (const [key, value] of Object.entries(values)) pending.set(key, structuredClone(value));
        },
        remove: async (key) => { pending.delete(key); },
      },
    },
    tabs: {
      get: async (tabId) => {
        if (tabId === source.id) return { ...source };
        if (tabId === other.id) return { ...other };
        throw new Error("Tab not found");
      },
      create: async (options) => { opened.push(options); },
      onRemoved: { addListener: () => {} },
    },
    windows: { create: async (options) => { prompts.push(options); } },
  };
  t.after(() => { delete globalThis.chrome; });

  setCurrentUser({ uid });
  setCurrentIdToken(token);
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(options.headers.Authorization, `Bearer ${token}`);
    if (url.endsWith(":runQuery")) {
      const { structuredQuery } = JSON.parse(options.body);
      const collectionId = structuredQuery.from[0].collectionId;
      assert.deepEqual(structuredQuery.where.fieldFilter, {
        field: { fieldPath: "userId" }, op: "EQUAL", value: string(uid),
      });
      queries.push(collectionId);
      if (failLookup) return Response.json({ error: { message: "Unavailable" } }, { status: 503 });
      return Response.json(collectionId === "bookmarks" ? bookmarks : collections);
    }
    if (url.endsWith("/documents/bookmarks")) {
      const { fields } = JSON.parse(options.body);
      writes.push(fields);
      bookmarks.push(row("bookmarks", `new-${writes.length}`, fields));
      return Response.json({ name: `bookmarks/new-${writes.length}` });
    }
    if (url.endsWith("/settings/main")) {
      return Response.json({ fields: {
        bookmarkNotifications: { booleanValue: false },
        systemNotifications: { booleanValue: false },
      } });
    }
    assert.fail(`Unexpected request: ${url}`);
  });

  return {
    source, other, writes, opened, prompts, queries,
    save: (bookmarkData) => saveBookmark({ tabId: source.id, url: source.url, bookmarkData }),
    choose: (result, choice, tabId = source.id) => resolveBookmarkDuplicate({
      tabId, confirmationId: result.confirmationId, choice,
    }),
    quickClick: () => {
      setupQuickModeHandler();
      return onActionClick({ ...source });
    },
  };
}

test("an owned canonical match displays its title and collection; open performs no write", async (t) => {
  const f = fixture(t, {
    bookmarks: [existing(legacyUrl, { collection: string("research") })],
    collections: [row("collections", "research", { name: string("Research") })],
  });
  const warning = await f.save();
  assert.deepEqual(warning.duplicate, {
    title: "Existing title", url: legacyUrl, collectionId: "research", collectionName: "Research",
  });
  assert.equal(f.writes.length, 0);
  assert.equal((await f.choose(warning, "open")).success, true);
  assert.deepEqual(f.opened, [{ url: pageUrl, windowId: f.source.windowId }]);
  assert.equal(f.writes.length, 0);
});

test("a trashed match or a different path, query, or fragment does not block a save", async (t) => {
  const { save, writes } = fixture(t, { bookmarks: [
    existing(legacyUrl, { deletedAt: { timestampValue: "2026-01-01T00:00:00Z" } }),
    existing(pageUrl.replace("Article", "article")),
    existing(pageUrl.replace("mail", "search")),
    existing(pageUrl.replace("#part", "#other")),
  ] });
  assert.equal((await save()).success, true);
  assert.equal(writes.length, 1);
});

test("save anyway is one-shot and writes the presented page and original fields", async (t) => {
  const f = fixture(t, { bookmarks: [existing(legacyUrl, { collection: string("missing") })] });
  const warning = await f.save({ description: "Source notes", collection: "chosen", tags: ["read"] });
  assert.equal(warning.duplicate.collectionId, "missing");
  assert.equal(warning.duplicate.collectionName, null);
  assert.equal(f.writes.length, 0);

  // Another tab must not consume or receive this confirmation.
  assert.equal((await f.choose(warning, "save", f.other.id)).success, false);
  f.source.title = "Changed title";
  const results = await Promise.all([f.choose(warning, "save"), f.choose(warning, "save")]);
  assert.deepEqual(results.map(({ success }) => success), [true, false]);
  assert.equal(f.writes.length, 1);
  const { url, title, description, collection, tags } = f.writes[0];
  assert.deepEqual({ url, title, description, collection, tags }, {
    url: string(pageUrl), title: string("Original tab"), description: string("Source notes"),
    collection: string("chosen"), tags: { arrayValue: { values: [string("read")] } },
  });
});

test("a changed source URL or signed-in account invalidates save anyway", async (t) => {
  const f = fixture(t, { bookmarks: [existing(legacyUrl)] });
  const warning = await f.save();
  f.source.url = pageUrl.replace("#part", "#changed");
  assert.equal((await f.choose(warning, "save")).errorKey, "duplicate.staleTarget");
  f.source.url = pageUrl;
  const secondWarning = await f.save();
  setCurrentUser({ uid: "another-user" });
  assert.equal((await f.choose(secondWarning, "save")).errorKey, "duplicate.staleTarget");
  assert.equal(f.writes.length, 0);
});

test("quick mode opens a confirmable prompt for a bare legacy URL; cancel never writes", async (t) => {
  const f = fixture(t, { bookmarks: [existing("EXAMPLE.TEST/Article?utm_source=mail#part")] });
  await f.quickClick();
  assert.equal(f.prompts.length, 1);
  assert.equal(f.writes.length, 0);
  const url = new URL(f.prompts[0].url);
  const tabId = Number(url.searchParams.get("tab"));
  const confirmationId = url.searchParams.get("confirmation");
  assert.equal(tabId, f.source.id);
  const { duplicate } = await getBookmarkDuplicate(tabId, confirmationId);
  assert.equal(duplicate.title, "Existing title");
  assert.equal(duplicate.collectionId, null);
  assert.deepEqual(f.queries, ["bookmarks"]);
  assert.equal((await f.choose({ confirmationId }, "cancel")).success, true);
  assert.equal((await f.choose({ confirmationId }, "save")).success, false);
  assert.equal(f.writes.length, 0);
});

test("a failed duplicate lookup never falls through to a write", async (t) => {
  const { save, writes } = fixture(t, { failLookup: true });
  assert.equal((await save()).success, false);
  assert.equal(writes.length, 0);
});

test("saveBookmark preserves safe tab.favIconUrl and falls back to domain favicon", async (t) => {
  const f = fixture(t);
  f.source.favIconUrl = "https://cdn.example.test/icon.png";
  assert.equal((await f.save()).success, true);
  assert.deepEqual(f.writes[0].favicon, string("https://cdn.example.test/icon.png"));

  f.source.url = "https://other.example.test/page";
  f.source.favIconUrl = "chrome://favicon/size/16/https://other.example.test";
  assert.equal((await f.save()).success, true);
  assert.deepEqual(
    f.writes[1].favicon,
    string("https://www.google.com/s2/favicons?domain=other.example.test&sz=32")
  );
});

test("resolveBookmarkDuplicate keeps original tab.favIconUrl on save anyway", async (t) => {
  const f = fixture(t, { bookmarks: [existing(legacyUrl)] });
  f.source.favIconUrl = "https://cdn.example.test/original.ico";
  const warning = await f.save();
  f.source.favIconUrl = "https://cdn.example.test/changed.ico";
  assert.equal((await f.choose(warning, "save")).success, true);
  assert.deepEqual(f.writes[0].favicon, string("https://cdn.example.test/original.ico"));
});
