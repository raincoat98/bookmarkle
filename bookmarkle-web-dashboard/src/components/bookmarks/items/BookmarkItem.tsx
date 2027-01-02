import { useMemo, useState } from "react";
import type { DraggableAttributes, DraggableSyntheticListeners } from "@dnd-kit/core";
import { Ellipsis, Folder, Globe, GripVertical, LoaderCircle, Star } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Bookmark, Collection } from "../../../types";
import { buildCollectionPath } from "../../../utils/collectionPath";
import { getFaviconCandidates } from "../../../utils/favicon";
import { renderCollectionIcon } from "../../../utils/iconRenderer";

export interface BookmarkItemProps {
  bookmark: Bookmark;
  canReorder: boolean;
  collections: Collection[];
  faviconLoading: boolean;
  onToggleFavorite: (id: string, isFavorite: boolean) => void;
  onActions: (bookmark: Bookmark) => void;
  selectionMode?: boolean;
  selected?: boolean;
  onToggleSelect?: (id: string, shiftKey?: boolean) => void;
}

type BookmarkProps = Pick<BookmarkItemProps, "bookmark">;

export const BookmarkIcon = ({
  bookmark,
  faviconLoading,
  large = false,
}: Pick<BookmarkItemProps, "bookmark" | "faviconLoading"> & { large?: boolean }) => {
  const candidates = useMemo(
    () => getFaviconCandidates(bookmark.url, bookmark.favicon),
    [bookmark.url, bookmark.favicon]
  );
  const candidatesKey = candidates.join("|");
  const [failedState, setFailedState] = useState<{ key: string; index: number }>({
    key: candidatesKey,
    index: 0,
  });
  const candidateIndex = failedState.key === candidatesKey ? failedState.index : 0;
  const src = candidates[candidateIndex];
  const size = large ? 28 : 20;

  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-[10px] border border-[var(--rule)] bg-[var(--panel)] text-[var(--muted)] ${large ? "size-11" : "size-9"}`}>
      {faviconLoading ? (
        <LoaderCircle className="motion-safe:animate-spin" size={size} />
      ) : src ? (
        <img
          alt=""
          loading="lazy"
          src={src}
          width={size}
          height={size}
          draggable={false}
          className="aspect-square rounded object-contain"
          onError={() =>
            setFailedState((prev) => ({
              key: candidatesKey,
              index: (prev.key === candidatesKey ? prev.index : 0) + 1,
            }))
          }
        />
      ) : (
        <Globe size={size} strokeWidth={1.6} />
      )}
    </span>
  );
};

export const BookmarkSite = ({ bookmark }: BookmarkProps) => {
  const site = useMemo(() => {
    try {
      return new URL(bookmark.url).host.replace(/^www\./i, "") || bookmark.url;
    } catch {
      return bookmark.url;
    }
  }, [bookmark.url]);

  return <span dir="ltr" title={bookmark.url} className="block truncate text-left text-[13px] text-[var(--muted)]">{site}</span>;
};

export const BookmarkMetadata = ({ bookmark, collections }: Pick<BookmarkItemProps, "bookmark" | "collections">) => {
  const { t, i18n } = useTranslation();
  const path = useMemo(
    () => buildCollectionPath(bookmark.collection, collections),
    [bookmark.collection, collections]
  );
  const collection = path.at(-1);
  const label = path.map(({ name }) => name).join(" / ") || t("collections.noCollection");

  return (
    <div className="flex min-w-0 flex-1 items-center gap-3 text-xs leading-5 text-[var(--muted)]">
      <span title={label} className="flex min-w-0 flex-1 items-center gap-1.5">
        {collection ? renderCollectionIcon(collection.icon, "size-3.5 shrink-0") : <Folder size={14} className="shrink-0" />}
        <span className="truncate">{label}</span>
      </span>
      <time className="shrink-0 tabular-nums" dateTime={bookmark.createdAt.toISOString()}>
        {bookmark.createdAt.toLocaleDateString(i18n.language)}
      </time>
    </div>
  );
};

export const BookmarkTags = ({ bookmark }: BookmarkProps) => {
  const tags = bookmark.tags;
  if (!tags?.length) return null;

  return (
    <div className="flex min-w-0 items-center gap-2 text-xs text-[var(--muted)]" title={tags.join(", ")}>
      {tags.slice(0, 2).map((tag) => <span key={tag} className="truncate">#{tag}</span>)}
      {tags.length > 2 && <span className="shrink-0">+{tags.length - 2}</span>}
    </div>
  );
};

export const FavoriteButton = ({ bookmark, onToggleFavorite }: Pick<BookmarkItemProps, "bookmark" | "onToggleFavorite">) => {
  const { t } = useTranslation();
  const action = bookmark.isFavorite ? t("bookmarks.removeFromFavorites") : t("bookmarks.addToFavorites");

  return (
    <button
      type="button"
      aria-label={`${t("bookmarks.isFavorite")}: ${bookmark.title}`}
      aria-pressed={bookmark.isFavorite}
      title={action}
      onClick={() => onToggleFavorite(bookmark.id, !bookmark.isFavorite)}
      className="icon-button aria-pressed:text-[var(--accent)]"
    >
      <Star size={17} fill={bookmark.isFavorite ? "currentColor" : "none"} />
    </button>
  );
};

export const BookmarkControls = ({ bookmark, onToggleFavorite, onActions }: Pick<BookmarkItemProps, "bookmark" | "onToggleFavorite" | "onActions">) => {
  const { t } = useTranslation();
  return (
    <div className="flex shrink-0 items-center">
      <FavoriteButton bookmark={bookmark} onToggleFavorite={onToggleFavorite} />
      <button
        type="button"
        aria-label={`${t("common.moreActions")}: ${bookmark.title}`}
        aria-haspopup="dialog"
        title={t("common.moreActions")}
        onClick={() => onActions(bookmark)}
        className="icon-button"
      >
        <Ellipsis size={18} />
      </button>
    </div>
  );
};

interface DragHandleProps extends BookmarkProps {
  sortable: {
    attributes: DraggableAttributes;
    listeners: DraggableSyntheticListeners;
    setActivatorNodeRef: (element: HTMLElement | null) => void;
  };
}

export const DragHandle = ({ bookmark, sortable }: DragHandleProps) => {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      ref={sortable.setActivatorNodeRef}
      {...sortable.attributes}
      {...sortable.listeners}
      aria-label={`${t("common.drag")}: ${bookmark.title}`}
      title={t("common.drag")}
      className="icon-button cursor-grab touch-none opacity-70 hover:opacity-100 active:cursor-grabbing"
    >
      <GripVertical size={16} />
    </button>
  );
};
