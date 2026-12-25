import type { Tool } from "../../types";
import type { RuleContext } from "../context";

/**
 * One Tool rule: the tools it adds, and when a Build Plan needs them. The
 * tools are listed up front so the user can mark which they own before any
 * plan needs them. The Tool List is de-duplicated by id.
 */
export type ToolRule = {
  name: string;
  tools: readonly Tool[];
  applies(ctx: RuleContext): boolean;
};

export function defineToolRule(rule: ToolRule): ToolRule {
  return rule;
}
