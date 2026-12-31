import { useEffect, useState } from "react";
import {
  DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { ArrowLeftRight, ArrowUpDown, Check, RotateCcw, SlidersHorizontal } from "lucide-react";
import { useTranslation } from "react-i18next";
import { SortableWidget } from "./SortableWidget";
import { QuickActions } from "./widgets/QuickActions";
import { BookmarksWidget } from "./widgets/BookmarksWidget";
import { ClockWidget } from "./widgets/ClockWidget";
import { BibleVerseWidget } from "./widgets/BibleVerseWidget";
import { useVerseFont } from "./widgets/useVerseFont";
import { NotificationDropdown } from "./NotificationDropdown";
import { useWidgetOrder, type WidgetConfig } from "../../hooks/widget/useWidgetOrder";
import type { Bookmark, Collection } from "../../types";

interface DashboardOverviewProps {
  hideNotifications?: boolean;
  bookmarks: Bookmark[];
  collections: Collection[];
  onEdit: (bookmark: Bookmark) => void;
  onDelete: (id: string) => void;
  onToggleFavorite: (id: string, isFavorite: boolean) => void;
  onAddBookmark: () => void;
  onAddCollection: () => void;
  userId: string;
  bookmarksLoading?: boolean;
  collectionsLoading?: boolean;
}

const swapKey = "bookmarksWidget_swapped";

export function DashboardOverview({
  bookmarks, collections, onEdit, onDelete, onToggleFavorite, onAddBookmark,
  onAddCollection, userId, bookmarksLoading, collectionsLoading, hideNotifications,
}: DashboardOverviewProps) {
  const { t } = useTranslation();
  const {
    widgets, enabledWidgets, isEditMode, setIsEditMode, reorderWidgets,
    toggleWidget, resetWidgetOrder, moveWidgetUp, moveWidgetDown, setVerseSize,
  } = useWidgetOrder(userId);
  const { font, setVerseFont } = useVerseFont();
  const [swapped, setSwapped] = useState(() => {
    try { return localStorage.getItem(swapKey) === "true"; } catch { return false; }
  });
  const [isMobile, setIsMobile] = useState(() => window.innerWidth < 768);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobile(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    const from = widgets.findIndex((widget) => widget.id === active.id);
    const to = widgets.findIndex((widget) => widget.id === over.id);
    if (from !== -1 && to !== -1) reorderWidgets(arrayMove(widgets, from, to));
  };

  const swapPanels = (next: boolean) => {
    setSwapped(next);
    try { localStorage.setItem(swapKey, String(next)); } catch { /* Session only. */ }
  };

  const labels = {
    clock: t("dashboard.clock"),
    bookmarks: t("bookmarks.title"),
    "quick-actions": t("dashboard.quickActions"),
    "bible-verse": t("dashboard.todaysBibleVerse"),
  };

  const renderWidget = ({ id, size }: WidgetConfig) => {
    switch (id) {
      case "clock": return <ClockWidget />;
      case "bible-verse": return <BibleVerseWidget size={size ?? "large"} onResize={setVerseSize} font={font} onFontChange={setVerseFont} />;
      case "quick-actions": return (
        <QuickActions onAddBookmark={onAddBookmark} onAddCollection={onAddCollection} loading={collectionsLoading} />
      );
      case "bookmarks": return (
        <BookmarksWidget
          bookmarks={bookmarks} collections={collections} loading={bookmarksLoading} swapped={swapped}
          onEdit={onEdit} onDelete={onDelete} onToggleFavorite={onToggleFavorite}
        />
      );
    }
  };

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-2 mb-5 sm:mb-6">
        <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">{t("dashboard.title")}</h1>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {!isEditMode && !hideNotifications && <NotificationDropdown userId={userId} isMobile={isMobile} />}
          {isEditMode && (
            <button className="icon-button" title={t("dashboard.reset")} aria-label={t("dashboard.reset")} onClick={() => {
              resetWidgetOrder();
              swapPanels(false);
            }}>
              <RotateCcw size={17} />
            </button>
          )}
          <button
            onClick={() => setIsEditMode(!isEditMode)}
            className={`${isEditMode ? "primary-button" : "tool-button"} min-w-[var(--control-size)]`}
            aria-pressed={isEditMode}
            aria-label={t(isEditMode ? "dashboard.editComplete" : "dashboard.editWidget")}
          >
            {isEditMode ? <Check size={16} /> : <SlidersHorizontal size={16} />}
            <span className="hidden min-[380px]:inline">{t(isEditMode ? "dashboard.editComplete" : "dashboard.editWidget")}</span>
          </button>
        </div>
      </header>

      {!enabledWidgets.length && (
        <p className="surface py-12 px-4 text-center text-sm text-[var(--muted)]">{t("dashboard.noWidgets")}</p>
      )}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={enabledWidgets.map((widget) => widget.id)} strategy={rectSortingStrategy}>
          <div className={`flex flex-wrap gap-4 lg:gap-5 ${isEditMode ? "" : "dashboard-widgets"}`}>
            {enabledWidgets.map((widget, index) => (
              <SortableWidget
                key={widget.id} widget={widget} label={labels[widget.id]}
                isEditMode={isEditMode} isMobile={isMobile}
                onToggle={() => toggleWidget(widget.id)}
                onMoveUp={index ? () => moveWidgetUp(widget.id) : undefined}
                onMoveDown={index < enabledWidgets.length - 1 ? () => moveWidgetDown(widget.id) : undefined}
                editControls={widget.id === "bookmarks" && (
                  <button className="icon-button" onClick={() => swapPanels(!swapped)} title={t("dashboard.swap")} aria-label={t("dashboard.swap")}>
                    <ArrowLeftRight className="hidden md:block" size={17} />
                    <ArrowUpDown className="md:hidden" size={17} />
                  </button>
                )}
              >
                {renderWidget(widget)}
              </SortableWidget>
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </>
  );
}
