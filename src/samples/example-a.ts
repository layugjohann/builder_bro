import type { Design, TargetDimensions } from "@/engine";

/**
 * Example A from the spec: a bookcase. A Carcass in 3/4" plywood with
 * pocket-hole Joints, 3 Shelves (4 even Bays), and a 1/4" plywood Back Panel
 * applied over the full back with butt-screw Joints.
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
        { assembly: "back-panel", params: { stockId: "plywood-1/4", joint: "butt-screw" } },
      ],
    },
  ],
};
