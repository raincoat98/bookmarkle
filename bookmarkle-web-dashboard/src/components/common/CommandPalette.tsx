import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  BarChart3,
  Bell,
  Bookmark as BookmarkIcon,
  ExternalLink,
  Folder,
  LayoutDashboard,
  Moon,
  Plus,
  Search,
  Settings,
  Sun,
} from "lucide-react";
import {
  useAuthStore,
  useBookmarkStore,
  useCollectionStore,
  useThemeStore,
} from "../../stores";
import { extractDomain } from "../../utils/bookmarkFilter";

interface PaletteItem {
  id: string;
  group: "action" | "collection" | "bookmark";
  label: string;
  subtitle?: string;
  icon: typeof Search;
  keywords?: string;
  run: () => void;
}

export function CommandPalette() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const bookmarks = useBookmarkStore((s) => s.rawBookmarks);
  const collections = useCollectionStore((s) => s.collections);
  const { theme, setTheme } = useThemeStore();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((prev) => !prev);
      } else if (event.key === "Escape") {
        setOpen(false);
      }
    };
    const onCustomOpen = () => setOpen(true);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("openCommandPalette", onCustomOpen);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("openCommandPalette", onCustomOpen);
    };
  }, []);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    if (!open || !user) return [];
    const term = query.trim().toLowerCase();
    const closeAnd = (fn: () => void) => () => {
      setOpen(false);
      fn();
    };

    const actions: PaletteItem[] = [
      {
        id: "action-add",
        group: "action",
        label: t("dashboard.addBookmark"),
        icon: Plus,
        keywords: "add new create 추가 등록 북마크",
        run: closeAnd(() => navigate("/bookmarks?action=add")),
      },
      {
        id: "action-dashboard",
        group: "action",
        label: t("dashboard.title"),
        icon: LayoutDashboard,
        keywords: "dashboard home 대시보드 홈",
        run: closeAnd(() => navigate("/dashboard")),
      },
      {
        id: "action-bookmarks",
        group: "action",
        label: t("bookmarks.title"),
        icon: BookmarkIcon,
        keywords: "bookmarks list 북마크 목록",
        run: closeAnd(() => navigate("/bookmarks")),
      },
      {
        id: "action-stats",
        group: "action",
        label: t("settings.statistics"),
        subtitle: t("settings.duplicateCleanupTitle", { defaultValue: "중복 정리 및 도메인 통계" }),
        icon: BarChart3,
        keywords: "stats duplicate cleanup 통계 중복 정리",
        run: closeAnd(() => navigate("/settings?tab=stats")),
      },
      {
        id: "action-notifications",
        group: "action",
        label: t("notifications.title"),
        icon: Bell,
        keywords: "notifications 알림",
        run: closeAnd(() => navigate("/notifications")),
      },
      {
        id: "action-settings",
        group: "action",
        label: t("settings.title"),
        icon: Settings,
        keywords: "settings 설정",
        run: closeAnd(() => navigate("/settings")),
      },
      {
        id: "action-theme",
        group: "action",
        label:
          theme === "dark"
            ? t("settings.themeLight")
            : t("settings.themeDark"),
        subtitle: t("header.themeToggle"),
        icon: theme === "dark" ? Sun : Moon,
        keywords: "theme dark light 테마 다크 라이트",
        run: closeAnd(() => setTheme(theme === "dark" ? "light" : "dark")),
      },
    ];

    const colItems: PaletteItem[] = collections.map((col) => ({
      id: `col-${col.id}`,
      group: "collection",
      label: col.name,
      subtitle: t("collections.title"),
      icon: Folder,
      keywords: col.description,
      run: closeAnd(() => navigate(`/bookmarks?collection=${encodeURIComponent(col.id)}`)),
    }));

    const bmItems: PaletteItem[] = bookmarks.map((bm) => ({
      id: `bm-${bm.id}`,
      group: "bookmark",
      label: bm.title || bm.url,
      subtitle: extractDomain(bm.url) || bm.url,
      icon: ExternalLink,
      keywords: `${bm.url} ${bm.description ?? ""} ${(bm.tags ?? []).join(" ")}`,
      run: closeAnd(() => window.open(bm.url, "_blank", "noopener,noreferrer")),
    }));

    if (!term) {
      return [...actions, ...colItems.slice(0, 5), ...bmItems.slice(0, 6)];
    }

    const terms = term.match(/\S+/g) ?? [term];
    const matches = (item: PaletteItem) => {
      const hay = `${item.label} ${item.subtitle ?? ""} ${item.keywords ?? ""}`.toLowerCase();
      return terms.every((token) => hay.includes(token));
    };

    return [
      ...actions.filter(matches),
      ...colItems.filter(matches).slice(0, 8),
      ...bmItems.filter(matches).slice(0, 20),
    ];
  }, [open, user, query, bookmarks, collections, theme, setTheme, navigate, t]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open || !user) return null;

  const groupLabels: Record<PaletteItem["group"], string> = {
    action: t("commandPalette.actions", { defaultValue: "빠른 작업" }),
    collection: t("collections.title"),
    bookmark: t("bookmarks.title"),
  };

  let lastGroup: PaletteItem["group"] | null = null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center bg-slate-950/40 px-4 pt-[12vh] backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={t("commandPalette.title", { defaultValue: "빠른 검색 및 실행" })}
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="surface w-full max-w-xl overflow-hidden rounded-2xl shadow-2xl">
        <div className="flex items-center gap-2.5 border-b border-[var(--rule)] px-4 py-3">
          <Search size={18} className="shrink-0 text-[var(--muted)]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActiveIndex((idx) => (items.length ? (idx + 1) % items.length : 0));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActiveIndex((idx) => (items.length ? (idx - 1 + items.length) % items.length : 0));
              } else if (e.key === "Enter" && items[activeIndex]) {
                e.preventDefault();
                items[activeIndex].run();
              } else if (e.key === "Escape") {
                e.preventDefault();
                setOpen(false);
              }
            }}
            placeholder={t("commandPalette.placeholder", {
              defaultValue: "북마크, 컬렉션 검색 또는 명령 실행...",
            })}
            className="min-w-0 flex-1 bg-transparent text-sm text-[var(--ink)] outline-none placeholder:text-[var(--muted)]"
          />
          <kbd className="hidden rounded-md border border-[var(--rule)] bg-[var(--subtle)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--muted)] sm:inline">
            ESC
          </kbd>
        </div>
        <div className="max-h-[55dvh] overflow-y-auto p-2">
          {items.length === 0 ? (
            <p className="px-3 py-8 text-center text-sm text-[var(--muted)]">
              {t("bookmarks.noSearchResults")}
            </p>
          ) : (
            items.map((item, idx) => {
              const Icon = item.icon;
              const showHeader = item.group !== lastGroup;
              lastGroup = item.group;
              const isActive = idx === activeIndex;
              return (
                <div key={item.id}>
                  {showHeader && (
                    <p className="px-3 pb-1 pt-2.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--muted)]">
                      {groupLabels[item.group]}
                    </p>
                  )}
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={item.run}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition-colors ${
                      isActive
                        ? "bg-[var(--selected)] text-[var(--accent)]"
                        : "text-[var(--ink)] hover:bg-[var(--subtle)]"
                    }`}
                  >
                    <Icon size={16} className="shrink-0 opacity-80" />
                    <span className="min-w-0 flex-1 truncate font-medium">
                      {item.label}
                    </span>
                    {item.subtitle && (
                      <span className="max-w-[40%] shrink-0 truncate text-xs text-[var(--muted)]">
                        {item.subtitle}
                      </span>
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
