"use client";

import { useSyncExternalStore } from "react";

/**
 * Light (whiteprint) or dark (blueprint). The app follows the system setting
 * until the owner picks one with the toggle; the pick is kept in this browser.
 */
export type Theme = "light" | "dark";

const storageKey = "builder-bro-theme";
const changeEvent = "builder-bro-theme-change";
const darkQuery = "(prefers-color-scheme: dark)";

/** The theme's --paper, for the browser's address bar (see globals.css). */
const paperColor: Record<Theme, string> = { light: "#eaf1fb", dark: "#0f3d7a" };

/**
 * Runs in <head> before the first paint, so a picked theme never flashes the
 * system one. Keep it in step with `setTheme`.
 */
export const themeScript = `(function(){try{var t=localStorage.getItem("${storageKey}");if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;

function currentTheme(): Theme {
  const picked = document.documentElement.getAttribute("data-theme");
  if (picked === "light" || picked === "dark") return picked;
  return window.matchMedia(darkQuery).matches ? "dark" : "light";
}

export function setTheme(theme: Theme): void {
  document.documentElement.setAttribute("data-theme", theme);
  try {
    localStorage.setItem(storageKey, theme);
  } catch {
    // Storage blocked (e.g. private mode): the pick lasts until the page reloads.
  }
  syncThemeColor(theme);
  window.dispatchEvent(new Event(changeEvent));
}

/** Points the address-bar colour at the theme in use, not the system one. */
export function syncThemeColor(theme: Theme): void {
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    meta.setAttribute("content", paperColor[theme]);
  }
}

function subscribe(onChange: () => void): () => void {
  const media = window.matchMedia(darkQuery);
  media.addEventListener("change", onChange);
  window.addEventListener(changeEvent, onChange);
  return () => {
    media.removeEventListener("change", onChange);
    window.removeEventListener(changeEvent, onChange);
  };
}

/** The theme in use. Before hydration (on the server) it reads as light. */
export function useTheme(): Theme {
  return useSyncExternalStore(subscribe, currentTheme, () => "light");
}
