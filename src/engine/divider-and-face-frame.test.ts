import { describe, expect, it } from "vitest";
import { exampleADesign, exampleATargetDimensions } from "@/samples/example-a";
import {
  buildPlan,
  defaultSettings,
  defaultStockCatalog,
  type BayMode,
  type BuildPlan,
  type BuildPlanResult,
  type Design,
  type DesignNode,
} from "@/engine";

function build(design: Design): BuildPlanResult {
  return buildPlan(design, exampleATargetDimensions, defaultStockCatalog, defaultSettings);
}

function planFor(design: Design): BuildPlan {
  const result = build(design);
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.plan;
}

function errorsFor(design: Design) {
  const result = build(design);
  if (result.ok) throw new Error("expected Build Errors");
  expect(result).not.toHaveProperty("plan");
  return result.errors;
}

function part(plan: BuildPlan, name: string) {
  const found = plan.parts.find((p) => p.name === name);
  if (!found) throw new Error(`no Part named ${name}`);
  return found;
}

const placementOf = (plan: BuildPlan, name: string) => part(plan, name).placement;
const hardware = (plan: BuildPlan, id: string) => plan.shoppingList.hardware.find((h) => h.id === id)?.quantity;
const stockCount = (plan: BuildPlan, stockId: string) =>
  plan.shoppingList.stock.find((s) => s.stockId === stockId)?.quantity;
const cutRows = (plan: BuildPlan) =>
  plan.cutList.map(({ name, stockId, length, width, thickness, quantity }) => ({
    name,
    stockId,
    length,
    width,
    thickness,
    quantity,
  }));

const shelf: DesignNode = { assembly: "shelf", params: { joint: "pocket-hole" } };
const backPanel: DesignNode = { assembly: "back-panel", params: { stockId: "plywood-1/4", joint: "butt-screw" } };

/** Example A's Carcass with the given children and extra Carcass params. */
function carcassWith(children: DesignNode[], params: Record<string, unknown> = {}): Design {
  return {
    schemaVersion: 1,
    assemblies: [{ assembly: "carcass", params: { stockId: "plywood-3/4", joint: "pocket-hole", ...params }, children }],
  };
}

/**
 * Example A's Carcass (900 W × 1800 H × 300 D, 18 mm ply, 1/4" Back Panel)
 * with 1 Divider: 2 Shelves in the left column and 1 in the right.
 */
function dividedBookcase(
  options: { columns?: BayMode[]; bays?: BayMode[]; rightBays?: BayMode[] } = {},
): Design {
  const divider: DesignNode = { assembly: "divider", params: { joint: "pocket-hole", bays: options.rightBays ?? [] } };
  return carcassWith([shelf, shelf, divider, shelf, backPanel], {
    columns: options.columns ?? [],
    bays: options.bays ?? [],
  });
}

// Example A: 18 mm carcass and Divider, depth 300 − 5.5 = 294.5, inner width 900 − 2·18 = 864,
// interior height 1800 − 2·18 = 1764.
const t = 18;
const depth = 294.5;
const innerWidth = 864;
const interiorHeight = 1764;

describe("Divider", () => {
  // Two even columns: (864 − 18) / 2 = 423 each.
  const column = (innerWidth - t) / 2;
  // Left column: 2 Shelves make 3 Bays of (1764 − 2·18) / 3 = 576.
  const leftBay = (interiorHeight - 2 * t) / 3;
  // Right column: 1 Shelf makes 2 Bays of (1764 − 18) / 2 = 873.
  const rightBay = (interiorHeight - t) / 2;
  // Columns run from x = 18 to 441, the Divider from 441 to 459, the right column from 459 to 882.
  const dividerX = t + column;
  const rightX = dividerX + t;

  it("works out the hand-derived numbers", () => {
    expect([column, leftBay, rightBay, dividerX, rightX]).toEqual([423, 576, 873, 441, 459]);
    expect(rightX + column).toBe(900 - t);
  });

  it("places a Divider between the Top and Bottom, splitting the interior into columns", () => {
    const plan = planFor(dividedBookcase());
    // Divider: fitted between Bottom (top face z = 18) and Top (z = 1782), full carcass depth.
    expect(placementOf(plan, "Divider 1")).toEqual({
      min: { x: dividerX, y: 0, z: t },
      size: { x: t, y: depth, z: interiorHeight },
    });
    // Left column Shelves: z = 18 + 576 = 594 and 594 + 18 + 576 = 1188.
    expect(placementOf(plan, "Shelf 1")).toEqual({ min: { x: t, y: 0, z: 594 }, size: { x: column, y: depth, z: t } });
    expect(placementOf(plan, "Shelf 2")).toEqual({ min: { x: t, y: 0, z: 1188 }, size: { x: column, y: depth, z: t } });
    // Right column Shelf: z = 18 + 873 = 891.
    expect(placementOf(plan, "Shelf 3")).toEqual({
      min: { x: rightX, y: 0, z: 891 },
      size: { x: column, y: depth, z: t },
    });
    expect([t + leftBay, t + leftBay + t + leftBay, t + rightBay]).toEqual([594, 1188, 891]);
  });

  it("lists the Divider and the narrower Shelves in the Cut List", () => {
    expect(cutRows(planFor(dividedBookcase()))).toEqual([
      { name: "Side", stockId: "plywood-3/4", length: 1800, width: depth, thickness: t, quantity: 2 },
      { name: "Top / Bottom", stockId: "plywood-3/4", length: innerWidth, width: depth, thickness: t, quantity: 2 },
      // A 423 wide, 294.5 deep Shelf: its length is the longer side, 423.
      { name: "Shelf", stockId: "plywood-3/4", length: column, width: depth, thickness: t, quantity: 3 },
      { name: "Divider", stockId: "plywood-3/4", length: interiorHeight, width: depth, thickness: t, quantity: 1 },
      { name: "Back Panel", stockId: "plywood-1/4", length: 1800, width: 900, thickness: 5.5, quantity: 1 },
    ]);
  });

  it("joins each Shelf to the side or Divider either side of its column", () => {
    const plan = planFor(dividedBookcase());
    const id = (name: string) => part(plan, name).id;
    const jointsOf = (name: string) =>
      plan.joints.filter((j) => j.partIds[0] === id(name) && j.type === "pocket-hole").map((j) => j.partIds[1]);
    expect(jointsOf("Shelf 1")).toEqual([id("Left Side"), id("Divider 1")]);
    expect(jointsOf("Shelf 3")).toEqual([id("Divider 1"), id("Right Side")]);
    expect(jointsOf("Divider 1")).toEqual([id("Bottom"), id("Top")]);
  });

  it("counts Hardware and Stock for the divided carcass", () => {
    const plan = planFor(dividedBookcase());
    // Pocket-hole Joints, all 294.5 long, so 2 screws each:
    // Top and Bottom to 2 Sides (4), Divider to Top and Bottom (2), 3 Shelves to 2 supports each (6) = 12 Joints.
    expect(hardware(plan, "pocket-screw-1-1/4")).toBe(12 * 2);
    // Back Panel butt-screws, max(2, ceil(length / 200)) each:
    // Sides 1800 → 9 each = 18; Top and Bottom 864 → 5 each = 10; Divider 1764 → 9;
    // 3 Shelves 423 → 3 each = 9. Total 46.
    expect(hardware(plan, "screw-6x3/4")).toBe(18 + 10 + 9 + 9);
    expect(hardware(plan, "wood-glue")).toBe(1);
    // 3/4" ply, strips 294.5 wide, 4 per sheet (4·294.5 + 3·3 = 1187 ≤ 1220), longest Part first:
    // strip 1: Side 1800 + 3 + Shelf 423 = 2226; strip 2: Side 1800 + 3 + Shelf 423 = 2226;
    // strip 3: Divider 1764 + 3 + Shelf 423 = 2190; strip 4: Bottom 864 + 3 + Top 864 = 1731. All ≤ 2440: 1 sheet.
    expect(stockCount(plan, "plywood-3/4")).toBe(1);
    expect(stockCount(plan, "plywood-1/4")).toBe(1);
  });

  it("no longer warns of shelf sag: each Shelf spans 423 mm, under 800", () => {
    const rules = planFor(dividedBookcase()).warnings.map((w) => w.rule);
    expect(rules).not.toContain("shelf-sag");
    expect(rules).toContain("tip-over");
  });

  it("sizes the columns and each column's Bays with Bay modes", () => {
    // Columns: fixed 300, then the rest even: 864 − 18 − 300 = 546.
    // Right column (the Divider's Bays): ratio 2 and even over 1764 − 18 = 1746 → 1164 and 582.
    const plan = planFor(
      dividedBookcase({ columns: [{ mode: "fixed", size: 300 }], rightBays: [{ mode: "ratio", weight: 2 }] }),
    );
    const right = innerWidth - t - 300;
    const lower = ((interiorHeight - t) * 2) / 3;
    expect([right, lower]).toEqual([546, 1164]);
    expect(placementOf(plan, "Divider 1").min.x).toBe(t + 300); // 318
    expect(placementOf(plan, "Shelf 1").size.x).toBe(300);
    // Left column Bays stay even: Shelf 1 at 18 + 576 = 594.
    expect(placementOf(plan, "Shelf 1").min.z).toBe(594);
    // Right Shelf: x = 318 + 18 = 336, z = 18 + 1164 = 1182.
    expect(placementOf(plan, "Shelf 3")).toEqual({
      min: { x: 336, y: 0, z: 1182 },
      size: { x: right, y: depth, z: t },
    });
  });

  it("sizes the first column's Bays from the Carcass's Bay modes", () => {
    // Left column: fixed 330, then even, even over 1764 − 2·18 − 330 = 1398 → 699 each.
    const plan = planFor(dividedBookcase({ bays: [{ mode: "fixed", size: 330 }] }));
    expect(placementOf(plan, "Shelf 1").min.z).toBe(t + 330); // 348
    expect(placementOf(plan, "Shelf 2").min.z).toBe(t + 330 + t + 699); // 1065
    expect(placementOf(plan, "Shelf 3").min.z).toBe(891);
  });

  it("warns of Bays too small in a narrow column, naming each Bay and its column", () => {
    // Left column fixed at 90 mm wide: its 3 Bays are 90 mm wide (< 100). The right column is 864 − 18 − 90 = 756.
    const plan = planFor(dividedBookcase({ columns: [{ mode: "fixed", size: 90 }] }));
    const small = plan.warnings.filter((w) => w.rule === "bay-too-small");
    expect(small).toHaveLength(3);
    small.forEach((w, i) => {
      expect(w.message).toContain(`Bay ${i + 1} in Column 1`);
      expect(w.message).toContain("90 mm wide");
    });
  });

  it("warns of a Bay too small in a Divider's column", () => {
    // Right column: fixed 1660 then even: 1764 − 18 − 1660 = 86 mm high (< 100).
    const plan = planFor(dividedBookcase({ rightBays: [{ mode: "fixed", size: 1660 }] }));
    const small = plan.warnings.filter((w) => w.rule === "bay-too-small");
    expect(small.map((w) => w.message.match(/^Bay \d in Column \d/)?.[0])).toEqual(["Bay 2 in Column 2"]);
    expect(small[0].message).toContain("86 mm high");
  });

  it("returns a Build Error when fixed columns exceed the interior width", () => {
    const [error] = errorsFor(dividedBookcase({ columns: [{ mode: "fixed", size: 900 }] }));
    expect(error.code).toBe("bays-exceed-space");
    expect(error.message).toContain("864 mm of interior width");
  });

  it("returns a Build Error when a Divider's fixed Bays exceed its column's height", () => {
    const [error] = errorsFor(dividedBookcase({ rightBays: [{ mode: "fixed", size: 1800 }] }));
    expect(error.code).toBe("bays-exceed-space");
    expect(error.message).toContain("1764 mm of interior height in Column 2");
  });

  it("returns a Build Error when more column or Bay sizes are set than there are", () => {
    const even: BayMode = { mode: "even" };
    expect(errorsFor(dividedBookcase({ columns: [even, even, even] }))[0].message).toContain("Carcass has 2 columns");
    expect(errorsFor(dividedBookcase({ rightBays: [even, even, even] }))[0].message).toContain(
      "Column 2 of the Carcass (to the right of Divider 1) has 2 Bays",
    );
  });
});

describe("Face Frame", () => {
  const faceFrame: DesignNode = { assembly: "face-frame", params: { stockId: "1x2" } };
  const withFaceFrame = (frame: DesignNode = faceFrame): Design => ({
    ...exampleADesign,
    assemblies: exampleADesign.assemblies.map((c) => ({ ...c, children: [...(c.children ?? []), frame] })),
  });

  // 1x2 is 19 × 38. The Face Frame takes the front 19 mm of the 300 mm depth and the Back Panel
  // the back 5.5 mm, so the carcass depth is 300 − 19 − 5.5 = 275.5 and it starts at y = 19.
  const frameT = 19;
  const member = 38;
  const frameDepth = 300 - frameT - 5.5;
  // Rails fit between the stiles: 900 − 2·38 = 824. The top rail sits at 1800 − 38 = 1762.
  const rail = 900 - 2 * member;

  it("works out the hand-derived numbers", () => {
    expect([frameDepth, rail, 1800 - member]).toEqual([275.5, 824, 1762]);
  });

  it("places stiles and rails over the front of the Carcass", () => {
    const plan = planFor(withFaceFrame());
    expect(placementOf(plan, "Left Stile")).toEqual({ min: { x: 0, y: 0, z: 0 }, size: { x: member, y: frameT, z: 1800 } });
    expect(placementOf(plan, "Right Stile")).toEqual({
      min: { x: 900 - member, y: 0, z: 0 },
      size: { x: member, y: frameT, z: 1800 },
    });
    expect(placementOf(plan, "Bottom Rail")).toEqual({ min: { x: member, y: 0, z: 0 }, size: { x: rail, y: frameT, z: member } });
    expect(placementOf(plan, "Top Rail")).toEqual({
      min: { x: member, y: 0, z: 1800 - member },
      size: { x: rail, y: frameT, z: member },
    });
  });

  it("shrinks the carcass depth to fit within the Target Dimensions", () => {
    const plan = planFor(withFaceFrame());
    expect(placementOf(plan, "Left Side")).toEqual({ min: { x: 0, y: frameT, z: 0 }, size: { x: t, y: frameDepth, z: 1800 } });
    expect(placementOf(plan, "Right Side").min).toEqual({ x: 900 - t, y: frameT, z: 0 });
    expect(placementOf(plan, "Bottom")).toEqual({ min: { x: t, y: frameT, z: 0 }, size: { x: innerWidth, y: frameDepth, z: t } });
    // Bay heights don't change: Shelves at z = 445.5, 891, 1336.5.
    expect(["Shelf 1", "Shelf 2", "Shelf 3"].map((n) => placementOf(plan, n).min)).toEqual([
      { x: t, y: frameT, z: 445.5 },
      { x: t, y: frameT, z: 891 },
      { x: t, y: frameT, z: 1336.5 },
    ]);
    // The Back Panel still ends at the back of the Target Dimensions: 19 + 275.5 = 294.5, + 5.5 = 300.
    expect(placementOf(plan, "Back Panel")).toEqual({ min: { x: 0, y: 294.5, z: 0 }, size: { x: 900, y: 5.5, z: 1800 } });
    // Every Part stays inside the 900 × 300 × 1800 box.
    for (const p of plan.parts) {
      expect(p.placement.min.y + p.placement.size.y).toBeLessThanOrEqual(300);
    }
  });

  it("lists the stiles, rails and the shallower carcass Parts in the Cut List", () => {
    expect(cutRows(planFor(withFaceFrame()))).toEqual([
      { name: "Side", stockId: "plywood-3/4", length: 1800, width: frameDepth, thickness: t, quantity: 2 },
      { name: "Top / Bottom", stockId: "plywood-3/4", length: innerWidth, width: frameDepth, thickness: t, quantity: 2 },
      { name: "Shelf", stockId: "plywood-3/4", length: innerWidth, width: frameDepth, thickness: t, quantity: 3 },
      { name: "Back Panel", stockId: "plywood-1/4", length: 1800, width: 900, thickness: 5.5, quantity: 1 },
      { name: "Stile", stockId: "1x2", length: 1800, width: member, thickness: frameT, quantity: 2 },
      { name: "Rail", stockId: "1x2", length: rail, width: member, thickness: frameT, quantity: 2 },
    ]);
  });

  it("counts pocket screws for the Face Frame's Joints, and the lumber to buy", () => {
    const plan = planFor(withFaceFrame());
    // Carcass: 10 Joints, each 275.5 long → 2 screws = 20.
    // Rails to stiles: 4 Joints, each as long as the rail is wide (38) → max(2, ceil(38/150)) = 2 = 8.
    // Frame to Carcass: stiles to Sides, ceil(1800/150) = 12 each = 24; rails to Top/Bottom, ceil(824/150) = 6 each = 12.
    expect(hardware(plan, "pocket-screw-1-1/4")).toBe(20 + 8 + 24 + 12);
    // The Back Panel's screws are unchanged from Example A: 43.
    expect(hardware(plan, "screw-6x3/4")).toBe(43);
    expect(hardware(plan, "wood-glue")).toBe(1);
    // 1x2 × 8 ft (2438), longest first: a stile per board (1800 + 3 + 824 > 2438), then 824 + 3 + 824 = 1651: 3 boards.
    expect(stockCount(plan, "1x2")).toBe(3);
    // Strips 275.5 wide still fit 4 per sheet (1111 ≤ 1220), but 5 strips are needed, as in Example A: 2 sheets.
    expect(stockCount(plan, "plywood-3/4")).toBe(2);
  });

  it("adds a miter saw to the Tool List for the lumber stiles and rails", () => {
    expect(planFor(withFaceFrame()).toolList.map((tool) => tool.id)).toEqual([
      "tape-measure",
      "speed-square",
      "clamps",
      "drill-driver",
      "pocket-hole-jig",
      "countersink-bit",
      "circular-saw",
      "straightedge-guide",
      "miter-saw",
    ]);
  });

  it("counts #8 × 1-1/2\" screws for a butt-screwed Face Frame", () => {
    const plan = planFor(
      withFaceFrame({ assembly: "face-frame", params: { stockId: "1x2", joint: "butt-screw", attachJoint: "butt-screw" } }),
    );
    // Rails to stiles: 4 × max(2, ceil(38/200)) = 8. Stiles to Sides: ceil(1800/200) = 9 each = 18.
    // Rails to Top/Bottom: ceil(824/200) = 5 each = 10. No Part is ≤ 6 mm thick, so all are #8 × 1-1/2".
    expect(hardware(plan, "screw-8x1-1/2")).toBe(8 + 18 + 10);
    // Only the Carcass's own 10 Joints are pocket-hole now.
    expect(hardware(plan, "pocket-screw-1-1/4")).toBe(20);
  });
});
