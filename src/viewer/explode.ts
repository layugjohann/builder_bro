import type { Part, Vec3 } from "@/engine";

/** How far the exploded view pushes Parts apart, as a fraction of their distance from the centre. */
export const explodeFactor = 0.6;

/** The axis-aligned box around every Part's placement, as its centre and size. */
export function placementBounds(parts: Part[]): { center: Vec3; size: Vec3 } {
  if (parts.length === 0) return { center: { x: 0, y: 0, z: 0 }, size: { x: 0, y: 0, z: 0 } };
  const min = { x: Infinity, y: Infinity, z: Infinity };
  const max = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (const { placement } of parts) {
    for (const axis of ["x", "y", "z"] as const) {
      min[axis] = Math.min(min[axis], placement.min[axis]);
      max[axis] = Math.max(max[axis], placement.min[axis] + placement.size[axis]);
    }
  }
  return {
    center: { x: (min.x + max.x) / 2, y: (min.y + max.y) / 2, z: (min.z + max.z) / 2 },
    size: { x: max.x - min.x, y: max.y - min.y, z: max.z - min.z },
  };
}

/** The centre of a Part's placement. */
export function placementCenter(part: Part): Vec3 {
  const { min, size } = part.placement;
  return { x: min.x + size.x / 2, y: min.y + size.y / 2, z: min.z + size.z / 2 };
}

/**
 * How far to move each Part in the exploded view. Each Part moves away from
 * the centre of the whole piece, along the line from that centre to its own
 * centre, so the direction comes only from its placement.
 */
export function explodeOffsets(parts: Part[], factor = explodeFactor): Map<string, Vec3> {
  const { center } = placementBounds(parts);
  return new Map(
    parts.map((part) => {
      const c = placementCenter(part);
      return [part.id, { x: (c.x - center.x) * factor, y: (c.y - center.y) * factor, z: (c.z - center.z) * factor }];
    }),
  );
}
