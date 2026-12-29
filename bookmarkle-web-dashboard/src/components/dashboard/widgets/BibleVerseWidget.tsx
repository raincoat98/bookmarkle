import { useEffect, useRef, useState } from "react";
import { BookOpen, Check, Copy, Palette, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import type { VerseSize } from "../../../hooks/widget/useWidgetOrder";
import bibleVersesKo from "../../../data/bibleVerses.json";
import bibleVersesEn from "../../../data/bibleVerses.en.json";

const presets = [
  { id: "paper", bg: "var(--selected)" },
  { id: "dark", bg: "#292932" },
  { id: "violet", bg: "#52466b" },
  { id: "midnight", bg: "#28364a" },
  { id: "sunset", bg: "#744751" },
  { id: "ocean", bg: "#275764" },
  { id: "forest", bg: "#35564e" },
  { id: "aurora", bg: "#4b4d79" },
  { id: "golden", bg: "#6b5037" },
];

const storageKey = "bible-verse-bg";
type Background = { type: "preset"; id: string } | { type: "image"; url: string };
interface Config {
  behavior: "fixed" | "random";
  bg: Background;
}

function randomPreset(): Background {
  return { type: "preset", id: presets[Math.floor(Math.random() * presets.length)].id };
}

function loadConfig(): Config {
  const fallback: Config = { behavior: "fixed", bg: { type: "preset", id: "paper" } };
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    if (saved?.behavior === "random") return { behavior: "random", bg: randomPreset() };
    // Older versions stored the background without a behavior wrapper.
    const bg = saved?.bg ?? saved;
    if (bg?.type === "image" || bg?.type === "preset") return { behavior: "fixed", bg };
  } catch {
    return fallback;
  }
  return fallback;
}

const sizes = {
  small: { frame: "p-4 gap-3", text: "text-base leading-relaxed" },
  medium: { frame: "p-5 gap-4 sm:px-6", text: "text-lg sm:text-xl leading-relaxed" },
  large: { frame: "p-6 gap-7 sm:px-10 sm:py-8", text: "text-center text-xl sm:text-[26px] leading-[1.75] max-w-3xl mx-auto" },
};

interface BibleVerseWidgetProps {
  size: VerseSize;
  onResize: (size: VerseSize) => void;
}

export function BibleVerseWidget({ size, onResize }: BibleVerseWidgetProps) {
  const { t, i18n } = useTranslation();
  const [config, setConfig] = useState(loadConfig);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<number | undefined>(undefined);
  const dialog = useRef<HTMLDialogElement>(null);
  const [seed] = useState(Math.random);
  const data = /^(en|ja)/i.test(i18n.language) ? bibleVersesEn : bibleVersesKo;
  const { verse, reference } = data.verses[Math.floor(seed * data.verses.length)];
  const { bg, behavior } = config;
  const preset = bg.type === "preset" ? presets.find((item) => item.id === bg.id) ?? presets[0] : null;
  const paper = preset?.id === "paper";

  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  const save = (next: Config) => {
    setConfig(next);
    try { localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Session only. */ }
  };

  const copyVerse = async () => {
    const text = `"${verse}" - ${reference}`;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        const field = document.createElement("textarea");
        field.value = text;
        field.style.cssText = "position:fixed;left:-9999px";
        document.body.appendChild(field);
        try {
          field.select();
          if (!document.execCommand("copy")) throw new Error("Copy unavailable");
        } finally {
          field.remove();
        }
      }
      setCopied(true);
      window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error(t("dashboard.copyFailed"));
    }
  };

  return (
    <article
      className={`surface relative flex-1 flex flex-col justify-between ${sizes[size].frame} ${paper ? "" : "text-white border-transparent"}`}
      style={{ background: preset?.bg ?? "#292932" }}
    >
      {bg.type === "image" && (
        <div className="absolute inset-0 rounded-[var(--radius-panel)] overflow-hidden pointer-events-none" aria-hidden="true">
          <img src={bg.url} alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-black/65" />
        </div>
      )}
      <header className="relative flex flex-wrap items-center gap-x-2 gap-y-1">
        <h2 className="mr-auto flex items-center gap-2 font-semibold text-sm">
          <BookOpen size={16} />{t("dashboard.todaysBibleVerse")}
        </h2>
        <div className="flex items-center gap-1">
          <div className={`inline-flex rounded-lg p-0.5 ${paper ? "bg-[var(--panel)]" : "bg-black/25"}`} role="group" aria-label={t("dashboard.verseSize")}>
            {(["small", "medium", "large"] as const).map((value, index) => (
              <button
                key={value} aria-pressed={size === value} title={t(`dashboard.${value}`)}
                aria-label={t(`dashboard.${value}`)} onClick={() => onResize(value)}
                className={`w-8 h-8 text-xs rounded-md font-semibold ${size === value ? "bg-[var(--ink)] text-[var(--panel)]" : "hover:bg-black/10"}`}
              >
                {"SML"[index]}
              </button>
            ))}
          </div>
          <button
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg hover:bg-black/10"
            title={t("dashboard.changeBackground")} onClick={() => dialog.current?.showModal()}
          >
            <Palette size={17} />
          </button>
          <button
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg hover:bg-black/10"
            title={t(copied ? "dashboard.copied" : "dashboard.copyVerse")} onClick={copyVerse}
          >
            {copied ? <Check size={17} /> : <Copy size={17} />}
          </button>
          <span className="sr-only" role="status">{copied ? t("dashboard.copied") : ""}</span>
        </div>
      </header>

      <button
        className={`relative text-left w-full break-keep [overflow-wrap:anywhere] [font-family:var(--font-reading)] ${sizes[size].text}`}
        title={t("dashboard.copyVerse")} onClick={copyVerse}
      >
        {verse}
      </button>
      <footer className={`relative flex flex-wrap gap-x-3 gap-y-1 items-baseline ${size === "large" ? "justify-center" : "justify-between"}`}>
        <cite className="text-sm font-semibold not-italic">{reference}</cite>
        <span className={`text-xs ${paper ? "text-[var(--muted)]" : "text-white/80"}`}>{data._copyright.notice}</span>
      </footer>

      <dialog
        ref={dialog} aria-label={t("dashboard.changeBackground")}
        className="surface m-auto w-[min(360px,calc(100%-32px))] p-5 text-[var(--ink)] shadow-xl backdrop:bg-black/40"
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold">{t("dashboard.changeBackground")}</h3>
          <button className="icon-button" onClick={() => dialog.current?.close()} aria-label={t("common.close")}><X size={18} /></button>
        </div>
        <div className="flex gap-1 text-sm rounded-lg bg-[var(--subtle)] p-1 mb-4">
          {(["fixed", "random"] as const).map((mode) => (
            <button
              key={mode} aria-pressed={behavior === mode}
              onClick={() => save({ behavior: mode, bg: mode === "random" ? randomPreset() : bg })}
              className={`flex-1 rounded-md py-2 ${behavior === mode ? "bg-[var(--panel)] shadow-sm" : "text-[var(--muted)]"}`}
            >
              {t(mode === "fixed" ? "dashboard.bgFixed" : "dashboard.bgRandom")}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2 mb-5">
          {presets.map((item) => (
            <button
              key={item.id} aria-label={item.id} aria-pressed={preset === item}
              className="h-11 rounded-lg grid place-items-center" style={{ background: item.bg }}
              onClick={() => save({ behavior: "fixed", bg: { type: "preset", id: item.id } })}
            >
              {preset === item && <Check className={paper ? "text-[var(--ink)]" : "text-white"} size={18} />}
            </button>
          ))}
        </div>
        <form method="dialog" onSubmit={(event) => {
          const url = String(new FormData(event.currentTarget).get("image")).trim();
          if (url) save({ behavior: "fixed", bg: { type: "image", url } });
        }}>
          <label className="block text-sm font-medium">
            {t("dashboard.backgroundImage")}
            <input
              key={bg.type === "image" ? bg.url : bg.id}
              type="url" name="image" placeholder="https://…" defaultValue={bg.type === "image" ? bg.url : ""}
              className="w-full mt-2 rounded-lg border border-[var(--rule)] bg-[var(--subtle)] p-2.5 focus:ring-2 focus:ring-[var(--accent)] outline-none"
            />
          </label>
          <button className="primary-button mt-4 w-full">{t("common.apply")}</button>
        </form>
      </dialog>
    </article>
  );
}
