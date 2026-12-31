import { getDomainFromUrl } from "./favicon";

export function normalizeBookmarkUrl(value: string) {
  const url = value.trim();
  if (!url || /^[a-z][a-z0-9+.-]*:(?!\d)/i.test(url)) return url;
  return `https://${url}`;
}

export function webHost(url: string) {
  return /^https?:\/\//i.test(url) ? getDomainFromUrl(url) : "";
}

export function bookmarkUrlKey(value: string) {
  const url = normalizeBookmarkUrl(value);
  if (!/^https?:\/\//i.test(url)) return;
  try {
    return new URL(url).href;
  } catch {
    return;
  }
}
