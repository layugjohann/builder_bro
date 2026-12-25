/**
 * Answers the Fake adapter returns, written the way the AI would answer:
 * structure only, no measurements. Shared by tests and offline development.
 */
export const fakeAnswers = {
  /** An open bookcase: a Carcass with 3 Shelves and a Back Panel. */
  bookcase: {
    kind: "design",
    design: {
      schemaVersion: 1,
      assemblies: [
        {
          assembly: "carcass",
          params: { stockId: "plywood-3/4", joint: "pocket-hole", bays: [] },
          children: [
            { assembly: "shelf", params: { joint: "pocket-hole" } },
            { assembly: "shelf", params: { joint: "pocket-hole" } },
            { assembly: "shelf", params: { joint: "pocket-hole" } },
            { assembly: "back-panel", params: { stockId: "plywood-1/4", joint: "butt-screw" } },
          ],
        },
      ],
    },
    ignoredFeatures: [],
  },
  /** A cabinet with doors on its lower half: the open carcass is planned and the doors are ignored. */
  "cabinet-with-doors": {
    kind: "design",
    design: {
      schemaVersion: 1,
      assemblies: [
        {
          assembly: "carcass",
          params: { stockId: "plywood-3/4", joint: "pocket-hole", bays: [{ mode: "ratio", weight: 2 }, { mode: "even" }] },
          children: [
            { assembly: "shelf", params: {} },
            { assembly: "back-panel", params: { stockId: "plywood-1/4" } },
          ],
        },
      ],
    },
    ignoredFeatures: ["doors"],
  },
  /** A desk: a Top on a Table Base. The overhangs are left for the user. */
  desk: {
    kind: "design",
    design: {
      schemaVersion: 1,
      assemblies: [
        {
          assembly: "top",
          params: { stockId: "plywood-3/4" },
          children: [
            {
              assembly: "table-base",
              params: { legStockId: "2x2", apronStockId: "1x4", joint: "pocket-hole", topJoint: "pocket-hole" },
            },
          ],
        },
      ],
    },
    ignoredFeatures: [],
  },
  /** An upholstered armchair: not Rectilinear Furniture. */
  armchair: {
    kind: "unsupported",
    reason: "This looks like an upholstered armchair with curved arms, which isn't Rectilinear Furniture.",
  },
  /** An answer that doesn't match the schema (an unknown Assembly and a measurement). */
  invalid: {
    kind: "design",
    design: { schemaVersion: 1, assemblies: [{ assembly: "cupboard", params: { width: 900 } }] },
    ignoredFeatures: [],
  },
} as const;

export type FakeAnswerName = keyof typeof fakeAnswers;

export function isFakeAnswerName(name: string): name is FakeAnswerName {
  return Object.hasOwn(fakeAnswers, name);
}
