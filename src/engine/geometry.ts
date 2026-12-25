import type { Part, Placement, Vec3 } from "./types";

export type Axis = keyof Vec3;

/** Rounds a length to 0.1 mm (and turns -0 into 0). */
export function roundLength(value: number): number {
  return Math.round(value * 10) / 10 + 0;
}

export function roundPlacement(p: Placement): Placement {
  const r = (v: Vec3): Vec3 => ({ x: roundLength(v.x), y: roundLength(v.y), z: roundLength(v.z) });
  return { min: r(p.min), size: r(p.size) };
}

export function box(min: Vec3, size: Vec3): Placement {
  return { min, size };
}

/**
 * Makes a Part that fills `placement`, whose thickness runs along
 * `thicknessAxis`. Length is the longer of the other two sides.
 */
export function panelPart(
  fields: Omit<Part, "length" | "width" | "thickness" | "placement">,
  placement: Placement,
  thicknessAxis: Axis,
): Part {
  const rounded = roundPlacement(placement);
  const others = (["x", "y", "z"] as const)
    .filter((a) => a !== thicknessAxis)
    .map((a) => rounded.size[a])
    .sort((a, b) => b - a);
  return {
    ...fields,
    length: others[0],
    width: others[1],
    thickness: rounded.size[thicknessAxis],
    placement: rounded,
  };
}
