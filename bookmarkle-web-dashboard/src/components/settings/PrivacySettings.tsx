import { useTranslation } from "react-i18next";

export const PrivacySettings: React.FC = () => {
  const { t } = useTranslation();

  return (
    <section className="surface p-4 sm:p-5">
      <h2 className="settings-heading">{t("settings.privacy")}</h2>
      <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
        {t("settings.privacyDescription")}
      </p>
    </section>
  );
};
