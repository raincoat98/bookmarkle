import React, { useState } from "react";
import { ChevronRight, Cloud, Droplets, MapPin, RefreshCw, Settings, Wind } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useWeather } from "./useWeather";
import { WeatherDetailModal } from "./WeatherDetailModal";
import { LocationSearchModal } from "./LocationSearchModal";
import { SampleLabel, WeatherIcon } from "./weatherUtils";

export const WeatherWidget: React.FC = () => {
  const { t } = useTranslation();
  const { weather, weeklyWeather, hourlyWeather, loading, fetchWeather, handleSelectLocation } = useWeather();
  const [modal, setModal] = useState<"forecast" | "location" | null>(null);
  const forecastTitle = `${t("weather.hourlyWeather")} · ${t("weather.weeklyWeather")}`;

  return (
    <div className="relative min-w-0 self-center text-[var(--ink)] [container-type:inline-size]">
      {weather ? (
        <button
          type="button"
          aria-haspopup="dialog"
          title={forecastTitle}
          onClick={() => setModal("forecast")}
          className="group flex w-full flex-col gap-1 rounded-lg text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]"
        >
          <span className="sr-only">{forecastTitle}</span>
          <span className="flex h-9 w-full items-center gap-1.5 pr-20 text-sm font-semibold">
            <MapPin aria-hidden="true" size={16} className="shrink-0 text-[var(--muted)]" />
            <span className="truncate" title={weather.city}>{weather.city}</span>
            {weather.isSample && <SampleLabel />}
          </span>
          <span className="flex min-h-9 w-full items-center gap-2.5">
            <WeatherIcon code={weather.icon} size={30} />
            <span className="text-[28px] font-semibold leading-none tracking-tight tabular-nums">
              {weather.temperature}°C
            </span>
            <span className="min-w-0 text-sm font-medium capitalize [overflow-wrap:anywhere]">
              {weather.description}
            </span>
            <ChevronRight
              aria-hidden="true"
              size={18}
              className="ml-auto shrink-0 text-[var(--muted)] group-hover:text-[var(--accent)] group-active:text-[var(--ink)]"
            />
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] leading-5 tabular-nums text-[var(--muted)] [@container(min-width:24rem)]:gap-x-5">
            <span className="whitespace-nowrap">{t("weather.feelsLike")} {weather.feelsLike}°C</span>
            <span className="inline-flex items-center gap-1" title={t("weather.humidity")}>
              <Droplets size={15} aria-hidden="true" />
              <span className="sr-only [@container(min-width:22rem)]:not-sr-only">{t("weather.humidity")}</span>
              {weather.humidity}%
            </span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap" title={t("weather.windSpeed")}>
              <Wind size={15} aria-hidden="true" />
              <span className="sr-only [@container(min-width:22rem)]:not-sr-only">{t("weather.windSpeed")}</span>
              {weather.windSpeed} km/h
            </span>
          </span>
        </button>
      ) : (
        <div className="flex min-h-[104px] items-center gap-2 text-sm text-[var(--muted)]" role="status">
          <Cloud size={22} aria-hidden="true" />
          {loading ? t("weather.loading") : t("weather.noWeatherData")}
        </div>
      )}

      <div className="absolute -right-1 top-0 flex">
        <button
          type="button"
          className="icon-button disabled:cursor-wait disabled:opacity-60"
          onClick={fetchWeather}
          disabled={loading}
          aria-label={t("weather.refreshLocation")}
          title={t("weather.refreshLocation")}
        >
          <RefreshCw size={16} aria-hidden="true" className={loading ? "motion-safe:animate-spin" : ""} />
        </button>
        <button
          type="button"
          className="icon-button"
          aria-haspopup="dialog"
          onClick={() => setModal("location")}
          aria-label={t("weather.changeLocation")}
          title={t("weather.changeLocation")}
        >
          <Settings size={16} aria-hidden="true" />
        </button>
      </div>

      {weather && (
        <WeatherDetailModal
          isOpen={modal === "forecast"}
          onClose={() => setModal(null)}
          weeklyWeather={weeklyWeather}
          hourlyWeather={hourlyWeather}
          city={weather.city}
        />
      )}
      <LocationSearchModal
        isOpen={modal === "location"}
        onClose={() => setModal(null)}
        onSelectLocation={handleSelectLocation}
      />
    </div>
  );
};
