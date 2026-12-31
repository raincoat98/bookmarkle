import { useEffect } from "react";
import { getDomainFromUrl } from "../../utils/favicon";

export function normalizeBookmarkUrl(value: string) {
  const url = value.trim();
  if (!url || /^[a-z][a-z0-9+.-]*:(?!\d)/i.test(url)) return url;
  return `https://${url}`;
}

export function webHost(url: string) {
  return /^https?:\/\//i.test(url) ? getDomainFromUrl(url) : "";
}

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
