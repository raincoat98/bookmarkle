import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, Folder, Globe, LoaderCircle, Plus, Star, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Bookmark, BookmarkFormData, Collection } from "../../../types";
import { getFaviconUrl } from "../../../utils/favicon";
import { normalizeBookmarkUrl, webHost } from "../../../utils/bookmarkUrl";
import { WorkspaceDialog } from "../../common/WorkspaceDialog";

const labelClass = "mb-1.5 block text-[13px] font-medium";
const urlClass = "workspace-input text-left aria-invalid:border-[var(--danger)]";

function IconPreview({ src, saved, onError }: { src: string; saved: boolean; onError: () => void }) {
  const [ready, setReady] = useState(saved);
  useEffect(() => {
    if (!src || saved) return;
    const timer = window.setTimeout(() => setReady(true), 350);
    return () => window.clearTimeout(timer);
  }, [src, saved]);

  return (
    <span aria-hidden className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-[var(--muted)]">
      {src && (ready || saved) ? (
        <img src={src} alt="" width={18} height={18} className="aspect-square rounded object-contain" onError={onError} />
      ) : (
        <Globe size={18} strokeWidth={1.6} />
      )}
    </span>
  );
}

interface BookmarkFormProps {
  bookmark?: Bookmark;
  collections: Collection[];
  initialCollection?: string;
  initialUrl?: string;
  onClose: () => void;
  onSubmit: (data: BookmarkFormData, allowDuplicate: boolean) => Promise<Bookmark | void>;
}

export function BookmarkForm({ bookmark, collections, initialCollection = "", initialUrl = "", onClose, onSubmit }: BookmarkFormProps) {
  const { t } = useTranslation();
  const formId = useId();
  const urlRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const iconRef = useRef<HTMLInputElement>(null);
  const tagRef = useRef<HTMLInputElement>(null);
  const existingLinkRef = useRef<HTMLAnchorElement>(null);
  const [duplicate, setDuplicate] = useState<Bookmark>();
  const [url, setUrl] = useState(bookmark?.url ?? initialUrl);
  const [title, setTitle] = useState(bookmark?.title);
  const [collection, setCollection] = useState(bookmark?.collection ?? initialCollection);
  const [tags, setTags] = useState(bookmark?.tags ?? []);
  const [tagInput, setTagInput] = useState("");
  const [description, setDescription] = useState(bookmark?.description ?? "");
  const [isFavorite, setIsFavorite] = useState(bookmark?.isFavorite ?? false);
  const [iconOverride, setIconOverride] = useState<string>();
  const [failedIcon, setFailedIcon] = useState("");
  const [failedAutoIcon, setFailedAutoIcon] = useState("");
  const [urlTouched, setUrlTouched] = useState(false);
  const [iconTouched, setIconTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // The native dialog must be open before the browser can focus a field.
  const focusTitle = !!bookmark || !!initialUrl;
  useEffect(() => {
    const input = focusTitle ? titleRef.current : urlRef.current;
    input?.focus({ preventScroll: true });
  }, [focusTitle]);

  useEffect(() => {
    if (duplicate) existingLinkRef.current?.focus();
  }, [duplicate]);

  const address = normalizeBookmarkUrl(url);
  const host = webHost(address);
  const defaultTitle = host.replace(/^www\./i, "");
  const urlError = !address ? t("bookmarks.bookmarkUrlRequired") : !host ? t("bookmarks.invalidUrl") : "";
  const savedIcon = bookmark?.favicon && host === webHost(normalizeBookmarkUrl(bookmark.url)) ? bookmark.favicon : "";
  const customIcon = iconOverride ?? (savedIcon.includes("google.com/s2/favicons") ? "" : savedIcon);
  const invalidIcon = iconOverride !== undefined && !!customIcon.trim() && !webHost(customIcon.trim());
  const autoIcon = host ? getFaviconUrl(address) : "";
  const preferredIcon = (iconOverride === undefined && savedIcon) || customIcon.trim() || autoIcon;
  const fallback = host && failedAutoIcon === autoIcon && preferredIcon === autoIcon
    ? `https://icon.horse/icon/${host}` : "";
  const favicon = fallback && failedIcon !== fallback ? fallback : preferredIcon;
  const preview = invalidIcon || failedIcon === (fallback || favicon) ? "" : favicon;
  const pendingTag = tagInput.trim();

  const addTag = () => {
    if (pendingTag && !tags.includes(pendingTag)) setTags([...tags, pendingTag]);
    setTagInput("");
    tagRef.current?.focus();
  };

  const save = async (allowDuplicate: boolean) => {
    if (busy) return;
    if (urlError) {
      setUrlTouched(true);
      urlRef.current?.focus();
      return;
    }
    if (invalidIcon) {
      setIconTouched(true);
      iconRef.current?.focus();
      return;
    }
    setBusy(true);
    setError("");
    try {
      const existing = await onSubmit({
        title: title?.trim() || defaultTitle,
        url: address,
        description: description.trim(),
        favicon,
        collection,
        tags: pendingTag && !tags.includes(pendingTag) ? [...tags, pendingTag] : tags,
        isFavorite,
      }, allowDuplicate);
      if (existing) {
        setDuplicate(existing);
        setBusy(false);
        return;
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t(bookmark ? "bookmarks.bookmarkUpdateError" : "bookmarks.bookmarkAddError"));
      setBusy(false);
    }
  };

  return (
    <WorkspaceDialog
      mobileSheet busy={busy} onClose={onClose}
      title={t(bookmark ? "bookmarks.editBookmark" : "bookmarks.addBookmark")}
      footer={
        <>
          {error && <p role="alert" className="mb-2 text-sm text-[var(--danger)] [overflow-wrap:anywhere]">{error}</p>}
          {duplicate && (
            <div className="mb-3 rounded-[var(--radius-control)] border border-[var(--rule)] bg-[var(--subtle)] p-3">
              <div role="status">
                <p className="text-sm font-semibold">{t("bookmarks.duplicateBookmark")}</p>
                <p className="mt-1 truncate text-sm" title={duplicate.title}>{duplicate.title}</p>
                <p className="truncate text-xs text-[var(--muted)]">
                  {collections.find(item => item.id === duplicate.collection)?.name ?? t("collections.noCollection")}
                </p>
              </div>
              <a
                ref={existingLinkRef} href={normalizeBookmarkUrl(duplicate.url)} target="_blank" rel="noopener noreferrer"
                className="tool-button mt-2"
              >
                {t("bookmarks.openExistingBookmark")}
              </a>
            </div>
          )}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button" aria-pressed={isFavorite} disabled={busy} onClick={() => setIsFavorite(!isFavorite)}
              className="control-target -ml-2 inline-flex items-center gap-2 rounded-[var(--radius-control)] px-2 text-sm font-medium text-[var(--muted)] hover:bg-[var(--subtle)] aria-pressed:text-[var(--accent)] disabled:opacity-50"
            >
              <Star size={18} fill={isFavorite ? "currentColor" : "none"} />{t("bookmarks.isFavorite")}
            </button>
            <button
              type={duplicate ? "button" : "submit"} form={formId} disabled={busy}
              onClick={duplicate ? () => void save(true) : undefined}
              className="primary-button button-large min-w-28 max-sm:flex-1"
            >
              {busy && <LoaderCircle size={16} className="motion-safe:animate-spin" />}
              {busy ? t(bookmark ? "common.updating" : "common.adding") :
                t(duplicate ? "bookmarks.saveAnyway" : bookmark ? "common.save" : "common.add")}
            </button>
          </div>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={event => {
        event.preventDefault();
        if (!duplicate) void save(false);
      }}>
        <fieldset disabled={busy} className="min-w-0 space-y-4">
          <div>
            <label htmlFor="bookmark-form-url" className={labelClass}>
              {t("bookmarks.bookmarkUrl")} <span aria-hidden className="text-[var(--accent)]">*</span>
            </label>
            <div className="relative">
              <IconPreview
                key={preview} src={preview} saved={preview === savedIcon}
                onError={() => {
                  if (preview === autoIcon) setFailedAutoIcon(preview);
                  else setFailedIcon(preview);
                }}
              />
              <input
                id="bookmark-form-url" ref={urlRef} type="url" dir="ltr" autoComplete="url"
                className={`${urlClass} pl-10`} value={url} placeholder="https://example.com"
                onChange={event => {
                  setUrl(event.target.value);
                  setDuplicate(undefined);
                }}
                onBlur={() => setUrlTouched(true)}
                required aria-invalid={urlTouched && !!urlError} aria-describedby={urlTouched && urlError ? "bookmark-url-error" : undefined}
              />
            </div>
            {urlTouched && urlError && <p id="bookmark-url-error" role="alert" className="mt-1 text-xs text-[var(--danger)]">{urlError}</p>}
          </div>
          <div>
            <label htmlFor="bookmark-form-title" className={labelClass}>{t("bookmarks.bookmarkTitle")}</label>
            <input
              id="bookmark-form-title" ref={titleRef} className="workspace-input" value={title ?? defaultTitle}
              onChange={event => setTitle(event.target.value)} onBlur={() => { if (!title?.trim()) setTitle(undefined); }}
              placeholder={t("bookmarks.bookmarkTitlePlaceholder")}
            />
          </div>
          {collections.length > 0 && (
            <div>
              <label htmlFor="bookmark-form-collection" className={labelClass}>{t("bookmarks.bookmarkCollection")}</label>
              <div className="relative">
                <Folder size={17} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
                <select
                  id="bookmark-form-collection" className="workspace-input cursor-pointer appearance-none truncate px-10"
                  value={collection} onChange={event => setCollection(event.target.value)}
                >
                  <option value="">{t("collections.noCollectionSelection")}</option>
                  {collections.map(col => <option key={col.id} value={col.id}>{col.name}</option>)}
                </select>
                <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
              </div>
            </div>
          )}
          <div>
            <label htmlFor="bookmark-form-tag" className={labelClass}>{t("bookmarks.bookmarkTags")}</label>
            <div className="flex flex-wrap items-center gap-1 rounded-[var(--radius-control)] border border-[var(--rule)] px-1 focus-within:outline focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-[var(--accent)]">
              {tags.map(tag => (
                <button
                  key={tag} type="button" aria-label={`${t("common.delete")} ${tag}`}
                  className="control-target group flex max-w-full items-center rounded-lg text-[13px] text-[var(--accent)]"
                  onClick={() => setTags(tags.filter(value => value !== tag))}
                >
                  <span className="flex min-w-0 items-center gap-1.5 rounded-md bg-[var(--selected)] px-2 py-1 group-hover:text-[var(--danger)]">
                    <span className="truncate">#{tag}</span><X size={14} className="shrink-0" />
                  </span>
                </button>
              ))}
              <div className="flex min-w-0 flex-[1_1_9rem] items-center">
                <input
                  id="bookmark-form-tag" ref={tagRef} value={tagInput} onChange={event => setTagInput(event.target.value)}
                  onKeyDown={event => {
                    if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                      event.preventDefault();
                      addTag();
                    }
                  }}
                  className="min-h-[var(--control-size)] min-w-0 flex-1 bg-transparent px-2 text-base outline-none placeholder:text-[var(--muted)] sm:text-sm"
                  placeholder={t("bookmarks.tagInputPlaceholder")}
                />
                {pendingTag && <button type="button" className="icon-button" onClick={addTag} aria-label={t("bookmarks.addTag")}><Plus size={17} /></button>}
              </div>
            </div>
          </div>
          <div>
            <label htmlFor="bookmark-form-description" className={labelClass}>{t("bookmarks.bookmarkDescription")}</label>
            <textarea
              id="bookmark-form-description" rows={2} className="workspace-input block resize-y" value={description}
              onChange={event => setDescription(event.target.value)} placeholder={t("bookmarks.bookmarkDescriptionPlaceholder")}
            />
          </div>
          <div>
            <label htmlFor="bookmark-form-icon" className={labelClass}>{t("bookmarks.customFaviconInput")}</label>
            <div className="relative">
              <input
                id="bookmark-form-icon" ref={iconRef} type="url" dir="ltr" value={customIcon} className={`${urlClass} pr-11`}
                placeholder={t("bookmarks.customFaviconPlaceholder")} onBlur={() => setIconTouched(true)}
                onChange={event => setIconOverride(event.target.value)} aria-invalid={iconTouched && invalidIcon}
                aria-describedby={iconTouched && invalidIcon ? "bookmark-icon-error" : undefined}
              />
              {customIcon && (
                <button type="button" className="icon-button absolute right-0 top-1/2 -translate-y-1/2" onClick={() => setIconOverride("")}
                  aria-label={t("bookmarks.resetIcon")} title={t("bookmarks.resetIcon")}><X size={16} /></button>
              )}
            </div>
            {iconTouched && invalidIcon && <p id="bookmark-icon-error" role="alert" className="mt-1 text-xs text-[var(--danger)]">{t("bookmarks.invalidUrlFormat")}</p>}
          </div>
        </fieldset>
      </form>
    </WorkspaceDialog>
  );
}
