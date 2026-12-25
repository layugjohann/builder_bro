/** All lengths are millimetres, rounded to 0.1 mm in the Build Plan. */

export type Vec3 = { x: number; y: number; z: number };

/**
 * An axis-aligned box. The origin is the front-left-bottom corner of the
 * Target Dimensions; x runs left→right, y front→back, z bottom→top.
 */
export type Placement = { min: Vec3; size: Vec3 };

export type TargetDimensions = { width: number; height: number; depth: number };

export type Settings = { kerf: number };

export type StockKind = "lumber" | "sheet";

export type Stock = {
  id: string;
  name: string;
  kind: StockKind;
  thickness: number;
  /** Board width for lumber, the sheet's short side for sheet goods. */
  width: number;
  /** Purchasable lengths (the sheet's long side for sheet goods). */
  lengths: number[];
  preferredLength: number;
};

export type StockCatalog = Stock[];

export type JointType = "pocket-hole";

export type Joint = {
  type: JointType;
  partIds: [string, string];
  length: number;
};

export type Part = {
  id: string;
  /** A recognisable name, e.g. "Left Side" or "Shelf 2". */
  name: string;
  /** The name identical Parts share in the Cut List, e.g. "Side". */
  cutListName: string;
  assemblyPath: string;
  stockId: string;
  length: number;
  width: number;
  thickness: number;
  placement: Placement;
};

export type CutListEntry = {
  name: string;
  stockId: string;
  length: number;
  width: number;
  thickness: number;
  quantity: number;
  partIds: string[];
};

export type BuildPlan = {
  parts: Part[];
  joints: Joint[];
  cutList: CutListEntry[];
};

export type BuildErrorCode = "invalid-design" | "unknown-stock";

export type BuildError = { code: BuildErrorCode; message: string };

export type BuildPlanResult =
  | { ok: true; plan: BuildPlan }
  | { ok: false; errors: BuildError[] };
