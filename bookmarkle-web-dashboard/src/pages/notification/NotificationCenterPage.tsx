import React, { useState, useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { useAuthStore } from "../../stores";
import { useNotifications } from "../../hooks/notification/useNotifications";
import { Drawer } from "../../components/layout/Drawer";
import {
  getUserNotificationSettings,
  setUserNotificationSettings,
  db,
} from "../../firebase";
import { doc, onSnapshot } from "firebase/firestore";
import { ArrowLeft, SlidersHorizontal, Trash2 } from "lucide-react";
import { NotificationActions, NotificationList } from "../../components/notifications/NotificationList";
import { NotificationSettings } from "../../components/settings/NotificationSettings";
import { useNavigate } from "react-router-dom";
import {
  getNotificationPermission,
  requestNotificationPermission,
} from "../../utils/browserNotifications";
import type { Notification } from "../../types";

type FilterTab = "all" | "unread";

function groupByDate(notifications: Notification[], t: (k: string) => string) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfWeek = new Date(startOfToday);
  startOfWeek.setDate(startOfToday.getDate() - 6);

  const today: Notification[] = [];
  const thisWeek: Notification[] = [];
  const older: Notification[] = [];

  for (const n of notifications) {
    const d = n.createdAt;
    if (d >= startOfToday) today.push(n);
    else if (d >= startOfWeek) thisWeek.push(n);
    else older.push(n);
  }

  const groups: { label: string; items: Notification[] }[] = [];
  if (today.length > 0)    groups.push({ label: t("notifications.today"),    items: today });
  if (thisWeek.length > 0) groups.push({ label: t("notifications.thisWeek"), items: thisWeek });
  if (older.length > 0)    groups.push({ label: t("notifications.older"),    items: older });
  return groups;
}

export const NotificationCenterPage: React.FC = () => {
  const { t } = useTranslation();
  const user = useAuthStore(state => state.user);
  const navigate = useNavigate();
  const inbox = useNotifications(user?.uid || "");
  const { notifications, unreadCount, loading, markAsRead, deleteReadNotifications } = inbox;
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [activeTab, setActiveTab] = useState<FilterTab>("all");

  const getInitialNotificationsSetting = () => {
    const saved = localStorage.getItem("notifications");
    if (saved !== null) return JSON.parse(saved);
    const legacy = localStorage.getItem("bookmarkNotifications");
    if (legacy !== null) return JSON.parse(legacy);
    return true;
  };

  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean | null>(
    getInitialNotificationsSetting
  );
  const [systemNotificationsEnabled, setSystemNotificationsEnabled] = useState<boolean | null>(() => {
    const saved = localStorage.getItem("systemNotifications");
    return saved !== null ? JSON.parse(saved) : getInitialNotificationsSetting();
  });
  const [browserPermission, setBrowserPermission] = useState(
    () => getNotificationPermission()
  );

  // Firestore 설정 실시간 동기화
  useEffect(() => {
    if (!user?.uid) return;
    const settingsRef = doc(db, "users", user.uid, "settings", "main");
    const unsubscribe = onSnapshot(settingsRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        const noti = data.notifications ?? data.bookmarkNotifications ?? true;
        const sys  = data.systemNotifications ?? noti;
        setNotificationsEnabled(noti);
        setSystemNotificationsEnabled(noti ? sys : false);
        localStorage.setItem("notifications", JSON.stringify(noti));
        localStorage.setItem("bookmarkNotifications", JSON.stringify(noti));
        localStorage.setItem("systemNotifications", JSON.stringify(noti ? sys : false));
      }
      setBrowserPermission(getNotificationPermission());
    }, (err) => {
      const e = err as { code?: string };
      if (e?.code === "permission-denied" || e?.code === "unauthenticated") return;
      if (user?.uid) {
        getUserNotificationSettings(user.uid).then((s) => {
          const noti = s.notifications ?? s.bookmarkNotifications;
          if (noti !== undefined) {
            setNotificationsEnabled(noti);
            localStorage.setItem("notifications", JSON.stringify(noti));
          }
        }).catch(() => {});
      }
    });
    return () => unsubscribe();
  }, [user?.uid]);

  useEffect(() => {
    if (browserPermission.denied && systemNotificationsEnabled) {
      setSystemNotificationsEnabled(false);
      localStorage.setItem("systemNotifications", JSON.stringify(false));
      if (user?.uid) setUserNotificationSettings(user.uid, { systemNotifications: false });
      toast.error(t("notifications.permissionDenied"));
    }
  }, [browserPermission.denied, systemNotificationsEnabled, user?.uid, t]);

  useEffect(() => {
    const onFocus = () => setBrowserPermission(getNotificationPermission());
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  const handleNotificationToggle = async () => {
    if (notificationsEnabled === null) return;
    const next = !notificationsEnabled;
    setNotificationsEnabled(next);
    localStorage.setItem("notifications", JSON.stringify(next));
    localStorage.setItem("bookmarkNotifications", JSON.stringify(next));
    if (!next) {
      setSystemNotificationsEnabled(false);
      localStorage.setItem("systemNotifications", JSON.stringify(false));
    }
    if (user?.uid) {
      await setUserNotificationSettings(user.uid, {
        notifications: next,
        bookmarkNotifications: next,
        systemNotifications: next ? (systemNotificationsEnabled ?? false) : false,
      }).catch(() => {
        setNotificationsEnabled(!next);
        localStorage.setItem("notifications", JSON.stringify(!next));
      });
    }
    window.dispatchEvent(new CustomEvent("notificationsChanged", { detail: { enabled: next } }));
    window.dispatchEvent(new CustomEvent("bookmarkNotificationsChanged", { detail: { enabled: next } }));
    toast.success(`${t("notifications.bookmarkNotifications")} ${next ? t("notifications.enable") : t("notifications.disable")}`);
  };

  const handleSystemNotificationToggle = async () => {
    if (systemNotificationsEnabled === null || !notificationsEnabled) {
      if (!notificationsEnabled) toast.error(t("notifications.enableBookmarkFirst"));
      return;
    }
    if (!systemNotificationsEnabled) {
      const ok = await requestNotificationPermission();
      const perm = getNotificationPermission();
      setBrowserPermission(perm);
      if (!ok || !perm.granted) {
        toast.error(t("notifications.permissionDenied"));
        return;
      }
    }
    const next = !systemNotificationsEnabled;
    setSystemNotificationsEnabled(next);
    localStorage.setItem("systemNotifications", JSON.stringify(next));
    if (user?.uid) {
      await setUserNotificationSettings(user.uid, { systemNotifications: next }).catch(() => {
        setSystemNotificationsEnabled(!next);
        localStorage.setItem("systemNotifications", JSON.stringify(!next));
      });
    }
    window.dispatchEvent(new CustomEvent("systemNotificationsChanged", { detail: { enabled: next } }));
    toast.success(`${t("notifications.systemNotifications")} ${next ? t("notifications.enable") : t("notifications.disable")}`);
  };

  const handleNotificationClick = async (n: Notification) => {
    if (!n.isRead) await markAsRead(n.id);
    if (n.bookmarkId) navigate(`/bookmarks?highlight=${n.bookmarkId}`);
  };

  const filtered = useMemo(() =>
    activeTab === "unread" ? notifications.filter(n => !n.isRead) : notifications,
    [notifications, activeTab]
  );

  const groups = useMemo(() => groupByDate(filtered, t), [filtered, t]);

  return (
    <Drawer>
      <div className="workspace-page">
        <header className="mb-5 flex flex-wrap items-center gap-2 sm:mb-6">
          <button className="icon-button -ml-2" aria-label={t("common.back")} title={t("common.back")} onClick={() => navigate(-1)}>
            <ArrowLeft size={18} />
          </button>
          <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{t("notifications.center")}</h1>
          <button
            className="tool-button ml-auto aria-expanded:bg-[var(--selected)] aria-expanded:text-[var(--accent)] lg:hidden"
            aria-controls="notification-settings" aria-expanded={settingsOpen}
            aria-label={t("notifications.settings")} title={t("notifications.settings")}
            onClick={() => setSettingsOpen(open => !open)}
          >
            <SlidersHorizontal size={16} />
            <span className="hidden min-[380px]:inline">{t("notifications.settings")}</span>
          </button>
        </header>

        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_18rem] xl:grid-cols-[minmax(0,1fr)_22rem] xl:gap-5">
          <aside
            id="notification-settings"
            aria-label={t("notifications.settings")}
            className={`min-w-0 lg:sticky lg:top-4 lg:col-start-2 lg:row-start-1 lg:block ${settingsOpen ? "" : "hidden"}`}
          >
            <NotificationSettings
              notifications={notificationsEnabled === true}
              systemNotifications={systemNotificationsEnabled === true}
              browserNotificationPermission={browserPermission}
              onNotificationToggle={handleNotificationToggle}
              onSystemNotificationToggle={handleSystemNotificationToggle}
            />
          </aside>

          <section className="surface lg:col-start-1 lg:row-start-1" aria-label={t("notifications.title")}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] p-3 sm:px-5 sm:py-4">
              <div className="flex flex-wrap gap-1 rounded-xl bg-[var(--subtle)] p-1">
                {(["all", "unread"] as const).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    aria-pressed={activeTab === tab}
                    className="control-target flex items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-[var(--muted)] hover:text-[var(--ink)] aria-pressed:bg-[var(--panel)] aria-pressed:text-[var(--ink)] aria-pressed:shadow-sm sm:px-3"
                  >
                    {t(`notifications.${tab}`)}
                    {!loading && (
                      <span className={`text-xs tabular-nums ${tab === "unread" && unreadCount ? "font-semibold text-[var(--accent)]" : "text-[var(--muted)]"}`}>
                        {tab === "all" ? notifications.length : unreadCount}
                      </span>
                    )}
                  </button>
                ))}
              </div>
              <NotificationActions inbox={inbox} />
            </div>

            {groups.length === 0 ? (
              <NotificationList inbox={inbox} items={filtered} unreadOnly={activeTab === "unread"} />
            ) : groups.map(({ label, items }) => (
              <section key={label} className="px-2 pb-2 pt-4 sm:px-3">
                <h2 className="mb-1 px-2 text-sm font-semibold text-[var(--muted)]">{label}</h2>
                <NotificationList inbox={inbox} items={items} onOpen={handleNotificationClick} />
              </section>
            ))}

            {filtered.length > 0 && notifications.length > unreadCount && (
              <div className="flex justify-end border-t border-[var(--rule)] px-3 py-2 sm:px-5">
                <button
                  className="control-target flex items-center gap-2 rounded-lg px-2 text-sm font-medium text-[var(--muted)] hover:bg-[var(--subtle)] hover:text-[var(--danger)]"
                  onClick={deleteReadNotifications}
                >
                  <Trash2 size={15} />{t("notifications.deleteAllRead")}
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </Drawer>
  );
};
