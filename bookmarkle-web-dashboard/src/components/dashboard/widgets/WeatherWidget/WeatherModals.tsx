import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";

interface WeatherDialogProps {
  title: ReactNode;
  children: ReactNode;
  onClose: () => void;
  wide?: boolean;
}

export const WeatherDialog = ({ title, children, onClose, wide }: WeatherDialogProps) => {
  const { t } = useTranslation();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // The browser's top layer escapes the sortable widget's transform and clipping.
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    dialog.querySelector("input")?.focus();
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={`fixed inset-0 m-auto max-h-none w-[calc(100vw-2rem)] bg-transparent p-0 text-[var(--ink)] backdrop:bg-black/40 ${wide ? "max-w-3xl" : "max-w-md"}`}
      onCancel={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div className="surface flex max-h-[calc(100dvh-2rem)] flex-col">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[var(--rule)] px-4 py-3 sm:px-5">
          <h2 id={titleId} className="flex min-w-0 items-center gap-2 text-base font-semibold [overflow-wrap:anywhere]">
            {title}
          </h2>
          <button type="button" className="icon-button shrink-0" onClick={onClose} aria-label={t("common.close")}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-5">{children}</div>
      </div>
    </dialog>
  );
};
