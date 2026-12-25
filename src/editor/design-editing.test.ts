import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  assemblyRegistry,
  buildPlan,
  defaultSettings,
  defaultStockCatalog,
  defineAssembly,
  type Design,
  type TargetDimensions,
} from "@/engine";
import { createInMemoryProjectStore, createProject } from "@/project-store";
import { exampleADesign, exampleATargetDimensions } from "@/samples/example-a";
import {
  addableAssemblies,
  addNode,
  assemblyPathsByNode,
  effectiveParams,
  getNode,
  moveNode,
  newNode,
  nodeSummary,
  paramFields,
  removeNode,
  setParam,
  type NodePath,
} from "./design-editing";

const empty: Design = { schemaVersion: 1, assemblies: [] };

function plan(design: Design, target: TargetDimensions = exampleATargetDimensions) {
  return buildPlan(design, target, defaultStockCatalog, defaultSettings);
}

function set(design: Design, path: NodePath, key: string, value: unknown): Design {
  const result = setParam(design, path, key, value);
  if (!result.ok) throw new Error(result.message);
  return result.design;
}

const add = (design: Design, parent: NodePath, name: string) =>
  addNode(design, parent, newNode(name, defaultStockCatalog));

/** Example A, built from an empty Design using only editor operations. */
function exampleAThroughTheEditor(): Design {
  let d = add(empty, [], "carcass");
  d = add(d, [0], "shelf");
  d = add(d, [0], "shelf");
  d = add(d, [0], "shelf");
  d = add(d, [0], "back-panel");
  return d;
}

describe("Design editor", () => {
  it("offers only root Assemblies at the root, and the registry's allowed children below", () => {
    expect(addableAssemblies(empty, []).map((a) => a.name)).toEqual(["carcass", "top"]);
    const d = add(empty, [], "carcass");
    expect(addableAssemblies(d, [0]).map((a) => a.label)).toEqual(["Shelf", "Divider", "Back Panel", "Face Frame"]);
  });

  it("generates a Carcass form from its params schema and editor hints", () => {
    const d = add(add(empty, [], "carcass"), [0], "shelf");
    expect(paramFields(d, [0])).toEqual([
      { key: "stockId", label: "Stock", control: "stock", inheritable: false },
      {
        key: "joint",
        label: "Joint",
        control: "select",
        options: [
          { value: "pocket-hole", label: "Pocket hole" },
          { value: "butt-screw", label: "Butt and screw" },
        ],
      },
      { key: "bays", label: "Bays (first column, bottom to top)", control: "bays", itemLabel: "Bay", count: 2 },
      { key: "columns", label: "Columns (left to right)", control: "bays", itemLabel: "Column", count: 1 },
    ]);
    expect(paramFields(d, [0, 0])[0]).toEqual({ key: "stockId", label: "Stock", control: "stock", inheritable: true });
  });

  it("builds a newly registered Assembly's form with no editor code", () => {
    const plinth = defineAssembly({
      name: "plinth",
      paramsSchema: z.object({
        stockId: z.string(),
        joint: z.enum(["pocket-hole", "butt-screw"]).default("butt-screw"),
        setBack: z.number().nonnegative().default(50),
      }),
      root: true,
      childAssemblies: [],
      size: () => ({ parts: [], joints: [], childBoxes: [] }),
      editorHints: {
        label: "Plinth",
        params: {
          stockId: { label: "Stock", control: "stock", defaultStockId: "1x4" },
          joint: { label: "Joint", control: "select" },
          setBack: { label: "Set back", control: "length" },
        },
      },
      interpreterDescription: "A base.",
    });
    const registry = [...assemblyRegistry, plinth];
    expect(addableAssemblies(empty, [], registry).map((a) => a.name)).toContain("plinth");
    const node = newNode("plinth", defaultStockCatalog, registry);
    expect(node).toEqual({ assembly: "plinth", params: { stockId: "1x4", joint: "butt-screw", setBack: 50 } });
    const d = addNode(empty, [], node, registry);
    expect(paramFields(d, [0], registry).map((f) => [f.key, f.control])).toEqual([
      ["stockId", "stock"],
      ["joint", "select"],
      ["setBack", "length"],
    ]);
    expect(paramFields(d, [0], registry)[2]).toMatchObject({ min: 0, exclusiveMin: false });
    const refused = setParam(d, [0], "setBack", -5, registry);
    expect(refused.ok).toBe(false);
  });

  it("builds Example A from an empty Design purely through editor operations", () => {
    const design = exampleAThroughTheEditor();
    const result = plan(design);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const rows = result.plan.cutList.map((e) => [e.name, e.quantity, e.length, e.width, e.thickness]);
    expect(rows).toEqual([
      ["Side", 2, 1800, 294.5, 18],
      ["Top / Bottom", 2, 864, 294.5, 18],
      ["Shelf", 3, 864, 294.5, 18],
      ["Back Panel", 1, 1800, 900, 5.5],
    ]);
    const shelfZ = result.plan.parts.filter((p) => p.cutListName === "Shelf").map((p) => p.placement.min.z);
    expect(shelfZ).toEqual([445.5, 891, 1336.5]);
    const stock = result.plan.shoppingList.stock.map((s) => [s.stockId, s.quantity]);
    expect(stock).toEqual(
      expect.arrayContaining([
        ["plywood-3/4", 2],
        ["plywood-1/4", 1],
      ]),
    );
    const hardware = Object.fromEntries(result.plan.shoppingList.hardware.map((h) => [h.name, h.quantity]));
    expect(Object.values(hardware).sort((a, b) => a - b)).toEqual([1, 20, 43]);
    // The same plan as the shipped Example A Sample Project.
    expect(result).toEqual(plan(exampleADesign));
  });

  it("sets Bay modes, and a fixed Bay that can't fit is a Build Error", () => {
    let d = exampleAThroughTheEditor();
    d = set(d, [0], "bays", [{ mode: "fixed", size: 330 }]);
    let result = plan(d);
    expect(result.ok && result.plan.parts.find((p) => p.name === "Shelf 1")?.placement.min.z).toBe(18 + 330);
    d = set(d, [0], "bays", [{ mode: "fixed", size: 1800 }]);
    result = plan(d);
    expect(result.ok).toBe(false);
    expect(!result.ok && result.errors[0].code).toBe("bays-exceed-space");
  });

  it("drops trailing even Bays and refuses invalid values with a plain message", () => {
    let d = exampleAThroughTheEditor();
    d = set(d, [0], "bays", [{ mode: "ratio", weight: 2 }, { mode: "even" }, { mode: "even" }]);
    expect(getNode(d, [0])?.params.bays).toEqual([{ mode: "ratio", weight: 2 }]);
    const refused = setParam(d, [0], "bays", [{ mode: "ratio", weight: 0 }]);
    expect(refused).toMatchObject({ ok: false, message: expect.stringContaining("Bays") });
  });

  it("picks Joints and Stock per Assembly, and an inherited Stock can be cleared back to the parent's", () => {
    let d = exampleAThroughTheEditor();
    d = set(d, [0, 0], "stockId", "plywood-1/2");
    d = set(d, [0, 1], "joint", "butt-screw");
    let result = plan(d);
    expect(result.ok && result.plan.parts.find((p) => p.name === "Shelf 1")?.thickness).toBe(12);
    expect(effectiveParams(getNode(d, [0, 1])!).joint).toBe("butt-screw");
    d = set(d, [0, 0], "stockId", undefined);
    result = plan(d);
    expect(result.ok && result.plan.parts.find((p) => p.name === "Shelf 1")?.thickness).toBe(18);
  });

  it("removing a Shelf drops the Bay sizes it took with it", () => {
    let d = exampleAThroughTheEditor();
    d = set(d, [0], "bays", [{ mode: "fixed", size: 300 }, { mode: "even" }, { mode: "even" }, { mode: "ratio", weight: 2 }]);
    d = removeNode(d, [0, 2]);
    expect(nodeSummary(getNode(d, [0])!)).toBe("Carcass · 2 Shelves, 1 Back Panel");
    expect(getNode(d, [0])?.params.bays).toEqual([{ mode: "fixed", size: 300 }]);
    expect(plan(d).ok).toBe(true);
  });

  it("moves an Assembly among its siblings, changing which column a Shelf is in", () => {
    let d = add(empty, [], "carcass");
    d = add(d, [0], "divider");
    d = add(d, [0], "shelf");
    expect(paramFields(d, [0, 0]).find((f) => f.key === "bays")).toMatchObject({ count: 2 });
    d = moveNode(d, [0, 1], -1);
    expect(getNode(d, [0, 0])?.assembly).toBe("shelf");
    expect(paramFields(d, [0, 1]).find((f) => f.key === "bays")).toMatchObject({ count: 1 });
  });

  it("changing Target Dimensions reflows the Design without losing edits", () => {
    let d = exampleAThroughTheEditor();
    d = set(d, [0], "bays", [{ mode: "fixed", size: 330 }]);
    const before = structuredClone(d);
    const result = plan(d, { width: 1200, height: 2000, depth: 400 });
    expect(d).toEqual(before);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.plan.parts.find((p) => p.name === "Shelf 1")?.placement.min.z).toBe(18 + 330);
    expect(result.plan.parts.find((p) => p.name === "Left Side")?.placement.size).toEqual({ x: 18, y: 394.5, z: 2000 });
  });

  it("maps each node to the Assembly path its Parts carry", () => {
    const d = exampleAThroughTheEditor();
    const paths = assemblyPathsByNode(d);
    expect(paths.get("0")).toBe("carcass-1");
    expect(paths.get("0/2")).toBe("carcass-1/shelf-3");
    const result = plan(d);
    expect(result.ok && result.plan.parts.find((p) => p.name === "Shelf 3")?.assemblyPath).toBe(paths.get("0/2"));
  });

  it("saves an edited Design to the Project Store", async () => {
    const store = createInMemoryProjectStore();
    const project = createProject("", { width: 900, height: 1800, depth: 300 });
    await store.save({ ...project, design: exampleAThroughTheEditor() });
    expect((await store.get(project.id))?.design).toEqual(exampleAThroughTheEditor());
  });
});
