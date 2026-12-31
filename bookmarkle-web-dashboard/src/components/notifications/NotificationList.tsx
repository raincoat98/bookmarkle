import { Bell, Bookmark, Check, CheckCheck, Pencil, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Notification } from "../../types";

interface NotificationActionsProps {
  inbox: {
    notifications: Notification[];
    unreadCount: number;
    markAllAsRead: () => void;
    deleteAllNotifications: () => void;
  };
  compact?: boolean;
}

const icons = {
  bookmark_added: Bookmark,
  bookmark_updated: Pencil,
  bookmark_deleted: Trash2,
  system: Bell,
};

export function NotificationActions({ inbox, compact }: NotificationActionsProps) {
  const { t } = useTranslation();
  if (!inbox.notifications.length) return null;

  const button = compact ? "icon-button" : "tool-button max-md:px-0 lg:max-xl:px-0";
  return (
    <div className="ml-auto flex items-center gap-1.5">
      {inbox.unreadCount > 0 && (
        <button
          className={button} onClick={inbox.markAllAsRead}
          aria-label={t("notifications.markAllAsRead")} title={t("notifications.markAllAsRead")}
        >
          <CheckCheck size={17} className="text-[var(--accent)]" />
          {!compact && <span className="hidden md:inline lg:max-xl:hidden">{t("notifications.markAllAsRead")}</span>}
        </button>
      )}
      <button
        className={button} onClick={inbox.deleteAllNotifications}
        aria-label={t("notifications.deleteAll")} title={t("notifications.deleteAll")}
      >
        <Trash2 size={16} className="text-[var(--danger)]" />
        {!compact && <span className="hidden md:inline lg:max-xl:hidden">{t("notifications.deleteAll")}</span>}
      </button>
    </div>
  );
}

interface NotificationListProps {
  inbox: {
    loading: boolean;
    markAsRead: (id: string) => void;
    deleteNotification: (id: string) => void;
  };
  items: Notification[];
  unreadOnly?: boolean;
  onOpen?: (item: Notification) => void;
}

export function NotificationList({ inbox, items, unreadOnly, onOpen }: NotificationListProps) {
  const { t, i18n } = useTranslation();
  if (inbox.loading) {
    return <p role="status" className="py-12 text-center text-sm text-[var(--muted)]">{t("common.loading")}</p>;
  }
  if (!items.length) {
    return (
      <div role="status" className="px-5 py-12 text-center sm:py-16">
        <Bell size={24} className="mx-auto mb-3 text-[var(--muted)]" aria-hidden />
        <p className="text-sm font-medium">{t(unreadOnly ? "notifications.noUnreadNotifications" : "notifications.noNotifications")}</p>
        <p className="mt-1 text-[13px] text-[var(--muted)]">
          {t(unreadOnly ? "notifications.allCaughtUp" : "notifications.noNotificationsDescription")}
        </p>
      </div>
    );
  }

  const now = Date.now();
  const formatTime = (date: Date) => {
    const minutes = Math.floor((now - date.getTime()) / 60000);
    if (minutes < 1) return t("notifications.justNow");
    if (minutes < 60) return t("notifications.minutesAgo", { count: minutes });
    if (minutes < 1440) return t("notifications.hoursAgo", { count: Math.floor(minutes / 60) });
    if (minutes < 10080) return t("notifications.daysAgo", { count: Math.floor(minutes / 1440) });
    return date.toLocaleDateString(i18n.language);
  };

  return (
    <ul className="space-y-1">
      {items.map(item => {
        const Icon = icons[item.type] ?? Bell;
        const canOpen = onOpen && (!item.isRead || item.bookmarkId);
        const content = (
          <>
            <span aria-hidden className={`relative mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl ${item.isRead ? "bg-[var(--subtle)] text-[var(--muted)]" : "bg-[var(--selected)] text-[var(--accent)]"}`}>
              <Icon size={17} />
              {!item.isRead && <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-[var(--accent)]" />}
            </span>
            <span className={`min-w-0 flex-1 [overflow-wrap:anywhere] ${onOpen ? "sm:flex sm:items-center sm:gap-3" : ""}`}>
              <span className="block min-w-0 flex-1">
                {!item.isRead && <span className="sr-only">{t("notifications.unread")} </span>}
                <span className={`block text-sm leading-5 ${item.isRead ? "font-medium" : "font-semibold"}`}>{item.title}</span>
                {item.message && <span className="mt-0.5 block text-[13px] leading-5 text-[var(--muted)]">{item.message}</span>}
              </span>
              <time className={`mt-1 block text-xs tabular-nums text-[var(--muted)] ${onOpen ? "sm:mr-2 sm:mt-0 sm:shrink-0" : ""}`} dateTime={item.createdAt.toISOString()}>
                {formatTime(item.createdAt)}
              </time>
            </span>
          </>
        );
        const body = "flex min-w-0 flex-1 items-start gap-3 rounded-[10px] py-3 pl-2 text-left";
        return (
          <li key={item.id} className="flex items-center gap-1 rounded-[10px] pr-1 hover:bg-[var(--subtle)] focus-within:bg-[var(--subtle)]">
            {canOpen ? (
              <button className={body} onClick={() => onOpen(item)}>{content}</button>
            ) : (
              <div className={body}>{content}</div>
            )}
            <div className={`flex shrink-0 items-center ${onOpen ? "max-sm:flex-col sm:w-[calc(2*var(--control-size-compact))] sm:justify-end" : "flex-col"}`}>
              {!item.isRead && (
                <button
                  className="icon-button" onClick={() => inbox.markAsRead(item.id)}
                  aria-label={`${t("notifications.markAsRead")} · ${item.title}`} title={t("notifications.markAsRead")}
                >
                  <Check size={17} />
                </button>
              )}
              <button
                className="icon-button group" onClick={() => inbox.deleteNotification(item.id)}
                aria-label={`${t("notifications.deleteNotification")} · ${item.title}`} title={t("notifications.deleteNotification")}
              >
                <Trash2 size={16} className="group-hover:text-[var(--danger)]" />
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
