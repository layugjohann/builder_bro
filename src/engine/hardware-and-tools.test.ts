import { describe, expect, it } from "vitest";
import { buildPlan, defaultSettings, defaultStockCatalog, type BuildPlan, type Design, type TargetDimensions } from "@/engine";

function planFor(design: Design, target: TargetDimensions): BuildPlan {
  const result = buildPlan(design, target, defaultStockCatalog, defaultSettings);
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.plan;
}

/** A carcass with no Shelves: 2 Sides, a top and a bottom, so 4 Joints as long as the depth. */
function box(stockId: string, joint: "pocket-hole" | "butt-screw", backStockId?: string): Design {
  return {
    schemaVersion: 1,
    assemblies: [
      {
        assembly: "carcass",
        params: { stockId, joint },
        children: backStockId ? [{ assembly: "back-panel", params: { stockId: backStockId } }] : [],
      },
    ],
  };
}

const hardware = (plan: BuildPlan) => plan.shoppingList.hardware.map(({ name, quantity }) => [name, quantity]);
const tools = (plan: BuildPlan) => plan.toolList.map((t) => t.name);

describe("Hardware rules", () => {
  it("uses 1\" pocket screws for Parts 12–15 mm thick, at least 2 per Joint", () => {
    // 4 Joints 100 deep: max(2, ceil(100 / 150)) = 2 each.
    const plan = planFor(box("plywood-1/2", "pocket-hole"), { width: 600, height: 600, depth: 100 });
    expect(hardware(plan)).toEqual([
      ['1" coarse pocket screw', 4 * 2],
      ["Wood glue (bottle)", 1],
    ]);
  });

  it("adds a pocket screw for every 150 mm of Joint length", () => {
    // 4 Joints 451 deep: ceil(451 / 150) = 4 each.
    const plan = planFor(box("plywood-3/4", "pocket-hole"), { width: 600, height: 600, depth: 451 });
    expect(hardware(plan)).toEqual([
      ['1-1/4" coarse pocket screw', 4 * 4],
      ["Wood glue (bottle)", 1],
    ]);
  });

  it("uses #8 × 1-1/2\" screws for butt-screw Joints between thick Parts, and no glue", () => {
    // 4 Joints 401 deep: max(2, ceil(401 / 200)) = 3 each.
    const plan = planFor(box("plywood-3/4", "butt-screw"), { width: 600, height: 600, depth: 401 });
    expect(hardware(plan)).toEqual([['#8 × 1-1/2" screw', 4 * 3]]);
  });

  it("uses #6 × 3/4\" screws to attach a panel up to 6 mm thick", () => {
    // Back Panel 600 × 600 screwed to 2 Sides (600 long, 3 each) and top and bottom (564 long, 3 each).
    const plan = planFor(box("plywood-3/4", "butt-screw", "plywood-1/4"), { width: 600, height: 600, depth: 300 });
    expect(hardware(plan)).toEqual([
      ['#8 × 1-1/2" screw', 4 * 2], // carcass Joints 294.5 deep
      ['#6 × 3/4" screw', 2 * 3 + 2 * 3],
    ]);
  });
});

describe("Tool rules", () => {
  it("needs only the always-tools, a countersink bit and sheet-good tools for a butt-screwed plywood box", () => {
    const plan = planFor(box("plywood-3/4", "butt-screw"), { width: 600, height: 600, depth: 300 });
    expect(tools(plan)).toEqual([
      "Tape measure",
      "Speed square",
      "Clamps",
      "Drill/driver",
      "Countersink bit",
      "Circular saw",
      "Straightedge guide",
    ]);
  });

  it("needs a miter saw, and no sheet-good tools, for a lumber-only plan", () => {
    const plan = planFor(box("2x2", "pocket-hole"), { width: 600, height: 600, depth: 38 });
    expect(tools(plan)).toEqual(["Tape measure", "Speed square", "Clamps", "Drill/driver", "Pocket-hole jig", "Miter saw"]);
  });

  it("lists each tool once however many Joints and Parts need it", () => {
    const plan = planFor(box("plywood-3/4", "pocket-hole", "plywood-1/4"), { width: 600, height: 600, depth: 300 });
    const names = tools(plan);
    expect(new Set(names).size).toBe(names.length);
  });
});
