import React from "react";
import { MapPin } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { HourlyWeatherData, WeeklyWeatherData } from "./weatherTypes";
import { SampleLabel, WeatherIcon } from "./weatherUtils";
import { WeatherDialog } from "./WeatherModals";

interface WeatherDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  weeklyWeather: WeeklyWeatherData[];
  hourlyWeather: HourlyWeatherData[];
  city: string;
}

export const WeatherDetailModal: React.FC<WeatherDetailModalProps> = ({
  isOpen,
  onClose,
  weeklyWeather,
  hourlyWeather,
  city,
}) => {
  const { t, i18n } = useTranslation();
  if (!isOpen) return null;

  const locale = i18n.resolvedLanguage ?? "ko";
  const time = new Intl.DateTimeFormat(locale, { hour: "numeric", hour12: locale === "en" });
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "short" });
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const getDayName = (dateStr: string) => {
    const date = new Date(`${dateStr}T00:00:00`);
    if (date.toDateString() === today.toDateString()) return t("weather.today");
    if (date.toDateString() === tomorrow.toDateString()) return t("weather.tomorrow");
    return weekday.format(date);
  };

  return (
    <WeatherDialog
      wide
      title={<><MapPin size={18} aria-hidden="true" className="shrink-0 text-[var(--muted)]" />{city}</>}
      onClose={onClose}
    >
      <section>
        <h3 className="mb-3 text-sm font-semibold">{t("weather.hourlyWeather")}</h3>
        {hourlyWeather.length > 0 ? (
          <ol className="grid grid-cols-4 gap-y-2 tabular-nums sm:grid-cols-8">
            {hourlyWeather.map((hour, index) => (
              <li
                key={hour.time}
                className={`flex min-w-0 flex-col items-center gap-2 rounded-lg px-1 py-3 text-center text-xs ${index === 0 ? "bg-[var(--selected)]" : ""}`}
              >
                <time dateTime={hour.time} className={`font-medium ${index === 0 ? "text-[var(--accent)]" : "text-[var(--muted)]"}`}>
                  {time.format(new Date(hour.time))}
                </time>
                <WeatherIcon code={hour.icon} />
                <span className="text-sm font-semibold">{hour.temperature}°</span>
                <span className="max-w-full text-[var(--muted)] [overflow-wrap:anywhere]">{hour.description}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="py-3 text-sm text-[var(--muted)]">{t("weather.noHourlyData")}</p>
        )}
      </section>
      <section className="border-t border-[var(--rule)] pt-4">
        <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold">
          {t("weather.weeklyWeather")}
          {weeklyWeather[0]?.isSample && <SampleLabel />}
        </h3>
        {weeklyWeather.length > 0 ? (
          <ol className="divide-y divide-[var(--rule)] text-sm tabular-nums">
            {weeklyWeather.map((day) => (
              <li key={day.date} className="grid grid-cols-[5rem_auto_minmax(0,1fr)_auto] items-center gap-2 py-3 sm:gap-4">
                <time className="font-medium" dateTime={day.date}>{getDayName(day.date)}</time>
                <WeatherIcon code={day.icon} />
                <span className="text-[var(--muted)] [overflow-wrap:anywhere]">{day.description}</span>
                <span className="whitespace-nowrap font-medium">
                  <span className="text-[var(--muted)]">{day.temperature.min}° / </span>{day.temperature.max}°
                </span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="py-3 text-sm text-[var(--muted)]">{t("weather.noWeatherData")}</p>
        )}
      </section>
    </WeatherDialog>
  );
};
