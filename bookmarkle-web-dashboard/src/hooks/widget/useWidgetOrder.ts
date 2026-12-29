import { useState } from "react";
import { arrayMove } from "@dnd-kit/sortable";

export type WidgetId = "clock" | "bookmarks" | "quick-actions" | "bible-verse";
export type VerseSize = "small" | "medium" | "large";

export interface WidgetConfig {
  id: WidgetId;
  enabled: boolean;
  size?: VerseSize;
}

const defaults: WidgetConfig[] = [
  { id: "bible-verse", enabled: true, size: "large" },
  { id: "quick-actions", enabled: true },
  { id: "bookmarks", enabled: true },
  { id: "clock", enabled: true },
];

export function loadWidgetOrder(key: string): WidgetConfig[] {
  try {
    const saved: WidgetConfig[] = JSON.parse(localStorage.getItem(key) ?? "[]");
    const remaining = new Map(defaults.map((widget) => [widget.id, widget]));
    const widgets: WidgetConfig[] = [];
    for (const item of saved) {
      const widget = remaining.get(item.id);
      if (!widget) continue;
      remaining.delete(item.id);
      const next = { ...widget, enabled: item.enabled !== false };
      if (item.id === "bible-verse" && (item.size === "small" || item.size === "medium")) {
        next.size = item.size;
      }
      widgets.push(next);
    }
    // Older layouts without the verse widget get it in the new default position.
    const verse = remaining.get("bible-verse");
    if (verse) {
      widgets.unshift(verse);
      remaining.delete("bible-verse");
    }
    return widgets.concat([...remaining.values()]);
  } catch {
    return defaults;
  }
}

const loadWidgets = loadWidgetOrder;

// DashboardOverview is keyed by userId. Read preferences before mounting any hidden widgets.
export function useWidgetOrder(userId: string) {
  const storageKey = `widget-order-${userId}`;
  const [widgets, setWidgets] = useState(() => userId ? loadWidgets(storageKey) : defaults);
  const [isEditMode, setIsEditMode] = useState(false);

  const save = (next: WidgetConfig[]) => {
    setWidgets(next);
    if (!userId) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch (error) {
      console.error("위젯 설정 저장 실패:", error);
    }
  };

  const move = (id: WidgetId, offset: number) => {
    const index = widgets.findIndex((item) => item.id === id);
    const target = index + offset;
    if (index >= 0 && target >= 0 && target < widgets.length) save(arrayMove(widgets, index, target));
  };

  return {
    widgets,
    enabledWidgets: isEditMode ? widgets : widgets.filter((item) => item.enabled),
    isEditMode,
    setIsEditMode,
    reorderWidgets: save,
    toggleWidget: (id: WidgetId) => save(widgets.map((item) =>
      item.id === id ? { ...item, enabled: !item.enabled } : item
    )),
    setVerseSize: (size: VerseSize) => save(widgets.map((item) =>
      item.id === "bible-verse" ? { ...item, size } : item
    )),
    resetWidgetOrder: () => save(defaults),
    moveWidgetUp: (id: WidgetId) => move(id, -1),
    moveWidgetDown: (id: WidgetId) => move(id, 1),
  };
}
