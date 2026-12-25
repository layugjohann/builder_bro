import { z } from "zod";
import { box, panelPart } from "../geometry";
import { defineAssembly } from "./definition";

const overhang = z.number().nonnegative().default(25);

const paramsSchema = z.object({
  stockId: z.string(),
  /** How far the Top overhangs its base on each side. */
  overhangFront: overhang,
  overhangBack: overhang,
  overhangLeft: overhang,
  overhangRight: overhang,
});

/**
 * A flat panel covering the whole bounding box at the top of the Target
 * Dimensions. Its Table Base child fills the space under it, inset by the
 * overhang on each side, and is joined to the Top.
 */
export const top = defineAssembly({
  name: "top",
  paramsSchema,
  root: true,
  childAssemblies: ["table-base"],
  size(ctx) {
    const { params, box: space, assemblyPath } = ctx;
    const stock = ctx.stock(params.stockId);
    const t = stock.thickness;
    const { x: x0, y: y0, z: z0 } = space.min;
    const { x: width, y: depth, z: height } = space.size;
    const panel = panelPart(
      {
        id: `${assemblyPath}/top`,
        name: ctx.ordinal === 1 ? "Top" : `Top ${ctx.ordinal}`,
        cutListName: "Top",
        assemblyPath,
        stockId: stock.id,
      },
      box({ x: x0, y: y0, z: z0 + height - t }, { x: width, y: depth, z: t }),
      "z",
    );
    const under = box(
      { x: x0 + params.overhangLeft, y: y0 + params.overhangFront, z: z0 },
      {
        x: width - params.overhangLeft - params.overhangRight,
        y: depth - params.overhangFront - params.overhangBack,
        z: height - t,
      },
    );
    return {
      parts: [panel],
      joints: [],
      childBoxes: ctx.children.map(() => ({ box: under, inheritedStockId: stock.id, supports: [panel.id] })),
    };
  },
  editorHints: {
    label: "Top",
    params: {
      stockId: { label: "Stock", control: "stock", defaultStockId: "plywood-3/4" },
      overhangFront: { label: "Front overhang", control: "length" },
      overhangBack: { label: "Back overhang", control: "length" },
      overhangLeft: { label: "Left overhang", control: "length" },
      overhangRight: { label: "Right overhang", control: "length" },
    },
  },
  interpreterDescription:
    "The flat top of a table, desk or bench, covering the full width and depth. Put a Table Base child " +
    "under it for the legs and aprons. Leave the overhangs out: they are measurements for the user to enter.",
});
