import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Copy,
  FileText,
  Folder,
  Globe,
  Sparkles,
  Tags,
  Trash2,
} from "lucide-react";
import type { Bookmark, Collection } from "../../types";
import { useBookmarkStore } from "../../stores";
import { collectDomainCounts, collectTagCounts } from "../../utils/bookmarkFilter";
import { findDuplicateBookmarkGroups } from "../../utils/duplicateBookmarks";
import { showUndoToast } from "../common/UndoToast";

interface StatsSettingsProps {
  bookmarks: Bookmark[];
  collections: Collection[];
}

export const StatsSettings: React.FC<StatsSettingsProps> = ({
  bookmarks,
  collections,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [cleaning, setCleaning] = useState(false);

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
      name: col.name,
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

  const handleTrashDuplicates = async (idsToTrash: string[]) => {
    if (!idsToTrash.length || cleaning) return;
    setCleaning(true);
    try {
      await useBookmarkStore.getState().bulkDeleteBookmarks(idsToTrash);
      showUndoToast({
        message: t("settings.duplicatesCleaned", {
          count: idsToTrash.length,
          defaultValue: `중복 북마크 ${idsToTrash.length}개를 휴지통으로 이동했습니다.`,
        }),
        undoLabel: t("bookmarks.undo", { defaultValue: "실행 취소" }),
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

  const stats = [
    { key: "total", icon: BookOpen, label: t("settings.totalBookmarks"), value: values.total },
    { key: "collections", icon: Folder, label: t("collections.title"), value: values.collections },
    { key: "favorites", icon: Sparkles, label: t("settings.favorites"), value: values.favorites },
    { key: "unassigned", icon: FileText, label: t("settings.unassigned"), value: values.unassigned },
    { key: "untagged", icon: Tags, label: t("bookmarks.untaggedOnly", { defaultValue: "태그 없음" }), value: values.untagged },
    { key: "duplicates", icon: Copy, label: t("settings.duplicatesCount", { defaultValue: "중복 링크" }), value: duplicateExtraCount },
  ] as const;

  const collectionName = (id: string | null) =>
    id
      ? collections.find((c) => c.id === id)?.name ?? t("collections.noCollection")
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
                {t("settings.reviewUnassigned", { defaultValue: "미분류 정리하기" })}
                <ArrowRight size={14} />
              </button>
            )}
            {values.untagged > 0 && (
              <button
                type="button"
                className="tool-button text-[13px]"
                onClick={() => navigate("/bookmarks?filter=untagged")}
              >
                {t("settings.reviewUntagged", { defaultValue: "태그 없는 북마크 보기" })}
                <ArrowRight size={14} />
              </button>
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
                {t("settings.duplicateCleanupTitle", { defaultValue: "중복 링크 정리" })}
              </h2>
            </div>
            <p className="text-[13px] text-[var(--muted)] mt-1">
              {duplicateGroups.length > 0
                ? t("settings.duplicateCleanupSummary", {
                    groups: duplicateGroups.length,
                    extras: duplicateExtraCount,
                    defaultValue: `중복 URL ${duplicateGroups.length}묶음(정리 가능 ${duplicateExtraCount}개)을 찾았습니다.`,
                  })
                : t("settings.noDuplicatesFound", { defaultValue: "중복된 북마크가 없습니다." })}
            </p>
          </div>
          {duplicateExtraCount > 0 && (
            <button
              type="button"
              disabled={cleaning}
              className="tool-button !text-[var(--danger)]"
              onClick={() =>
                void handleTrashDuplicates(
                  duplicateGroups.flatMap((g) => g.bookmarks.slice(1).map((b) => b.id))
                )
              }
            >
              <Trash2 size={15} />
              {t("settings.cleanAllDuplicates", { defaultValue: "중복 일괄 정리" })}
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
                        {t("settings.keepBookmark", { defaultValue: "유지" })}: {keep.title} ({collectionName(keep.collection)})
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={cleaning}
                      className="tool-button shrink-0 px-2.5 text-xs !text-[var(--danger)]"
                      onClick={() => void handleTrashDuplicates(extras.map((b) => b.id))}
                    >
                      {t("settings.removeExtras", { count: extras.length, defaultValue: `${extras.length}개 정리` })}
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
              {t("settings.topDomains", { defaultValue: "자주 저장한 도메인 TOP 8" })}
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
              {t("settings.topTags", { defaultValue: "자주 쓰는 태그" })}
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
