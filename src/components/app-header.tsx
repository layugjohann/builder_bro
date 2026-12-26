import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";

/** A gear, for the Settings button. */
function SettingsIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 2.8v2.6M12 18.6v2.6M21.2 12h-2.6M5.4 12H2.8M18.5 5.5l-1.84 1.84M7.34 16.66 5.5 18.5M18.5 18.5l-1.84-1.84M7.34 7.34 5.5 5.5" />
      <circle cx="12" cy="12" r="6.6" />
    </svg>
  );
}

/**
 * The logo and wordmark (linking Home, with the page it's on, e.g. `/ PLAN`) on
 * the left, and the light/dark toggle and Settings button on the right.
 */
export function AppHeader({ page, children }: { page?: string; children?: ReactNode }) {
  return (
    <header className="app-header">
      <Link href="/" className="wordmark" aria-label={page ? `Builder Bro: ${page}. Go Home` : "Builder Bro: Home"}>
        <Logo />
        BUILDER BRO{page && <span>&nbsp;/ {page.toUpperCase()}</span>}
      </Link>
      <span className="row">
        {children}
        <ThemeToggle />
        <Link href="/settings" className="btn btn--icon" aria-label="Settings" title="Settings">
          <SettingsIcon />
        </Link>
      </span>
    </header>
  );
}
