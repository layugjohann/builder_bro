import type { Bay, Joint, Part, Stock, TargetDimensions } from "../types";

/** A load-bearing Part and how far it spans between its supports. */
export type Span = { partId: string; length: number };

/** What a Hardware, Tool or Build Warning rule reads: the placed Parts, Joints and Bays of a Build Plan. */
export type RuleContext = {
  parts: readonly Part[];
  joints: readonly Joint[];
  bays: readonly Bay[];
  spans: readonly Span[];
  targetDimensions: TargetDimensions;
  part(id: string): Part;
  stock(id: string): Stock;
};
