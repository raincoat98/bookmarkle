import { useTranslation } from "react-i18next";
import type { i18n as I18nType } from "i18next";
import { Sun, Moon, Monitor, Check, Palette, Globe } from "lucide-react";

interface AppearanceSettingsProps {
  theme: string;
  onThemeChange: (theme: "light" | "dark" | "auto") => void;
  i18n: I18nType;
}

const THEMES = [
  { value: "light", icon: Sun, labelKey: "settings.themeLight" },
  { value: "dark", icon: Moon, labelKey: "settings.themeDark" },
  { value: "auto", icon: Monitor, labelKey: "settings.themeSystem" },
] as const;

const LANGUAGES = [
  { code: "ko", label: "한국어" },
  { code: "en", label: "English" },
  { code: "ja", label: "日本語" },
] as const;

export const AppearanceSettings: React.FC<AppearanceSettingsProps> = ({
  theme,
  onThemeChange,
  i18n,
}) => {
  const { t } = useTranslation();

  return (
    <div className="space-y-4">
      <section className="surface p-4 sm:p-5">
        <h2 className="settings-heading"><Palette size={18} />{t("settings.theme")}</h2>
        <div className="mt-4 grid gap-2 sm:grid-cols-3">
          {THEMES.map(({ value, icon: Icon, labelKey }) => (
            <button
              key={value}
              aria-pressed={theme === value}
              onClick={() => onThemeChange(value)}
              className="settings-choice justify-start gap-3 sm:flex-col sm:justify-center sm:py-5"
            >
              <Icon size={20} className={`shrink-0 ${theme === value ? "text-[var(--accent)]" : "text-[var(--muted)]"}`} />
              <span>{t(labelKey)}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="surface p-4 sm:p-5">
        <h2 className="settings-heading"><Globe size={18} />{t("settings.language")}</h2>
        <div className="mt-3 divide-y divide-[var(--rule)]">
          {LANGUAGES.map(({ code, label }) => (
            <button
              key={code}
              onClick={() => i18n.changeLanguage(code)}
              className="control-target flex w-full items-center justify-between py-3 text-left hover:bg-[var(--subtle)] rounded-lg px-2 transition-colors"
              aria-pressed={i18n.resolvedLanguage === code}
            >
              <span lang={code} className="text-sm font-medium">{label}</span>
              {i18n.resolvedLanguage === code && <Check size={16} className="text-[var(--accent)]" />}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
