import { backPanel } from "./back-panel";
import { carcass } from "./carcass";
import type { RegisteredAssembly } from "./definition";
import { shelf } from "./shelf";
import { tableBase } from "./table-base";
import { top } from "./top";

/** Every Assembly the Engine knows. Adding an Assembly means adding it here. */
export const assemblyRegistry: readonly RegisteredAssembly[] = [carcass, shelf, backPanel, top, tableBase];

export function findAssembly(name: string): RegisteredAssembly | undefined {
  return assemblyRegistry.find((a) => a.name === name);
}
