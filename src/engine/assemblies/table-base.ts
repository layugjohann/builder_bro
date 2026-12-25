import { z } from "zod";
import { box, panelPart } from "../geometry";
import type { Joint, Part } from "../types";
import { defineAssembly } from "./definition";

const jointSchema = z.enum(["pocket-hole", "butt-screw"]).default("pocket-hole");

const paramsSchema = z.object({
  legStockId: z.string(),
  apronStockId: z.string(),
  /** How each apron is joined to the legs. */
  joint: jointSchema,
  /** How each apron is joined to the Top above it. */
  topJoint: jointSchema,
});

/**
 * Four legs in the corners of the space under a Top, running from the floor
 * to the Top's underside, and four aprons flush to the outer faces of the
 * legs, fitted between them and tight under the Top.
 */
export const tableBase = defineAssembly({
  name: "table-base",
  paramsSchema,
  root: false,
  childAssemblies: [],
  size(ctx) {
    const { params, box: space, assemblyPath } = ctx;
    const legStock = ctx.stock(params.legStockId);
    const apronStock = ctx.stock(params.apronStockId);
    const { x: x0, y: y0, z: z0 } = space.min;
    const { x: width, y: depth, z: height } = space.size;
    // A square leg is as wide as the Stock; any other leg is laid with its width along x.
    const legX = legStock.width;
    const legY = legStock.thickness;
    const apronT = apronStock.thickness;
    const apronH = apronStock.width;
    const apronZ = z0 + height - apronH;
    const prefix = ctx.ordinal === 1 ? "" : ` of Table Base ${ctx.ordinal}`;
    const fields = (slug: string, name: string, cutListName: string, stockId: string) => ({
      id: `${assemblyPath}/${slug}`,
      name: `${name}${prefix}`,
      cutListName,
      assemblyPath,
      stockId,
    });

    const legs = (
      [
        ["front-left", "Front Left", x0, y0],
        ["front-right", "Front Right", x0 + width - legX, y0],
        ["back-left", "Back Left", x0, y0 + depth - legY],
        ["back-right", "Back Right", x0 + width - legX, y0 + depth - legY],
      ] as const
    ).map(([slug, name, x, y]) =>
      panelPart(
        fields(`${slug}-leg`, `${name} Leg`, "Leg", legStock.id),
        box({ x, y, z: z0 }, { x: legX, y: legY, z: height }),
        "y",
      ),
    );

    const longApron = (slug: string, name: string, y: number) =>
      panelPart(
        fields(slug, name, "Front/Back Apron", apronStock.id),
        box({ x: x0 + legX, y, z: apronZ }, { x: width - 2 * legX, y: apronT, z: apronH }),
        "y",
      );
    const sideApron = (slug: string, name: string, x: number) =>
      panelPart(
        fields(slug, name, "Side Apron", apronStock.id),
        box({ x, y: y0 + legY, z: apronZ }, { x: apronT, y: depth - 2 * legY, z: apronH }),
        "x",
      );
    const front = longApron("front-apron", "Front Apron", y0);
    const back = longApron("back-apron", "Back Apron", y0 + depth - apronT);
    const left = sideApron("left-apron", "Left Side Apron", x0);
    const right = sideApron("right-apron", "Right Side Apron", x0 + width - apronT);
    const [frontLeft, frontRight, backLeft, backRight] = legs;

    // Pocket holes are drilled in the apron, so it is each Joint's first Part.
    const legJoint = (apron: Part, leg: Part): Joint => ({
      type: params.joint,
      partIds: [apron.id, leg.id],
      length: apronH,
    });
    const joints: Joint[] = [
      legJoint(front, frontLeft),
      legJoint(front, frontRight),
      legJoint(back, backLeft),
      legJoint(back, backRight),
      legJoint(left, frontLeft),
      legJoint(left, backLeft),
      legJoint(right, frontRight),
      legJoint(right, backRight),
      ...[front, back, left, right].flatMap((apron) =>
        ctx.supports.map((topId): Joint => ({ type: params.topJoint, partIds: [apron.id, topId], length: apron.length })),
      ),
    ];

    return { parts: [...legs, front, back, left, right], joints, childBoxes: [] };
  },
  editorHints: {
    label: "Table Base",
    params: {
      legStockId: { label: "Leg Stock", control: "stock", defaultStockId: "2x2" },
      apronStockId: { label: "Apron Stock", control: "stock", defaultStockId: "1x4" },
      joint: { label: "Apron-to-leg Joint", control: "select" },
      topJoint: { label: "Apron-to-Top Joint", control: "select" },
    },
  },
  interpreterDescription:
    "Four straight legs with an apron along each side, under a Top (always a child of a Top). " +
    "Use square lumber such as 2x2 for the legs and 1x lumber such as 1x4 for the aprons.",
});
