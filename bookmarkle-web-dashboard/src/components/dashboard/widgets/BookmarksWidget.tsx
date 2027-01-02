import { useMemo, useState } from "react";
import { ArrowUpRight, ChevronDown, Clock3, Ellipsis, Globe, Pencil, Star, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import type { Bookmark, Collection } from "../../../types";
import { getDomainFromUrl, getFaviconCandidates } from "../../../utils/favicon";
import { sortBookmarks } from "../../../utils/sortBookmarks";

interface BookmarkActions {
  onEdit: (bookmark: Bookmark) => void;
  onDelete: (id: string) => void;
  onToggleFavorite: (id: string, isFavorite: boolean) => void;
}

interface BookmarksWidgetProps extends BookmarkActions {
  bookmarks: Bookmark[];
  collections: Collection[];
  loading?: boolean;
  swapped?: boolean;
}

const sortOptions = {
  order: { field: "order", direction: "asc", label: "bookmarks.sortByUserOrder" },
  newest: { field: "createdAt", direction: "desc", label: "bookmarks.sortByNewest" },
  az: { field: "title", direction: "asc", label: "bookmarks.sortByTitleAZ" },
  oldest: { field: "createdAt", direction: "asc", label: "bookmarks.sortByOldest" },
  modified: { field: "updatedAt", direction: "desc", label: "bookmarks.sortByRecentlyModified" },
} as const;

type SortKey = keyof typeof sortOptions;

interface RowProps extends BookmarkActions {
  bookmark: Bookmark;
  collection?: string;
  date?: string;
}

function BookmarkRow({ bookmark, collection, date, onEdit, onDelete, onToggleFavorite }: RowProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const url = /^https?:\/\//i.test(bookmark.url) ? bookmark.url : `https://${bookmark.url}`;
  const domain = getDomainFromUrl(url).replace(/^www\./, "");
  const candidates = useMemo(
    () => getFaviconCandidates(url, bookmark.favicon),
    [url, bookmark.favicon]
  );
  const candidatesKey = candidates.join("|");
  const [failedState, setFailedState] = useState<{ key: string; index: number }>({
    key: candidatesKey,
    index: 0,
  });
  const candidateIndex = failedState.key === candidatesKey ? failedState.index : 0;
  const iconSrc = candidates[candidateIndex];

  return (
    <li className="flex items-center gap-0.5 rounded-[10px] px-1 hover:bg-[var(--subtle)] focus-within:bg-[var(--subtle)]">
      <a
        href={url} target="_blank" rel="noopener noreferrer" title={bookmark.title}
        className="flex items-center gap-3 min-w-0 flex-1 py-2.5 pl-1.5 rounded-lg"
      >
        <span className="flex items-center justify-center shrink-0 w-9 h-9 rounded-[10px] bg-[var(--panel)] border border-[var(--rule)]">
          {iconSrc ? (
            <img
              src={iconSrc}
              onError={() =>
                setFailedState((prev) => ({
                  key: candidatesKey,
                  index: (prev.key === candidatesKey ? prev.index : 0) + 1,
                }))
              }
              alt=""
              width="20"
              height="20"
              className="object-contain max-h-5 rounded"
            />
          ) : <Globe className="text-[var(--muted)]" size={18} />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium text-[15px] leading-5">{bookmark.title}</span>
          <span className="block truncate mt-0.5 text-xs text-[var(--muted)]">
            {domain}{collection && ` · ${collection}`}
          </span>
        </span>
        {date && <span className="hidden xl:block text-xs tabular-nums text-[var(--muted)]">{date}</span>}
      </a>
      <button
        className="icon-button" aria-pressed={bookmark.isFavorite}
        title={t(bookmark.isFavorite ? "bookmarks.removeFromFavorites" : "bookmarks.addToFavorites")}
        aria-label={t(bookmark.isFavorite ? "bookmarks.removeFromFavorites" : "bookmarks.addToFavorites")}
        onClick={() => onToggleFavorite(bookmark.id, !bookmark.isFavorite)}
      >
        <Star size={17} className={bookmark.isFavorite ? "fill-current text-[var(--accent)]" : ""} />
      </button>
      <div
        className="relative"
        onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            setOpen(false);
            event.currentTarget.querySelector("button")?.focus();
          }
        }}
      >
        <button
          className="icon-button" aria-expanded={open} aria-label={`${bookmark.title} · ${t("common.moreActions")}`}
          onClick={() => setOpen(!open)}
        >
          <Ellipsis size={18} />
        </button>
        {open && (
          <div className="surface absolute right-0 top-full z-20 p-1 shadow-lg w-36" onClick={() => setOpen(false)}>
            <button className="nav-item control-target w-full text-sm" onClick={() => onEdit(bookmark)}>
              <Pencil size={15} className="shrink-0" />{t("common.edit")}
            </button>
            <button className="nav-item control-target w-full text-sm text-red-600 dark:text-red-400" onClick={() => onDelete(bookmark.id)}>
              <Trash2 size={15} className="shrink-0" />{t("common.delete")}
            </button>
          </div>
        )}
      </div>
    </li>
  );
}

function BookmarkRowSkeleton({ showDate }: { showDate: boolean }) {
  return (
    <li aria-hidden="true" className="flex items-center gap-0.5 rounded-[10px] px-1 motion-safe:animate-pulse">
      <div className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pl-1.5">
        <div className="size-9 shrink-0 rounded-[10px] border border-[var(--rule)] bg-[var(--subtle)]" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="h-4 w-3/5 rounded bg-[var(--rule)]" />
          <div className="h-3 w-2/5 rounded bg-[var(--subtle)]" />
        </div>
        {showDate && <div className="hidden h-3 w-10 shrink-0 rounded bg-[var(--subtle)] xl:block" />}
      </div>
      <div className="flex shrink-0 items-center gap-1 pr-1">
        <div className="size-8 rounded-lg bg-[var(--subtle)]" />
        <div className="size-8 rounded-lg bg-[var(--subtle)]" />
      </div>
    </li>
  );
}

interface PanelProps extends BookmarkActions {
  favorites: boolean;
  bookmarks: Bookmark[];
  collectionNames: Map<string, string>;
  loading?: boolean;
}

function BookmarkPanel({ favorites, bookmarks, collectionNames, loading, ...actions }: PanelProps) {
  const { t, i18n } = useTranslation();
  const [sort, setSort] = useState<SortKey>(favorites ? "order" : "newest");
  const options: SortKey[] = favorites ? ["order", "newest", "az"] : ["newest", "oldest", "modified"];
  const sorted = useMemo(() => sortBookmarks(bookmarks, sortOptions[sort]).slice(0, 5), [bookmarks, sort]);
  const dateFormat = useMemo(() => new Intl.DateTimeFormat(i18n.language, { month: "short", day: "numeric" }), [i18n.language]);
  const dateField = sort === "modified" ? "updatedAt" : "createdAt";
  const Icon = favorites ? Star : Clock3;
  const title = t(favorites ? "bookmarks.favorites" : "dashboard.recentBookmarks");

  return (
    <section className="surface flex min-w-0 flex-col flex-[1_1_342px] p-2 sm:p-3" aria-busy={loading}>
      <header className="flex items-center justify-between gap-1 flex-wrap px-2 pt-1 pb-2">
        <h2 className="flex items-center gap-2 text-base font-semibold">
          <Icon size={17} className="shrink-0 text-[var(--muted)]" />{title}
          {!loading && <span className="text-sm font-normal tabular-nums text-[var(--muted)]">{bookmarks.length}</span>}
        </h2>
        {bookmarks.length > 1 && (
          <label className="relative flex items-center text-xs text-[var(--muted)]">
            <select
              value={sort} onChange={(event) => setSort(event.target.value as SortKey)}
              aria-label={`${title} · ${t("dashboard.sortBy")}`}
              className="control-target appearance-none cursor-pointer bg-[var(--panel)] hover:bg-[var(--subtle)] pl-2 pr-6 rounded-lg"
            >
              {options.map((key) => <option key={key} value={key}>{t(sortOptions[key].label)}</option>)}
            </select>
            <ChevronDown size={14} className="absolute right-1.5 pointer-events-none" />
          </label>
        )}
      </header>
      {loading ? (
        <ul className="flex-1" aria-label={t("common.loading")}>
          {Array.from({ length: 5 }, (_, i) => (
            <BookmarkRowSkeleton key={i} showDate={!favorites} />
          ))}
        </ul>
      ) : !sorted.length ? (
        <p className="flex-1 flex items-center justify-center py-10 text-sm text-center text-[var(--muted)]">
          {t(favorites ? "bookmarks.noFavorites" : "bookmarks.noRecentBookmarks")}
        </p>
      ) : (
        <ul className="flex-1">
          {sorted.map((bookmark) => (
            <BookmarkRow
              key={bookmark.id} bookmark={bookmark} {...actions}
              collection={bookmark.collection ? collectionNames.get(bookmark.collection) : undefined}
              date={favorites ? undefined : dateFormat.format(bookmark[dateField] ?? bookmark.createdAt)}
            />
          ))}
        </ul>
      )}
      <Link
        to="/bookmarks" state={{ collection: favorites ? "favorites" : "all" }}
        className="control-target mt-1 flex items-center justify-center gap-1 border-t border-[var(--rule)] pt-3 pb-1.5 text-center text-[13px] font-medium text-[var(--muted)] hover:text-[var(--accent)]"
      >
        {favorites ? `${title} · ${t("dashboard.viewAll")}` : t("dashboard.viewAllBookmarks")}<ArrowUpRight size={15} className="shrink-0" />
      </Link>
    </section>
  );
}

export function BookmarksWidget({ bookmarks, collections, swapped, ...actions }: BookmarksWidgetProps) {
  const favorites = useMemo(() => bookmarks.filter((b) => b.isFavorite), [bookmarks]);
  const names = useMemo(() => new Map(collections.map((c) => [c.id, c.name])), [collections]);
  return (
    <div className="flex flex-wrap gap-4 lg:gap-5">
      {(swapped ? [false, true] : [true, false]).map((favorite) => (
        <BookmarkPanel
          key={favorite ? "favorites" : "recent"} favorites={favorite} collectionNames={names}
          bookmarks={favorite ? favorites : bookmarks} {...actions}
        />
      ))}
    </div>
  );
}
