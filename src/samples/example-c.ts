import type { Design, TargetDimensions } from "@/engine";
import { exampleADesign, exampleATargetDimensions } from "./example-a";

/**
 * Example C from the spec: two variants of Example A that can't be built,
 * so they produce Build Errors and no Build Plan.
 */

/** Example A at 2600 mm tall: the Side is longer than a 3/4" plywood sheet (2440 mm). */
export const exampleCTooTallTargetDimensions: TargetDimensions = { ...exampleATargetDimensions, height: 2600 };

/** Example A with its bottom Bay fixed at 1800 mm, more than the 1764 mm interior height. */
export const exampleCFixedBayDesign: Design = {
  ...exampleADesign,
  assemblies: exampleADesign.assemblies.map((carcass) => ({
    ...carcass,
    params: { ...carcass.params, bays: [{ mode: "fixed", size: 1800 }] },
  })),
};
