import { z } from "zod";
import { panelPart } from "../geometry";
import type { Joint, Part } from "../types";
import { defineAssembly } from "./definition";

const paramsSchema = z.object({
  stockId: z.string(),
  joint: z.enum(["butt-screw"]).default("butt-screw"),
});

/** How far two ranges overlap (0 if they don't). */
function overlap(aMin: number, aSize: number, bMin: number, bSize: number): number {
  return Math.max(0, Math.min(aMin + aSize, bMin + bSize) - Math.max(aMin, bMin));
}

/**
 * A thin panel applied over the full back of its parent Carcass. The parent
 * gives it the back of its box, and shrinks its own depth to make room.
 * It is screwed to every Part whose back edge it covers.
 */
export const backPanel = defineAssembly({
  name: "back-panel",
  paramsSchema,
  root: false,
  childAssemblies: [],
  appliedBack: {
    thickness: (params, lookup) => lookup.stock(params.stockId).thickness,
  },
  size(ctx) {
    const { params, box, assemblyPath } = ctx;
    const stock = ctx.stock(params.stockId);
    const panel = panelPart(
      {
        id: `${assemblyPath}/back-panel`,
        name: ctx.ordinal === 1 ? "Back Panel" : `Back Panel ${ctx.ordinal}`,
        cutListName: "Back Panel",
        assemblyPath,
        stockId: stock.id,
      },
      { min: box.min, size: { ...box.size, y: stock.thickness } },
      "y",
    );
    const front = panel.placement.min.y;
    const lateJoints = (allParts: readonly Part[]): Joint[] =>
      allParts.flatMap((p): Joint[] => {
        if (p.id === panel.id) return [];
        const back = p.placement.min.y + p.placement.size.y;
        if (Math.abs(back - front) > 0.05) return [];
        const across = overlap(p.placement.min.x, p.placement.size.x, panel.placement.min.x, panel.placement.size.x);
        const up = overlap(p.placement.min.z, p.placement.size.z, panel.placement.min.z, panel.placement.size.z);
        if (across <= 0 || up <= 0) return [];
        return [{ type: params.joint, partIds: [panel.id, p.id], length: Math.max(across, up) }];
      });
    return { parts: [panel], joints: [], childBoxes: [], lateJoints };
  },
  editorHints: {
    label: "Back Panel",
    params: {
      stockId: { label: "Stock", control: "stock", defaultStockId: "plywood-1/4" },
      joint: { label: "Joint", control: "select" },
    },
  },
  interpreterDescription:
    "A thin panel (usually 1/4\" plywood) applied over the whole back of a Carcass and screwed to its " +
    "sides, top, bottom and Shelves. Add one when the back of the furniture is closed.",
});
