import { defineBuildWarningRule } from "./definition";

/** A piece at least 4 × as tall as it is deep, and over 1000 mm tall, can tip over. */
export const tipOver = defineBuildWarningRule({
  name: "tip-over",
  warnings: ({ targetDimensions: { height, depth } }) =>
    height >= 4 * depth && height > 1000
      ? [
          {
            rule: "tip-over",
            message:
              `Tip-over risk: the furniture is ${height} mm tall but only ${depth} mm deep. ` +
              "Anchor it to the wall.",
            partIds: [],
          },
        ]
      : [],
});
