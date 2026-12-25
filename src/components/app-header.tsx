import Link from "next/link";
import { UnitToggle } from "./units";

/** The wordmark (linking Home), the units switch and a link to Settings. */
export function AppHeader() {
  return (
    <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <Link href="/">BUILDER BRO</Link>
      <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
        <UnitToggle />
        <Link href="/settings">Settings</Link>
      </span>
    </header>
  );
}
