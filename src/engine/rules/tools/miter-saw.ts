import { defineToolRule } from "./definition";

/** Any dimensional-lumber Part needs a miter saw. */
export const miterSaw = defineToolRule({
  name: "miter-saw",
  tools: [{ id: "miter-saw", name: "Miter saw" }],
  applies: (ctx) => ctx.parts.some((p) => ctx.stock(p.stockId).kind === "lumber"),
});
