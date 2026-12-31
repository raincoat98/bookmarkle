// 메인 진입점
import { initializeIcons } from "./popup/icons.js";
import { updateUIWithLanguage } from "./popup/ui.js";
import { loadTheme } from "./popup/theme.js";
import { loadAuthState } from "./popup/auth.js";
import { loadCurrentTabInfoToInput } from "./popup/bookmark.js";
import { initializeTagInput } from "./popup/tags.js";
import { initializeEventListeners } from "./popup/events.js";
import { setCollectionControlsState } from "./popup/collection-state.js";
import { setSaveButtonState } from "./popup/bookmark.js";
import { showQuickDuplicate } from "./popup/duplicate.js";

loadTheme();

const params = new URLSearchParams(location.search);
if (params.has("confirmation")) {
  showQuickDuplicate(Number(params.get("tab")), params.get("confirmation"));
} else {
  setCollectionControlsState();
  setSaveButtonState();

  const initialize = async () => {
    initializeIcons();
    await updateUIWithLanguage();
    initializeTagInput();
    initializeEventListeners();
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize);
  } else {
    setTimeout(initialize, 0);
  }

  loadAuthState().then(loadCurrentTabInfoToInput);
}
