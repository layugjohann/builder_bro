import type { Tool } from "../../types";
import type { RuleContext } from "../context";

/** One Tool rule: the tools a Build Plan needs. The Tool List is de-duplicated by id. */
export type ToolRule = {
  name: string;
  tools(ctx: RuleContext): Tool[];
};

export function defineToolRule(rule: ToolRule): ToolRule {
  return rule;
}
