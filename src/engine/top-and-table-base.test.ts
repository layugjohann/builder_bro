import { describe, expect, it } from "vitest";
import { exampleBDesign, exampleBTargetDimensions } from "@/samples/example-b";
import {
  buildPlan,
  defaultSettings,
  defaultStockCatalog,
  designSchema,
  type BuildPlan,
  type Design,
  type TargetDimensions,
} from "@/engine";

function planFor(design: Design = exampleBDesign, target: TargetDimensions = exampleBTargetDimensions): BuildPlan {
  const result = buildPlan(design, target, defaultStockCatalog, defaultSettings);
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.plan;
}

function part(plan: BuildPlan, name: string) {
  const found = plan.parts.find((p) => p.name === name);
  if (!found) throw new Error(`no Part named ${name}`);
  return found;
}

/** A desk like Example B, with the given Top overhangs. */
function deskWith(overhangs: Record<string, number>): Design {
  const [top] = exampleBDesign.assemblies;
  return { ...exampleBDesign, assemblies: [{ ...top, params: { ...top.params, ...overhangs } }] };
}

describe("Example B (golden)", () => {
  // Target Dimensions 1200 W × 750 H × 600 D; 3/4" plywood Top (18 mm), 2x2 legs (38 × 38), 1x4 aprons (19 × 89).
  const W = 1200;
  const H = 750;
  const D = 600;
  const t = 18;
  const overhang = 25;
  const leg = 38;
  const apronT = 19;
  const apronH = 89;
  const legHeight = H - t; // 732
  const baseW = W - 2 * overhang; // 1150
  const baseD = D - 2 * overhang; // 550
  const longApron = baseW - 2 * leg; // 1074
  const shortApron = baseD - 2 * leg; // 474
  const apronZ = legHeight - apronH; // 643
  const legXs = [overhang, overhang + baseW - leg]; // 25, 1137
  const legYs = [overhang, overhang + baseD - leg]; // 25, 537

  it("works out the hand-derived numbers", () => {
    expect([legHeight, baseW, baseD, longApron, shortApron, apronZ]).toEqual([732, 1150, 550, 1074, 474, 643]);
    expect(legXs).toEqual([25, 1137]);
    expect(legYs).toEqual([25, 537]);
  });

  it("produces the Cut List with identical Parts grouped", () => {
    const rows = planFor().cutList.map(({ name, stockId, length, width, thickness, quantity }) => ({
      name,
      stockId,
      length,
      width,
      thickness,
      quantity,
    }));
    expect(rows).toEqual([
      { name: "Top", stockId: "plywood-3/4", length: W, width: D, thickness: t, quantity: 1 },
      { name: "Leg", stockId: "2x2", length: legHeight, width: leg, thickness: leg, quantity: 4 },
      { name: "Front/Back Apron", stockId: "1x4", length: longApron, width: apronH, thickness: apronT, quantity: 2 },
      { name: "Side Apron", stockId: "1x4", length: shortApron, width: apronH, thickness: apronT, quantity: 2 },
    ]);
  });

  it("places every Part in the spec's coordinate system", () => {
    const plan = planFor();
    const placement = (name: string) => part(plan, name).placement;
    expect(plan.parts).toHaveLength(9);
    expect(placement("Top")).toEqual({ min: { x: 0, y: 0, z: legHeight }, size: { x: W, y: D, z: t } });
    const legSize = { x: leg, y: leg, z: legHeight };
    expect(placement("Front Left Leg")).toEqual({ min: { x: 25, y: 25, z: 0 }, size: legSize });
    expect(placement("Front Right Leg")).toEqual({ min: { x: 1137, y: 25, z: 0 }, size: legSize });
    expect(placement("Back Left Leg")).toEqual({ min: { x: 25, y: 537, z: 0 }, size: legSize });
    expect(placement("Back Right Leg")).toEqual({ min: { x: 1137, y: 537, z: 0 }, size: legSize });
    const long = { x: longApron, y: apronT, z: apronH };
    expect(placement("Front Apron")).toEqual({ min: { x: 63, y: 25, z: 643 }, size: long });
    expect(placement("Back Apron")).toEqual({ min: { x: 63, y: 556, z: 643 }, size: long });
    const side = { x: apronT, y: shortApron, z: apronH };
    expect(placement("Left Side Apron")).toEqual({ min: { x: 25, y: 63, z: 643 }, size: side });
    expect(placement("Right Side Apron")).toEqual({ min: { x: 1156, y: 63, z: 643 }, size: side });
  });

  it("joins every apron to two legs and to the Top with pocket-hole Joints", () => {
    const plan = planFor();
    expect(plan.joints.every((j) => j.type === "pocket-hole")).toBe(true);
    const topId = part(plan, "Top").id;
    const toTop = plan.joints.filter((j) => j.partIds.includes(topId));
    const toLegs = plan.joints.filter((j) => !j.partIds.includes(topId));
    expect(toLegs).toHaveLength(8);
    for (const j of toLegs) expect(j.length).toBe(apronH);
    expect(toTop.map((j) => j.length).sort((a, b) => a - b)).toEqual([shortApron, shortApron, longApron, longApron]);
  });

  it("produces the Shopping List", () => {
    const { stock, hardware } = planFor().shoppingList;
    // 3 legs per 8 ft board (3·732 + 2·3 = 2202 ≤ 2438); 1074 + 3 + 1074 on one 1x4, 474 + 3 + 474 on another.
    expect(stock).toEqual([
      { stockId: "plywood-3/4", kind: "sheet", length: 2440, quantity: 1 },
      { stockId: "2x2", kind: "lumber", length: 2438, quantity: 2 },
      { stockId: "1x4", kind: "lumber", length: 2438, quantity: 2 },
    ]);
    // 8 apron-to-leg Joints × 2 = 16; Top-to-apron 2·ceil(1074/150) + 2·ceil(474/150) = 16 + 8 = 24.
    const pocketScrews = 8 * 2 + 2 * Math.ceil(1074 / 150) + 2 * Math.ceil(474 / 150);
    expect(pocketScrews).toBe(40);
    expect(hardware.map(({ name, quantity }) => ({ name, quantity }))).toEqual([
      { name: '1-1/4" coarse pocket screw', quantity: pocketScrews },
      { name: "Wood glue (bottle)", quantity: 1 },
    ]);
  });

  it("lists a miter saw and no countersink bit, with no Build Warnings", () => {
    const plan = planFor();
    expect(plan.toolList.map((tool) => tool.name)).toEqual([
      "Tape measure",
      "Speed square",
      "Clamps",
      "Drill/driver",
      "Pocket-hole jig",
      "Circular saw",
      "Straightedge guide",
      "Miter saw",
    ]);
    expect(plan.warnings).toEqual([]);
  });

  it("is accepted by the Design schema", () => {
    expect(designSchema.safeParse(exampleBDesign).success).toBe(true);
  });
});

describe("Top", () => {
  it("overhangs each side by its own amount, insetting the Table Base", () => {
    const plan = planFor(deskWith({ overhangFront: 50, overhangBack: 0, overhangLeft: 10, overhangRight: 40 }));
    // Base footprint: 1200 − 10 − 40 = 1150 wide, 600 − 50 − 0 = 550 deep, from (10, 50).
    expect(part(plan, "Top").placement).toEqual({ min: { x: 0, y: 0, z: 732 }, size: { x: 1200, y: 600, z: 18 } });
    expect(part(plan, "Front Left Leg").placement.min).toEqual({ x: 10, y: 50, z: 0 });
    expect(part(plan, "Back Right Leg").placement.min).toEqual({ x: 10 + 1150 - 38, y: 50 + 550 - 38, z: 0 });
    expect(part(plan, "Back Apron").placement.min).toEqual({ x: 48, y: 50 + 550 - 19, z: 643 });
    expect(part(plan, "Right Side Apron").placement.min).toEqual({ x: 10 + 1150 - 19, y: 88, z: 643 });
  });

  it("with no overhang, puts the legs at the corners of the Target Dimensions", () => {
    const plan = planFor(deskWith({ overhangFront: 0, overhangBack: 0, overhangLeft: 0, overhangRight: 0 }));
    expect(part(plan, "Front Left Leg").placement.min).toEqual({ x: 0, y: 0, z: 0 });
    expect(part(plan, "Front Apron").length).toBe(1200 - 2 * 38);
    expect(part(plan, "Left Side Apron").length).toBe(600 - 2 * 38);
  });

  it("can stand alone, filling the top of the Target Dimensions", () => {
    const plan = planFor({ schemaVersion: 1, assemblies: [{ assembly: "top", params: { stockId: "plywood-3/4" } }] });
    expect(plan.parts).toHaveLength(1);
    expect(part(plan, "Top").placement).toEqual({ min: { x: 0, y: 0, z: 732 }, size: { x: 1200, y: 600, z: 18 } });
  });

  it("returns a Build Error when the overhangs leave no room for the aprons", () => {
    // 1200 − 2·570 = 60 mm between the overhangs, less than the two 38 mm legs.
    const result = buildPlan(
      deskWith({ overhangLeft: 570, overhangRight: 570 }),
      exampleBTargetDimensions,
      defaultStockCatalog,
      defaultSettings,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.map((e) => e.code)).toContain("non-positive-dimension");
  });
});

describe("Table Base", () => {
  it("lays wider leg Stock with its width across the front", () => {
    const [top] = exampleBDesign.assemblies;
    const design: Design = {
      ...exampleBDesign,
      assemblies: [{ ...top, children: [{ assembly: "table-base", params: { legStockId: "2x3", apronStockId: "1x4" } }] }],
    };
    const plan = planFor(design);
    // 2x3 is 38 × 64: legs are 64 wide (x) and 38 deep (y).
    expect(part(plan, "Front Left Leg").placement.size).toEqual({ x: 64, y: 38, z: 732 });
    expect(part(plan, "Front Apron").length).toBe(1150 - 2 * 64);
    expect(part(plan, "Left Side Apron").length).toBe(550 - 2 * 38);
  });

  it("uses butt-screw Joints when chosen, needing a countersink bit", () => {
    const [top] = exampleBDesign.assemblies;
    const design: Design = {
      ...exampleBDesign,
      assemblies: [
        {
          ...top,
          children: [
            {
              assembly: "table-base",
              params: { legStockId: "2x2", apronStockId: "1x4", joint: "butt-screw", topJoint: "butt-screw" },
            },
          ],
        },
      ],
    };
    const plan = planFor(design);
    expect(plan.joints.every((j) => j.type === "butt-screw")).toBe(true);
    expect(plan.toolList.map((tool) => tool.id)).toContain("countersink-bit");
    expect(plan.shoppingList.hardware.map((h) => h.name)).toEqual(['#8 × 1-1/2" screw']);
  });

  it("returns a Build Error for unknown leg Stock", () => {
    const [top] = exampleBDesign.assemblies;
    const design: Design = {
      ...exampleBDesign,
      assemblies: [{ ...top, children: [{ assembly: "table-base", params: { legStockId: "4x4", apronStockId: "1x4" } }] }],
    };
    const result = buildPlan(design, exampleBTargetDimensions, defaultStockCatalog, defaultSettings);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors[0].code).toBe("unknown-stock");
  });

  it("can't sit at the root of a Design", () => {
    const design = {
      schemaVersion: 1,
      assemblies: [{ assembly: "table-base", params: { legStockId: "2x2", apronStockId: "1x4" } }],
    } as Design;
    expect(designSchema.safeParse(design).success).toBe(false);
  });
});
