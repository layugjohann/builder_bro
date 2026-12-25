import { z } from "zod";
import { bayModeSchema } from "../bays";
import { panelPart } from "../geometry";
import type { Joint } from "../types";
import { defineAssembly } from "./definition";

const paramsSchema = z.object({
  /** Defaults to the parent Assembly's Stock. */
  stockId: z.string().optional(),
  joint: z.enum(["pocket-hole", "butt-screw"]).default("pocket-hole"),
  /** How each Bay in the column to this Divider's right is sized, bottom to top. Bays without an entry are even. */
  bays: z.array(bayModeSchema).default([]),
});

const partId = (assemblyPath: string) => `${assemblyPath}/divider`;

/**
 * A vertical panel inside a Carcass, fitted between its top and bottom and
 * joined to them. Dividers split the interior into columns, side by side;
 * the Shelves listed after a Divider sit in the column to its right.
 */
export const divider = defineAssembly({
  name: "divider",
  paramsSchema,
  root: false,
  childAssemblies: [],
  splitter: {
    axis: "x",
    thickness: (params, lookup, inheritedStockId) => lookup.stock(params.stockId ?? inheritedStockId).thickness,
    bayModes: (params) => params.bays,
    partId,
  },
  size(ctx) {
    const { params, box, assemblyPath } = ctx;
    const stock = ctx.stock(params.stockId ?? ctx.inheritedStockId);
    const part = panelPart(
      {
        id: partId(assemblyPath),
        name: `Divider ${ctx.ordinal}`,
        cutListName: "Divider",
        assemblyPath,
        stockId: stock.id,
      },
      box,
      "x",
    );
    // Pocket holes are drilled in the Divider, so it is each Joint's first Part.
    const joints = ctx.supports.map(
      (supportId): Joint => ({ type: params.joint, partIds: [part.id, supportId], length: box.size.y }),
    );
    return { parts: [part], joints, childBoxes: [] };
  },
  editorHints: {
    label: "Divider",
    params: {
      stockId: { label: "Stock", control: "stock" },
      joint: { label: "Joint", control: "select" },
      bays: {
        label: "Bays in the column to its right (bottom to top)",
        control: "bays",
        itemLabel: "Bay",
        // One Bay more than the Shelves listed after this Divider, up to the next one.
        count: ({ parent, index }) => {
          const after = (parent?.children ?? []).slice(index + 1);
          const nextDivider = after.findIndex((c) => c.assembly === "divider");
          const column = nextDivider === -1 ? after : after.slice(0, nextDivider);
          return column.filter((c) => c.assembly === "shelf").length + 1;
        },
      },
    },
  },
  interpreterDescription:
    "A vertical panel inside a Carcass, between its top and bottom, splitting it into columns side by side. " +
    "List a Carcass's children left to right: the Shelves of the first column, then a Divider, then the " +
    "Shelves of the next column, and so on. A Divider's `bays` are the Bay modes (bottom first) of the column " +
    "to its right, \"even\" or \"ratio\" only, like a Carcass's `bays`.",
});
