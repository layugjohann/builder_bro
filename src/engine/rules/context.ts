import type { Joint, Part, Stock } from "../types";

/** What a Hardware or Tool rule reads: the placed Parts and Joints of a Build Plan. */
export type RuleContext = {
  parts: readonly Part[];
  joints: readonly Joint[];
  part(id: string): Part;
  stock(id: string): Stock;
};
