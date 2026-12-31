import { useEffect, useRef, useState, type CSSProperties } from "react";
import { BookOpen, Check, Copy, SlidersHorizontal, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import type { VerseSize } from "../../../hooks/widget/useWidgetOrder";
import type { VerseFont } from "./useVerseFont";
import { VerseShape } from "./verseShapes";
import { shapeIds, shapeLabels, type ShapeId } from "./verseShapeOptions";
import bibleVersesKo from "../../../data/bibleVerses.json";
import bibleVersesEn from "../../../data/bibleVerses.en.json";

const presets = ["aurora", "violet", "midnight", "forest", "ocean", "sunset", "golden", "dark", "paper"] as const;
const storageKey = "bible-verse-bg";
const hexColor = /^#[a-f0-9]{6}$/i;
type Background =
  | { type: "preset"; id: typeof presets[number] }
  | { type: "color"; color: string }
  | { type: "image"; url: string };
interface Config {
  behavior: "fixed" | "random";
  bg: Background;
  shape: ShapeId;
}

function randomPreset(): Background {
  return { type: "preset", id: presets[Math.floor(Math.random() * presets.length)] };
}

function loadConfig(): Config {
  const fallback: Config = { behavior: "fixed", bg: { type: "preset", id: "aurora" }, shape: "mountain" };
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    if (saved?.behavior === "random") {
      return { behavior: "random", bg: randomPreset(), shape: shapeIds.includes(saved?.shape) ? saved.shape : "mountain" };
    }
    // Older versions stored the background without a behavior wrapper.
    const bg = saved?.bg ?? saved;
    if (bg?.type === "image" || (bg?.type === "preset" && presets.includes(bg.id)) ||
        (bg?.type === "color" && hexColor.test(bg.color))) {
      return { behavior: "fixed", bg, shape: shapeIds.includes(saved?.shape) ? saved.shape : "mountain" };
    }
  } catch {
    return fallback;
  }
  return fallback;
}

const sizes = {
  small: { frame: "min-h-44 px-4 py-3 gap-3", text: "text-base leading-relaxed", gap: "gap-2" },
  medium: { frame: "min-h-56 px-5 py-4 gap-4 sm:px-6", text: "text-lg sm:text-[22px] leading-[1.65]", gap: "gap-3" },
  large: { frame: "verse-large min-h-[268px] md:min-h-[clamp(380px,50dvh,560px)] px-5 py-4 gap-6 sm:px-8 sm:py-5", text: "text-[22px] sm:text-[28px] lg:text-[32px] leading-[1.6]", gap: "gap-5" },
};

interface BibleVerseWidgetProps {
  size: VerseSize;
  onResize: (size: VerseSize) => void;
  font: VerseFont;
  onFontChange: (font: VerseFont) => void;
}

export function BibleVerseWidget({ size, onResize, font, onFontChange }: BibleVerseWidgetProps) {
  const { t, i18n } = useTranslation();
  const [config, setConfig] = useState(loadConfig);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<number | undefined>(undefined);
  const [editing, setEditing] = useState(false);
  const [seed] = useState(Math.random);
  const data = /^(en|ja)/i.test(i18n.language) ? bibleVersesEn : bibleVersesKo;
  const { verse, reference } = data.verses[Math.floor(seed * data.verses.length)];
  const { bg, shape } = config;
  const paper = bg.type === "preset" && bg.id === "paper";
  const background = bg.type === "color"
    ? { "--verse-color": bg.color } as CSSProperties
    : { background: bg.type === "image" ? "var(--verse-dark)" : `var(--verse-${bg.id})` };

  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  const save = (next: Config, nextSize: VerseSize) => {
    setEditing(false);
    if (size !== nextSize) onResize(nextSize);
    if (next === config) return;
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
      className={`verse-widget relative isolate flex-1 flex flex-col rounded-[var(--radius-panel)] ${sizes[size].frame}
        ${paper ? "verse-paper border border-[var(--rule)]" : "text-white"} ${bg.type === "color" ? "verse-custom" : ""}`}
      style={background}
    >
      {bg.type === "image" ? (
        <div className="absolute inset-0 -z-10 rounded-[inherit] overflow-hidden bg-black" aria-hidden="true">
          <img src={bg.url} alt="" className="w-full h-full object-cover opacity-40" />
        </div>
      ) : !paper && (
        <div className="absolute inset-0 -z-10 rounded-[inherit] overflow-hidden" aria-hidden="true"
          style={{ background: "var(--verse-light)" }}>
          <VerseShape shape={shape} />
        </div>
      )}
      <header className="flex items-center justify-between gap-1">
        <h2 className="flex items-center gap-2 font-medium text-[13px] sm:text-sm">
          <BookOpen size={16} aria-hidden="true" className="shrink-0" />{t("dashboard.todaysBibleVerse")}
        </h2>
        <div className="flex -mr-2 shrink-0">
          <button
            className="control-target grid place-items-center rounded-lg hover:bg-black/10 active:bg-black/20"
            aria-label={t("dashboard.copyVerse")}
            title={t(copied ? "dashboard.copied" : "dashboard.copyVerse")} onClick={copyVerse}
          >
            {copied ? <Check size={17} /> : <Copy size={17} />}
          </button>
          <span className="sr-only" role="status">{copied ? t("dashboard.copied") : ""}</span>
          <button
            className="control-target grid place-items-center rounded-lg hover:bg-black/10 active:bg-black/20"
            aria-label={t("dashboard.verseSettings")}
            title={t("dashboard.verseSettings")} aria-haspopup="dialog" onClick={() => setEditing(true)}
          >
            <SlidersHorizontal size={17} />
          </button>
        </div>
      </header>

      <div className={`flex flex-1 flex-col items-center justify-center text-center ${sizes[size].gap}`}>
        <button
          className={`control-target w-full max-w-[30em] text-balance break-keep [overflow-wrap:anywhere] ${sizes[size].text}`}
          style={{ fontFamily: `var(--font-verse-${font})` }}
          title={t("dashboard.copyVerse")} onClick={copyVerse}
        >
          {verse}
        </button>
        <cite className="flex items-center gap-3 text-sm font-medium not-italic">
          <span className="w-7 h-px bg-current opacity-40" />{reference}<span className="w-7 h-px bg-current opacity-40" />
        </cite>
      </div>
      <footer className={`text-center text-balance text-[11px] leading-4 ${paper ? "text-[var(--muted)]" : "text-white/80"}`}>
        {data._copyright.notice}
      </footer>
      {editing && <VerseSettings config={config} size={size} font={font} onApply={save} onFontChange={onFontChange} onClose={() => setEditing(false)} />}
    </article>
  );
}

function VerseSettings({ config, size, font, onApply, onFontChange, onClose }: {
  config: Config;
  size: VerseSize;
  font: VerseFont;
  onApply: (config: Config, size: VerseSize) => void;
  onFontChange: (font: VerseFont) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);
  const [nextSize, setNextSize] = useState(size);
  const [nextFont, setNextFont] = useState(font);
  const [draft, setDraft] = useState(config);
  const { bg, behavior } = draft;
  const custom = bg.type === "color";
  const color = custom ? bg.color : "#51469b";
  const fixed = (value: Background) => setDraft({ ...draft, behavior: "fixed", bg: value });
  const chooseColor = (value: string) => {
    if (!value) return fixed({ type: "preset", id: "aurora" });
    fixed({ type: "color", color: value.startsWith("#") ? value : `#${value}` });
  };

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog} onClose={onClose} aria-label={t("dashboard.verseSettings")}
      className="surface fixed inset-0 mt-auto mb-0 mx-auto w-full max-w-full max-h-[92dvh] overscroll-contain rounded-b-none
        sm:m-auto sm:max-w-sm sm:rounded-[var(--radius-panel)] text-[var(--ink)] shadow-xl backdrop:bg-black/45"
    >
      <form method="dialog" className="p-5 space-y-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]" onSubmit={(event) => {
        event.preventDefault();
        dialog.current?.close();
        onApply(draft, nextSize);
        if (nextFont !== font) onFontChange(nextFont);
      }}>
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">{t("dashboard.verseSettings")}</h3>
          <button type="button" className="icon-button" onClick={() => dialog.current?.close()} aria-label={t("common.close")}><X size={18} /></button>
        </div>
        <fieldset>
          <legend className="text-sm font-medium mb-2">{t("dashboard.verseSize")}</legend>
          <div className="flex gap-1 text-sm rounded-xl bg-[var(--subtle)] p-1">
            {(["small", "medium", "large"] as const).map(value => (
              <button type="button" key={value} aria-pressed={nextSize === value} onClick={() => setNextSize(value)}
                className="flex-1 rounded-lg min-h-[var(--control-size)] px-1 hover:text-[var(--accent)] aria-pressed:bg-[var(--panel)] aria-pressed:shadow-sm">
                {t(`dashboard.${value}`)}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-sm font-medium mb-2">{t("dashboard.verseFont")}</legend>
          <div className="grid grid-cols-2 gap-1 text-sm rounded-xl bg-[var(--subtle)] p-1">
            {(["serif", "myeongjo", "nanum", "sans"] as const).map((id) => (
              <button type="button" key={id} aria-pressed={nextFont === id}
                className={`rounded-lg min-h-[var(--control-size)] px-1 ${nextFont === id ? "bg-[var(--panel)] shadow-sm font-semibold" : "hover:text-[var(--accent)]"}`}
                style={{ fontFamily: `var(--font-verse-${id})` }}
                onClick={() => setNextFont(id)}>
                {t(`dashboard.verseFont_${id}`)}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-sm font-medium mb-2">{t("dashboard.verseShape")}</legend>
          <div className="grid grid-cols-4 gap-2">
            {shapeIds.map((id) => (
              <button type="button" key={id} aria-pressed={draft.shape === id} title={t(shapeLabels[id])} aria-label={t(shapeLabels[id])}
                className="control-target relative overflow-hidden rounded-lg border border-[var(--rule)] hover:opacity-90 aria-pressed:ring-2 ring-[var(--accent)] aria-pressed:border-transparent"
                style={{ background: "var(--verse-dark)" }}
                onClick={() => setDraft({ ...draft, shape: id })}>
                <VerseShape shape={id} />
                {draft.shape === id && <Check className="absolute right-0.5 top-0.5 text-white drop-shadow" size={14} />}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-sm font-medium mb-2">{t("dashboard.verseBackground")}</legend>
          <div className="grid grid-cols-3 gap-2">
            {presets.map(id => (
              <button type="button" key={id} aria-label={id} aria-pressed={bg.type === "preset" && bg.id === id}
                className="min-h-[var(--control-size)] rounded-lg grid place-items-center hover:opacity-90 aria-pressed:ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--panel)]"
                style={{ background: `var(--verse-${id})` }} onClick={() => fixed({ type: "preset", id })}>
                {bg.type === "preset" && bg.id === id && <Check className={id === "paper" ? "text-[var(--ink)]" : "text-white"} size={18} />}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2 mt-4">
            <label className="flex flex-[1_0_auto] items-center gap-2 text-sm cursor-pointer">
              <input type="color" aria-label={t("dashboard.verseColor")} value={hexColor.test(color) ? color : "#51469b"}
                onChange={e => chooseColor(e.target.value)}
                className={`size-[var(--control-size)] shrink-0 rounded-lg bg-transparent cursor-pointer ring-offset-2 ring-offset-[var(--panel)] ${custom ? "ring-2 ring-[var(--accent)]" : ""}`} />
              {t("dashboard.verseColor")}
            </label>
            <input aria-label={t("dashboard.verseHex")} className="workspace-input w-28 font-mono" placeholder="#51469B"
              value={custom ? color : ""} pattern="#[a-fA-F0-9]{6}" maxLength={7}
              onChange={e => chooseColor(e.target.value.trim())} />
          </div>
          <input type="url" placeholder={t("dashboard.backgroundImage")} aria-label={t("dashboard.backgroundImage")}
            className="workspace-input w-full mt-3" value={bg.type === "image" ? bg.url : ""}
            onChange={e => e.target.value ? fixed({ type: "image", url: e.target.value }) : fixed({ type: "preset", id: "aurora" })} />
          <label className="control-target mt-4 flex items-center gap-2 text-sm cursor-pointer">
            <input type="checkbox" checked={behavior === "random"} className="size-4 shrink-0 accent-[var(--accent)]"
              onChange={e => setDraft(e.target.checked ? { ...draft, behavior: "random", bg: randomPreset() } : draft)} />
            {t("dashboard.bgRandom")}
          </label>
        </fieldset>
        <button className="primary-button button-large w-full">{t("common.apply")}</button>
      </form>
    </dialog>
  );
}
