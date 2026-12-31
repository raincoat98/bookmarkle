import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import { Bell, BookOpen, Check, Edit, Trash2, X } from "lucide-react";
import { useNotifications } from "../../hooks/notification/useNotifications";
import { useNotificationSetting } from "../../hooks/notification/useNotificationSetting";

interface NotificationDropdownProps {
  userId: string | undefined;
  isMobile: boolean;
}

const formatRelativeTime = (
  createdAt: Date | string | number,
  t: (key: string, options?: Record<string, unknown>) => string
): string => {
  const now = new Date();
  const date = new Date(createdAt);
  const diffMs = now.getTime() - date.getTime();
  const minutes = Math.floor(diffMs / (1000 * 60));
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (minutes < 1) return t("notifications.justNow");
  if (minutes < 60) return t("notifications.minutesAgo", { count: minutes });
  if (hours < 24) return t("notifications.hoursAgo", { count: hours });
  return t("notifications.daysAgo", { count: days });
};

const notificationIcon = (type: string) => {
  if (type === "bookmark_added") return <BookOpen className="w-4 h-4" />;
  if (type === "bookmark_updated") return <Edit className="w-4 h-4" />;
  if (type === "bookmark_deleted") return <Trash2 className="w-4 h-4" />;
  return <Bell className="w-4 h-4" />;
};

const notificationBadgeClass = (type: string) => {
  if (type === "bookmark_added")
    return "bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400";
  if (type === "bookmark_updated")
    return "bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400";
  if (type === "bookmark_deleted")
    return "bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400";
  return "bg-gray-100 dark:bg-white/[0.08] text-gray-600 dark:text-gray-400";
};

export const NotificationDropdown: React.FC<NotificationDropdownProps> = ({
  userId,
  isMobile,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    deleteAllNotifications,
  } = useNotifications(userId || "");
  const { enabled, toggle } = useNotificationSetting(userId);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // 외부 클릭 시 닫기
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  // 알림 비활성화 시 강제 닫기
  useEffect(() => {
    if (!enabled) setIsOpen(false);
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div ref={dropdownRef} className="relative">
      <button
        aria-expanded={isMobile ? undefined : isOpen}
        onClick={() => {
          if (isMobile) {
            navigate("/notifications");
          } else {
            setIsOpen((prev) => !prev);
          }
        }}
        className="icon-button relative"
        aria-label={t("notifications.title")}
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && !isMobile && (
        <div
          className="surface absolute right-0 top-full mt-2 w-96 max-w-[calc(100vw-2rem)] shadow-lg z-50 max-h-[min(600px,72dvh)] flex flex-col"
        >
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 p-4 border-b border-gray-200 dark:border-white/[0.06]">
            <h3 className="min-w-0 text-lg font-semibold text-gray-900 dark:text-white [overflow-wrap:anywhere]">
              {t("notifications.title")}
            </h3>
            <div className="ml-auto flex max-w-full flex-wrap items-center justify-end gap-1">
              {notifications.length > 0 && (
                <button
                  onClick={deleteAllNotifications}
                  className="control-target text-xs sm:text-sm text-red-500 hover:text-red-600 dark:hover:text-red-400 px-1"
                >
                  {t("notifications.deleteAll")}
                </button>
              )}
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="control-target text-xs sm:text-sm text-brand-500 hover:text-brand-600 dark:hover:text-brand-400 px-1"
                >
                  {t("notifications.markAllAsRead")}
                </button>
              )}
              <button
                onClick={() => setIsOpen(false)}
                aria-label={t("common.close")}
                className="control-target grid shrink-0 place-items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-lg hover:bg-gray-100 dark:hover:bg-white/[0.08]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="min-h-0 overflow-y-auto flex-1">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-gray-500 dark:text-gray-400">
                <Bell className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>{t("notifications.noNotifications")}</p>
              </div>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`border-b border-gray-100 dark:border-white/[0.06] p-4 hover:bg-gray-50 dark:hover:bg-white/[0.08]/50 transition-colors ${
                    !notification.isRead
                      ? "bg-blue-50/50 dark:bg-blue-900/10"
                      : ""
                  }`}
                >
                  <div className="flex items-start space-x-3">
                    <div
                      className={`p-2 rounded-lg ${notificationBadgeClass(
                        notification.type
                      )}`}
                    >
                      {notificationIcon(notification.type)}
                    </div>

                    <div className="flex-1 min-w-0 [overflow-wrap:anywhere]">
                      <p className="text-sm font-medium text-gray-900 dark:text-white">
                        {notification.title}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                        {notification.message}
                      </p>
                      <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">
                        {formatRelativeTime(notification.createdAt, t)}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-col gap-1">
                      {!notification.isRead && (
                        <button
                          onClick={() => markAsRead(notification.id)}
                          className="control-target grid place-items-center text-gray-400 hover:text-blue-500 dark:hover:text-blue-400 rounded hover:bg-gray-100 dark:hover:bg-white/[0.08]"
                          title={t("notifications.markAsRead")}
                          aria-label={t("notifications.markAsRead")}
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        onClick={() => deleteNotification(notification.id)}
                        className="control-target grid place-items-center text-gray-400 hover:text-red-500 dark:hover:text-red-400 rounded hover:bg-gray-100 dark:hover:bg-white/[0.08]"
                        title={t("notifications.deleteNotification")}
                        aria-label={t("notifications.deleteNotification")}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="shrink-0 p-4 border-t border-gray-200 dark:border-white/[0.06]">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">
                  {t("notifications.bookmarkNotifications")}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {t("notifications.bookmarkNotificationsDescription")}
                </p>
              </div>
              <button
                onClick={toggle}
                role="switch"
                aria-checked={enabled}
                aria-label={t("notifications.bookmarkNotifications")}
                className="control-target inline-flex w-11 shrink-0 items-center rounded-full focus:outline-none focus:ring-2 focus:ring-violet-500 focus:ring-offset-2"
              >
                <span className={`inline-flex h-6 w-full items-center rounded-full transition-colors ${enabled ? "bg-violet-600" : "bg-gray-200 dark:bg-white/[0.08]"}`}>
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      enabled ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
