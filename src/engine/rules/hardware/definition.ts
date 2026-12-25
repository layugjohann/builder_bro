import type { HardwareItem } from "../../types";
import type { RuleContext } from "../context";

/** One Hardware rule: counts the Hardware a Build Plan needs. Items with the same id are summed. */
export type HardwareRule = {
  name: string;
  items(ctx: RuleContext): HardwareItem[];
};

export function defineHardwareRule(rule: HardwareRule): HardwareRule {
  return rule;
}
