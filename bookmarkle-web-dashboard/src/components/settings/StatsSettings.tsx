import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Copy,
  ExternalLink,
  FileText,
  Folder,
  Globe,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Square,
  Tags,
  Trash2,
} from "lucide-react";
import type { Bookmark, Collection } from "../../types";
import { useBookmarkStore } from "../../stores";
import { collectDomainCounts, collectTagCounts } from "../../utils/bookmarkFilter";
import { buildCollectionPath } from "../../utils/collectionPath";
import { findDuplicateBookmarkGroups } from "../../utils/duplicateBookmarks";
import { getFaviconUrl } from "../../utils/favicon";
import { showUndoToast } from "../common/UndoToast";

interface StatsSettingsProps {
  bookmarks: Bookmark[];
  collections: Collection[];
}

const isHttpUrl = (url: string) => /^https?:\/\//i.test(url.trim());

async function probeReachable(url: string, signal: AbortSignal): Promise<boolean> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 4000);
  const onParentAbort = () => controller.abort();
  signal.addEventListener("abort", onParentAbort, { once: true });
  try {
    await fetch(url, { method: "HEAD", mode: "no-cors", signal: controller.signal });
    return true;
  } catch {
    return false;
  } finally {
    window.clearTimeout(timeout);
    signal.removeEventListener("abort", onParentAbort);
  }
}

export const StatsSettings: React.FC<StatsSettingsProps> = ({
  bookmarks,
  collections,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [cleaning, setCleaning] = useState(false);
  const [refreshingFavicons, setRefreshingFavicons] = useState(false);
  const [checkingLinks, setCheckingLinks] = useState(false);
  const [checkProgress, setCheckProgress] = useState<{ done: number; total: number } | null>(null);
  const [unreachable, setUnreachable] = useState<Bookmark[] | null>(null);
  const checkAbortRef = useRef<AbortController | null>(null);

  useEffect(() => () => {
    checkAbortRef.current?.abort();
  }, []);

  const values = useMemo(
    () => ({
      total: bookmarks.length,
      collections: collections.length,
      favorites: bookmarks.filter((b) => b.isFavorite).length,
      unassigned: bookmarks.filter((b) => !b.collection).length,
      untagged: bookmarks.filter((b) => !b.tags || b.tags.length === 0).length,
    }),
    [bookmarks, collections]
  );

  const missingFavicons = useMemo(
    () => bookmarks.filter((b) => !b.favicon && getFaviconUrl(b.url)),
    [bookmarks]
  );

  const duplicateGroups = useMemo(
    () => findDuplicateBookmarkGroups(bookmarks),
    [bookmarks]
  );
  const duplicateExtraCount = useMemo(
    () => duplicateGroups.reduce((sum, g) => sum + g.bookmarks.length - 1, 0),
    [duplicateGroups]
  );

  const topDomains = useMemo(() => collectDomainCounts(bookmarks, 8), [bookmarks]);
  const maxDomainCount = Math.max(...topDomains.map((d) => d.count), 1);
  const topTags = useMemo(() => collectTagCounts(bookmarks, 12), [bookmarks]);

  const distributionRows = useMemo(() => {
    const rows = collections.map((col) => ({
      id: col.id,
      name: buildCollectionPath(col.id, collections).map((c) => c.name).join(" / ") || col.name,
      count: bookmarks.filter((b) => b.collection === col.id).length,
      isUnassigned: false,
    }));
    if (values.unassigned > 0) {
      rows.push({
        id: "__unassigned__",
        name: t("settings.unassigned"),
        count: values.unassigned,
        isUnassigned: true,
      });
    }
    return rows.sort((a, b) => b.count - a.count);
  }, [bookmarks, collections, values.unassigned, t]);

  const maxCount = Math.max(...distributionRows.map((r) => r.count), 1);

  const handleTrashBookmarks = async (
    idsToTrash: string[],
    messageKey: "settings.duplicatesCleaned" | "bookmarks.bulkDeleted",
    onDone?: () => void
  ) => {
    if (!idsToTrash.length || cleaning) return;
    setCleaning(true);
    try {
      await useBookmarkStore.getState().bulkDeleteBookmarks(idsToTrash);
      onDone?.();
      showUndoToast({
        message: t(messageKey, { count: idsToTrash.length }),
        undoLabel: t("bookmarks.undo"),
        onUndo: async () => {
          try {
            await useBookmarkStore.getState().bulkRestoreBookmarks(idsToTrash);
            toast.success(t("settings.restoreSuccess"));
          } catch {
            toast.error(t("settings.restoreError"));
          }
        },
      });
    } catch {
      toast.error(t("bookmarks.bookmarkDeleteError"));
    } finally {
      setCleaning(false);
    }
  };

  const handleRefreshMissingFavicons = async () => {
    if (!missingFavicons.length || refreshingFavicons) return;
    setRefreshingFavicons(true);
    try {
      const updates = missingFavicons
        .map((b) => ({ id: b.id, favicon: getFaviconUrl(b.url) }))
        .filter((u) => u.favicon);
      await useBookmarkStore.getState().bulkUpdateFavicons(updates);
      toast.success(t("settings.faviconsRefreshed", { count: updates.length }));
    } catch {
      toast.error(t("bookmarks.bookmarkUpdateError"));
    } finally {
      setRefreshingFavicons(false);
    }
  };

  const handleStopLinkCheck = () => {
    checkAbortRef.current?.abort();
    checkAbortRef.current = null;
    setCheckingLinks(false);
  };

  const handleCheckLinks = async () => {
    if (checkingLinks) {
      handleStopLinkCheck();
      return;
    }
    const candidates = bookmarks.filter((b) => isHttpUrl(b.url));
    if (!candidates.length) {
      setUnreachable([]);
      setCheckProgress({ done: 0, total: 0 });
      return;
    }

    const controller = new AbortController();
    checkAbortRef.current = controller;
    setCheckingLinks(true);
    setUnreachable(null);
    setCheckProgress({ done: 0, total: candidates.length });

    const failed: Bookmark[] = [];
    let index = 0;
    let done = 0;
    const workerCount = Math.min(6, candidates.length);

    const worker = async () => {
      while (!controller.signal.aborted && index < candidates.length) {
        const current = candidates[index];
        index += 1;
        const ok = await probeReachable(current.url, controller.signal);
        if (!controller.signal.aborted) {
          if (!ok) failed.push(current);
          done += 1;
          setCheckProgress({ done, total: candidates.length });
        }
      }
    };

    try {
      await Promise.all(Array.from({ length: workerCount }, () => worker()));
      if (!controller.signal.aborted) {
        setUnreachable(failed);
      }
    } finally {
      if (checkAbortRef.current === controller) {
        checkAbortRef.current = null;
        setCheckingLinks(false);
      }
    }
  };

  const stats = [
    { key: "total", icon: BookOpen, label: t("settings.totalBookmarks"), value: values.total },
    { key: "collections", icon: Folder, label: t("collections.title"), value: values.collections },
    { key: "favorites", icon: Sparkles, label: t("settings.favorites"), value: values.favorites },
    { key: "unassigned", icon: FileText, label: t("settings.unassigned"), value: values.unassigned },
    { key: "untagged", icon: Tags, label: t("bookmarks.untaggedOnly"), value: values.untagged },
    { key: "duplicates", icon: Copy, label: t("settings.duplicatesCount"), value: duplicateExtraCount },
  ] as const;

  const collectionName = (id: string | null) =>
    id
      ? buildCollectionPath(id, collections).map((c) => c.name).join(" / ") || t("collections.noCollection")
      : t("collections.noCollection");

  return (
    <div className="space-y-4">
      {/* 요약 */}
      <section className="surface p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-[18px] h-[18px] text-[var(--muted)]" strokeWidth={1.75} />
          <h2 className="text-base font-semibold text-[var(--ink)]">
            {t("settings.bookmarkStatistics")}
          </h2>
        </div>
        <p className="text-sm text-[var(--muted)] mt-1">
          {t("bookmarks.totalBookmarks", { count: values.total })}
        </p>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-4">
          {stats.map(({ key, icon: Icon, label, value }) => (
            <div
              key={key}
              className="bg-[var(--subtle)] rounded-[var(--radius-control)] p-3 sm:p-4 min-w-0"
            >
              <Icon className="w-[18px] h-[18px] text-[var(--muted)]" strokeWidth={1.75} />
              <p className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[var(--ink)] leading-none mt-2 tabular-nums">
                {value.toLocaleString()}
              </p>
              <p className="text-[13px] text-[var(--muted)] mt-1 truncate">{label}</p>
            </div>
          ))}
        </div>

        {(values.unassigned > 0 || values.untagged > 0) && (
          <div className="mt-4 flex flex-wrap gap-2">
            {values.unassigned > 0 && (
              <button
                type="button"
                className="tool-button text-[13px]"
                onClick={() => navigate("/bookmarks?collection=none")}
              >
                {t("settings.reviewUnassigned")}
                <ArrowRight size={14} />
              </button>
            )}
            {values.untagged > 0 && (
              <button
                type="button"
                className="tool-button text-[13px]"
                onClick={() => navigate("/bookmarks?filter=untagged")}
              >
                {t("settings.reviewUntagged")}
                <ArrowRight size={14} />
              </button>
            )}
          </div>
        )}
      </section>

      {/* 파비콘 · 링크 점검 */}
      <section className="surface p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-[18px] h-[18px] text-[var(--muted)]" strokeWidth={1.75} />
              <h2 className="text-base font-semibold text-[var(--ink)]">
                {t("settings.faviconHealthTitle")}
              </h2>
            </div>
            <p className="text-[13px] text-[var(--muted)] mt-1">
              {t("settings.faviconHealthDesc")}
            </p>
            <p className="text-xs text-[var(--muted)] mt-1">
              {missingFavicons.length > 0
                ? t("settings.missingFaviconsSummary", {
                    missing: missingFavicons.length,
                    total: values.total,
                  })
                : t("settings.allFaviconsPresent")}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!missingFavicons.length || refreshingFavicons}
              className="tool-button text-[13px]"
              onClick={() => void handleRefreshMissingFavicons()}
            >
              <RefreshCw size={15} className={refreshingFavicons ? "motion-safe:animate-spin" : undefined} />
              {t("settings.refreshMissingFavicons")}
            </button>
            <button
              type="button"
              disabled={!values.total}
              className="tool-button text-[13px]"
              onClick={() => void handleCheckLinks()}
            >
              {checkingLinks ? <Square size={14} /> : <Globe size={15} />}
              {checkingLinks
                ? t("settings.stopCheck")
                : t("settings.checkLinks")}
            </button>
          </div>
        </div>

        <p className="mt-3 text-xs text-[var(--muted)]">{t("settings.linkCheckNote")}</p>

        {checkingLinks && checkProgress && (
          <div className="mt-3 space-y-1.5">
            <p className="text-xs font-medium text-[var(--muted)] tabular-nums">
              {t("settings.checkingLinks", checkProgress)}
            </p>
            <div className="h-1.5 bg-[var(--rule)] rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--accent)] transition-all duration-200"
                style={{
                  width: `${checkProgress.total ? (checkProgress.done / checkProgress.total) * 100 : 0}%`,
                }}
              />
            </div>
          </div>
        )}

        {!checkingLinks && unreachable !== null && (
          <div className="mt-4">
            <p className="text-[13px] text-[var(--muted)]">
              {unreachable.length > 0
                ? t("settings.linkCheckUnreachable", { count: unreachable.length })
                : t("settings.linkCheckOk", { total: checkProgress?.total ?? 0 })}
            </p>
            {unreachable.length > 0 && (
              <ul className="mt-3 divide-y divide-[var(--rule)] max-h-80 overflow-y-auto pr-1">
                {unreachable.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[var(--ink)] truncate">{item.title}</p>
                      <p className="text-xs text-[var(--muted)] truncate">
                        {item.url} · {collectionName(item.collection)}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="tool-button px-2.5 text-xs"
                        aria-label={t("settings.linkCheckOpen")}
                        title={t("settings.linkCheckOpen")}
                      >
                        <ExternalLink size={14} />
                      </a>
                      <button
                        type="button"
                        disabled={cleaning}
                        className="tool-button px-2.5 text-xs !text-[var(--danger)]"
                        aria-label={t("common.delete")}
                        title={t("common.delete")}
                        onClick={() =>
                          void handleTrashBookmarks([item.id], "bookmarks.bulkDeleted", () =>
                            setUnreachable((prev) => prev?.filter((b) => b.id !== item.id) ?? null)
                          )
                        }
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {/* 중복 링크 정리 */}
      <section className="surface p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Copy className="w-[18px] h-[18px] text-[var(--muted)]" strokeWidth={1.75} />
              <h2 className="text-base font-semibold text-[var(--ink)]">
                {t("settings.duplicateCleanupTitle")}
              </h2>
            </div>
            <p className="text-[13px] text-[var(--muted)] mt-1">
              {duplicateGroups.length > 0
                ? t("settings.duplicateCleanupSummary", {
                    groups: duplicateGroups.length,
                    extras: duplicateExtraCount,
                  })
                : t("settings.noDuplicatesFound")}
            </p>
          </div>
          {duplicateExtraCount > 0 && (
            <button
              type="button"
              disabled={cleaning}
              className="tool-button !text-[var(--danger)]"
              onClick={() =>
                void handleTrashBookmarks(
                  duplicateGroups.flatMap((g) => g.bookmarks.slice(1).map((b) => b.id)),
                  "settings.duplicatesCleaned"
                )
              }
            >
              <Trash2 size={15} />
              {t("settings.cleanAllDuplicates")}
            </button>
          )}
        </div>

        {duplicateGroups.length > 0 && (
          <ul className="mt-4 divide-y divide-[var(--rule)] max-h-96 overflow-y-auto pr-1">
            {duplicateGroups.map((group) => {
              const keep = group.bookmarks[0];
              const extras = group.bookmarks.slice(1);
              return (
                <li key={group.key} className="py-3 space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[var(--ink)] truncate">{group.key}</p>
                      <p className="text-xs text-[var(--muted)] mt-0.5">
                        {t("settings.keepBookmark")}: {keep.title} ({collectionName(keep.collection)})
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={cleaning}
                      className="tool-button shrink-0 px-2.5 text-xs !text-[var(--danger)]"
                      onClick={() => void handleTrashBookmarks(extras.map((b) => b.id), "settings.duplicatesCleaned")}
                    >
                      {t("settings.removeExtras", { count: extras.length })}
                    </button>
                  </div>
                  <div className="pl-3 space-y-1 border-l-2 border-[var(--rule)]">
                    {extras.map((item) => (
                      <p key={item.id} className="text-xs text-[var(--muted)] truncate">
                        • {item.title} ({collectionName(item.collection)})
                      </p>
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* 도메인 TOP 8 */}
      {topDomains.length > 0 && (
        <section className="surface p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <Globe className="w-[18px] h-[18px] text-[var(--muted)] shrink-0" strokeWidth={1.75} />
            <h2 className="text-base font-semibold text-[var(--ink)]">
              {t("settings.topDomains")}
            </h2>
          </div>
          <div className="mt-4 space-y-2.5">
            {topDomains.map(({ domain, count }) => (
              <button
                key={domain}
                type="button"
                onClick={() => navigate(`/bookmarks?domain=${encodeURIComponent(domain)}`)}
                className="group block w-full text-left"
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-sm font-medium text-[var(--ink)] truncate group-hover:text-[var(--accent)]">
                    {domain}
                  </span>
                  <span className="text-sm font-semibold tabular-nums text-[var(--muted)]">
                    {count}
                  </span>
                </div>
                <div className="h-1.5 bg-[var(--rule)] rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[var(--accent)]/80 transition-all duration-300"
                    style={{ width: `${(count / maxDomainCount) * 100}%` }}
                  />
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 태그 분포 */}
      {topTags.length > 0 && (
        <section className="surface p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <Tags className="w-[18px] h-[18px] text-[var(--muted)] shrink-0" strokeWidth={1.75} />
            <h2 className="text-base font-semibold text-[var(--ink)]">
              {t("settings.topTags")}
            </h2>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {topTags.map(({ tag, count }) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--subtle)] px-3 py-1 text-[13px] font-medium text-[var(--ink)]"
              >
                <span>#{tag}</span>
                <span className="text-xs tabular-nums text-[var(--muted)]">{count}</span>
              </span>
            ))}
          </div>
        </section>
      )}

      {/* 컬렉션별 분포 */}
      {distributionRows.length > 0 && (
        <section className="surface p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              <Folder className="w-[18px] h-[18px] text-[var(--muted)] shrink-0" strokeWidth={1.75} />
              <h2 className="text-base font-semibold text-[var(--ink)] truncate">
                {t("settings.bookmarkDistributionByCollection")}
              </h2>
            </div>
            <span className="shrink-0 text-[13px] font-medium text-[var(--muted)] bg-[var(--subtle)] px-2.5 py-1 rounded-full tabular-nums">
              {values.total.toLocaleString()}
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {distributionRows.map((row) => {
              const pct = values.total > 0 ? (row.count / values.total) * 100 : 0;
              const barWidth = (row.count / maxCount) * 100;
              return (
                <div key={row.id}>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span
                      className={`text-sm font-medium truncate min-w-0 ${
                        row.isUnassigned ? "text-[var(--muted)]" : "text-[var(--ink)]"
                      }`}
                    >
                      {row.name}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[13px] text-[var(--muted)] tabular-nums">
                        {pct.toFixed(0)}%
                      </span>
                      <span className="text-sm font-semibold text-[var(--ink)] w-7 text-right tabular-nums">
                        {row.count}
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 bg-[var(--rule)] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        row.isUnassigned ? "bg-[var(--muted)]" : "bg-[var(--accent)]"
                      }`}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
