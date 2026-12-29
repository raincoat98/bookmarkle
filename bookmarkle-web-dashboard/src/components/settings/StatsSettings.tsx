import React, { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { BookOpen, Folder, FileText, Sparkles, BarChart3 } from "lucide-react";
import type { Bookmark, Collection } from "../../types";

interface StatsSettingsProps {
  bookmarks: Bookmark[];
  collections: Collection[];
}

export const StatsSettings: React.FC<StatsSettingsProps> = ({
  bookmarks,
  collections,
}) => {
  const { t } = useTranslation();

  const values = useMemo(
    () => ({
      total: bookmarks.length,
      collections: collections.length,
      favorites: bookmarks.filter((b) => b.isFavorite).length,
      unassigned: bookmarks.filter((b) => !b.collection).length,
    }),
    [bookmarks, collections]
  );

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

  const stats = [
    { key: "total", icon: BookOpen, label: t("settings.totalBookmarks"), value: values.total },
    { key: "collections", icon: Folder, label: t("collections.title"), value: values.collections },
    { key: "favorites", icon: Sparkles, label: t("settings.favorites"), value: values.favorites },
    { key: "unassigned", icon: FileText, label: t("settings.unassigned"), value: values.unassigned },
  ] as const;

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

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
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
      </section>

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
