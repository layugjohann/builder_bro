import { backPanel } from "./back-panel";
import { carcass } from "./carcass";
import type { RegisteredAssembly } from "./definition";
import { shelf } from "./shelf";

/** Every Assembly the Engine knows. Adding an Assembly means adding it here. */
export const assemblyRegistry: readonly RegisteredAssembly[] = [carcass, shelf, backPanel];

export function findAssembly(name: string): RegisteredAssembly | undefined {
  return assemblyRegistry.find((a) => a.name === name);
}
