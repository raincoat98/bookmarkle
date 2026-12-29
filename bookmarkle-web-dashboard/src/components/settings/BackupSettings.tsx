import React, { useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { RotateCcw, Trash2, Download, Shield, RefreshCw, Plus, History } from "lucide-react";
import type { BackupSettings as BackupSettingsType, BackupStatus, BackupListItem } from "../../utils/backup";
import { downloadBackupAsFile } from "../../utils/backup";
import { SettingsSwitch } from "./SettingsSwitch";

interface BackupSettingsProps {
  backupSettings: BackupSettingsType;
  backupStatus: BackupStatus;
  backups: BackupListItem[];
  currentChecksum?: string;
  onAutoBackupToggle: () => void;
  onBackupFrequencyChange: (frequency: "daily" | "weekly" | "monthly") => void;
  onManualBackup: () => void;
  onRefreshBackups: () => void;
  onBackupRestore: (id: string) => void;
  onBackupDelete: (id: string) => void;
}

const FREQUENCIES = [
  { value: "daily", labelKey: "settings.daily" },
  { value: "weekly", labelKey: "settings.weekly" },
  { value: "monthly", labelKey: "settings.monthly" },
] as const;

const TAG_LABEL_KEY: Record<string, string> = {
  manual: "settings.backupManual",
  "pre-restore": "settings.backupSnapshot",
  auto: "settings.backupAuto",
};

export const BackupSettingsComponent: React.FC<BackupSettingsProps> = ({
  backupSettings,
  backupStatus,
  backups,
  currentChecksum,
  onAutoBackupToggle,
  onBackupFrequencyChange,
  onManualBackup,
  onRefreshBackups,
  onBackupRestore,
  onBackupDelete,
}) => {
  const { t } = useTranslation();

  useEffect(() => {
    void onRefreshBackups();
  }, [onRefreshBackups]);

  const lastBackupLabel = useMemo(() => {
    if (!backupStatus.lastBackup) return null;
    try {
      return new Date(backupStatus.lastBackup).toLocaleString();
    } catch {
      return null;
    }
  }, [backupStatus.lastBackup]);

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleString();
    } catch {
      return iso;
    }
  };

  return (
    <div className="space-y-4">
      {/* 보안 안내 */}
      <section className="surface p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <Shield className="w-[18px] h-[18px] text-[var(--muted)] shrink-0 mt-0.5" strokeWidth={1.75} />
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[var(--ink)]">
              {t("settings.backupManagement")}
            </h2>
            <p className="text-[13px] text-[var(--muted)] mt-1 leading-relaxed">
              {t("settings.backupStorageInfo")}
            </p>
          </div>
        </div>
      </section>

      {/* 자동 백업 */}
      <section className="surface p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="settings-heading"><RefreshCw size={18} />{t("settings.autoBackup")}</h2>
            <p className="mt-1.5 text-sm text-[var(--muted)]">{t("settings.autoBackupDescription")}</p>
          </div>
          <SettingsSwitch
            label={t("settings.autoBackupToggle")}
            checked={backupSettings.enabled}
            onChange={onAutoBackupToggle}
          />
        </div>

        {/* 주기 선택 */}
        {backupSettings.enabled && (
          <div className="mt-4">
            <p className="text-[13px] text-[var(--muted)] mb-2">
              {t("settings.autoBackupFrequency")}
            </p>
            <div
              className="inline-flex flex-wrap gap-1 p-1 bg-[var(--subtle)] rounded-[var(--radius-control)]"
              role="radiogroup"
              aria-label={t("settings.autoBackupFrequency")}
            >
              {FREQUENCIES.map(({ value, labelKey }) => {
                const active = backupSettings.frequency === value;
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => onBackupFrequencyChange(value)}
                    className={`tool-button !min-h-[32px] !px-3 ${
                      active
                        ? "!bg-[var(--panel)] !text-[var(--ink)] !border-[var(--rule)]"
                        : "!bg-transparent !border-transparent !text-[var(--muted)]"
                    }`}
                  >
                    {t(labelKey)}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* 백업 목록 */}
      <section className="surface p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-[1_1_13rem]">
            <div className="flex items-center gap-2">
              <History className="w-[18px] h-[18px] text-[var(--muted)] shrink-0" strokeWidth={1.75} />
              <h2 className="text-base font-semibold text-[var(--ink)]">
                {t("settings.backupList")}
              </h2>
            </div>
            <p className="text-[13px] text-[var(--muted)] mt-1 leading-relaxed">
              {t("settings.backupStatusDescription", {
                count: backupStatus.backupCount,
                size: backupStatus.totalSize,
              })}
            </p>
            {lastBackupLabel && (
              <p className="text-[13px] text-[var(--muted)] mt-0.5">
                {t("settings.lastBackup")}: {lastBackupLabel}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onRefreshBackups}
              className="icon-button"
              aria-label={t("settings.refreshBackups")}
              title={t("settings.refreshBackups")}
            >
              <RefreshCw className="w-4 h-4" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={onManualBackup}
              className="primary-button"
            >
              <Plus className="w-4 h-4" strokeWidth={1.75} />
              {t("settings.createNewBackup")}
            </button>
          </div>
        </div>

        <div className="mt-4">
          {backups.length > 0 ? (
            <ul className="space-y-1 max-h-80 overflow-y-auto pr-1 -mr-1">
              {backups.map(({ id, timestamp, data }) => {
                const tag = data.tag ?? "auto";
                const isCurrent =
                  !!currentChecksum && !!data.checksum && data.checksum === currentChecksum;
                return (
                  <li
                    key={id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-control)] py-3 hover:bg-[var(--subtle)] sm:px-3"
                  >
                    <div className="min-w-0 flex-[1_1_13rem]">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-sm font-medium text-[var(--ink)]">
                          {formatDate(timestamp)}
                        </p>
                        <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-full bg-[var(--subtle)] text-[var(--muted)]">
                          {t(TAG_LABEL_KEY[tag] ?? "settings.backupAuto")}
                        </span>
                        {isCurrent && (
                          <span className="text-[11px] font-medium px-1.5 py-0.5 rounded-full bg-[var(--selected)] text-[var(--ink)]">
                            {t("settings.backupCurrent")}
                          </span>
                        )}
                      </div>
                      <p className="text-[13px] text-[var(--muted)] mt-0.5">
                        {t("settings.backupItemDescription", {
                          bookmarkCount: data.bookmarks?.length ?? 0,
                          collectionCount: data.collections?.length ?? 0,
                        })}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        onClick={() => downloadBackupAsFile(data, timestamp)}
                        className="icon-button"
                        aria-label={t("settings.downloadBackupJson")}
                        title={t("settings.downloadBackupJson")}
                      >
                        <Download className="w-4 h-4" strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() => !isCurrent && onBackupRestore(id)}
                        disabled={isCurrent}
                        className="tool-button !min-h-[32px] !px-2.5"
                        title={t("settings.restore")}
                      >
                        <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} />
                        {t("settings.restore")}
                      </button>
                      <button
                        type="button"
                        onClick={() => onBackupDelete(id)}
                        className="tool-button !min-h-[32px] !px-2.5 !text-[var(--danger)]"
                        title={t("common.delete")}
                      >
                        <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                        {t("common.delete")}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <History className="w-5 h-5 text-[var(--muted)] mb-2" strokeWidth={1.75} />
              <p className="text-sm font-medium text-[var(--ink)]">
                {t("settings.noBackups")}
              </p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
