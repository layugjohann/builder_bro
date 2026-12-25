import { defineHardwareRule } from "./definition";

/** 1 bottle of wood glue if the plan has any pocket-hole Joint. */
export const woodGlue = defineHardwareRule({
  name: "wood-glue",
  items: (ctx) =>
    ctx.joints.some((j) => j.type === "pocket-hole") ? [{ id: "wood-glue", name: "Wood glue (bottle)", quantity: 1 }] : [],
});
