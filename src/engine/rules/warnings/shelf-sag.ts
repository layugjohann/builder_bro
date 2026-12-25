import { defineBuildWarningRule } from "./definition";

const sheetThickness = 18;
const maxSpan = 800;

/** A Shelf in 18 mm sheet Stock that spans more than 800 mm between supports will sag. */
export const shelfSag = defineBuildWarningRule({
  name: "shelf-sag",
  warnings: (ctx) =>
    ctx.spans.flatMap((span) => {
      const part = ctx.part(span.partId);
      const stock = ctx.stock(part.stockId);
      if (stock.kind !== "sheet" || stock.thickness !== sheetThickness || span.length <= maxSpan) return [];
      return [
        {
          rule: "shelf-sag",
          message:
            `${part.name} spans ${span.length} mm between supports, and ${stock.name} sags over more than ` +
            `${maxSpan} mm. Add a Divider under it, make the furniture narrower, or accept some sag.`,
          partIds: [part.id],
        },
      ];
    }),
});
