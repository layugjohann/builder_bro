import { defineToolRule } from "./definition";

/** Any sheet-good Part needs a circular saw and a straightedge guide. */
export const sheetGoodCutting = defineToolRule({
  name: "sheet-good-cutting",
  tools: [
    { id: "circular-saw", name: "Circular saw" },
    { id: "straightedge-guide", name: "Straightedge guide" },
  ],
  applies: (ctx) => ctx.parts.some((p) => ctx.stock(p.stockId).kind === "sheet"),
});
