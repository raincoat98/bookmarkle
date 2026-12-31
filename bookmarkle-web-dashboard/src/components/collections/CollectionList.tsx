import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Collection } from "../../types";
import { renderCollectionIcon } from "../../utils/iconRenderer";
import { useTranslation } from "react-i18next";
import {
  BookMarked,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Ellipsis,
  FolderPlus,
  FolderX,
  LoaderCircle,
  Pencil,
  Pin,
  Plus,
  Star,
  Trash2,
} from "lucide-react";

const filters = [
  { id: "all", label: "collections.all", icon: BookMarked },
  { id: "favorites", label: "bookmarks.favorites", icon: Star },
  { id: "none", label: "collections.noCollection", icon: FolderX },
];
const selectedRow = "bg-[var(--selected)] font-semibold text-[var(--accent)]";
const defaultRow = "text-[var(--ink)] hover:bg-[var(--subtle)]";

interface CollectionListProps {
  collections: Collection[];
  loading: boolean;
  selectedCollection: string;
  onCollectionChange: (collectionId: string) => void;
  onDeleteCollectionRequest: (
    collectionId: string,
    collectionName: string
  ) => void;
  onEditCollection: (collection: Collection) => void;
  onOpenAddCollectionModal: () => void;
  onOpenAddSubCollectionModal: (parentId: string) => void;
  collapsed?: boolean;
}

export const CollectionList = ({
  collections,
  loading,
  selectedCollection,
  onCollectionChange,
  onDeleteCollectionRequest,
  onEditCollection,
  onOpenAddCollectionModal,
  onOpenAddSubCollectionModal,
  collapsed = false,
}: CollectionListProps) => {
  const { t } = useTranslation();
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set());
  const [actionId, setActionId] = useState<string | null>(null);
  const actions = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  // 스토어의 고정 우선, 이름순 정렬을 유지한 채 한 번만 트리를 구성한다.
  const { children, branches, parents } = useMemo(() => {
    const children = new Map<string | null, Collection[]>();
    const parents = new Map<string, string>();
    for (const collection of collections) {
      const parent = collection.parentId;
      const siblings = children.get(parent);
      if (siblings) siblings.push(collection);
      else children.set(parent, [collection]);
      if (parent) parents.set(collection.id, parent);
    }
    const branches = [...children.keys()].filter((id) => id !== null);
    return { children, branches, parents };
  }, [collections]);

  // 기본 탭이 하위 컬렉션인 경우 해당 경로를 펼친다.
  const parent = parents.get(selectedCollection);
  const grandparent = parent && parents.get(parent);
  useEffect(() => {
    if (!parent) return;
    setOpenIds((current) => {
      if (current.has(parent) && (!grandparent || current.has(grandparent))) return current;
      const next = new Set(current).add(parent);
      if (grandparent) next.add(grandparent);
      return next;
    });
  }, [parent, grandparent]);

  useEffect(() => {
    if (actionId) actions.current?.scrollIntoView({ block: "nearest" });
  }, [actionId]);

  const allOpen = branches.every((id) => openIds.has(id));
  const toggleAllLabel = t(allOpen ? "collections.closeAll" : "collections.openAll");
  const ToggleAll = allOpen ? ChevronsDownUp : ChevronsUpDown;

  function renderBranch(parentId: string | null, depth: number): ReactNode {
    return children.get(parentId)?.map((collection) => {
      const { id, name, isPinned } = collection;
      const selected = selectedCollection === id;
      const expandable = !collapsed && depth < 2 && children.has(id);
      const open = expandable && openIds.has(id);
      const containsSelection = !open && (parent === id || grandparent === id);
      const Chevron = open ? ChevronDown : ChevronRight;
      const showActions = !collapsed && actionId === id;
      return (
        <li key={id}>
          <div
            onKeyDown={(event) => {
              if (showActions && event.key === "Escape") {
                event.preventDefault();
                trigger.current?.focus();
                setActionId(null);
              }
            }}
          >
            <div
              className={`group flex items-center rounded-lg ${
                selected || containsSelection ? selectedRow : defaultRow
              }`}
              onContextMenu={
                depth < 2
                  ? (event) => {
                      event.preventDefault();
                      setActionId(null);
                      onOpenAddSubCollectionModal(id);
                    }
                  : undefined
              }
            >
              <button
                type="button"
                className={`control-target flex min-h-[var(--control-size)] flex-1 items-center rounded-lg ${
                  collapsed ? "justify-center" : "gap-3 pl-3 text-left"
                }`}
                title={name}
                aria-label={isPinned ? `${name} · ${t("collections.pinnedCollection")}` : name}
                aria-pressed={selected}
                onClick={() => onCollectionChange(id)}
              >
                <span className="relative shrink-0" aria-hidden>
                  {renderCollectionIcon(collection.icon, "h-[18px] w-[18px]")}
                  {isPinned && (
                    <Pin
                      size={12}
                      className="absolute -right-1.5 -top-1.5 rotate-45 rounded-full bg-[var(--panel)] fill-current"
                    />
                  )}
                </span>
                {!collapsed && <span className="truncate">{name}</span>}
              </button>
              {expandable && (
                <button
                  type="button"
                  className="icon-button shrink-0"
                  title={name}
                  aria-label={name}
                  aria-expanded={open}
                  onClick={() => {
                    const next = new Set(openIds);
                    if (open) next.delete(id);
                    else next.add(id);
                    setOpenIds(next);
                  }}
                >
                  <Chevron size={16} aria-hidden />
                </button>
              )}
              {!collapsed && (
                <button
                  ref={showActions ? trigger : undefined}
                  type="button"
                  className={`icon-button shrink-0 ${
                    showActions ? "bg-[var(--subtle)]" : "[@media(hover:hover)_and_(not_(any-pointer:coarse))]:opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
                  }`}
                  title={t("common.moreActions")}
                  aria-label={`${name} · ${t("common.moreActions")}`}
                  aria-expanded={showActions}
                  onClick={(event) => {
                    event.stopPropagation();
                    setActionId(showActions ? null : id);
                  }}
                >
                  <Ellipsis size={17} aria-hidden />
                </button>
              )}
            </div>

            {showActions && (
              <div
                ref={actions}
                role="group"
                aria-label={name}
                className="mt-1 flex justify-end gap-1 rounded-lg bg-[var(--subtle)] px-1 py-0.5"
              >
                {depth < 2 && (
                  <button
                    type="button"
                    className="icon-button"
                    title={t("collections.addSubCollection")}
                    aria-label={t("collections.addSubCollection")}
                    onClick={() => onOpenAddSubCollectionModal(id)}
                  >
                    <FolderPlus size={16} aria-hidden />
                  </button>
                )}
                <button
                  type="button"
                  className="icon-button"
                  title={t("common.edit")}
                  aria-label={t("common.edit")}
                  onClick={() => onEditCollection(collection)}
                >
                  <Pencil size={16} aria-hidden />
                </button>
                <button
                  type="button"
                  className="icon-button text-red-700 dark:text-red-300"
                  title={t("common.delete")}
                  aria-label={t("common.delete")}
                  onClick={() => onDeleteCollectionRequest(id, name)}
                >
                  <Trash2 size={16} aria-hidden />
                </button>
              </div>
            )}
          </div>
          {open && (
            <ul className="ml-5 space-y-0.5 border-l border-[var(--rule)] pl-0.5">
              {renderBranch(id, depth + 1)}
            </ul>
          )}
        </li>
      );
    });
  }

  return (
    <nav
      className="mt-4 border-t border-[var(--rule)] pt-3"
      aria-label={t("collections.title")}
      onClick={actionId ? () => setActionId(null) : undefined}
    >
      <div className="space-y-0.5">
        {filters.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-pressed={selectedCollection === id}
            aria-label={t(label)}
            title={collapsed ? t(label) : undefined}
            onClick={() => onCollectionChange(id)}
            className={`flex min-h-[var(--control-size)] w-full items-center rounded-lg ${
              collapsed ? "justify-center" : "gap-3 px-3"
            } ${selectedCollection === id ? selectedRow : defaultRow}`}
          >
            <Icon
              size={18}
              aria-hidden
              className={selectedCollection === id ? "shrink-0" : "shrink-0 text-[var(--muted)]"}
            />
            {!collapsed && <span className="truncate">{t(label)}</span>}
          </button>
        ))}
      </div>

      <div className={`mb-1 mt-3 flex items-center ${collapsed ? "justify-center" : "pl-3"}`}>
        {!collapsed && (
          <>
            <h2 className="min-w-0 flex-1 truncate text-xs font-semibold text-[var(--muted)]">
              {t("collections.title")}
            </h2>
            {branches.length > 0 && (
              <button
                type="button"
                className="icon-button shrink-0"
                title={toggleAllLabel}
                aria-label={toggleAllLabel}
                aria-expanded={allOpen}
                onClick={() => setOpenIds(new Set(allOpen ? [] : branches))}
              >
                <ToggleAll size={16} aria-hidden />
              </button>
            )}
          </>
        )}
        <button
          type="button"
          className="icon-button shrink-0"
          title={t("collections.newCollection")}
          aria-label={t("collections.newCollection")}
          onClick={onOpenAddCollectionModal}
        >
          <Plus size={18} aria-hidden />
        </button>
      </div>

      {loading ? (
        <div role="status" className="flex justify-center py-3 text-[var(--muted)]">
          <LoaderCircle size={18} className="motion-safe:animate-spin" aria-hidden />
          <span className="sr-only">{t("common.loading")}</span>
        </div>
      ) : collections.length ? (
        <ul className="space-y-0.5">{renderBranch(null, 0)}</ul>
      ) : !collapsed && (
        <p className="px-3 py-2 text-xs leading-5 text-[var(--muted)]">
          {t("collections.noCollectionsFound")}
        </p>
      )}
    </nav>
  );
};
