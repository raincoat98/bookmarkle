import { useAuthStore, useThemeStore, useDrawerStore } from "../../stores";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { AnimatePresence, motion } from "framer-motion";
import {
  Menu,
  Sun,
  Moon,
  Monitor,
  Settings,
  User,
  LogOut,
  Shield,
  ChevronDown,
} from "lucide-react";
import { isAdminUser } from "../../firebase";
import { useState, useEffect, useRef } from "react";
import { NotificationCenter } from "../common/NotificationCenter";

interface HeaderProps {
  showMenuButton?: boolean;
}

export const Header = ({ showMenuButton = false }: HeaderProps) => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { theme, setTheme } = useThemeStore();
  const { setIsDrawerOpen } = useDrawerStore();
  const [isAdmin, setIsAdmin] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const toggleTheme = () => {
    if (theme === "light") setTheme("dark");
    else if (theme === "dark") setTheme("auto");
    else setTheme("light");
  };

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      await logout();
      navigate("/", { replace: true });
    } catch {
      setIsLoggingOut(false);
    }
  };

  useEffect(() => {
    if (user) isAdminUser(user).then(setIsAdmin);
    else setIsAdmin(false);
  }, [user]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    if (isUserMenuOpen) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isUserMenuOpen]);

  const ThemeIcon = theme === "light" ? Sun : theme === "dark" ? Moon : Monitor;

  return (
    <header className="sticky top-0 z-40 h-14 lg:h-[80px] bg-white/80 dark:bg-[#111113]/90 backdrop-blur-md border-b border-gray-100 dark:border-white/[0.06] flex items-center">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 w-full">
        <div className="flex items-center justify-between gap-2">
          {/* 왼쪽: 로고 */}
          <div className="flex min-w-0 items-center gap-1 sm:gap-2">
            {showMenuButton && (
              <button
                type="button"
                onClick={() => setIsDrawerOpen(true)}
                aria-label={t("header.openMenu", {
                  defaultValue: i18n.resolvedLanguage === "ja" ? "メニューを開く" : i18n.resolvedLanguage === "en" ? "Open menu" : "메뉴 열기",
                })}
                className="control-target flex shrink-0 items-center justify-center text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-lg hover:bg-gray-100 dark:hover:bg-white/[0.06] transition-colors lg:hidden touch-manipulation"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}
            <Link to="/dashboard" className="control-target flex items-center gap-1 sm:gap-2.5" aria-label={t("common.appName")}>
              <img src="/icons/icon.svg" alt="" width="32" height="32" className={`shrink-0 ${showMenuButton ? "max-[380px]:hidden" : ""}`} />
              <span className="text-sm font-semibold text-gray-900 dark:text-white tracking-tight">
                {t("common.appName")}
              </span>
            </Link>
          </div>

          {/* 오른쪽: 알림, 테마, 사용자 */}
          <div className="flex shrink-0 items-center gap-1">
            {user && <NotificationCenter />}

            {/* 테마 토글 */}
            <button
              onClick={toggleTheme}
              className="control-target flex items-center justify-center text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white rounded-lg hover:bg-gray-100 dark:hover:bg-white/[0.06] transition-colors"
              aria-label={t("header.themeToggle")}
              title={t("header.currentTheme", {
                theme:
                  theme === "light"
                    ? t("settings.themeLight")
                    : theme === "dark"
                    ? t("settings.themeDark")
                    : t("settings.themeSystem"),
              })}
            >
              <ThemeIcon className="w-4 h-4" />
            </button>

            {/* 사용자 메뉴 */}
            {user && (
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                  aria-label={user.displayName || t("settings.user")}
                  aria-expanded={isUserMenuOpen}
                  className="control-target flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-lg hover:bg-gray-100 dark:hover:bg-white/[0.06] transition-colors"
                >
                  <div className="w-7 h-7 bg-violet-600 rounded-full flex items-center justify-center flex-shrink-0">
                    {user.photoURL ? (
                      <img src={user.photoURL} alt="" className="w-7 h-7 rounded-full" />
                    ) : (
                      <User className="w-3.5 h-3.5 text-white" />
                    )}
                  </div>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-gray-400 dark:text-gray-500 transition-transform ${
                      isUserMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>

                <AnimatePresence>
                  {isUserMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -8, scale: 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -8, scale: 0.96 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 mt-2 w-56 bg-white dark:bg-[#111113] rounded-xl shadow-lg border border-gray-100 dark:border-white/[0.06] py-1 z-[100] overflow-hidden"
                    >
                      <div className="px-4 py-3 border-b border-gray-100 dark:border-white/[0.06]">
                        <p className="text-sm font-medium text-gray-900 dark:text-white truncate">
                          {user.displayName || t("settings.user")}
                        </p>
                        <p className="text-xs text-gray-400 dark:text-gray-500 truncate mt-0.5">
                          {user.email}
                        </p>
                      </div>

                      <div className="py-1">
                        {isAdmin && (
                          <Link
                            to="/admin"
                            onClick={() => setIsUserMenuOpen(false)}
                            className="control-target flex items-center gap-3 px-4 py-2 text-sm text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/[0.06] transition-colors"
                          >
                            <Shield className="w-4 h-4 shrink-0" />
                            <span>{t("header.adminDashboard")}</span>
                          </Link>
                        )}

                        <Link
                          to="/settings"
                          onClick={() => setIsUserMenuOpen(false)}
                          className="control-target flex items-center gap-3 px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/[0.04] transition-colors"
                        >
                          <Settings className="w-4 h-4 shrink-0" />
                          <span>{t("settings.title")}</span>
                        </Link>

                        <button
                          onClick={() => {
                            setIsUserMenuOpen(false);
                            handleLogout();
                          }}
                          disabled={isLoggingOut}
                          className="control-target w-full flex items-center gap-3 px-4 py-2 text-sm text-red-500 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/[0.06] disabled:opacity-50 transition-colors"
                        >
                          <LogOut className="w-4 h-4 shrink-0" />
                          <span>
                            {isLoggingOut ? t("auth.loggingOut") : t("auth.logout")}
                          </span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
