import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Bell, Monitor, ExternalLink } from "lucide-react";
import type { NotificationPermission } from "../../utils/browserNotifications";
import { SettingsSwitch } from "./SettingsSwitch";
import { WorkspaceDialog } from "../common/WorkspaceDialog";

interface NotificationSettingsProps {
  notifications: boolean;
  systemNotifications: boolean;
  browserNotificationPermission: NotificationPermission;
  onNotificationToggle: () => void;
  onSystemNotificationToggle: () => void;
  onNavigateToNotifications?: () => void;
}

interface RowProps {
  icon: typeof Bell;
  title: string;
  desc?: string;
  hint?: string;
  danger?: boolean;
  children: React.ReactNode;
}

function Row({ icon: Icon, title, desc, hint, danger, children }: RowProps) {
  return (
    <div className="flex items-start justify-between gap-3 py-3">
      <div className="flex items-start gap-3 min-w-0">
        <span className={`flex size-9 shrink-0 items-center justify-center rounded-xl bg-[var(--subtle)] ${danger ? "text-[var(--danger)]" : "text-[var(--muted)]"}`}>
          <Icon size={17} />
        </span>
        <div className="min-w-0 break-keep [overflow-wrap:anywhere]">
          <p className="text-sm font-medium text-[var(--ink)]">{title}</p>
          {desc && <p className="mt-0.5 text-pretty text-[13px] text-[var(--muted)]">{desc}</p>}
          {hint && <p className={`text-xs mt-1 ${danger ? "text-[var(--danger)]" : "text-[var(--muted)]"}`}>{hint}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}

export const NotificationSettings: React.FC<NotificationSettingsProps> = ({
  notifications,
  systemNotifications,
  browserNotificationPermission,
  onNotificationToggle,
  onSystemNotificationToggle,
  onNavigateToNotifications,
}) => {
  const { t } = useTranslation();
  const systemDisabled = !notifications || browserNotificationPermission.denied;
  const [showHelp, setShowHelp] = useState(false);

  return (
    <div className="space-y-4">
      <section className="surface p-4 sm:p-5">
        <h2 className="settings-heading"><Bell size={18} />{t(onNavigateToNotifications ? "settings.notifications" : "notifications.settings")}</h2>
        <div className="mt-3 divide-y divide-[var(--rule)]">
          <Row icon={Bell} title={t("notifications.bookmarkNotifications")} desc={t("notifications.bookmarkNotificationsDescription")}>
            <SettingsSwitch label={t("notifications.bookmarkNotifications")} checked={notifications} onChange={onNotificationToggle} />
          </Row>
          <Row
            icon={Monitor}
            title={t("notifications.systemNotifications")}
            desc={t("notifications.systemNotificationsDescription")}
            hint={!notifications ? t("notifications.enableBookmarkFirst") : browserNotificationPermission.denied ? t("notifications.permissionDenied") : undefined}
            danger={browserNotificationPermission.denied}
          >
            <div className="flex shrink-0 flex-col items-end gap-1">
              <SettingsSwitch label={t("notifications.systemNotifications")} checked={systemNotifications} disabled={systemDisabled} onChange={onSystemNotificationToggle} />
            </div>
          </Row>
          {notifications && browserNotificationPermission.denied && (
            <button type="button" onClick={() => setShowHelp(true)} className="control-target w-full text-left text-sm text-[var(--accent)] hover:underline">
              {t("notifications.permissionHelpButton")}
            </button>
          )}
          {onNavigateToNotifications && (
            <Row icon={ExternalLink} title={t("notifications.center")} desc={t("notifications.centerDescription")}>
              <button onClick={onNavigateToNotifications} className="tool-button min-w-[var(--control-size)] max-sm:px-0" aria-label={t("notifications.viewCenter")} title={t("notifications.viewCenter")}>
                <Bell size={15} />
                <span className="hidden sm:inline">{t("notifications.viewCenter")}</span>
              </button>
            </Row>
          )}
        </div>
      </section>

      {showHelp && (
        <WorkspaceDialog title={t("notifications.permissionHelpTitle")} onClose={() => setShowHelp(false)}>
          <p className="text-sm text-[var(--muted)]">{t("notifications.permissionHelpIntro")}</p>
          <ol className="mt-4 list-decimal space-y-1.5 pl-5 text-sm text-[var(--ink)]">
            <li>{t("notifications.permissionHelpStep1")}</li>
            <li>{t("notifications.permissionHelpStep2")}</li>
            <li>{t("notifications.permissionHelpStep3")}</li>
            <li>{t("notifications.permissionHelpStep4")}</li>
          </ol>
          <div className="mt-5 flex justify-end">
            <button className="primary-button button-large" onClick={() => setShowHelp(false)}>{t("common.close")}</button>
          </div>
        </WorkspaceDialog>
      )}
    </div>
  );
};
