import { useState } from "react";

export type VerseFont = "serif" | "myeongjo" | "nanum" | "sans";

const valid: VerseFont[] = ["serif", "myeongjo", "nanum", "sans"];

export function loadVerseFont(): VerseFont {
  try {
    const saved = localStorage.getItem("bible-verse-font");
    if (saved === null) return "serif";
    return valid.includes(saved as VerseFont) ? (saved as VerseFont) : "serif";
  } catch {
    return "serif";
  }
}

export function useVerseFont() {
  const [font, setFont] = useState(loadVerseFont);
  const setVerseFont = (next: VerseFont) => {
    setFont(next);
    try { localStorage.setItem("bible-verse-font", next); } catch { /* Session only. */ }
  };
  return { font, setVerseFont };
}
