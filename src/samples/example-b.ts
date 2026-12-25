import type { Design, TargetDimensions } from "@/engine";

/**
 * Example B from the spec: a desk. A Top in 3/4" plywood with a 25 mm
 * overhang on all sides, on a Table Base of four 2x2 legs and 1x4 aprons,
 * with every Joint pocket-hole.
 */
export const exampleBTargetDimensions: TargetDimensions = { width: 1200, height: 750, depth: 600 };

export const exampleBDesign: Design = {
  schemaVersion: 1,
  assemblies: [
    {
      assembly: "top",
      params: { stockId: "plywood-3/4", overhangFront: 25, overhangBack: 25, overhangLeft: 25, overhangRight: 25 },
      children: [
        {
          assembly: "table-base",
          params: { legStockId: "2x2", apronStockId: "1x4", joint: "pocket-hole", topJoint: "pocket-hole" },
        },
      ],
    },
  ],
};
