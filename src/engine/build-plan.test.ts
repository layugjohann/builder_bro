import { describe, expect, it } from "vitest";
import { exampleADesign, exampleATargetDimensions } from "@/samples/example-a";
import { buildPlan, defaultSettings, defaultStockCatalog, designSchema, type BuildPlan, type Design } from "@/engine";

function planFor(design: Design = exampleADesign): BuildPlan {
  const result = buildPlan(design, exampleATargetDimensions, defaultStockCatalog, defaultSettings);
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.plan;
}

function part(plan: BuildPlan, name: string) {
  const found = plan.parts.find((p) => p.name === name);
  if (!found) throw new Error(`no Part named ${name}`);
  return found;
}

describe("Example A (golden)", () => {
  // Target Dimensions 900 W × 1800 H × 300 D, 3/4" plywood (18 mm), 1/4" plywood Back Panel (5.5 mm).
  const W = 900;
  const H = 1800;
  const D = 300;
  const t = 18;
  const back = 5.5;
  const depth = D - back; // 294.5: the Back Panel is applied over the full back
  const innerWidth = W - 2 * t; // 864
  const interiorHeight = H - 2 * t; // 1764
  const bay = (interiorHeight - 3 * t) / 4; // (1764 − 54) / 4 = 427.5
  const shelfZ = [1, 2, 3].map((n) => t + n * bay + (n - 1) * t); // 445.5, 891, 1336.5

  it("works out the hand-derived numbers", () => {
    expect([depth, innerWidth, interiorHeight, bay]).toEqual([294.5, 864, 1764, 427.5]);
    expect(shelfZ).toEqual([445.5, 891, 1336.5]);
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
      { name: "Side", stockId: "plywood-3/4", length: H, width: depth, thickness: t, quantity: 2 },
      { name: "Top / Bottom", stockId: "plywood-3/4", length: innerWidth, width: depth, thickness: t, quantity: 2 },
      { name: "Shelf", stockId: "plywood-3/4", length: innerWidth, width: depth, thickness: t, quantity: 3 },
      { name: "Back Panel", stockId: "plywood-1/4", length: H, width: W, thickness: back, quantity: 1 },
    ]);
  });

  it("places every Part in the spec's coordinate system", () => {
    const plan = planFor();
    const placement = (name: string) => part(plan, name).placement;
    expect(placement("Left Side")).toEqual({ min: { x: 0, y: 0, z: 0 }, size: { x: t, y: depth, z: H } });
    expect(placement("Right Side")).toEqual({ min: { x: W - t, y: 0, z: 0 }, size: { x: t, y: depth, z: H } });
    expect(placement("Bottom")).toEqual({ min: { x: t, y: 0, z: 0 }, size: { x: innerWidth, y: depth, z: t } });
    expect(placement("Top")).toEqual({ min: { x: t, y: 0, z: H - t }, size: { x: innerWidth, y: depth, z: t } });
    ["Shelf 1", "Shelf 2", "Shelf 3"].forEach((name, i) => {
      expect(placement(name)).toEqual({ min: { x: t, y: 0, z: shelfZ[i] }, size: { x: innerWidth, y: depth, z: t } });
    });
    expect(placement("Back Panel")).toEqual({ min: { x: 0, y: depth, z: 0 }, size: { x: W, y: back, z: H } });
  });

  it("gives every Part a name, assemblyPath, stockId and placement, with unique ids", () => {
    const plan = planFor();
    expect(plan.parts).toHaveLength(8);
    for (const p of plan.parts) {
      expect(p.name).not.toBe("");
      expect(p.assemblyPath).not.toBe("");
      expect(p.stockId).toBe(p.name === "Back Panel" ? "plywood-1/4" : "plywood-3/4");
      expect(p.placement.min).toBeDefined();
      expect(p.placement.size).toBeDefined();
    }
    expect(new Set(plan.parts.map((p) => p.id)).size).toBe(8);
    expect(part(plan, "Shelf 2").assemblyPath).not.toBe(part(plan, "Left Side").assemblyPath);
  });

  it("joins the top, bottom and each Shelf to both Sides with pocket-hole Joints", () => {
    const plan = planFor();
    // Top + Bottom + 3 Shelves, each to 2 Sides = 10 Joints, each as long as the depth.
    const pocket = plan.joints.filter((j) => j.type === "pocket-hole");
    expect(pocket).toHaveLength(10);
    for (const j of pocket) expect(j.length).toBe(depth);
  });

  it("screws the Back Panel to the Sides, top, bottom and every Shelf with butt-screw Joints", () => {
    const plan = planFor();
    const backId = part(plan, "Back Panel").id;
    const butt = plan.joints.filter((j) => j.type === "butt-screw");
    const joinedTo = (name: string) => butt.find((j) => j.partIds.includes(part(plan, name).id));
    expect(butt).toHaveLength(7);
    for (const j of butt) expect(j.partIds).toContain(backId);
    for (const name of ["Left Side", "Right Side"]) expect(joinedTo(name)?.length).toBe(H);
    for (const name of ["Top", "Bottom", "Shelf 1", "Shelf 2", "Shelf 3"]) expect(joinedTo(name)?.length).toBe(innerWidth);
  });

  it("lists the tools the plan needs", () => {
    expect(planFor().toolList.map((tool) => tool.name)).toEqual([
      "Tape measure",
      "Speed square",
      "Clamps",
      "Drill/driver",
      "Pocket-hole jig",
      "Countersink bit",
      "Circular saw",
      "Straightedge guide",
    ]);
  });
});

describe("buildPlan", () => {
  it("rounds every length to 0.1 mm", () => {
    // 3 Shelves in 1000 mm high: Bay = (1000 − 36 − 54) / 4 = 227.5; with 1001: 227.75 → 227.8
    const result = buildPlan(exampleADesign, { width: 900, height: 1001, depth: 300 }, defaultStockCatalog, defaultSettings);
    if (!result.ok) throw new Error("expected a plan");
    const shelf1 = result.plan.parts.find((p) => p.name === "Shelf 1")!;
    expect(shelf1.placement.min.z).toBe(245.8); // 18 + 227.75 = 245.75 → 245.8
    for (const p of result.plan.parts) {
      for (const v of [p.length, p.width, p.thickness, ...Object.values(p.placement.min), ...Object.values(p.placement.size)]) {
        expect(Math.round(v * 10) / 10).toBe(v);
      }
    }
  });

  it("returns a Build Error for Stock that isn't in the Stock Catalog", () => {
    const design: Design = {
      schemaVersion: 1,
      assemblies: [{ assembly: "carcass", params: { stockId: "teak-board" } }],
    };
    const result = buildPlan(design, exampleATargetDimensions, defaultStockCatalog, defaultSettings);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors[0].code).toBe("unknown-stock");
  });

  it("returns a Build Error, not an exception, for a Design the registry doesn't allow", () => {
    const shelfAtRoot = { schemaVersion: 1, assemblies: [{ assembly: "shelf", params: {} }] } as Design;
    const result = buildPlan(shelfAtRoot, exampleATargetDimensions, defaultStockCatalog, defaultSettings);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors[0].code).toBe("invalid-design");
  });

  it("is deterministic", () => {
    expect(planFor()).toEqual(planFor());
  });
});

describe("Design schema", () => {
  it("accepts Example A and rejects an unregistered Assembly", () => {
    expect(designSchema.safeParse(exampleADesign).success).toBe(true);
    const unknown = { schemaVersion: 1, assemblies: [{ assembly: "drawer", params: {} }] };
    expect(designSchema.safeParse(unknown).success).toBe(false);
  });
});

describe("default Stock Catalog", () => {
  it("matches the spec table", () => {
    const lumberLengths = [2438, 3048, 3658]; // 8, 10, 12 ft
    const lumber = (id: string, thickness: number, width: number) => ({
      id, kind: "lumber", thickness, width, lengths: lumberLengths, preferredLength: 2438,
    });
    const sheet = (id: string, thickness: number) => ({
      id, kind: "sheet", thickness, width: 1220, lengths: [2440], preferredLength: 2440,
    });
    expect(defaultStockCatalog.map(({ id, kind, thickness, width, lengths, preferredLength }) => ({
      id, kind, thickness, width, lengths, preferredLength,
    }))).toEqual([
      lumber("1x2", 19, 38),
      lumber("1x3", 19, 64),
      lumber("1x4", 19, 89),
      lumber("1x6", 19, 140),
      lumber("1x8", 19, 184),
      lumber("1x12", 19, 286),
      lumber("2x2", 38, 38),
      lumber("2x3", 38, 64),
      lumber("2x4", 38, 89),
      sheet("plywood-1/4", 5.5),
      sheet("plywood-1/2", 12),
      sheet("plywood-3/4", 18),
      sheet("mdf-3/4", 18),
    ]);
    expect(defaultSettings.kerf).toBe(3);
  });
});
