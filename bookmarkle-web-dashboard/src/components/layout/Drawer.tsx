import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import { Link, NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Bell,
  Bookmark,
  LayoutDashboard,
  Menu,
  Monitor,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  Sun,
  UserRound,
  X,
} from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import {
  useAuthStore,
  useCollectionStore,
  useDrawerStore,
  useThemeStore,
} from "../../stores";
import { CollectionList } from "../collections/CollectionList";
import { SubscriptionAnnouncementBanner } from "../subscription/SubscriptionAnnouncementBanner";

type DrawerProps = { children: ReactNode } & (
  | Omit<ComponentProps<typeof CollectionList>, "collapsed" | "loading">
  | { collections?: never }
);

const desktopQuery = "(min-width: 1024px)";
const navigation = [
  { to: "/dashboard", label: "dashboard.title", icon: LayoutDashboard },
  { to: "/bookmarks", label: "bookmarks.title", icon: Bookmark },
  { to: "/notifications", label: "notifications.title", icon: Bell },
];

const navLink =
  "flex min-h-[var(--control-size)] items-center rounded-lg font-medium text-[var(--muted)] hover:bg-[var(--subtle)] hover:text-[var(--ink)] aria-[current=page]:bg-[var(--selected)] aria-[current=page]:font-semibold aria-[current=page]:text-[var(--accent)]";

function ThemeButton() {
  const { t } = useTranslation();
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);
  const Icon = theme === "light" ? Sun : theme === "dark" ? Moon : Monitor;
  const current = t("header.currentTheme", {
    theme: t(
      theme === "light"
        ? "settings.themeLight"
        : theme === "dark"
        ? "settings.themeDark"
        : "settings.themeSystem"
    ),
  });

  return (
    <button
      type="button"
      className="icon-button shrink-0"
      aria-label={`${t("header.themeToggle")} · ${current}`}
      title={current}
      onClick={() => setTheme(theme === "light" ? "dark" : theme === "dark" ? "auto" : "light")}
    >
      <Icon size={18} aria-hidden />
    </button>
  );
}

export function Drawer({ children, ...collectionProps }: DrawerProps) {
  const { t, i18n } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const loading = useCollectionStore((state) => !!collectionProps.collections && state.loading);
  const { isDrawerOpen, openDrawer, closeDrawer, isDrawerCollapsed, setIsDrawerCollapsed } =
    useDrawerStore(
      useShallow((state) => ({
        isDrawerOpen: state.isDrawerOpen,
        openDrawer: state.openDrawer,
        closeDrawer: state.closeDrawer,
        isDrawerCollapsed: state.isDrawerCollapsed,
        setIsDrawerCollapsed: state.setIsDrawerCollapsed,
      }))
    );
  const [desktop, setDesktop] = useState(() => window.matchMedia(desktopQuery).matches);
  const dialog = useRef<HTMLDialogElement>(null);
  const collapsed = desktop && isDrawerCollapsed;

  useEffect(() => {
    const media = window.matchMedia(desktopQuery);
    const handleChange = () => {
      closeDrawer();
      setDesktop(media.matches);
    };
    media.addEventListener("change", handleChange);
    return () => {
      media.removeEventListener("change", handleChange);
      closeDrawer();
    };
  }, [closeDrawer]);

  useLayoutEffect(() => {
    const drawer = dialog.current;
    if (!drawer || !isDrawerOpen) return;
    drawer.showModal();
    return () => drawer.close();
  }, [desktop, isDrawerOpen]);

  function closeBefore<Args extends unknown[]>(action: (...args: Args) => void) {
    if (desktop) return action;
    return (...args: Args) => {
      closeDrawer();
      action(...args);
    };
  }

  const language = i18n.resolvedLanguage;
  const openLabel = t("header.openMenu", {
    defaultValue: language === "ja" ? "メニューを開く" : language === "en" ? "Open menu" : "메뉴 열기",
  });
  const collapseLabel = t("header.collapseMenu", {
    defaultValue: language === "ja" ? "メニューを折りたたむ" : language === "en" ? "Collapse menu" : "메뉴 접기",
  });
  const toggleLabel = !desktop ? t("common.close") : collapsed ? openLabel : collapseLabel;
  const Toggle = !desktop ? X : collapsed ? PanelLeftOpen : PanelLeftClose;
  const brand = (
    <Link
      to="/dashboard"
      onClick={desktop ? undefined : closeDrawer}
      className={`flex min-h-[var(--control-size)] min-w-0 items-center gap-2 rounded-lg text-base font-semibold tracking-tight text-[var(--ink)] ${collapsed ? "w-[var(--control-size)] justify-center" : ""}`}
      aria-label={t("common.appName")}
    >
      <img src="/icons/icon.svg" alt="" width="28" height="28" className="shrink-0" />
      {!collapsed && <span className="truncate">{t("common.appName")}</span>}
    </Link>
  );

  const sidebar = (
    <div className="flex h-full flex-col bg-[var(--panel)] text-sm text-[var(--ink)]">
      <div className={`min-h-0 flex-1 scroll-pt-28 overflow-y-auto overscroll-contain pb-3 ${collapsed ? "px-2" : "px-3"}`}>
        <div
          className={`sticky top-0 z-10 flex items-center bg-[var(--panel)] ${
            collapsed ? "flex-col gap-2 py-3" : "h-[72px] justify-between gap-2 pl-2"
          }`}
        >
          {brand}
          <button
            type="button"
            className="icon-button shrink-0"
            title={toggleLabel}
            aria-label={toggleLabel}
            aria-expanded={!collapsed}
            onClick={desktop ? () => setIsDrawerCollapsed(!collapsed) : closeDrawer}
          >
            <Toggle size={18} aria-hidden />
          </button>
        </div>

        <nav className="space-y-1" aria-label={t("common.appName")}>
          <button
            type="button"
            onClick={() => {
              if (!desktop) closeDrawer();
              window.dispatchEvent(new CustomEvent("openCommandPalette"));
            }}
            title={collapsed ? `${t("common.search")} (⌘K)` : undefined}
            aria-label={t("commandPalette.title", { defaultValue: "빠른 검색 및 실행" })}
            className={`${navLink} w-full ${collapsed ? "justify-center" : "gap-3 px-3"}`}
          >
            <Search size={18} className="shrink-0" aria-hidden />
            {!collapsed && (
              <>
                <span className="flex-1 truncate text-left">{t("common.search")}</span>
                <kbd className="hidden rounded border border-[var(--rule)] bg-[var(--subtle)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--muted)] lg:inline">
                  ⌘K
                </kbd>
              </>
            )}
          </button>
          {navigation.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={desktop ? undefined : closeDrawer}
              title={collapsed ? t(label) : undefined}
              aria-label={t(label)}
              className={`${navLink} ${
                collapsed ? "justify-center" : "gap-3 px-3"
              }`}
            >
              <Icon size={18} className="shrink-0" aria-hidden />
              {!collapsed && <span className="truncate">{t(label)}</span>}
            </NavLink>
          ))}
        </nav>

        {collectionProps.collections && (
          <CollectionList
            collections={collectionProps.collections}
            loading={loading}
            collapsed={collapsed}
            selectedCollection={collectionProps.selectedCollection}
            onCollectionChange={closeBefore(collectionProps.onCollectionChange)}
            onDeleteCollectionRequest={closeBefore(collectionProps.onDeleteCollectionRequest)}
            onEditCollection={closeBefore(collectionProps.onEditCollection)}
            onOpenAddCollectionModal={closeBefore(collectionProps.onOpenAddCollectionModal)}
            onOpenAddSubCollectionModal={closeBefore(collectionProps.onOpenAddSubCollectionModal)}
          />
        )}
      </div>

      <div
        className={`flex shrink-0 items-center gap-1 border-t border-[var(--rule)] p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] ${
          collapsed ? "flex-col" : ""
        }`}
      >
        <NavLink
          to="/settings"
          onClick={desktop ? undefined : closeDrawer}
          aria-label={t("settings.title")}
          title={t("settings.title")}
          className={`${navLink} min-w-0 ${
            collapsed ? "w-[var(--control-size)] justify-center" : "flex-1 gap-2.5 px-2 py-1.5"
          }`}
        >
          {!collapsed && user && (
            <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--subtle)]">
              {user.photoURL ? (
                <img src={user.photoURL} alt="" width="32" height="32" referrerPolicy="no-referrer" />
              ) : (
                <UserRound size={16} aria-hidden />
              )}
            </span>
          )}
          {!collapsed && (
            <span className="min-w-0 flex-1">
              {user && (
                <span className="block truncate font-semibold text-[var(--ink)]">
                  {user.displayName || user.email || t("settings.user")}
                </span>
              )}
              <span className={user ? "block text-xs leading-5" : undefined}>
                {t("settings.title")}
              </span>
            </span>
          )}
          <Settings className="shrink-0" size={18} aria-hidden />
        </NavLink>
        <ThemeButton />
      </div>
    </div>
  );

  return (
    <div className="workspace flex h-dvh min-w-0 overflow-hidden">
      {desktop ? (
        <aside
          className={`shrink-0 border-r border-[var(--rule)] ${
            collapsed ? "w-[calc(var(--control-size-compact)_+_32px)]" : "w-60"
          }`}
        >
          {sidebar}
        </aside>
      ) : (
        <dialog
          ref={dialog}
          id="workspace-navigation"
          className="m-0 h-full max-h-full w-72 max-w-[calc(100%-2.5rem)] bg-[var(--panel)] p-0 backdrop:bg-slate-950/30"
          aria-label={t("common.appName")}
          onCancel={closeDrawer}
          onClick={(event) => {
            if (event.target === event.currentTarget) closeDrawer();
          }}
        >
          {sidebar}
        </dialog>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        {!desktop && (
          <header className="flex h-14 shrink-0 items-center gap-2 border-b border-[var(--rule)] bg-[var(--panel)] px-3">
            <button
              type="button"
              className="icon-button"
              onClick={openDrawer}
              aria-label={openLabel}
              aria-expanded={isDrawerOpen}
              aria-controls="workspace-navigation"
            >
              <Menu size={20} aria-hidden />
            </button>
            {brand}
          </header>
        )}
        <main className="min-h-0 min-w-0 flex-1 overflow-auto">
          <SubscriptionAnnouncementBanner />
          {children}
        </main>
      </div>
    </div>
  );
}
