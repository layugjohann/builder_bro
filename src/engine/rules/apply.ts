import type { BuildWarning, HardwareItem, ToolListItem } from "../types";
import type { RuleContext } from "./context";
import { hardwareRules } from "./hardware/registry";
import { toolRules } from "./tools/registry";
import { buildWarningRules } from "./warnings/registry";

/** Runs every Hardware rule, summing items that share an id. */
export function countHardware(ctx: RuleContext): HardwareItem[] {
  const items = new Map<string, HardwareItem>();
  for (const rule of hardwareRules) {
    for (const item of rule.items(ctx)) {
      const existing = items.get(item.id);
      if (existing) existing.quantity += item.quantity;
      else items.set(item.id, { ...item });
    }
  }
  return [...items.values()];
}

/** Runs every Tool rule, de-duplicating by id in rule order, and marks each tool owned or not. */
export function listTools(ctx: RuleContext, ownedToolIds: readonly string[]): ToolListItem[] {
  const owned = new Set(ownedToolIds);
  const tools = new Map<string, ToolListItem>();
  for (const rule of toolRules) {
    if (!rule.applies(ctx)) continue;
    for (const tool of rule.tools) {
      if (!tools.has(tool.id)) tools.set(tool.id, { ...tool, owned: owned.has(tool.id) });
    }
  }
  return [...tools.values()];
}

/** Runs every Build Warning rule, in rule order. */
export function listBuildWarnings(ctx: RuleContext): BuildWarning[] {
  return buildWarningRules.flatMap((rule) => rule.warnings(ctx));
}
