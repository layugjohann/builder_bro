import { z } from "zod";
import type { BayMode, BuildError } from "./types";

/** How one Bay is sized. `even` is the default and counts as ratio weight 1. */
export const bayModeSchema: z.ZodType<BayMode> = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("even") }),
  z.object({ mode: z.literal("ratio"), weight: z.number().positive() }),
  z.object({ mode: z.literal("fixed"), size: z.number().positive() }),
]);

/** Tolerance for comparing lengths that are rounded to 0.1 mm. */
const tolerance = 0.05;

export type BaySplit = {
  /** The space to split, e.g. a Carcass's interior height. */
  available: number;
  /** The total thickness of the Parts between the Bays (e.g. every Shelf). */
  splitterTotal: number;
  /** One mode per Bay, in order. */
  modes: BayMode[];
  /** Plain-language names for Build Errors, e.g. "the 3 Shelves" and "interior height". */
  splitterLabel: string;
  spaceLabel: string;
};

const mm = (v: number) => `${Math.round(v * 10) / 10} mm`;
const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Sizes Bays: fixed sizes are subtracted first, then the rest is split by
 * ratio weight (`even` counts as weight 1). Nothing is ever shrunk: if the
 * Bays can't fit, the result is a Build Error.
 */
export function splitBays(split: BaySplit): { ok: true; sizes: number[] } | { ok: false; error: BuildError } {
  const { available, splitterTotal, modes, splitterLabel, spaceLabel } = split;
  const fixedTotal = modes.reduce((sum, m) => sum + (m.mode === "fixed" ? m.size : 0), 0);
  const weights = modes.map((m) => (m.mode === "fixed" ? 0 : m.mode === "ratio" ? m.weight : 1));
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  const remaining = available - fixedTotal - splitterTotal;
  const flexible = totalWeight > 0;
  const withSplitters = splitterTotal > 0 ? ` and ${splitterLabel} take ${mm(splitterTotal)}` : "";

  if (fixedTotal > 0 && (remaining < -tolerance || (flexible && remaining <= tolerance))) {
    const overflow = remaining < -tolerance;
    return {
      ok: false,
      error: {
        code: "bays-exceed-space",
        message:
          `Fixed Bays total ${mm(fixedTotal)}${withSplitters}, but only ${mm(available)} of ${spaceLabel} is available` +
          (overflow ? "" : ", leaving no room for the other Bays") +
          ". Make the fixed Bays smaller or the furniture larger.",
      },
    };
  }
  if (flexible && remaining <= tolerance) {
    return {
      ok: false,
      error: {
        code: "bays-exceed-space",
        message:
          splitterTotal > 0
            ? `${capitalise(splitterLabel)} take ${mm(splitterTotal)}, but only ${mm(available)} of ${spaceLabel} ` +
              "is available, leaving no room for the Bays. Make the furniture larger."
            : `There is no ${spaceLabel} left for a Bay (${mm(available)}). Make the furniture larger.`,
      },
    };
  }
  if (!flexible && Math.abs(remaining) > tolerance) {
    return {
      ok: false,
      error: {
        code: "fixed-bays-underfill",
        message:
          `Every Bay is fixed, but they total ${mm(fixedTotal)}${withSplitters}, ` +
          `which doesn't fill the ${mm(available)} of ${spaceLabel}. ` +
          "Set one Bay to even or ratio so it takes up the rest, or change the fixed sizes.",
      },
    };
  }
  return {
    ok: true,
    sizes: modes.map((m, i) => (m.mode === "fixed" ? m.size : (remaining * weights[i]) / totalWeight)),
  };
}
