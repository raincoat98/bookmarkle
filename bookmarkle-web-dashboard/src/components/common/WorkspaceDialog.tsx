import { useEffect, useId, useRef, type PointerEvent, type ReactNode } from "react";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";

interface WorkspaceDialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  compact?: boolean;
  busy?: boolean;
  mobileSheet?: boolean;
}

export function WorkspaceDialog({ title, onClose, children, footer, compact, busy, mobileSheet }: WorkspaceDialogProps) {
  const { t } = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);
  const gesture = useRef<{ pointer: number; y: number } | null>(null);
  const titleId = useId();
  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  // Only the header owns the gesture. Scrolling a long form never dismisses it.
  const startDrag = (event: PointerEvent<HTMLElement>) => {
    if (!mobileSheet || busy || !event.isPrimary || event.button !== 0 ||
        (event.target as Element).closest("button") || window.matchMedia("(min-width: 640px)").matches) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = { pointer: event.pointerId, y: event.clientY };
  };

  const drag = (event: PointerEvent<HTMLElement>) => {
    if (gesture.current?.pointer !== event.pointerId) return;
    dialog.current!.style.transform = `translateY(${Math.max(0, event.clientY - gesture.current.y)}px)`;
  };

  const endDrag = (event: PointerEvent<HTMLElement>) => {
    if (gesture.current?.pointer !== event.pointerId) return;
    const distance = event.clientY - gesture.current.y;
    gesture.current = null;
    dialog.current!.style.transform = "";
    if (event.type === "pointerup" && !busy && distance >= 72) onClose();
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      aria-busy={busy}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(event) => {
        if (!busy && event.target === event.currentTarget) onClose();
      }}
      className={`surface m-auto max-h-[90dvh] w-[calc(100%-2rem)] flex-col overflow-hidden p-0 text-[var(--ink)] open:flex backdrop:bg-black/40 ${compact ? "max-w-sm" : "max-w-lg"} ${mobileSheet ? "max-sm:mb-0 max-sm:w-full max-sm:max-w-full max-sm:rounded-b-none max-sm:pb-[env(safe-area-inset-bottom)] max-sm:pl-[env(safe-area-inset-left)] max-sm:pr-[env(safe-area-inset-right)]" : ""}`}
    >
      <header
        className={`shrink-0 border-b border-[var(--rule)] py-3 pl-4 pr-3 sm:pl-5 ${mobileSheet ? "max-sm:cursor-grab max-sm:touch-none max-sm:select-none max-sm:py-2" : ""}`}
        onPointerDown={startDrag} onPointerMove={drag} onPointerUp={endDrag} onPointerCancel={endDrag} onLostPointerCapture={endDrag}
      >
        {mobileSheet && <div aria-hidden="true" className="mx-auto mb-1 h-1 w-10 rounded-full bg-[var(--muted)] opacity-40 sm:hidden" />}
        <div className="flex items-center justify-between gap-3">
          <h2 id={titleId} title={title} className="line-clamp-2 text-base font-semibold [overflow-wrap:anywhere]">{title}</h2>
          <button type="button" className="icon-button" aria-label={t("common.close")} disabled={busy} onClick={onClose}>
            <X size={18} />
          </button>
        </div>
      </header>
      <div className="min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5">{children}</div>
      {footer && <footer className="shrink-0 border-t border-[var(--rule)] p-3">{footer}</footer>}
    </dialog>
  );
}
