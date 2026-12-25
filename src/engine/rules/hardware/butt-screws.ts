import type { HardwareItem } from "../../types";
import { defineHardwareRule } from "./definition";

/**
 * `max(2, ceil(jointLength / 200))` screws per butt-screw Joint: #6 × 3/4" (19 mm)
 * when attaching a panel ≤ 6 mm thick, #8 × 1-1/2" (38 mm) otherwise.
 */
export const buttScrews = defineHardwareRule({
  name: "butt-screws",
  items(ctx) {
    const counts = new Map<string, HardwareItem>();
    for (const joint of ctx.joints) {
      if (joint.type !== "butt-screw") continue;
      const thinnest = Math.min(...joint.partIds.map((id) => ctx.part(id).thickness));
      const item =
        thinnest <= 6
          ? { id: "screw-6x3/4", name: '#6 × 3/4" screw' }
          : { id: "screw-8x1-1/2", name: '#8 × 1-1/2" screw' };
      const quantity = Math.max(2, Math.ceil(joint.length / 200));
      const existing = counts.get(item.id);
      if (existing) existing.quantity += quantity;
      else counts.set(item.id, { ...item, quantity });
    }
    return [...counts.values()];
  },
});
