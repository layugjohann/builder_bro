import { defineToolRule } from "./definition";

/** Any pocket-hole Joint needs a pocket-hole jig. */
export const pocketHoleJig = defineToolRule({
  name: "pocket-hole-jig",
  tools: [{ id: "pocket-hole-jig", name: "Pocket-hole jig" }],
  applies: (ctx) => ctx.joints.some((j) => j.type === "pocket-hole"),
});
