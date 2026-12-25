import Link from "next/link";
import { UnitToggle } from "./units";

/** The wordmark (linking Home) and the units switch. */
export function AppHeader() {
  return (
    <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
      <Link href="/">BUILDER BRO</Link>
      <UnitToggle />
    </header>
  );
}
