import type { BuildWarning } from "../../types";
import type { RuleContext } from "../context";

/** One Build Warning rule: cautions about a buildable plan. A Build Warning never blocks a Build Plan. */
export type BuildWarningRule = {
  name: BuildWarning["rule"];
  warnings(ctx: RuleContext): BuildWarning[];
};

export function defineBuildWarningRule(rule: BuildWarningRule): BuildWarningRule {
  return rule;
}
