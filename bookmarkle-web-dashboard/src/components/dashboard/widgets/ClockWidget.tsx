import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { WeatherWidget } from "./WeatherWidget";

const ClockFace = () => {
  const { i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? "ko";
  const [now, setNow] = useState(() => new Date());
  const date = useMemo(() => new Intl.DateTimeFormat(locale, { dateStyle: "full" }), [locale]);

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const hour = now.getHours();
  const period = hour < 12
    ? locale === "ko" ? "오전" : locale === "ja" ? "午前" : "AM"
    : locale === "ko" ? "오후" : locale === "ja" ? "午後" : "PM";
  const hours = String(hour % 12 || 12).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  const seconds = String(now.getSeconds()).padStart(2, "0");

  return (
    <div className="flex min-w-0 items-center justify-between gap-3 border-[var(--rule)] border-b pb-3 [@container(max-width:21rem)]:flex-col [@container(max-width:21rem)]:gap-2 [@container(min-width:34rem)]:flex-col [@container(min-width:34rem)]:justify-center [@container(min-width:34rem)]:border-b-0 [@container(min-width:34rem)]:border-r [@container(min-width:34rem)]:pb-0 [@container(min-width:34rem)]:pr-5">
      <time
        dateTime={`${String(hour).padStart(2, "0")}:${minutes}:${seconds}`}
        className="flex shrink-0 items-baseline whitespace-nowrap font-medium leading-none tabular-nums text-[var(--muted)]"
      >
        <span className={locale === "en" ? "order-last ml-2 text-sm" : "mr-2 text-sm"}>
          {period}
        </span>
        <span className="text-[clamp(2.25rem,10cqi,3rem)] font-semibold leading-none tracking-[-0.055em] text-[var(--ink)] [@container(min-width:34rem)]:text-[clamp(2.25rem,6.5cqi,3.5rem)]">
          {hours}:{minutes}
        </span>
        <span className="ml-1 text-lg leading-none">:{seconds}</span>
      </time>
      <span className="text-balance text-right text-[13px] font-medium leading-5 text-[var(--muted)] [word-break:keep-all] [@container(min-width:34rem)]:text-center">
        {date.format(now)}
      </span>
    </div>
  );
};

export const ClockWidget: React.FC = () => (
  <div className="surface h-full min-w-0 [container-type:inline-size]">
    <div className="grid h-full grid-cols-1 content-center gap-2 p-4 [@container(min-width:34rem)]:grid-cols-[2fr_3fr] [@container(min-width:34rem)]:gap-5 [@container(min-width:34rem)]:p-5">
      <ClockFace />
      <WeatherWidget />
    </div>
  </div>
);
