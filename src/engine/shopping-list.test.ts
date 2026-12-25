import { describe, expect, it } from "vitest";
import { exampleADesign, exampleATargetDimensions } from "@/samples/example-a";
import {
  buildPlan,
  defaultSettings,
  defaultStockCatalog,
  type BuildPlan,
  type Design,
  type Settings,
  type TargetDimensions,
} from "@/engine";

const sheetLength = 2440;
const sheetWidth = 1220;
const board8ft = 2438;

function planFor(design: Design, target: TargetDimensions, settings: Settings = defaultSettings): BuildPlan {
  const result = buildPlan(design, target, defaultStockCatalog, settings);
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.plan;
}

function carcass(stockId: string, shelves: number): Design {
  return {
    schemaVersion: 1,
    assemblies: [
      {
        assembly: "carcass",
        params: { stockId, joint: "pocket-hole" },
        children: Array.from({ length: shelves }, () => ({ assembly: "shelf", params: { joint: "pocket-hole" } })),
      },
    ],
  };
}

/** A carcass whose Sides, Top / Bottom and Shelves are all `length` long, in 2x2 (38 × 38). */
function lumberCarcass(length: number, shelves: number): [Design, TargetDimensions] {
  const t = 38;
  return [carcass("2x2", shelves), { width: length + 2 * t, height: length, depth: t }];
}

describe("Shopping List for Example A (golden)", () => {
  const kerf = 3;
  const depth = 300 - 5.5; // 294.5: the Back Panel shrinks the carcass depth
  // Strips are as wide as their widest Part: 4 fit across a sheet, 5 don't.
  const stripsPerSheet = 4;
  it("works out how many strips fit", () => {
    expect(4 * depth + 3 * kerf).toBeLessThanOrEqual(sheetWidth); // 1187
    expect(5 * depth + 4 * kerf).toBeGreaterThan(sheetWidth); // 1484.5
    // A Side (1800) leaves no room for an 864 Part; an 864 strip takes 2 but not 3.
    expect(1800 + kerf + 864).toBeGreaterThan(sheetLength);
    expect(2 * 864 + kerf).toBeLessThanOrEqual(sheetLength);
    expect(3 * 864 + 2 * kerf).toBeGreaterThan(sheetLength);
  });

  it("needs 2 sheets of 3/4\" plywood and 1 sheet of 1/4\" plywood", () => {
    // 2 Side strips + ceil(5 / 2) = 3 strips of 864 Parts = 5 strips; 4 fit on a sheet.
    const strips = 2 + Math.ceil(5 / 2);
    expect(Math.ceil(strips / stripsPerSheet)).toBe(2);
    // The 1800 × 900 Back Panel fits on one 2440 × 1220 sheet.
    const plan = planFor(exampleADesign, exampleATargetDimensions);
    expect(plan.shoppingList.stock).toEqual([
      { stockId: "plywood-3/4", kind: "sheet", length: sheetLength, quantity: 2 },
      { stockId: "plywood-1/4", kind: "sheet", length: sheetLength, quantity: 1 },
    ]);
  });

  it("counts the Hardware from the Joints", () => {
    // 10 pocket-hole Joints 294.5 long: max(2, ceil(294.5 / 150)) = 2 each.
    const pocketScrews = 10 * Math.max(2, Math.ceil(depth / 150));
    // Back Panel (5.5 mm) butt-screwed: 2 Sides 1800 long, Top, Bottom and 3 Shelves 864 long.
    const screwsPer = (length: number) => Math.max(2, Math.ceil(length / 200));
    const backScrews = 2 * screwsPer(1800) + 2 * screwsPer(864) + 3 * screwsPer(864);
    expect([pocketScrews, backScrews]).toEqual([20, 43]);
    const plan = planFor(exampleADesign, exampleATargetDimensions);
    expect(plan.shoppingList.hardware.map(({ name, quantity }) => ({ name, quantity }))).toEqual([
      { name: '1-1/4" coarse pocket screw', quantity: pocketScrews },
      { name: '#6 × 3/4" screw', quantity: backScrews },
      { name: "Wood glue (bottle)", quantity: 1 },
    ]);
  });

  it("never rotates a Part: its length runs along the sheet's long side", () => {
    const plan = planFor(exampleADesign, exampleATargetDimensions);
    const sheets = plan.stockLayouts.filter((l) => l.kind === "sheet");
    expect(sheets).toHaveLength(3);
    const placed: string[] = [];
    for (const sheet of sheets) {
      expect(sheet.length).toBe(sheetLength);
      expect(sheet.width).toBe(sheetWidth);
      let across = 0;
      sheet.strips.forEach((strip, i) => {
        expect(strip.offset).toBe(i === 0 ? 0 : across + kerf);
        across = strip.offset + strip.width;
        let along = 0;
        strip.cuts.forEach((cut, j) => {
          const p = plan.parts.find((x) => x.id === cut.partId)!;
          expect(cut.length).toBe(p.length);
          expect(cut.width).toBe(p.width);
          expect(p.width).toBeLessThanOrEqual(strip.width);
          expect(cut.offset).toBe(j === 0 ? 0 : along + kerf);
          along = cut.offset + cut.length;
          placed.push(cut.partId);
        });
        expect(along).toBeLessThanOrEqual(sheetLength);
      });
      expect(across).toBeLessThanOrEqual(sheetWidth);
    }
    expect(placed.sort()).toEqual(plan.parts.map((p) => p.id).sort());
    const stripWidths = sheets.filter((s) => s.stockId === "plywood-3/4").flatMap((s) => s.strips).map((s) => s.width);
    expect(stripWidths).toEqual([depth, depth, depth, depth, depth]);
  });
});

describe("Shopping List for lumber", () => {
  it("packs 4 × 732 mm Parts onto 2 boards of 8 ft 2x2 with 3 mm Kerf", () => {
    // 3 fit per board (3·732 + 2·3 = 2202 ≤ 2438), so the 4th starts a second board.
    expect(3 * 732 + 2 * 3).toBeLessThanOrEqual(board8ft);
    expect(4 * 732 + 3 * 3).toBeGreaterThan(board8ft);
    const plan = planFor(...lumberCarcass(732, 0));
    expect(plan.cutList.map((e) => [e.length, e.width, e.thickness, e.quantity])).toEqual([
      [732, 38, 38, 2],
      [732, 38, 38, 2],
    ]);
    expect(plan.shoppingList.stock).toEqual([{ stockId: "2x2", kind: "lumber", length: board8ft, quantity: 2 }]);
    const boards = plan.stockLayouts.filter((l) => l.kind === "board");
    expect(boards.map((b) => b.cuts.map((c) => c.offset))).toEqual([[0, 735, 1470], [0]]);
  });
});

describe("Kerf from settings", () => {
  it("changes the lumber count exactly at the boundary", () => {
    // 6 × 810 mm Parts: 3·810 + 2·kerf ≤ 2438 holds up to a 4 mm Kerf.
    const [design, target] = lumberCarcass(810, 2);
    const boards = (kerf: number) => planFor(design, target, { kerf }).shoppingList.stock[0].quantity;
    expect(3 * 810 + 2 * 4).toBe(board8ft);
    expect(boards(3)).toBe(2);
    expect(boards(4)).toBe(2); // exactly fills each board
    expect(boards(4.1)).toBe(3); // 2 per board
  });

  it("changes the sheet count exactly at the boundary", () => {
    // Example A with 1 Shelf: 2 Side strips + 2 strips for 3 × 864 = 4 strips of 300.
    // 4·300 + 3·kerf ≤ 1220 holds up to a 6.6 mm Kerf (6.67).
    const design = carcass("plywood-3/4", 1);
    const sheets = (kerf: number) =>
      planFor(design, exampleATargetDimensions, { kerf }).shoppingList.stock[0].quantity;
    expect(4 * 300 + 3 * 6.6).toBeLessThanOrEqual(sheetWidth);
    expect(4 * 300 + 3 * 6.7).toBeGreaterThan(sheetWidth);
    expect(sheets(3)).toBe(1);
    expect(sheets(6.6)).toBe(1);
    expect(sheets(6.7)).toBe(2);
  });
});
