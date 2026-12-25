import type { SizingContext } from "./assemblies/definition";
import { findAssembly } from "./assemblies/registry";
import { designSchema, type Design, type DesignNode } from "./design";
import { box } from "./geometry";
import { countStock, packParts } from "./packing";
import { countHardware, listBuildWarnings, listTools } from "./rules/apply";
import type { RuleContext, Span } from "./rules/context";
import type {
  Bay,
  BuildError,
  BuildPlanResult,
  CutListEntry,
  Joint,
  Part,
  Placement,
  Settings,
  Stock,
  StockCatalog,
  TargetDimensions,
} from "./types";

/** Thrown inside the Engine to stop a build; always caught by `buildPlan`. */
class BuildFailure extends Error {
  constructor(readonly buildError: BuildError) {
    super(buildError.message);
  }
}

/**
 * Turns a Design and Target Dimensions into a Build Plan. Pure, synchronous
 * and deterministic; a bad Design yields Build Errors, never an exception.
 */
export function buildPlan(
  design: Design,
  targetDimensions: TargetDimensions,
  stockCatalog: StockCatalog,
  settings: Settings,
): BuildPlanResult {
  const parsed = designSchema.safeParse(design);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map((issue) => ({
        code: "invalid-design",
        message: `The Design is invalid at ${issue.path.join(".") || "its root"}: ${issue.message}`,
      })),
    };
  }

  /** Looks up Stock for the Assembly labelled `label`, or fails with an unknown-stock Build Error. */
  const stockFor = (label: string) => (id: string | undefined): Stock => {
    const found = stockCatalog.find((s) => s.id === id);
    if (!found) {
      throw new BuildFailure({
        code: "unknown-stock",
        message: id
          ? `The ${label} uses Stock "${id}", which isn't in the Stock Catalog. Choose Stock from the catalog or add it.`
          : `The ${label} has no Stock chosen. Choose Stock from the Stock Catalog.`,
      });
    }
    return found;
  };
  const labelOf = (node: DesignNode) => findAssembly(node.assembly)?.editorHints.label ?? node.assembly;

  const parts: Part[] = [];
  const joints: Joint[] = [];
  const lateJoints: ((allParts: readonly Part[]) => Joint[])[] = [];
  const bays: Bay[] = [];
  const spans: Span[] = [];

  const sizeNodes = (
    nodes: DesignNode[],
    parentPath: string,
    boxFor: (index: number) => { box: Placement; inheritedStockId?: string; supports?: string[] },
  ) => {
    const paths = assemblyPaths(nodes, parentPath);
    nodes.forEach((node, index) => {
      const def = findAssembly(node.assembly)!; // the Design schema only admits registered Assemblies
      const { ordinal, assemblyPath } = paths[index];
      const allotted = boxFor(index);
      const children = node.children ?? [];
      const childPaths = assemblyPaths(children, `${assemblyPath}/`);
      const stock = stockFor(labelOf(node));
      const ctx: SizingContext<unknown> = {
        params: node.params,
        box: allotted.box,
        stockCatalog,
        assemblyPath,
        ordinal,
        inheritedStockId: allotted.inheritedStockId,
        supports: allotted.supports ?? [],
        children,
        stock,
        fail: (error) => {
          throw new BuildFailure(error);
        },
        splitterThickness: (child, axis, inheritedStockId) => {
          const splitter = findAssembly(child.assembly)?.splitter;
          return splitter && splitter.axis === axis
            ? splitter.thickness(child.params, { stock: stockFor(labelOf(child)) }, inheritedStockId)
            : undefined;
        },
        splitterBayModes: (child) => {
          const splitter = findAssembly(child.assembly)?.splitter;
          return splitter?.bayModes?.(child.params);
        },
        splitterPartId: (i) => findAssembly(children[i].assembly)!.splitter!.partId(childPaths[i].assemblyPath),
        appliedBackThickness: (child, inheritedStockId) =>
          findAssembly(child.assembly)?.appliedBack?.thickness(
            child.params,
            { stock: stockFor(labelOf(child)) },
            inheritedStockId,
          ),
        appliedFrontThickness: (child, inheritedStockId) =>
          findAssembly(child.assembly)?.appliedFront?.thickness(
            child.params,
            { stock: stockFor(labelOf(child)) },
            inheritedStockId,
          ),
      };
      const result = def.size(ctx);
      parts.push(...result.parts);
      joints.push(...result.joints);
      if (result.lateJoints) lateJoints.push(result.lateJoints);
      bays.push(...(result.bays ?? []));
      spans.push(...(result.spans ?? []));
      sizeNodes(children, `${assemblyPath}/`, (i) => result.childBoxes[i]);
    });
  };

  const targetBox = box(
    { x: 0, y: 0, z: 0 },
    { x: targetDimensions.width, y: targetDimensions.depth, z: targetDimensions.height },
  );

  try {
    sizeNodes(parsed.data.assemblies, "", () => ({ box: targetBox }));
  } catch (e) {
    if (e instanceof BuildFailure) return { ok: false, errors: [e.buildError] };
    throw e;
  }
  for (const late of lateJoints) joints.push(...late(parts));

  const cutList = groupCutList(parts);
  // Every Part's Stock was found while sizing, so this lookup always succeeds.
  const partStock = (id: string) => stockCatalog.find((s) => s.id === id)!;
  const errors = [...nonPositiveDimensions(parts), ...cutList.flatMap((entry) => exceedsStock(entry, partStock(entry.stockId)))];
  if (errors.length > 0) return { ok: false, errors };

  const stockLayouts = packParts(parts, partStock, settings.kerf);
  const partsById = new Map(parts.map((p) => [p.id, p]));
  const ruleContext: RuleContext = {
    parts,
    joints,
    bays,
    spans,
    targetDimensions,
    part: (id) => partsById.get(id)!,
    stock: partStock,
  };
  return {
    ok: true,
    plan: {
      parts,
      joints,
      cutList,
      shoppingList: { stock: countStock(stockLayouts), hardware: countHardware(ruleContext) },
      toolList: listTools(ruleContext),
      stockLayouts,
      warnings: listBuildWarnings(ruleContext),
    },
  };
}

/** Each node's Assembly path and its 1-based position among siblings of the same Assembly type. */
function assemblyPaths(nodes: DesignNode[], parentPath: string): { ordinal: number; assemblyPath: string }[] {
  const seen = new Map<string, number>();
  return nodes.map((node) => {
    const ordinal = (seen.get(node.assembly) ?? 0) + 1;
    seen.set(node.assembly, ordinal);
    return { ordinal, assemblyPath: `${parentPath}${node.assembly}-${ordinal}` };
  });
}

/** Groups identical Parts (same name, Stock and dimensions) with a quantity. */
function groupCutList(parts: Part[]): CutListEntry[] {
  const entries = new Map<string, CutListEntry>();
  for (const p of parts) {
    const key = [p.cutListName, p.stockId, p.length, p.width, p.thickness].join("|");
    const entry = entries.get(key);
    if (entry) {
      entry.quantity += 1;
      entry.partIds.push(p.id);
    } else {
      entries.set(key, {
        name: p.cutListName,
        stockId: p.stockId,
        length: p.length,
        width: p.width,
        thickness: p.thickness,
        quantity: 1,
        partIds: [p.id],
      });
    }
  }
  return [...entries.values()];
}

/** A Build Error for every Part with a zero or negative dimension. */
function nonPositiveDimensions(parts: Part[]): BuildError[] {
  return parts.flatMap((p) => {
    const bad = (["length", "width", "thickness"] as const).filter((d) => p[d] <= 0);
    if (bad.length === 0) return [];
    const sizes = bad.map((d) => `${d} ${p[d]} mm`).join(", ");
    return [
      {
        code: "non-positive-dimension",
        message:
          `${p.name} would have a ${sizes}, so it can't be cut. ` +
          "The Target Dimensions are too small for this Design: make the furniture larger or use thinner Stock.",
      },
    ];
  });
}

/** A Build Error when a Cut List entry is larger than the biggest piece of its Stock you can buy. */
function exceedsStock(entry: CutListEntry, stock: Stock): BuildError[] {
  const longest = Math.max(...stock.lengths);
  const noun = stock.kind === "sheet" ? "sheet" : "board";
  const problems: string[] = [];
  if (entry.length > longest) problems.push(`${entry.length} mm long, but the longest ${stock.name} ${noun} is ${longest} mm`);
  if (entry.width > stock.width) problems.push(`${entry.width} mm wide, but ${stock.name} is only ${stock.width} mm wide`);
  if (entry.thickness > stock.thickness) {
    problems.push(`${entry.thickness} mm thick, but ${stock.name} is only ${stock.thickness} mm thick`);
  }
  if (problems.length === 0) return [];
  const name = entry.quantity > 1 ? `${entry.name} (×${entry.quantity})` : entry.name;
  return [
    {
      code: "part-exceeds-stock",
      message: `${name} is ${problems.join(", and ")}. Make the furniture smaller or choose larger Stock.`,
    },
  ];
}
