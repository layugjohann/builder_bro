import { defineToolRule } from "./definition";

/** Every build needs these. */
export const always = defineToolRule({
  name: "always",
  tools: [
    { id: "tape-measure", name: "Tape measure" },
    { id: "speed-square", name: "Speed square" },
    { id: "clamps", name: "Clamps" },
    { id: "drill-driver", name: "Drill/driver" },
  ],
  applies: () => true,
});
