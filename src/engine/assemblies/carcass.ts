import { z } from "zod";
import { box, panelPart } from "../geometry";
import type { Joint, Part } from "../types";
import { defineAssembly, type ChildBox } from "./definition";

const paramsSchema = z.object({
  stockId: z.string(),
  joint: z.enum(["pocket-hole"]).default("pocket-hole"),
});

/**
 * An open box: two sides running full height, with the top and bottom
 * fitted between them. Shelf children split the interior into even Bays,
 * stacked bottom to top.
 */
export const carcass = defineAssembly({
  name: "carcass",
  paramsSchema,
  root: true,
  childAssemblies: ["shelf"],
  size(ctx) {
    const { params, box: space, assemblyPath } = ctx;
    const stock = ctx.stock(params.stockId);
    const t = stock.thickness;
    const { x: x0, y: y0, z: z0 } = space.min;
    const { x: width, y: depth, z: height } = space.size;
    const innerWidth = width - 2 * t;
    const part = (slug: string, name: string, cutListName: string) => ({
      id: `${assemblyPath}/${slug}`,
      name,
      cutListName,
      assemblyPath,
      stockId: stock.id,
    });

    const leftSide = panelPart(
      part("left-side", "Left Side", "Side"),
      box({ x: x0, y: y0, z: z0 }, { x: t, y: depth, z: height }),
      "x",
    );
    const rightSide = panelPart(
      part("right-side", "Right Side", "Side"),
      box({ x: x0 + width - t, y: y0, z: z0 }, { x: t, y: depth, z: height }),
      "x",
    );
    const bottom = panelPart(
      part("bottom", "Bottom", "Top / Bottom"),
      box({ x: x0 + t, y: y0, z: z0 }, { x: innerWidth, y: depth, z: t }),
      "z",
    );
    const top = panelPart(
      part("top", "Top", "Top / Bottom"),
      box({ x: x0 + t, y: y0, z: z0 + height - t }, { x: innerWidth, y: depth, z: t }),
      "z",
    );
    const parts: Part[] = [leftSide, rightSide, bottom, top];
    const sides = [leftSide.id, rightSide.id];
    const joints: Joint[] = [bottom, top].flatMap((p) =>
      sides.map((sideId): Joint => ({ type: params.joint, partIds: [p.id, sideId], length: depth })),
    );

    // Even Bays: the interior height less every Shelf, split equally.
    const interiorBottom = z0 + t;
    const interiorHeight = height - 2 * t;
    const shelfThicknesses = ctx.children.map(
      (child) => ctx.splitterThickness(child, "z", stock.id) ?? 0,
    );
    const totalShelf = shelfThicknesses.reduce((a, b) => a + b, 0);
    const bayHeight = (interiorHeight - totalShelf) / (shelfThicknesses.length + 1);

    let z = interiorBottom;
    const childBoxes: ChildBox[] = shelfThicknesses.map((thickness) => {
      z += bayHeight;
      const childBox: ChildBox = {
        box: box({ x: x0 + t, y: y0, z }, { x: innerWidth, y: depth, z: thickness }),
        inheritedStockId: stock.id,
        supports: sides,
      };
      z += thickness;
      return childBox;
    });

    return { parts, joints, childBoxes };
  },
  editorHints: {
    label: "Carcass",
    params: {
      stockId: { label: "Stock", control: "stock" },
      joint: { label: "Joint", control: "select" },
    },
  },
  interpreterDescription:
    "An open box with two full-height sides and a top and bottom fitted between them. " +
    "Its Shelf children split the interior into evenly spaced Bays from bottom to top.",
});
