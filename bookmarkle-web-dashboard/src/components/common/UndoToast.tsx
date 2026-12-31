import toast from "react-hot-toast";
import { Undo2 } from "lucide-react";

interface ShowUndoToastOptions {
  message: string;
  undoLabel: string;
  onUndo: () => Promise<void> | void;
  duration?: number;
}

export function showUndoToast({
  message,
  undoLabel,
  onUndo,
  duration = 5000,
}: ShowUndoToastOptions) {
  toast.custom(
    (t) => (
      <div
        role="status"
        className={`flex max-w-[360px] items-center gap-3 rounded-[14px] border border-white/10 bg-[#111113]/95 px-4 py-2.5 text-[13px] font-medium text-white shadow-xl backdrop-blur-md transition-opacity ${
          t.visible ? "opacity-100" : "opacity-0"
        }`}
      >
        <span className="min-w-0 flex-1 truncate">{message}</span>
        <button
          type="button"
          onClick={() => {
            toast.dismiss(t.id);
            void onUndo();
          }}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-violet-500/20 px-2.5 py-1 text-xs font-semibold text-violet-300 transition-colors hover:bg-violet-500/35 hover:text-white"
        >
          <Undo2 size={13} aria-hidden="true" />
          {undoLabel}
        </button>
      </div>
    ),
    { duration, position: "bottom-center" }
  );
}
