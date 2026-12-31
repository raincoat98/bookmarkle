import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, Bell, X } from "lucide-react";
import { NotificationActions, NotificationList } from "../notifications/NotificationList";
import { SettingsSwitch } from "../settings/SettingsSwitch";
import { useNotifications } from "../../hooks/notification/useNotifications";
import { useNotificationSetting } from "../../hooks/notification/useNotificationSetting";

interface NotificationDropdownProps {
  userId: string | undefined;
  isMobile: boolean;
}

export const NotificationDropdown: React.FC<NotificationDropdownProps> = ({
  userId,
  isMobile,
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const inbox = useNotifications(userId || "");
  const { unreadCount } = inbox;
  const triggerRef = useRef<HTMLButtonElement>(null);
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
      if (event.key === "Escape") {
        setIsOpen(false);
        triggerRef.current?.focus();
      }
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
    if (!enabled || isMobile) setIsOpen(false);
  }, [enabled, isMobile]);

  if (!enabled) return null;

  return (
    <div ref={dropdownRef} className="relative">
      <button
        ref={triggerRef}
        aria-expanded={isMobile ? undefined : isOpen}
        onClick={() => {
          if (isMobile) {
            navigate("/notifications");
          } else {
            setIsOpen((prev) => !prev);
          }
        }}
        className="icon-button relative"
        aria-label={unreadCount ? t("notifications.unreadCount", { count: unreadCount }) : t("notifications.title")}
        title={t("notifications.title")}
      >
        <Bell size={19} />
        {unreadCount > 0 && (
          <span className="absolute right-0 top-0 grid h-4 min-w-4 place-items-center rounded-full bg-[var(--action)] px-1 text-[11px] font-semibold tabular-nums text-[var(--on-action)]">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && !isMobile && (
        <section
          aria-label={t("notifications.title")}
          className="surface absolute right-0 top-full z-50 mt-2 flex max-h-[min(36rem,70dvh)] w-96 max-w-[calc(100vw-2rem)] flex-col overflow-y-auto overscroll-contain shadow-lg"
        >
          <header className="flex shrink-0 items-center gap-1 border-b border-[var(--rule)] py-2 pl-4 pr-2">
            <h2 className="settings-heading mr-auto">{t("notifications.title")}</h2>
            <NotificationActions inbox={inbox} compact />
            <button
              onClick={() => {
                setIsOpen(false);
                triggerRef.current?.focus();
              }}
              aria-label={t("common.close")} className="icon-button"
            >
              <X size={17} />
            </button>
          </header>
          <div className="min-h-24 overflow-y-auto overscroll-contain p-2">
            <NotificationList inbox={inbox} items={inbox.notifications} />
          </div>
          <footer className="shrink-0 border-t border-[var(--rule)] px-4 py-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium">{t("notifications.bookmarkNotifications")}</p>
                <p className="mt-0.5 break-keep text-pretty text-[13px] text-[var(--muted)]">{t("notifications.bookmarkNotificationsDescription")}</p>
              </div>
              <SettingsSwitch label={t("notifications.bookmarkNotifications")} checked={enabled} onChange={toggle} />
            </div>
            <Link to="/notifications" className="tool-button mt-3 w-full">
              {t("notifications.viewCenter")} <ArrowRight size={15} />
            </Link>
          </footer>
        </section>
      )}
    </div>
  );
};
