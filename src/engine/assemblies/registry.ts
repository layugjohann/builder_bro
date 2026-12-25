import { backPanel } from "./back-panel";
import { carcass } from "./carcass";
import type { RegisteredAssembly } from "./definition";
import { divider } from "./divider";
import { faceFrame } from "./face-frame";
import { shelf } from "./shelf";
import { tableBase } from "./table-base";
import { top } from "./top";

/** Every Assembly the Engine knows. Adding an Assembly means adding it here. */
export const assemblyRegistry: readonly RegisteredAssembly[] = [
  carcass,
  shelf,
  divider,
  backPanel,
  faceFrame,
  top,
  tableBase,
];

export function findAssembly(name: string): RegisteredAssembly | undefined {
  return assemblyRegistry.find((a) => a.name === name);
}
