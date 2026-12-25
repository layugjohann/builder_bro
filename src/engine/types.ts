/** All lengths are millimetres, rounded to 0.1 mm in the Build Plan. */

export type Vec3 = { x: number; y: number; z: number };

/**
 * An axis-aligned box. The origin is the front-left-bottom corner of the
 * Target Dimensions; x runs left→right, y front→back, z bottom→top.
 */
export type Placement = { min: Vec3; size: Vec3 };

export type TargetDimensions = { width: number; height: number; depth: number };

export type Settings = {
  kerf: number;
  /** Ids of the tools the user already owns; the Tool List marks each tool owned ("have") or not ("need"). */
  ownedToolIds?: readonly string[];
};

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

export type JointType = "pocket-hole" | "butt-screw";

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

/** One cut on a board: `offset` is where the Part starts along the board. */
export type BoardCut = { partId: string; offset: number; length: number };

/** One board of lumber and the Parts cut from it. */
export type BoardLayout = { kind: "board"; stockId: string; length: number; cuts: BoardCut[] };

/** One cut along a strip: `offset` is where the Part starts along the sheet's length. */
export type SheetCut = { partId: string; offset: number; length: number; width: number };

/** A strip ripped along the sheet's length; `offset` is where it starts across the sheet. */
export type SheetStrip = { offset: number; width: number; cuts: SheetCut[] };

/** One sheet and the strips ripped from it. */
export type SheetLayout = { kind: "sheet"; stockId: string; length: number; width: number; strips: SheetStrip[] };

/** How the Parts are packed onto one Stock item, for a future cutting-layout view. */
export type StockLayout = BoardLayout | SheetLayout;

export type ShoppingListStockItem = {
  stockId: string;
  kind: StockKind;
  /** The board (or sheet) length to buy. */
  length: number;
  quantity: number;
};

/** Screws, pocket-hole screws or glue, counted from Joints by the Hardware rules. */
export type HardwareItem = { id: string; name: string; quantity: number };

export type ShoppingList = { stock: ShoppingListStockItem[]; hardware: HardwareItem[] };

/** A tool a Tool rule can add to the Tool List. */
export type Tool = { id: string; name: string };

/** One entry in the Tool List: a tool, and whether the user owns it ("have") or not ("need"). */
export type ToolListItem = Tool & { owned: boolean };

export type BuildPlan = {
  parts: Part[];
  joints: Joint[];
  cutList: CutListEntry[];
  shoppingList: ShoppingList;
  toolList: ToolListItem[];
  /** The packing result behind the Shopping List. */
  stockLayouts: StockLayout[];
  /** Cautions about a plan that may build badly. They never block a Build Plan. */
  warnings: BuildWarning[];
};

/** How a Bay is sized: `even` (weight 1), `ratio` (a weight) or `fixed` (mm). */
export type BayMode = { mode: "even" } | { mode: "ratio"; weight: number } | { mode: "fixed"; size: number };

/** The open space between two adjacent Shelves, Dividers or carcass sides. */
export type Bay = {
  /** A recognisable name, e.g. "Bay 2 of Carcass 1". */
  name: string;
  assemblyPath: string;
  placement: Placement;
};

/** Which Build Warning rule raised a Build Warning. */
export type BuildWarningRule = "shelf-sag" | "tip-over" | "bay-too-small";

export type BuildWarning = {
  rule: BuildWarningRule;
  /** Plain language, naming the Part or Bay involved and how to fix it. */
  message: string;
  /** The Parts the Build Warning is about, if any. */
  partIds: string[];
};

export type BuildErrorCode =
  | "invalid-design"
  | "unknown-stock"
  | "bays-exceed-space"
  | "fixed-bays-underfill"
  | "part-exceeds-stock"
  | "non-positive-dimension";

/** A problem that makes a Design unbuildable as specified, in plain language. */
export type BuildError = { code: BuildErrorCode; message: string };

export type BuildPlanResult =
  | { ok: true; plan: BuildPlan }
  | { ok: false; errors: BuildError[] };
