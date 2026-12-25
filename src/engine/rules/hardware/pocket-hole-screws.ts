import type { HardwareItem } from "../../types";
import { defineHardwareRule } from "./definition";

/**
 * `max(2, ceil(jointLength / 150))` coarse pocket screws per pocket-hole Joint.
 * The screw is 1-1/4" for Parts 16–20 mm thick and 1" for Parts 12–15 mm thick,
 * judged by the Part the pocket holes are drilled in (the Joint's first Part).
 * The spec gives no size outside 12–20 mm, so thinner Parts take 1" and thicker 1-1/4".
 */
export const pocketHoleScrews = defineHardwareRule({
  name: "pocket-hole-screws",
  items(ctx) {
    const counts = new Map<string, HardwareItem>();
    for (const joint of ctx.joints) {
      if (joint.type !== "pocket-hole") continue;
      const thickness = ctx.part(joint.partIds[0]).thickness;
      const item =
        thickness < 16
          ? { id: "pocket-screw-1", name: '1" coarse pocket screw' }
          : { id: "pocket-screw-1-1/4", name: '1-1/4" coarse pocket screw' };
      const quantity = Math.max(2, Math.ceil(joint.length / 150));
      const existing = counts.get(item.id);
      if (existing) existing.quantity += quantity;
      else counts.set(item.id, { ...item, quantity });
    }
    return [...counts.values()];
  },
});
