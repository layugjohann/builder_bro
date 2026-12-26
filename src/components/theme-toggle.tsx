"use client";

import { useEffect } from "react";
import { setTheme, syncThemeColor, useTheme } from "./theme";

function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.5M12 19v2.5M21.5 12H19M5 12H2.5M18.7 5.3l-1.77 1.77M7.07 16.93 5.3 18.7M18.7 18.7l-1.77-1.77M7.07 7.07 5.3 5.3" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
    </svg>
  );
}

/** Switches between light and dark; shows the theme it switches to. */
export function ThemeToggle() {
  const theme = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  const label = `Switch to ${next} mode`;

  useEffect(() => syncThemeColor(theme), [theme]);

  return (
    <button type="button" className="btn btn--icon" aria-label={label} title={label} onClick={() => setTheme(next)}>
      {next === "light" ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}
