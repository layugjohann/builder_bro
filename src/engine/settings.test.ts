import { describe, expect, it } from "vitest";
import { exampleADesign, exampleATargetDimensions } from "@/samples/example-a";
import { exampleBDesign, exampleBTargetDimensions } from "@/samples/example-b";
import {
  buildPlan,
  defaultSettings,
  defaultStockCatalog,
  knownTools,
  type BuildPlan,
  type BuildPlanResult,
  type Settings,
  type StockCatalog,
} from "@/engine";

function planOf(result: BuildPlanResult): BuildPlan {
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.plan;
}

const bookcase = (catalog: StockCatalog = defaultStockCatalog, settings: Settings = defaultSettings) =>
  buildPlan(exampleADesign, exampleATargetDimensions, catalog, settings);

/** The default catalog with one Stock item changed. */
const withStock = (id: string, changes: Partial<StockCatalog[number]>): StockCatalog =>
  defaultStockCatalog.map((s) => (s.id === id ? { ...s, ...changes } : s));

describe("Stock Catalog edits", () => {
  it("uses a Stock item's edited actual thickness in the Build Plan", () => {
    // 3/4" plywood measured at 17 mm instead of 18: inner width = 900 − 2·17 = 866.
    const plan = planOf(bookcase(withStock("plywood-3/4", { thickness: 17 })));
    const rows = plan.cutList.map(({ name, length, width, thickness, quantity }) => [name, quantity, length, width, thickness]);
    expect(rows).toEqual([
      ["Side", 2, 1800, 294.5, 17],
      ["Top / Bottom", 2, 866, 294.5, 17],
      ["Shelf", 3, 866, 294.5, 17],
      ["Back Panel", 1, 1800, 900, 5.5],
    ]);
  });

  it("uses a Back Panel Stock's edited thickness for the carcass depth", () => {
    // 1/4" plywood measured at 6 mm: carcass depth = 300 − 6 = 294.
    const plan = planOf(bookcase(withStock("plywood-1/4", { thickness: 6 })));
    expect(plan.cutList.find((e) => e.name === "Side")?.width).toBe(294);
    expect(plan.cutList.find((e) => e.name === "Back Panel")?.thickness).toBe(6);
  });

  it("packs onto a sheet's edited size", () => {
    // A 1220 × 2440 sheet fits 4 strips 294.5 wide; one 1525 wide fits 5 (5·294.5 + 4·3 = 1484.5),
    // so the 5 strips of 3/4" plywood fit on 1 sheet instead of 2.
    const plan = planOf(bookcase(withStock("plywood-3/4", { width: 1525 })));
    expect(plan.shoppingList.stock.find((s) => s.stockId === "plywood-3/4")?.quantity).toBe(1);
  });

  it("uses added Stock a Design chooses", () => {
    const catalog: StockCatalog = [
      ...defaultStockCatalog,
      { id: "marine-3/4", name: 'Marine plywood 3/4"', kind: "sheet", thickness: 19, width: 1220, lengths: [2440], preferredLength: 2440 },
    ];
    const design = structuredClone(exampleADesign);
    design.assemblies[0].params = { ...design.assemblies[0].params, stockId: "marine-3/4" };
    const plan = planOf(buildPlan(design, exampleATargetDimensions, catalog, defaultSettings));
    // inner width = 900 − 2·19 = 862
    expect(plan.cutList.find((e) => e.name === "Shelf")).toMatchObject({ stockId: "marine-3/4", length: 862, thickness: 19 });
  });

  it("gives the unknown-Stock Build Error, not a crash, when Stock a Design uses is removed", () => {
    const catalog = defaultStockCatalog.filter((s) => s.id !== "plywood-3/4");
    const result = bookcase(catalog);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.errors.map((e) => e.code)).toEqual(["unknown-stock"]);
    expect(result.errors[0].message).toContain('"plywood-3/4"');
  });

  it("gives the unknown-Stock Build Error when the Stock Catalog is empty", () => {
    const result = bookcase([]);
    expect(result.ok ? [] : result.errors.map((e) => e.code)).toEqual(["unknown-stock"]);
  });
});

describe("Kerf", () => {
  it("uses the Kerf setting when packing", () => {
    // Example B's four 732 mm legs on 2438 mm 2x2 boards. With a 3 mm Kerf, 3 fit per board
    // (3·732 + 2·3 = 2202 ≤ 2438): 2 boards. With a 1000 mm Kerf, 2·732 + 1000 = 2464 > 2438,
    // so only 1 fits per board: 4 boards.
    const boards = (kerf: number) =>
      planOf(buildPlan(exampleBDesign, exampleBTargetDimensions, defaultStockCatalog, { kerf })).shoppingList.stock.find(
        (s) => s.stockId === "2x2",
      )?.quantity;
    expect(boards(3)).toBe(2);
    expect(boards(1000)).toBe(4);
  });
});

describe("Owned tools", () => {
  const toolsOf = (ownedToolIds?: string[]) => planOf(bookcase(defaultStockCatalog, { kerf: 3, ownedToolIds })).toolList;

  it("marks every tool as needed when no tools are owned", () => {
    expect(toolsOf().every((t) => !t.owned)).toBe(true);
    expect(toolsOf([]).every((t) => !t.owned)).toBe(true);
  });

  it("splits the Tool List into have and need", () => {
    const tools = toolsOf(["clamps", "circular-saw", "miter-saw"]);
    const have = tools.filter((t) => t.owned).map((t) => t.name);
    const need = tools.filter((t) => !t.owned).map((t) => t.name);
    // Example A doesn't need a miter saw, so owning one doesn't add it.
    expect(have).toEqual(["Clamps", "Circular saw"]);
    expect(need).toEqual([
      "Tape measure",
      "Speed square",
      "Drill/driver",
      "Pocket-hole jig",
      "Countersink bit",
      "Straightedge guide",
    ]);
  });

  it("doesn't change anything else in the Build Plan", () => {
    const { toolList: a, ...restA } = planOf(bookcase());
    const { toolList: b, ...restB } = planOf(bookcase(defaultStockCatalog, { kerf: 3, ownedToolIds: ["clamps"] }));
    expect(restB).toEqual(restA);
    expect(b.map((t) => t.id)).toEqual(a.map((t) => t.id));
  });

  it("lists every tool a Build Plan can need, so they can be marked owned up front", () => {
    expect(knownTools.map((t) => t.name)).toEqual([
      "Tape measure",
      "Speed square",
      "Clamps",
      "Drill/driver",
      "Pocket-hole jig",
      "Countersink bit",
      "Circular saw",
      "Straightedge guide",
      "Miter saw",
    ]);
  });
});
