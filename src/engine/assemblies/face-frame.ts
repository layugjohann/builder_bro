import { z } from "zod";
import { box, panelPart } from "../geometry";
import type { Joint, Part } from "../types";
import { defineAssembly } from "./definition";

const jointSchema = z.enum(["pocket-hole", "butt-screw"]).default("pocket-hole");

const paramsSchema = z.object({
  /** 1x lumber; each stile and rail is as wide as the board. */
  stockId: z.string(),
  /** How each rail is joined to the stiles. */
  joint: jointSchema,
  /** How the Face Frame is joined to the Carcass behind it. */
  attachJoint: jointSchema,
});

/**
 * Lumber stiles and rails applied over the front of a Carcass: a stile up
 * each side, running full height, and a top and bottom rail fitted between
 * them. The parent gives it the front of its box and shrinks its own depth
 * to make room. Its `supports` are the Carcass Parts behind it, in order:
 * left side, right side, bottom, top.
 */
export const faceFrame = defineAssembly({
  name: "face-frame",
  paramsSchema,
  root: false,
  childAssemblies: [],
  appliedFront: {
    thickness: (params, lookup) => lookup.stock(params.stockId).thickness,
  },
  size(ctx) {
    const { params, box: space, assemblyPath } = ctx;
    const stock = ctx.stock(params.stockId);
    const { x: x0, y: y0, z: z0 } = space.min;
    const { x: width, z: height } = space.size;
    const thickness = stock.thickness;
    const memberWidth = stock.width;
    const suffix = ctx.ordinal === 1 ? "" : ` of Face Frame ${ctx.ordinal}`;
    const fields = (slug: string, name: string, cutListName: string) => ({
      id: `${assemblyPath}/${slug}`,
      name: `${name}${suffix}`,
      cutListName,
      assemblyPath,
      stockId: stock.id,
    });

    const stile = (slug: string, name: string, x: number) =>
      panelPart(fields(slug, name, "Stile"), box({ x, y: y0, z: z0 }, { x: memberWidth, y: thickness, z: height }), "y");
    const rail = (slug: string, name: string, z: number) =>
      panelPart(
        fields(slug, name, "Rail"),
        box({ x: x0 + memberWidth, y: y0, z }, { x: width - 2 * memberWidth, y: thickness, z: memberWidth }),
        "y",
      );
    const leftStile = stile("left-stile", "Left Stile", x0);
    const rightStile = stile("right-stile", "Right Stile", x0 + width - memberWidth);
    const bottomRail = rail("bottom-rail", "Bottom Rail", z0);
    const topRail = rail("top-rail", "Top Rail", z0 + height - memberWidth);
    const members = [leftStile, rightStile, bottomRail, topRail];

    // Pocket holes are drilled in the rail ends, so the rail is each Joint's first Part.
    const railJoint = (r: Part, s: Part): Joint => ({ type: params.joint, partIds: [r.id, s.id], length: memberWidth });
    const joints: Joint[] = [
      railJoint(bottomRail, leftStile),
      railJoint(bottomRail, rightStile),
      railJoint(topRail, leftStile),
      railJoint(topRail, rightStile),
      // Each member is joined along its length to the Carcass Part behind it,
      // with pocket holes drilled in the Carcass Part.
      ...ctx.supports.slice(0, members.length).map(
        (supportId, i): Joint => ({
          type: params.attachJoint,
          partIds: [supportId, members[i].id],
          length: members[i].length,
        }),
      ),
    ];
    return { parts: members, joints, childBoxes: [] };
  },
  editorHints: {
    label: "Face Frame",
    params: {
      stockId: { label: "Stock", control: "stock", defaultStockId: "1x2" },
      joint: { label: "Rail-to-stile Joint", control: "select" },
      attachJoint: { label: "Frame-to-Carcass Joint", control: "select" },
    },
  },
  interpreterDescription:
    "A frame of 1x lumber (usually 1x2) on the front of a Carcass: a stile up each side and a rail across " +
    "the top and bottom. Add one when the front edges of the furniture show a solid-wood frame rather than " +
    "plywood edges.",
});
