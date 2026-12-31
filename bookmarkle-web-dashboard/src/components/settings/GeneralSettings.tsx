import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Bookmark, Check, Database, Download, FileCode2, FileJson, House, LayoutDashboard, Upload } from "lucide-react";

interface GeneralSettingsProps {
  defaultPage: string;
  onDefaultPageChange: (page: string) => Promise<void>;
  onExportData: () => void;
  onExportChromeBookmarks: () => void;
  onImportData: () => void;
  onImportChromeBookmarks: () => void;
}

const pages = [
  { value: "dashboard", icon: LayoutDashboard, label: "settings.dashboard" },
  { value: "bookmarks", icon: Bookmark, label: "settings.bookmarkList" },
];

export function GeneralSettings({ defaultPage, onDefaultPageChange, onExportData, onExportChromeBookmarks, onImportData, onImportChromeBookmarks }: GeneralSettingsProps) {
  const { t } = useTranslation();
  const [saving, setSaving] = useState(false);
  const formats = [
    { name: "JSON", icon: FileJson, description: t("settings.jsonFormat"), upload: onImportData, download: onExportData },
    { name: "HTML", icon: FileCode2, description: t("settings.exportChromeBookmarksDescription"), upload: onImportChromeBookmarks, download: onExportChromeBookmarks },
  ];
  return (
    <div className="space-y-4">
      <section className="surface p-4 sm:p-5">
        <h2 className="settings-heading"><House size={18} />{t("settings.mainPage")}</h2>
        <p className="mt-1.5 text-sm text-[var(--muted)]">{t("settings.mainPageDescription")}</p>
        <div aria-busy={saving} className="mt-5 grid gap-3 sm:grid-cols-2">
          {pages.map(({ value, icon: Icon, label }) => (
            <button key={value} aria-pressed={defaultPage === value} className="settings-choice gap-3 sm:p-4" disabled={saving}
              onClick={async () => {
                if (defaultPage === value) return;
                setSaving(true);
                try { await onDefaultPageChange(value); } finally { setSaving(false); }
              }}>
              <Icon size={19} className="shrink-0" />{t(label)}
              {defaultPage === value && <Check className="ml-auto shrink-0" size={17} />}
            </button>
          ))}
        </div>
      </section>
      <section className="surface p-4 sm:p-5">
        <h2 className="settings-heading"><Database size={18} />{t("settings.dataManagement")}</h2>
        <div className="mt-2 divide-y divide-[var(--rule)]">
          {formats.map(({ name, icon: Icon, description, upload, download }) => (
            <div key={name} className="flex flex-wrap items-center gap-3 py-4 last:pb-0">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[var(--subtle)] text-[var(--muted)]"><Icon size={20} /></span>
              <div className="min-w-0 flex-[1_1_10rem]"><h3 className="text-sm font-semibold">{name}</h3><p className="text-[13px] text-[var(--muted)]">{description}</p></div>
              <div className="flex flex-wrap gap-2 max-sm:w-full">
                <button className="tool-button max-sm:flex-1 max-sm:px-2" aria-label={`${name} ${t("settings.import")}`} onClick={upload}><Upload size={15} />{t("settings.import")}</button>
                <button className="tool-button max-sm:flex-1 max-sm:px-2" aria-label={`${name} ${t("settings.export")}`} onClick={download}><Download size={15} />{t("settings.export")}</button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
