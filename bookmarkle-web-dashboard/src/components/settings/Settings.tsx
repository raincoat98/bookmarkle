import React, { useEffect, useState } from "react";
import {
  useAuthStore,
  useBookmarkStore,
  useCollectionStore,
  useThemeStore,
  useFeatureFlagsStore,
} from "../../stores";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { WorkspaceDialog } from "../common/WorkspaceDialog";
import {
  Settings as SettingsIcon,
  ArrowUpRight,
  ChevronDown,
  X,
  BarChart3,
  Download,
  User,
  Palette,
  Bell,
  Trash2,
  Crown,
} from "lucide-react";
import { useSettings } from "../../hooks/settings/useSettings";
import type { ImportPreviewData } from "../../utils/bookmarkImport";
import { GeneralSettings } from "./GeneralSettings";
import { AccountSettings } from "./AccountSettings";
import { AppearanceSettings } from "./AppearanceSettings";
import { NotificationSettings } from "./NotificationSettings";
import { StatsSettings } from "./StatsSettings";
import { BackupSettingsComponent } from "./BackupSettings";
import { TrashSettings } from "./TrashSettings";
import { SubscriptionSettings } from "./SubscriptionSettings";
import { getUserDefaultPage, auth } from "../../firebase";
import { calcChecksum } from "../../utils/backup";
import type { Bookmark, Collection } from "../../types";

interface SettingsProps {
  onBack: () => void;
  onImportData?: (importData: ImportPreviewData) => Promise<void>;
  onRestoreBackup?: (backupData: {
    bookmarks: Bookmark[];
    collections: Collection[];
  }) => Promise<void>;
  isRestoring?: boolean;
}

export const Settings: React.FC<SettingsProps> = ({
  onBack,
  onImportData,
  onRestoreBackup,
  isRestoring = false,
}) => {
  const { user, logout } = useAuthStore();
  const beta = useFeatureFlagsStore((s) => s.flags.beta);
  const { rawBookmarks } = useBookmarkStore();
  const { collections } = useCollectionStore();
  const { theme, setTheme } = useThemeStore();
  const { t } = useTranslation();

  const {
    notifications,
    systemNotifications,
    browserNotificationPermission,
    backupSettings,
    backupStatus,
    backups,
    defaultPage,
    setDefaultPage,
    showImportModal,
    importData,
    restoreConfirm,
    deleteConfirm,
    showDeleteAccountModal,
    setShowDeleteAccountModal,
    deletionStatus,
    fileInputRef,
    handleThemeChange,
    handleNotificationToggle,
    handleSystemNotificationToggle,
    handleAutoBackupToggle,
    handleBackupFrequencyChange,
    handleManualBackup,
    handleBackupRestore,
    handleConfirmRestore,
    handleCancelRestore,
    handleBackupDelete,
    handleConfirmDelete,
    handleCancelDelete,
    handleDefaultPageChange,
    handleExportData,
    handleExportChromeBookmarks,
    handleImportData,
    handleImportChromeBookmarks,
    handleFileUpload,
    handleChromeBookmarkFileUpload,
    handleConfirmImport,
    handleCancelImport,
    handleUpdateProfile,
    handleDeleteAccount,
    handleConfirmDeleteAccount,
    handleCancelDeletion,
    handleNavigateToNotifications,
    syncBackups,
    i18n,
    chromeBookmarkFileInputRef,
  } = useSettings({
    user,
    rawBookmarks,
    collections,
    setTheme,
    onImportData,
    onRestoreBackup,
    isRestoring,
  });

  useEffect(() => {
    if (!user?.uid || auth.currentUser?.uid !== user.uid) return;
    let current = true;
    getUserDefaultPage(user.uid).then((page) => {
      if (current && page) setDefaultPage(page);
    });
    return () => { current = false; };
  }, [user?.uid, setDefaultPage]);

  const [params, setParams] = useSearchParams();
  const tabs = [
    { id: "general", label: t("settings.general"), icon: SettingsIcon },
    { id: "appearance", label: t("settings.appearance"), icon: Palette },
    { id: "notifications", label: t("settings.notifications"), icon: Bell },
    { id: "stats", label: t("settings.statistics"), icon: BarChart3 },
    { id: "backup", label: t("settings.backup"), icon: Download },
    { id: "trash", label: t("settings.trash"), icon: Trash2 },
    { id: "account", label: t("settings.account"), icon: User },
    ...(!beta ? [{ id: "subscription", label: t("settings.subscription"), icon: Crown }] : []),
  ];
  const current = tabs.find((tab) => tab.id === params.get("tab")) ?? tabs[0];
  const activeTab = current.id;
  const renderContent = () => {
    switch (activeTab) {
      case "general":
        return (
          <GeneralSettings
            defaultPage={defaultPage}
            onDefaultPageChange={handleDefaultPageChange}
            onExportData={handleExportData}
            onExportChromeBookmarks={handleExportChromeBookmarks}
            onImportData={handleImportData}
            onImportChromeBookmarks={handleImportChromeBookmarks}
          />
        );
      case "stats":
        return <StatsSettings bookmarks={rawBookmarks} collections={collections} />;
      case "backup":
        return (
          <BackupSettingsComponent
            backupSettings={backupSettings}
            backupStatus={backupStatus}
            backups={backups}
            currentChecksum={calcChecksum(rawBookmarks ?? [], collections ?? [])}
            onAutoBackupToggle={handleAutoBackupToggle}
            onBackupFrequencyChange={handleBackupFrequencyChange}
            onManualBackup={handleManualBackup}
            onRefreshBackups={syncBackups}
            onBackupRestore={handleBackupRestore}
            onBackupDelete={handleBackupDelete}
          />
        );
      case "account":
        return (
          <AccountSettings
            user={user}
            onLogout={logout}
            onUpdateProfile={handleUpdateProfile}
            onDeleteAccount={handleDeleteAccount}
            deletionStatus={deletionStatus}
            onCancelDeletion={handleCancelDeletion}
          />
        );
      case "appearance":
        return <AppearanceSettings theme={theme} onThemeChange={handleThemeChange} i18n={i18n} />;
      case "notifications":
        return (
          <NotificationSettings
            notifications={notifications}
            systemNotifications={systemNotifications}
            browserNotificationPermission={browserNotificationPermission}
            onNotificationToggle={handleNotificationToggle}
            onSystemNotificationToggle={handleSystemNotificationToggle}
            onNavigateToNotifications={handleNavigateToNotifications}
          />
        );
      case "trash":
        return <TrashSettings />;
      case "subscription":
        return !beta ? <SubscriptionSettings user={user} /> : null;
    }
  };

  return (
    <div className="workspace-page">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-2 sm:mb-6">
        <h1 className="text-xl font-semibold tracking-tight sm:text-2xl">{t("settings.title")}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/about" className="tool-button">
            {t("settings.landingPage")} <ArrowUpRight size={15} />
          </Link>
          <button className="icon-button" aria-label={t("common.close")} title={t("common.close")} onClick={onBack}><X size={18} /></button>
        </div>
      </header>
      <div className="grid items-start gap-4 lg:grid-cols-[12rem_minmax(0,1fr)] xl:grid-cols-[14rem_minmax(0,1fr)] xl:gap-5">
        <nav className="surface sticky top-4 hidden p-2 lg:block" aria-label={t("settings.title")}>
          {tabs.map(({ id, label, icon: Icon }) => (
            <React.Fragment key={id}>
              {(id === "stats" || id === "account") && <hr className="mx-2 my-2 border-[var(--rule)]" />}
              <Link
                to={id === "general" ? "/settings" : `?tab=${id}`}
                replace aria-current={activeTab === id ? "page" : undefined}
                className="control-target flex items-center gap-3 rounded-[10px] px-3 py-1 text-sm font-medium text-[var(--muted)] hover:bg-[var(--subtle)] aria-[current=page]:bg-[var(--selected)] aria-[current=page]:text-[var(--accent)]"
              >
                <Icon size={17} className="shrink-0" />{label}
              </Link>
            </React.Fragment>
          ))}
        </nav>
        <label className="relative flex items-center lg:hidden">
          <current.icon size={17} className="pointer-events-none absolute left-3 text-[var(--accent)]" />
          <select
            aria-label={t("settings.title")} value={activeTab}
            onChange={(event) => setParams({ tab: event.target.value }, { replace: true })}
            className="workspace-input appearance-none px-10 font-medium"
          >
            {tabs.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
          </select>
          <ChevronDown size={16} className="pointer-events-none absolute right-3 text-[var(--muted)]" />
        </label>
        <div className="min-w-0">{renderContent()}</div>
      </div>
      <input ref={fileInputRef} type="file" accept=".json" onChange={handleFileUpload} className="hidden" />
      <input ref={chromeBookmarkFileInputRef} type="file" accept=".html" onChange={handleChromeBookmarkFileUpload} className="hidden" />

      {showImportModal && importData && (
        <Confirmation
          title={t("settings.importData")} action={t("settings.import")}
          onClose={handleCancelImport} onConfirm={handleConfirmImport}
        >
          <p className="mb-3 rounded-xl bg-[var(--subtle)] p-3 text-[var(--ink)]">
            {t("settings.backupItemDescription", {
              bookmarkCount: importData.bookmarks.length, collectionCount: importData.collections.length,
            })}
            {importData.exportedAt && ` · ${new Date(importData.exportedAt).toLocaleDateString(i18n.language)}`}
          </p>
          {t("settings.mergeNotice")}
        </Confirmation>
      )}
      {restoreConfirm.open && (
        <Confirmation title={t("settings.backupManagement")} action={t("settings.restore")} danger
          onClose={handleCancelRestore} onConfirm={handleConfirmRestore}>
          {t("settings.restoreWarning")}
        </Confirmation>
      )}
      {deleteConfirm.open && (
        <Confirmation title={t("settings.backupManagement")} action={t("common.delete")} danger
          onClose={handleCancelDelete} onConfirm={handleConfirmDelete}>
          {t("settings.deleteBackupWarning")}
        </Confirmation>
      )}
      {showDeleteAccountModal && (
        <Confirmation title={t("settings.deleteAccount")} action={t("settings.deleteAccount")} danger
          onClose={() => setShowDeleteAccountModal(false)} onConfirm={handleConfirmDeleteAccount}>
          {t("settings.deleteAccountDescription")}
        </Confirmation>
      )}
    </div>
  );
};

interface ConfirmationProps {
  title: string;
  action: string;
  children: React.ReactNode;
  danger?: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

function Confirmation({ title, action, children, danger, onClose, onConfirm }: ConfirmationProps) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  return (
    <WorkspaceDialog title={title} onClose={onClose} busy={busy} compact>
      <div className="text-sm leading-relaxed text-[var(--muted)]">{children}</div>
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <button className="tool-button button-large" disabled={busy} onClick={onClose}>{t("common.cancel")}</button>
        <button
          disabled={busy} className={`${danger ? "danger-button" : "primary-button"} button-large max-w-full whitespace-normal`}
          onClick={async () => {
            setBusy(true);
            try { await onConfirm(); } finally { setBusy(false); }
          }}
        >
          <span className="grid">
            <span className={`col-start-1 row-start-1 ${busy ? "invisible" : ""}`}>{action}</span>
            <span className={`col-start-1 row-start-1 ${busy ? "" : "invisible"}`}>{t("common.processing")}</span>
          </span>
        </button>
      </div>
    </WorkspaceDialog>
  );
}
