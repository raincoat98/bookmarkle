import React, { useState } from "react";
import { ChevronRight, Cloud, Droplets, MapPin, RefreshCw, Settings, Thermometer, Wind } from "lucide-react";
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
    <div className="relative min-w-0 self-center text-[var(--ink)] [container-type:inline-size] [--weather-actions-width:calc(2*var(--control-size-compact)_+_0.25rem)]">
      {weather ? (
        <button
          type="button"
          aria-haspopup="dialog"
          title={forecastTitle}
          onClick={() => setModal("forecast")}
          className="control-target group block w-full rounded-lg text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]"
        >
          <span className="sr-only">{forecastTitle}</span>
          <span className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3">
            <span className="col-span-2 row-start-1 flex min-h-[var(--control-size-compact)] min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 py-1 pr-[var(--weather-actions-width)] text-sm font-medium [@container(min-width:24rem)]:col-span-1 [@container(min-width:24rem)]:col-start-2">
              <span className="flex min-w-0 items-start gap-1.5">
                <MapPin aria-hidden="true" size={14} className="mt-0.5 shrink-0 text-[var(--muted)]" />
                <span className="[overflow-wrap:anywhere]">{weather.city}</span>
              </span>
              {weather.isSample && <SampleLabel />}
            </span>
            <span className="col-start-1 row-start-2 grid size-12 place-items-center rounded-2xl bg-[var(--subtle)] [@container(min-width:24rem)]:row-span-2 [@container(min-width:24rem)]:row-start-1">
              <WeatherIcon code={weather.icon} size={28} />
            </span>
            <span className="col-start-2 row-start-2 flex min-h-9 items-center gap-2">
              <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2.5 gap-y-1">
                <span className="whitespace-nowrap text-[32px] font-semibold leading-none tracking-tight tabular-nums">
                  {weather.temperature}<span className="ml-0.5 text-base font-medium text-[var(--muted)]">°C</span>
                </span>
                <span className="min-w-0 text-sm font-medium capitalize leading-snug [overflow-wrap:anywhere]">
                  {weather.description}
                </span>
              </span>
              <span className="grid size-8 shrink-0 place-items-center rounded-lg text-[var(--muted)] group-hover:bg-[var(--subtle)] group-hover:text-[var(--accent)] group-active:bg-[var(--selected)]">
                <ChevronRight aria-hidden="true" size={17} />
              </span>
            </span>
          </span>
          <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[var(--rule)] pt-2 text-[13px] leading-5 tabular-nums text-[var(--muted)] [@container(min-width:24rem)]:gap-x-4">
            <span className="inline-flex items-center gap-1 whitespace-nowrap" title={t("weather.feelsLike")}>
              <Thermometer size={14} aria-hidden="true" />
              <span className="sr-only [@container(min-width:18rem)]:not-sr-only">{t("weather.feelsLike")}</span>
              <span className="font-medium text-[var(--ink)]">{weather.feelsLike}°C</span>
            </span>
            <span className="inline-flex items-center gap-1" title={t("weather.humidity")}>
              <Droplets size={14} aria-hidden="true" />
              <span className="sr-only [@container(min-width:22rem)]:not-sr-only">{t("weather.humidity")}</span>
              <span className="font-medium text-[var(--ink)]">{weather.humidity}%</span>
            </span>
            <span className="inline-flex items-center gap-1 whitespace-nowrap" title={t("weather.windSpeed")}>
              <Wind size={14} aria-hidden="true" />
              <span className="sr-only [@container(min-width:22rem)]:not-sr-only">{t("weather.windSpeed")}</span>
              <span className="font-medium text-[var(--ink)]">{weather.windSpeed} km/h</span>
            </span>
          </span>
        </button>
      ) : (
        <div className="flex min-h-[109px] items-center gap-3 pt-[var(--control-size-compact)] text-sm text-[var(--muted)]" role="status">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[var(--subtle)]">
            <Cloud size={24} aria-hidden="true" />
          </span>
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
