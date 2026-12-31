import React, { useState } from "react";
import { LoaderCircle, MapPin, Search, Navigation } from "lucide-react";
import { WeatherDialog } from "./WeatherModals";
import { useTranslation } from "react-i18next";
import type {
  LocationSearchResult,
  OpenWeatherGeocodeResult,
} from "./weatherTypes";

interface LocationSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectLocation: (location: {
    lat: number;
    lon: number;
    city: string;
  }) => Promise<void>;
}

export const LocationSearchModal: React.FC<LocationSearchModalProps> = ({
  isOpen,
  onClose,
  onSelectLocation,
}) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? "ko";
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<LocationSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmTimeout, setConfirmTimeout] = useState(false);

  const handleClose = () => {
    setSearchQuery("");
    setSearchResults([]);
    setIsSearching(false);
    setSaving(false);
    setError(null);
    setConfirmTimeout(false);
    onClose();
  };

  const searchLocation = async (query: string) => {
    if (!query.trim()) { setSearchResults([]); return; }
    setIsSearching(true);
    setError(null);
    try {
      const API_KEY = import.meta.env.VITE_OPENWEATHER_API_KEY;
      if (!API_KEY) throw new Error("API 키 없음");
      const res = await fetch(
        `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(query)}&limit=5&appid=${API_KEY}`
      );
      if (!res.ok) throw new Error("검색 실패");
      const data = (await res.json()) as OpenWeatherGeocodeResult[];
      setSearchResults(
        data.map((item) => ({
          name: item.local_names?.[locale] || item.name,
          lat: item.lat,
          lon: item.lon,
          country: item.country,
          state: item.state,
        }))
      );
    } catch {
      setSearchResults([]);
      setError(t("weather.locationFetchError"));
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectLocation = async (location: LocationSearchResult) => {
    setSaving(true);
    try {
      const cityName = `${location.name}${location.state ? `, ${location.state}` : ""}${location.country ? `, ${location.country}` : ""}`;
      await onSelectLocation({ lat: location.lat, lon: location.lon, city: cityName });
      handleClose();
    } catch {
      setError(t("weather.locationSaveError") ?? "위치 저장 중 오류가 발생했습니다.");
    } finally {
      setSaving(false);
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError(t("weather.geolocationNotSupported") ?? "이 브라우저는 위치 서비스를 지원하지 않습니다.");
      return;
    }
    setIsSearching(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const API_KEY = import.meta.env.VITE_OPENWEATHER_API_KEY;
          if (!API_KEY) throw new Error("API 키 없음");
          const res = await fetch(
            `https://api.openweathermap.org/geo/1.0/reverse?lat=${position.coords.latitude}&lon=${position.coords.longitude}&limit=1&appid=${API_KEY}`
          );
          if (!res.ok) throw new Error("역지오코딩 실패");
          const data = (await res.json()) as OpenWeatherGeocodeResult[];
          const loc = data[0];
          const name = loc ? (loc.local_names?.[locale] || loc.name) : t("weather.currentLocation");
          await onSelectLocation({
            lat: position.coords.latitude,
            lon: position.coords.longitude,
            city: name + (loc?.country ? `, ${loc.country}` : ""),
          });
          handleClose();
        } catch {
          setError(t("weather.locationFetchError") ?? "위치 정보를 가져올 수 없습니다.");
        } finally {
          setIsSearching(false);
        }
      },
      (err) => {
        setIsSearching(false);
        if (err.code === err.TIMEOUT) {
          setConfirmTimeout(true);
        } else if (err.code === err.PERMISSION_DENIED) {
          setError(t("weather.geolocationPermissionDenied") ?? "위치 권한이 거부되었습니다.");
        } else {
          setError(t("weather.geolocationError") ?? "위치 정보를 가져올 수 없습니다.");
        }
      },
      { timeout: 20000, enableHighAccuracy: false, maximumAge: 60000 }
    );
  };

  const handleUseDefaultLocation = async () => {
    setConfirmTimeout(false);
    setSaving(true);
    try {
      const city = locale === "en" ? "Seoul Station, South Korea" : locale === "ja" ? "ソウル駅, 韓国" : "서울역, 대한민국";
      await onSelectLocation({ lat: 37.5547, lon: 126.9706, city });
      handleClose();
    } catch {
      setError(t("weather.locationSaveError"));
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <WeatherDialog title={t("weather.changeLocation")} onClose={handleClose}>
      <label className="block text-sm font-medium">
        {t("weather.searchLocation")}
        <span className="relative mt-2 block">
          <input
            type="search"
            value={searchQuery}
            disabled={saving}
            onChange={(event) => {
              setSearchQuery(event.target.value);
              searchLocation(event.target.value);
            }}
            placeholder={t("weather.searchPlaceholder")}
            className="min-h-[var(--control-size)] w-full rounded-lg border border-[var(--rule)] bg-[var(--panel)] pl-9 pr-3 font-normal text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline focus:outline-2 focus:outline-offset-2 focus:outline-[var(--accent)] disabled:cursor-wait disabled:opacity-60"
          />
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[var(--muted)]" />
        </span>
      </label>

      <button
        type="button"
        onClick={handleUseCurrentLocation}
        disabled={isSearching || saving}
        className="tool-button w-full justify-center gap-2 whitespace-normal text-center disabled:cursor-wait disabled:opacity-60"
      >
        <Navigation size={16} className="shrink-0" aria-hidden="true" />
        {t("weather.useCurrentLocation")}
      </button>

      {error && (
        <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>
      )}

      {confirmTimeout && (
        <div className="space-y-3 rounded-lg bg-[var(--subtle)] p-3 text-sm">
          <p>{t("weather.geolocationTimeout")}. {t("weather.useDefaultLocation")}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setConfirmTimeout(false)} className="tool-button button-large flex-1 justify-center">
              {t("common.cancel")}
            </button>
            <button type="button" onClick={handleUseDefaultLocation} className="primary-button button-large flex-1 justify-center">
              {t("common.confirm")}
            </button>
          </div>
        </div>
      )}

      {isSearching || saving ? (
        <p role="status" className="flex items-center justify-center gap-2 py-4 text-sm text-[var(--muted)]">
          <LoaderCircle aria-hidden="true" size={18} className="motion-safe:animate-spin" />
          {saving ? t("common.processing") : t("weather.searching")}
        </p>
      ) : searchResults.length > 0 ? (
        <ul className="divide-y divide-[var(--rule)]">
          {searchResults.map((result) => (
            <li key={`${result.lat}:${result.lon}`}>
              <button
                type="button"
                onClick={() => handleSelectLocation(result)}
                className="control-target flex w-full items-center gap-3 rounded-lg px-2 py-3 text-left text-sm hover:bg-[var(--subtle)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] active:bg-[var(--selected)]"
              >
                <MapPin aria-hidden="true" size={16} className="shrink-0 text-[var(--muted)]" />
                <span className="min-w-0 font-medium [overflow-wrap:anywhere]">
                  {result.name}{result.state && `, ${result.state}`}
                  {result.country && <span className="ml-2 text-xs font-normal text-[var(--muted)]">{result.country}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : !error && searchQuery.trim() && (
        <p role="status" className="py-4 text-center text-sm text-[var(--muted)]">{t("weather.noResults")}</p>
      )}
    </WeatherDialog>
  );
};
