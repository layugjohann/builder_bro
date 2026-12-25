import { z } from "zod";
import { bayModeSchema, splitBays } from "../bays";
import { box, panelPart, roundPlacement } from "../geometry";
import type { Bay, Joint, Part } from "../types";
import { defineAssembly, type ChildBox } from "./definition";

const paramsSchema = z.object({
  stockId: z.string(),
  joint: z.enum(["pocket-hole", "butt-screw"]).default("pocket-hole"),
  /** How each Bay is sized, bottom to top. Bays without an entry are even. */
  bays: z.array(bayModeSchema).default([]),
});

/**
 * An open box: two sides running full height, with the top and bottom
 * fitted between them. Shelf children split the interior into Bays,
 * stacked bottom to top, each even, ratio-sized or fixed. A Back Panel child is applied over the full back,
 * so the sides, top, bottom and Shelves are that much shallower.
 */
export const carcass = defineAssembly({
  name: "carcass",
  paramsSchema,
  root: true,
  childAssemblies: ["shelf", "back-panel"],
  size(ctx) {
    const { params, box: space, assemblyPath } = ctx;
    const stock = ctx.stock(params.stockId);
    const t = stock.thickness;
    const { x: x0, y: y0, z: z0 } = space.min;
    const { x: width, z: height } = space.size;
    // A Back Panel applied over the back shrinks the carcass depth by its thickness.
    const backThicknesses = ctx.children.map((child) => ctx.appliedBackThickness(child, stock.id));
    const depth = space.size.y - backThicknesses.reduce<number>((a, b) => a + (b ?? 0), 0);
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

    // Bays: fixed sizes first, then the rest of the interior height by ratio weight.
    const interiorBottom = z0 + t;
    const interiorHeight = height - 2 * t;
    const shelfThicknesses = ctx.children.map((child) => ctx.splitterThickness(child, "z", stock.id));
    const splitters = shelfThicknesses.filter((v): v is number => v !== undefined);
    const bayCount = splitters.length + 1;
    const carcassName = ctx.ordinal === 1 ? "the Carcass" : `Carcass ${ctx.ordinal}`;
    if (params.bays.length > bayCount) {
      ctx.fail({
        code: "invalid-design",
        message:
          `${carcassName[0].toUpperCase()}${carcassName.slice(1)} has ${bayCount} Bay${bayCount === 1 ? "" : "s"}, ` +
          `but sizes are set for ${params.bays.length}. Remove the extra Bay sizes or add Shelves.`,
      });
    }
    const split = splitBays({
      available: interiorHeight,
      splitterTotal: splitters.reduce((a, b) => a + b, 0),
      modes: Array.from({ length: bayCount }, (_, i) => params.bays[i] ?? { mode: "even" as const }),
      splitterLabel: splitters.length === 1 ? "the Shelf" : `the ${splitters.length} Shelves`,
      spaceLabel: `interior height in ${carcassName}`,
    });
    if (!split.ok) return ctx.fail(split.error);
    const bayHeights = split.sizes;

    const bays: Bay[] = [];
    const addBay = (z: number) => {
      const n = bays.length + 1;
      bays.push({
        name: ctx.ordinal === 1 ? `Bay ${n}` : `Bay ${n} of Carcass ${ctx.ordinal}`,
        assemblyPath,
        placement: roundPlacement(box({ x: x0 + t, y: y0, z }, { x: innerWidth, y: depth, z: bayHeights[n - 1] })),
      });
    };

    let z = interiorBottom;
    let backY = y0 + depth;
    const childBoxes: ChildBox[] = ctx.children.map((_, i) => {
      const back = backThicknesses[i];
      if (back !== undefined) {
        const childBox: ChildBox = {
          box: box({ x: x0, y: backY, z: z0 }, { x: width, y: back, z: height }),
          inheritedStockId: stock.id,
        };
        backY += back;
        return childBox;
      }
      const thickness = shelfThicknesses[i];
      if (thickness === undefined) return { box: space, inheritedStockId: stock.id };
      addBay(z);
      z += bayHeights[bays.length - 1];
      const childBox: ChildBox = {
        box: box({ x: x0 + t, y: y0, z }, { x: innerWidth, y: depth, z: thickness }),
        inheritedStockId: stock.id,
        supports: sides,
      };
      z += thickness;
      return childBox;
    });
    addBay(z);

    return { parts, joints, childBoxes, bays };
  },
  editorHints: {
    label: "Carcass",
    params: {
      stockId: { label: "Stock", control: "stock" },
      joint: { label: "Joint", control: "select" },
      bays: { label: "Bays", control: "bays" },
    },
  },
  interpreterDescription:
    "An open box with two full-height sides and a top and bottom fitted between them. " +
    "Its Shelf children split the interior into Bays from bottom to top. List each Bay's mode " +
    "(bottom first) in `bays`: \"even\" by default, or \"ratio\" with a weight when Bays look " +
    "unequal (e.g. 2 for one twice as tall). Never use \"fixed\": fixed sizes are for the user to enter. " +
    "A Back Panel child covers its whole back.",
});
