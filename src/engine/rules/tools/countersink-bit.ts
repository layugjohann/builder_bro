import { defineToolRule } from "./definition";

/** Any butt-screw Joint needs a countersink bit. */
export const countersinkBit = defineToolRule({
  name: "countersink-bit",
  tools: [{ id: "countersink-bit", name: "Countersink bit" }],
  applies: (ctx) => ctx.joints.some((j) => j.type === "butt-screw"),
});
