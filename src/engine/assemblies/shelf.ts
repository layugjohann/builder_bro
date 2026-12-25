import { z } from "zod";
import { panelPart } from "../geometry";
import type { Joint } from "../types";
import { defineAssembly } from "./definition";

const paramsSchema = z.object({
  /** Defaults to the parent Assembly's Stock. */
  stockId: z.string().optional(),
  joint: z.enum(["pocket-hole", "butt-screw"]).default("pocket-hole"),
});

/** A horizontal panel spanning its parent's interior, joined to the parent's sides. */
export const shelf = defineAssembly({
  name: "shelf",
  paramsSchema,
  root: false,
  childAssemblies: [],
  splitter: {
    axis: "z",
    thickness: (params, lookup, inheritedStockId) =>
      lookup.stock(params.stockId ?? inheritedStockId).thickness,
    partId: (assemblyPath) => `${assemblyPath}/shelf`,
  },
  size(ctx) {
    const { params, box, assemblyPath } = ctx;
    const stock = ctx.stock(params.stockId ?? ctx.inheritedStockId);
    const part = panelPart(
      {
        id: `${assemblyPath}/shelf`,
        name: `Shelf ${ctx.ordinal}`,
        cutListName: "Shelf",
        assemblyPath,
        stockId: stock.id,
      },
      box,
      "z",
    );
    const joints = ctx.supports.map(
      (supportId): Joint => ({ type: params.joint, partIds: [part.id, supportId], length: box.size.y }),
    );
    // Supported at its left and right ends, a Shelf spans its width across the interior
    // (not its Part length, which is its depth when the Shelf is deeper than it is wide).
    const span = part.placement.size.x;
    return { parts: [part], joints, childBoxes: [], spans: [{ partId: part.id, length: span }] };
  },
  editorHints: {
    label: "Shelf",
    pluralLabel: "Shelves",
    params: {
      stockId: { label: "Stock", control: "stock" },
      joint: { label: "Joint", control: "select" },
    },
  },
  interpreterDescription:
    "A horizontal panel inside a Carcass. Each Shelf adds one Bay; count the visible shelves, " +
    "not including the carcass top and bottom. With Dividers, list each column's Shelves just before " +
    "the Divider to their right (the last column's after the last Divider).",
});
