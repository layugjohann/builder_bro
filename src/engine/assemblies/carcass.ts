import { z } from "zod";
import { bayModeSchema, splitBays } from "../bays";
import { box, panelPart, roundPlacement } from "../geometry";
import type { Bay, Joint, Part } from "../types";
import { defineAssembly, type ChildBox } from "./definition";

const paramsSchema = z.object({
  stockId: z.string(),
  joint: z.enum(["pocket-hole", "butt-screw"]).default("pocket-hole"),
  /** How each Bay in the first (leftmost) column is sized, bottom to top. Bays without an entry are even. */
  bays: z.array(bayModeSchema).default([]),
  /** How each column is sized across the interior width, left to right. Columns without an entry are even. */
  columns: z.array(bayModeSchema).default([]),
});

const sum = (values: (number | undefined)[]) => values.reduce<number>((a, b) => a + (b ?? 0), 0);
const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * An open box: two sides running full height, with the top and bottom
 * fitted between them. Divider children split the interior into columns
 * side by side, and Shelf children split each column into Bays stacked
 * bottom to top; both are even, ratio-sized or fixed. Children are listed
 * left to right: the first column's Shelves, then a Divider, then the next
 * column's Shelves. A Back Panel child is applied over the full back and a
 * Face Frame child over the full front, so every Part inside is that much
 * shallower.
 */
export const carcass = defineAssembly({
  name: "carcass",
  paramsSchema,
  root: true,
  childAssemblies: ["shelf", "divider", "back-panel", "face-frame"],
  size(ctx) {
    const { params, box: space, assemblyPath, children } = ctx;
    const stock = ctx.stock(params.stockId);
    const t = stock.thickness;
    const { x: x0, z: z0 } = space.min;
    const { x: width, z: height } = space.size;
    // Panels applied over the front and back shrink the carcass depth by their thickness.
    const frontThicknesses = children.map((child) => ctx.appliedFrontThickness(child, stock.id));
    const backThicknesses = children.map((child) => ctx.appliedBackThickness(child, stock.id));
    const y0 = space.min.y + sum(frontThicknesses);
    const depth = space.size.y - sum(frontThicknesses) - sum(backThicknesses);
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

    const carcassName = ctx.ordinal === 1 ? "the Carcass" : `Carcass ${ctx.ordinal}`;
    const tooManySizes = (owner: string, count: number, noun: string, set: number, fix: string) =>
      ctx.fail({
        code: "invalid-design",
        message:
          `${capitalise(owner)} has ${count} ${noun}${count === 1 ? "" : "s"}, but sizes are set for ${set}. ` +
          `Remove the extra ${noun} sizes or ${fix}.`,
      });

    // Columns: Dividers split the interior width. Fixed widths first, then the rest by ratio weight.
    const dividerThicknesses = children.map((child) => ctx.splitterThickness(child, "x", stock.id));
    const dividerIndexes = children.flatMap((_, i) => (dividerThicknesses[i] === undefined ? [] : [i]));
    const columnCount = dividerIndexes.length + 1;
    if (params.columns.length > columnCount) {
      tooManySizes(carcassName, columnCount, "column", params.columns.length, "add Dividers");
    }
    // A single column with no size set is simply the interior width (a bad width is a Part's Build Error).
    const columnSplit =
      dividerIndexes.length === 0 && params.columns.length === 0
        ? { ok: true as const, sizes: [innerWidth] }
        : splitBays({
            available: innerWidth,
            splitterTotal: sum(dividerThicknesses),
            modes: Array.from({ length: columnCount }, (_, i) => params.columns[i] ?? { mode: "even" as const }),
            splitterLabel: dividerIndexes.length === 1 ? "the Divider" : `the ${dividerIndexes.length} Dividers`,
            spaceLabel: `interior width in ${carcassName}`,
          });
    if (!columnSplit.ok) return ctx.fail(columnSplit.error);
    const columnWidths = columnSplit.sizes;
    const columnX: number[] = [];
    const dividerX: number[] = [];
    let x = x0 + t;
    columnWidths.forEach((w, c) => {
      columnX.push(x);
      x += w;
      if (c < dividerIndexes.length) {
        dividerX.push(x);
        x += dividerThicknesses[dividerIndexes[c]]!;
      }
    });
    // The Parts each column's Shelves are joined to: a side or a Divider either side.
    const dividerIds = dividerIndexes.map((i) => ctx.splitterPartId(i));
    const columnSupports = columnWidths.map((_, c) => [
      c === 0 ? leftSide.id : dividerIds[c - 1],
      c === columnCount - 1 ? rightSide.id : dividerIds[c],
    ]);

    // Which column each child sits in: the ones listed after the n-th Divider are in column n + 1.
    const columnOf: number[] = [];
    let column = 0;
    children.forEach((_, i) => {
      columnOf.push(column);
      if (dividerThicknesses[i] !== undefined) column += 1;
    });

    // Bays: each column's Shelves split the interior height, fixed sizes first, then by ratio weight.
    const interiorBottom = z0 + t;
    const interiorHeight = height - 2 * t;
    const shelfThicknesses = children.map((child) => ctx.splitterThickness(child, "z", stock.id));
    const columnLabel = (c: number) => (columnCount === 1 ? carcassName : `Column ${c + 1} of ${carcassName}`);
    const bayHeights = columnWidths.map((_, c) => {
      const shelves = shelfThicknesses.filter((v, i) => v !== undefined && columnOf[i] === c);
      const bayCount = shelves.length + 1;
      const modes = c === 0 ? params.bays : (ctx.splitterBayModes(children[dividerIndexes[c - 1]]) ?? []);
      if (modes.length > bayCount) {
        const owner = c === 0 ? columnLabel(c) : `${columnLabel(c)} (to the right of Divider ${c})`;
        tooManySizes(owner, bayCount, "Bay", modes.length, "add Shelves");
      }
      const split = splitBays({
        available: interiorHeight,
        splitterTotal: sum(shelves),
        modes: Array.from({ length: bayCount }, (_, i) => modes[i] ?? { mode: "even" as const }),
        splitterLabel: shelves.length === 1 ? "the Shelf" : `the ${shelves.length} Shelves`,
        spaceLabel: `interior height in ${columnLabel(c)}`,
      });
      if (!split.ok) return ctx.fail(split.error);
      return split.sizes;
    });

    const bays: Bay[] = [];
    const bayCounts = columnWidths.map(() => 0);
    const addBay = (c: number, z: number) => {
      const n = (bayCounts[c] += 1);
      const inColumn = columnCount === 1 ? "" : ` in Column ${c + 1}`;
      const ofCarcass = ctx.ordinal === 1 ? "" : ` of Carcass ${ctx.ordinal}`;
      bays.push({
        name: `Bay ${n}${inColumn}${ofCarcass}`,
        assemblyPath,
        placement: roundPlacement(
          box({ x: columnX[c], y: y0, z }, { x: columnWidths[c], y: depth, z: bayHeights[c][n - 1] }),
        ),
      });
    };

    const columnZ = columnWidths.map(() => interiorBottom);
    let frontY = space.min.y;
    let backY = y0 + depth;
    let dividerCount = 0;
    const childBoxes: ChildBox[] = children.map((_, i): ChildBox => {
      const back = backThicknesses[i];
      if (back !== undefined) {
        const childBox = box({ x: x0, y: backY, z: z0 }, { x: width, y: back, z: height });
        backY += back;
        return { box: childBox, inheritedStockId: stock.id };
      }
      const front = frontThicknesses[i];
      if (front !== undefined) {
        const childBox = box({ x: x0, y: frontY, z: z0 }, { x: width, y: front, z: height });
        frontY += front;
        return { box: childBox, inheritedStockId: stock.id, supports: [leftSide.id, rightSide.id, bottom.id, top.id] };
      }
      const dividerThickness = dividerThicknesses[i];
      if (dividerThickness !== undefined) {
        const childBox = box(
          { x: dividerX[dividerCount], y: y0, z: interiorBottom },
          { x: dividerThickness, y: depth, z: interiorHeight },
        );
        dividerCount += 1;
        return { box: childBox, inheritedStockId: stock.id, supports: [bottom.id, top.id] };
      }
      const shelfThickness = shelfThicknesses[i];
      if (shelfThickness === undefined) return { box: space, inheritedStockId: stock.id };
      const c = columnOf[i];
      addBay(c, columnZ[c]);
      columnZ[c] += bayHeights[c][bayCounts[c] - 1];
      const childBox = box({ x: columnX[c], y: y0, z: columnZ[c] }, { x: columnWidths[c], y: depth, z: shelfThickness });
      columnZ[c] += shelfThickness;
      return { box: childBox, inheritedStockId: stock.id, supports: columnSupports[c] };
    });
    columnWidths.forEach((_, c) => addBay(c, columnZ[c]));
    bays.sort((a, b) => a.placement.min.x - b.placement.min.x || a.placement.min.z - b.placement.min.z);

    return { parts, joints, childBoxes, bays };
  },
  editorHints: {
    label: "Carcass",
    params: {
      stockId: { label: "Stock", control: "stock", defaultStockId: "plywood-3/4" },
      joint: { label: "Joint", control: "select" },
      bays: {
        label: "Bays (first column, bottom to top)",
        control: "bays",
        itemLabel: "Bay",
        // One Bay more than the Shelves listed before the first Divider.
        count: ({ node }) => {
          const children = node.children ?? [];
          const firstDivider = children.findIndex((c) => c.assembly === "divider");
          const firstColumn = firstDivider === -1 ? children : children.slice(0, firstDivider);
          return firstColumn.filter((c) => c.assembly === "shelf").length + 1;
        },
      },
      columns: {
        label: "Columns (left to right)",
        control: "bays",
        itemLabel: "Column",
        count: ({ node }) => (node.children ?? []).filter((c) => c.assembly === "divider").length + 1,
      },
    },
  },
  interpreterDescription:
    "An open box with two full-height sides and a top and bottom fitted between them. " +
    "Its Shelf children split the interior into Bays from bottom to top. List each Bay's mode " +
    "(bottom first) in `bays`: \"even\" by default, or \"ratio\" with a weight when Bays look " +
    "unequal (e.g. 2 for one twice as tall). Never use \"fixed\": fixed sizes are for the user to enter. " +
    "Divider children split it into columns side by side; then `bays` is the first (leftmost) column's, and " +
    "`columns` lists each column's width mode (left first) the same way. A Back Panel child covers its whole " +
    "back and a Face Frame child its whole front.",
});
