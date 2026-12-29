import {
  Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudMoon, CloudRain,
  CloudSnow, CloudSun, Cloudy, Moon, Sun, type LucideIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";

const icons: Record<string, LucideIcon> = {
  "01d": Sun, "01n": Moon,
  "02d": CloudSun, "02n": CloudMoon,
  "03d": Cloud, "03n": Cloud,
  "04d": Cloudy, "04n": Cloudy,
  "09d": CloudDrizzle, "09n": CloudDrizzle,
  "10d": CloudRain, "10n": CloudRain,
  "11d": CloudLightning, "11n": CloudLightning,
  "13d": CloudSnow, "13n": CloudSnow,
  "50d": CloudFog, "50n": CloudFog,
};

export const WeatherIcon = ({ code, size = 22 }: { code: string; size?: number }) => {
  const Icon = icons[code] ?? Cloud;
  const color = code === "01d" ? "text-amber-600 dark:text-amber-400" : "text-[var(--muted)]";
  return <Icon aria-hidden="true" size={size} strokeWidth={1.7} className={`shrink-0 ${color}`} />;
};

export const SampleLabel = () => {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage;
  return (
    <span className="shrink-0 text-xs font-normal text-[var(--muted)]" title={t("weather.fetchError")}>
      {t("weather.sample", locale === "en" ? "Sample" : locale === "ja" ? "サンプル" : "예시")}
    </span>
  );
};
