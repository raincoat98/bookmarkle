import { useEffect, useRef, useState } from "react";
import {
  Globe,
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
  Star,
  Tag,
  X,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { useTranslation } from "react-i18next";
import type { Bookmark, BookmarkFormData, Collection } from "../../../types";
import { findFaviconFromWebsite, getFaviconUrl } from "../../../utils/favicon";

type FaviconState = {
  value: string;
  loading: boolean;
  customOpen: boolean;
  customUrl: string;
};

// Google favicon service vs. a user-supplied image URL — the magic string is
// non-obvious, so the named helper explains it. Used in 3 call sites.
const isCustomFavicon = (faviconUrl?: string): boolean =>
  !!faviconUrl && !faviconUrl.includes("google.com/s2/favicons");

const isValidUrl = (url: string): boolean => {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
};

const normalizeUrl = (url: string): string => {
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (/^[a-z][a-z0-9+.-]*:(?!\d)/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
};

const deriveTitleFromUrl = (url: string): string => {
  try {
    return new URL(normalizeUrl(url)).hostname.replace(/^www\./i, "");
  } catch {
    return "";
  }
};

const makeFaviconState = (value: string, custom: boolean): FaviconState => ({
  value,
  loading: false,
  customOpen: custom,
  customUrl: custom ? value : "",
});

export interface BookmarkFormProps {
  bookmark?: Bookmark | null;
  collections: Collection[];
  initialCollection?: string;
  seedUrl?: string;
  seedTitle?: string;
  seedFavicon?: string;
  busy?: boolean;
  error?: string | null;
  onSubmit: (data: BookmarkFormData) => void | Promise<void>;
}

export const BookmarkForm = ({
  bookmark,
  collections,
  initialCollection = "",
  seedUrl,
  seedTitle,
  seedFavicon,
  busy = false,
  error = null,
  onSubmit,
}: BookmarkFormProps) => {
  const { t } = useTranslation();
  const isEdit = !!bookmark;

  const [title, setTitle] = useState(bookmark?.title ?? "");
  const [url, setUrl] = useState(bookmark?.url ?? "");
  const [description, setDescription] = useState(bookmark?.description ?? "");
  const [collection, setCollection] = useState(bookmark?.collection ?? initialCollection);
  const [tags, setTags] = useState<string[]>(bookmark?.tags ?? []);
  const [tagInput, setTagInput] = useState("");
  const [isFavorite, setIsFavorite] = useState(bookmark?.isFavorite ?? false);
  const originalUrl = bookmark?.url;
  const originalFavicon = bookmark?.favicon || "";
  const [favicon, setFavicon] = useState(() => makeFaviconState(originalFavicon, false));
  const [failedIcon, setFailedIcon] = useState("");
  const [touched, setTouched] = useState({ url: false, title: false });
  const urlRef = useRef<HTMLInputElement>(null);
  const faviconRequest = useRef(0);
  useEffect(() => {
    const id = window.setTimeout(() => urlRef.current?.focus(), 0);
    return () => window.clearTimeout(id);
  }, [bookmark]);

  // Apply a paste seed (add mode only) without resetting the rest of the form.
  useEffect(() => {
    if (!seedUrl) return;
    setUrl(seedUrl);
    if (seedTitle) setTitle(seedTitle);
    if (seedFavicon !== undefined) {
      setFavicon(makeFaviconState(seedFavicon, isCustomFavicon(seedFavicon)));
    }
  }, [seedUrl, seedTitle, seedFavicon]);

  const fetchIcon = async (address: string, request: number) => {
    try {
      const value = await findFaviconFromWebsite(address);
      if (request === faviconRequest.current) setFavicon(makeFaviconState(value, false));
    } catch {
      if (request !== faviconRequest.current) return;
      setFavicon(makeFaviconState(getFaviconUrl(address), false));
      return false;
    }
  };

  useEffect(() => {
    const request = ++faviconRequest.current;
    const address = normalizeUrl(url);
    if (address === originalUrl || !isValidUrl(address)) {
      setFavicon(makeFaviconState(address === originalUrl ? originalFavicon : "", false));
      return;
    }
    setFavicon({ ...makeFaviconState(getFaviconUrl(address), false), loading: true });
    const timer = window.setTimeout(() => {
      if (request === faviconRequest.current) void fetchIcon(address, request);
    }, 700);
    return () => window.clearTimeout(timer);
  }, [url, originalUrl, originalFavicon]);

  const handleAddTag = () => {
    const value = tagInput.trim();
    if (!value) return;
    if (!tags.includes(value)) setTags((prev) => [...prev, value]);
    setTagInput("");
  };

  const handleTagKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleAddTag();
    }
  };

  const handleAutoFetch = async () => {
    const address = normalizeUrl(url);
    if (!isValidUrl(address)) return;
    setFavicon({ ...makeFaviconState(getFaviconUrl(address), false), loading: true });
    if (await fetchIcon(address, ++faviconRequest.current) === false) {
      toast.error(t("bookmarks.faviconFetchError"));
    }
  };

  const toggleCustomInput = () => {
    faviconRequest.current++;
    setFavicon((prev) => {
      const open = !prev.customOpen;
      const seed = isCustomFavicon(prev.value) ? prev.value : "";
      return { ...prev, loading: false, customOpen: open, customUrl: seed };
    });
  };

  const applyCustomFavicon = () => {
    const trimmed = favicon.customUrl.trim();
    if (!trimmed) return;
    if (!isValidUrl(trimmed)) {
      toast.error(t("bookmarks.invalidUrlFormat"));
      return;
    }
    setFavicon((prev) => ({ ...prev, value: trimmed, customOpen: false }));
  };

  const cancelCustomFavicon = () => {
    setFavicon((prev) => ({
      ...prev,
      customOpen: false,
      customUrl: "",
      value: originalFavicon,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ url: true, title: true });
    const trimmedTitle = title.trim();
    const normalized = normalizeUrl(url);
    if (busy || !trimmedTitle || !normalized || !isValidUrl(normalized)) return;
    onSubmit({
      title: trimmedTitle,
      url: normalized,
      description: description.trim() || "",
      favicon: favicon.value || "",
      collection,
      tags: tagInput.trim() && !tags.includes(tagInput.trim()) ? [...tags, tagInput.trim()] : tags,
      isFavorite,
    });
  };

  const urlInvalid = touched.url && !!url.trim() && !isValidUrl(normalizeUrl(url));
  const titleInvalid = touched.title && !title.trim();
  const canSubmit =
    !busy && !!title.trim() && !!url.trim() && isValidUrl(normalizeUrl(url));
  const showFaviconRow = isEdit || !!url.trim();

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {/* URL */}
      <div className="space-y-1.5">
        <label htmlFor="bookmark-form-url" className="block text-xs font-medium text-[var(--muted)]">
          {t("bookmarks.bookmarkUrl")} <span aria-hidden="true">*</span>
        </label>
        <div className="relative">
          <Globe
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
          />
          <input
            id="bookmark-form-url"
            ref={urlRef}
            type="url"
            inputMode="url"
            autoComplete="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onBlur={() => {
              setTouched((p) => ({ ...p, url: true }));
              if (!title.trim()) setTitle(deriveTitleFromUrl(url));
            }}
            placeholder="https://example.com"
            aria-required="true"
            aria-invalid={urlInvalid}
            className="workspace-input pl-9"
            required
          />
        </div>
        {urlInvalid && (
          <p className="text-xs text-[var(--danger)]">{t("bookmarks.invalidUrl")}</p>
        )}
      </div>

      {/* Title */}
      <div className="space-y-1.5">
        <label htmlFor="bookmark-form-title" className="block text-xs font-medium text-[var(--muted)]">
          {t("bookmarks.bookmarkTitle")} <span aria-hidden="true">*</span>
        </label>
        <input
          id="bookmark-form-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={() => setTouched((p) => ({ ...p, title: true }))}
          placeholder={t("bookmarks.bookmarkTitlePlaceholder")}
          aria-required="true"
          aria-invalid={titleInvalid}
          className="workspace-input"
          required
        />
      </div>

      {/* Favicon (always shown in edit; preview only in add) */}
      {showFaviconRow && (
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-[var(--muted)]">
            {t("common.favicon")}
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <span className="relative flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[var(--subtle)] text-[var(--muted)]">
              {favicon.value && failedIcon !== favicon.value ? (
                <img
                  src={favicon.value}
                  alt={t("common.favicon")}
                  width={18}
                  height={18}
                  className="aspect-square rounded object-contain"
                  onError={() => setFailedIcon(favicon.value)}
                />
              ) : (
                <Globe size={16} strokeWidth={1.6} />
              )}
              {favicon.loading && (
                <span className="absolute inset-0 flex items-center justify-center bg-[var(--panel)]/70">
                  <LoaderCircle size={14} className="motion-safe:animate-spin text-[var(--accent)]" />
                </span>
              )}
            </span>

            {isEdit ? (
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={handleAutoFetch}
                  disabled={!url.trim() || favicon.loading}
                  className="tool-button"
                >
                  <RefreshCw size={14} />
                  {t("bookmarks.autoFetchFavicon")}
                </button>
                <button
                  type="button"
                  onClick={toggleCustomInput}
                  className="tool-button"
                  aria-pressed={favicon.customOpen}
                >
                  <Pencil size={14} />
                  {t("bookmarks.customFaviconInput")}
                </button>
              </div>
            ) : (
              <span className="text-xs text-[var(--muted)]">
                {favicon.loading ? t("bookmarks.faviconLoading") : t("bookmarks.faviconPreview")}
              </span>
            )}
          </div>

          {favicon.customOpen && (
            <div className="space-y-2 rounded-xl border border-[var(--rule)] bg-[var(--subtle)] p-2">
              <input
                type="url"
                value={favicon.customUrl}
                onChange={(e) =>
                  setFavicon((prev) => ({ ...prev, customUrl: e.target.value }))
                }
                placeholder={t("bookmarks.customFaviconPlaceholder")}
                aria-label={t("bookmarks.customFaviconInput")}
                className="workspace-input"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={applyCustomFavicon}
                  disabled={!favicon.customUrl.trim()}
                  className="primary-button flex-1"
                >
                  {t("common.apply")}
                </button>
                <button
                  type="button"
                  onClick={cancelCustomFavicon}
                  className="tool-button flex-1"
                >
                  {t("common.cancel")}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Description */}
      <div className="space-y-1.5">
        <label htmlFor="bookmark-form-description" className="block text-xs font-medium text-[var(--muted)]">
          {t("bookmarks.bookmarkDescription")} ({t("common.optional")})
        </label>
        <textarea
          id="bookmark-form-description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t("bookmarks.bookmarkDescriptionPlaceholder")}
          rows={3}
          className="workspace-input resize-none"
        />
      </div>

      {/* Collection */}
      {collections.length > 0 && (
        <div className="space-y-1.5">
          <label htmlFor="bookmark-form-collection" className="block text-xs font-medium text-[var(--muted)]">
            {t("bookmarks.bookmarkCollection")} ({t("common.optional")})
          </label>
          <select
            id="bookmark-form-collection"
            value={collection}
            onChange={(e) => setCollection(e.target.value)}
            className="workspace-input cursor-pointer"
          >
            <option value="">{t("collections.noCollectionSelection")}</option>
            {collections.map((col) => (
              <option key={col.id} value={col.id}>
                {col.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Tags */}
      <div className="space-y-1.5">
        <label htmlFor="bookmark-form-tag" className="block text-xs font-medium text-[var(--muted)]">
          {t("bookmarks.bookmarkTags")} ({t("common.optional")})
        </label>
        {tags.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label={t("bookmarks.bookmarkTags")}>
            {tags.map((tag) => (
              <li
                key={tag}
                className="inline-flex max-w-full items-center gap-1 rounded-md bg-[var(--subtle)] pl-2 text-xs text-[var(--muted)]"
              >
                <Tag size={12} className="shrink-0" />
                <span className="min-w-0 [overflow-wrap:anywhere]">{tag}</span>
                <button
                  type="button"
                  onClick={() => setTags((prev) => prev.filter((it) => it !== tag))}
                  className="control-target flex shrink-0 items-center justify-center rounded-md text-[var(--muted)] transition-colors hover:text-[var(--danger)]"
                  aria-label={`${t("common.delete")} ${tag}`}
                >
                  <X size={12} />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex gap-2">
          <input
            id="bookmark-form-tag"
            type="text"
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={handleTagKey}
            placeholder={t("bookmarks.tagInputPlaceholder")}
            className="workspace-input flex-1"
          />
          <button
            type="button"
            onClick={handleAddTag}
            disabled={!tagInput.trim()}
            className="tool-button"
          >
            <Plus size={14} />
            {t("common.add")}
          </button>
        </div>
      </div>

      <label className="flex min-h-[var(--control-size)] cursor-pointer items-center justify-between gap-3 rounded-xl border border-[var(--rule)] px-3 py-2.5">
          <span className="flex items-center gap-2 text-sm text-[var(--ink)]">
            <Star size={16} className="shrink-0 text-[var(--accent)]" />
            {t("bookmarks.isFavorite")}
          </span>
          <input
            type="checkbox"
            checked={isFavorite}
            onChange={(e) => setIsFavorite(e.target.checked)}
            className="size-4 shrink-0 accent-[var(--accent)]"
          />
      </label>
      {error && (
        <p role="alert" className="text-xs text-[var(--danger)]">
          {error}
        </p>
      )}

      {/* Actions */}
      <div className="flex flex-wrap gap-2 pt-1">
        <button type="submit" disabled={!canSubmit} className="primary-button button-large flex-1">
          {busy ? (
            <>
              <LoaderCircle size={16} className="motion-safe:animate-spin" />
              {isEdit ? t("common.updating") : t("common.adding")}
            </>
          ) : (
            isEdit ? t("common.edit") : t("common.add")
          )}
        </button>
      </div>
    </form>
  );
};
