import { defineBuildWarningRule } from "./definition";

const minBay = 100;

/** A Bay under 100 mm in any dimension is too small to use. */
export const bayTooSmall = defineBuildWarningRule({
  name: "bay-too-small",
  warnings: (ctx) =>
    ctx.bays.flatMap((bay) => {
      const { x, y, z } = bay.placement.size;
      const small = [
        [z, "high"],
        [x, "wide"],
        [y, "deep"],
      ].filter(([size]) => (size as number) < minBay);
      if (small.length === 0) return [];
      const sizes = small.map(([size, word]) => `${size} mm ${word}`).join(" and ");
      return [
        {
          rule: "bay-too-small",
          message: `${bay.name} is only ${sizes}, too small to use (under ${minBay} mm). Resize the Bays or the furniture so every Bay is at least ${minBay} mm each way.`,
          partIds: [],
        },
      ];
    }),
});
