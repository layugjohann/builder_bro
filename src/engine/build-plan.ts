import type { SizingContext } from "./assemblies/definition";
import { findAssembly } from "./assemblies/registry";
import { designSchema, type Design, type DesignNode } from "./design";
import { box } from "./geometry";
import { countStock, packParts } from "./packing";
import type {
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

  const stock = (id: string | undefined): Stock => {
    const found = stockCatalog.find((s) => s.id === id);
    if (!found) {
      throw new BuildFailure({
        code: "unknown-stock",
        message: id
          ? `The Design uses Stock "${id}", which isn't in the Stock Catalog.`
          : "An Assembly has no Stock chosen.",
      });
    }
    return found;
  };

  const parts: Part[] = [];
  const joints: Joint[] = [];

  const sizeNodes = (
    nodes: DesignNode[],
    parentPath: string,
    boxFor: (index: number) => { box: Placement; inheritedStockId?: string; supports?: string[] },
  ) => {
    const seen = new Map<string, number>();
    nodes.forEach((node, index) => {
      const def = findAssembly(node.assembly)!; // the Design schema only admits registered Assemblies
      const ordinal = (seen.get(node.assembly) ?? 0) + 1;
      seen.set(node.assembly, ordinal);
      const assemblyPath = `${parentPath}${node.assembly}-${ordinal}`;
      const allotted = boxFor(index);
      const children = node.children ?? [];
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
        splitterThickness: (child, axis, inheritedStockId) => {
          const splitter = findAssembly(child.assembly)?.splitter;
          return splitter && splitter.axis === axis
            ? splitter.thickness(child.params, { stock }, inheritedStockId)
            : undefined;
        },
      };
      const result = def.size(ctx);
      parts.push(...result.parts);
      joints.push(...result.joints);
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

  const cutList = groupCutList(parts);
  // Every Part's Stock was found while sizing, so this lookup always succeeds.
  const stockFor = (id: string) => stockCatalog.find((s) => s.id === id)!;
  const stockLayouts = packParts(parts, stockFor, settings.kerf);
  return {
    ok: true,
    plan: { parts, joints, cutList, shoppingList: { stock: countStock(stockLayouts) }, stockLayouts },
  };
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
