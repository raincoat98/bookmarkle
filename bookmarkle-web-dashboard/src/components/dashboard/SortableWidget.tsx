import type { ReactNode } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ChevronDown, ChevronUp, EyeOff, Eye, GripVertical } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { WidgetConfig } from "../../hooks/widget/useWidgetOrder";

interface SortableWidgetProps {
  widget: WidgetConfig;
  label: string;
  children: ReactNode;
  isEditMode: boolean;
  isMobile: boolean;
  onToggle: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  editControls?: ReactNode;
}

function widgetWidth({ id, size }: WidgetConfig) {
  if (id === "clock") return "flex-[1.3_1_320px]";
  if (id !== "bible-verse" || size === "large") return "basis-full";
  return size === "small" ? "flex-[1_1_280px]" : "flex-[2_1_380px]";
}

export function SortableWidget({
  widget, label, children, isEditMode, isMobile, onToggle, onMoveUp, onMoveDown, editControls,
}: SortableWidgetProps) {
  const { t } = useTranslation();
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: widget.id, disabled: !isEditMode || isMobile,
  });

  return (
    <section
      ref={setNodeRef} aria-label={label}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`relative flex flex-col min-w-0 ${widgetWidth(widget)} ${isDragging ? "z-40 shadow-lg" : ""} ${
        isEditMode ? "surface p-2" : ""
      }`}
    >
      {isEditMode && (
        <div className="flex flex-wrap items-center gap-0.5 pb-2">
          {!isMobile && (
            <button
              ref={setActivatorNodeRef} {...attributes} {...listeners}
              aria-label={`${label} · ${t("common.drag")}`}
              className="icon-button touch-none cursor-grab active:cursor-grabbing"
            >
              <GripVertical size={18} />
            </button>
          )}
          <h2 className="flex-1 px-1 text-sm font-semibold [overflow-wrap:anywhere]">{label}</h2>
          <div className="ml-auto flex items-center gap-0.5">
            {editControls}
            <button className="icon-button" disabled={!onMoveUp} onClick={onMoveUp} title={t("common.moveUp")} aria-label={t("common.moveUp")}>
              <ChevronUp size={18} />
            </button>
            <button className="icon-button" disabled={!onMoveDown} onClick={onMoveDown} title={t("common.moveDown")} aria-label={t("common.moveDown")}>
              <ChevronDown size={18} />
            </button>
            <button
              onClick={onToggle} className="icon-button"
              title={t(widget.enabled ? "dashboard.hideWidget" : "dashboard.showWidget")}
              aria-label={t(widget.enabled ? "dashboard.hideWidget" : "dashboard.showWidget")}
            >
              {widget.enabled ? <Eye size={18} /> : <EyeOff size={18} />}
            </button>
          </div>
        </div>
      )}
      {widget.enabled && children}
    </section>
  );
}
