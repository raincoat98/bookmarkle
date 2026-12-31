import { useEffect } from "react";
import { normalizeBookmarkUrl, webHost } from "../../utils/bookmarkUrl";

export function usePasteBookmark(enabled: boolean, onPasteUrl: (url: string) => void) {
  useEffect(() => {
    if (!enabled) return;
    const handlePaste = (event: ClipboardEvent) => {
      if (event.defaultPrevented || document.querySelector("dialog[open]")) return;
      const target = event.target;
      if (target instanceof HTMLElement && (target.matches("input, textarea") || target.isContentEditable)) return;

      const url = normalizeBookmarkUrl(event.clipboardData?.getData("text/plain") ?? "");
      if (!webHost(url)) return;
      event.preventDefault();
      onPasteUrl(url);
    };
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [enabled, onPasteUrl]);
}
