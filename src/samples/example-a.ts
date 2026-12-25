import type { Design, TargetDimensions } from "@/engine";

/**
 * Example A from the spec: a bookcase, for now without its Back Panel.
 * A Carcass in 3/4" plywood with pocket-hole Joints and 3 Shelves (4 even Bays).
 */
export const exampleATargetDimensions: TargetDimensions = { width: 900, height: 1800, depth: 300 };

export const exampleADesign: Design = {
  schemaVersion: 1,
  assemblies: [
    {
      assembly: "carcass",
      params: { stockId: "plywood-3/4", joint: "pocket-hole" },
      children: [
        { assembly: "shelf", params: { joint: "pocket-hole" } },
        { assembly: "shelf", params: { joint: "pocket-hole" } },
        { assembly: "shelf", params: { joint: "pocket-hole" } },
      ],
    },
  ],
};
