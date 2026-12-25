import type { z } from "zod";
import type { Axis } from "../geometry";
import type { Bay, BayMode, BuildError, Joint, Part, Placement, Stock, StockCatalog } from "../types";
import type { DesignNode } from "../design";
import type { Span } from "../rules/context";

/** What an Assembly is given to size its own Parts. */
export type SizingContext<P> = {
  params: P;
  /** The space this Assembly is allotted by its parent (or the Target Dimensions). */
  box: Placement;
  stockCatalog: StockCatalog;
  assemblyPath: string;
  /** 1-based position among siblings of the same Assembly type. */
  ordinal: number;
  /** Stock inherited from the parent Assembly, used when the params name none. */
  inheritedStockId?: string;
  /** Part ids in the parent this Assembly is joined to. */
  supports: string[];
  children: DesignNode[];
  /** Looks up Stock by id, or fails the Build Plan with an unknown-stock Build Error. */
  stock(id: string | undefined): Stock;
  /** Stops the build: the Build Plan is not produced and `error` is reported. */
  fail(error: BuildError): never;
  /** How thick a child that splits this Assembly's space is, along `axis`. */
  splitterThickness(child: DesignNode, axis: Axis, inheritedStockId?: string): number | undefined;
  /**
   * The Bay modes a splitting child sets for the space after it (e.g. the
   * column to a Divider's right), if it sets any.
   */
  splitterBayModes(child: DesignNode): BayMode[] | undefined;
  /** The id of the Part the child at `index` splits this Assembly's space with. */
  splitterPartId(index: number): string;
  /** How thick a child applied over this Assembly's back is, if it is one. */
  appliedBackThickness(child: DesignNode, inheritedStockId?: string): number | undefined;
  /** How thick a child applied over this Assembly's front is, if it is one. */
  appliedFrontThickness(child: DesignNode, inheritedStockId?: string): number | undefined;
};

/** The space handed to one child Assembly. */
export type ChildBox = {
  box: Placement;
  inheritedStockId?: string;
  supports?: string[];
};

export type SizingResult = {
  parts: Part[];
  joints: Joint[];
  /** One entry per child, in the same order as `children`. */
  childBoxes: ChildBox[];
  /**
   * Joints that depend on Parts placed elsewhere in the Design, worked out
   * once every Part has been placed.
   */
  lateJoints?: (allParts: readonly Part[]) => Joint[];
  /** The Bays this Assembly's interior is split into. */
  bays?: Bay[];
  /** Load-bearing Parts and how far each spans between its supports. */
  spans?: Span[];
};

/** Where an Assembly sits in a Design, for hints that depend on its siblings. */
export type DesignPosition = {
  node: DesignNode;
  /** The parent Assembly, or undefined at the root of the Design. */
  parent?: DesignNode;
  /** This Assembly's index among its parent's children (or the Design's root Assemblies). */
  index: number;
};

/**
 * How the Design editor shows one param:
 * - `stock`: a Stock Catalog picker; an optional param means "same as the parent".
 * - `select`: one of the values of an enum param.
 * - `length`: a length in mm, entered and shown in the display unit.
 * - `number`: a plain number.
 * - `bays`: a list of Bay modes (even, ratio or fixed), one per Bay.
 */
export type ParamHint = {
  label: string;
  control: "stock" | "select" | "length" | "number" | "bays";
  /** For `stock`: the Stock a newly added Assembly starts with, when it's in the Stock Catalog. */
  defaultStockId?: string;
  /** For `bays`: what one entry sizes, e.g. "Bay" or "Column". */
  itemLabel?: string;
  /** For `bays`: how many Bays the entries size, given where the Assembly sits. */
  count?(position: DesignPosition): number;
};

export type EditorHints = {
  label: string;
  /** The plural of `label`, e.g. "Shelves". Defaults to `label` + "s". */
  pluralLabel?: string;
  params: Record<string, ParamHint>;
};

type StockLookup = Pick<SizingContext<unknown>, "stock">;

export type AssemblyDefinition<S extends z.ZodType> = {
  /** Registry key; the file shares this name. */
  name: string;
  paramsSchema: S;
  /** May this Assembly sit at the root of a Design? */
  root: boolean;
  /** Assembly names allowed as children. */
  childAssemblies: string[];
  /** Present when this Assembly splits its parent's interior into Bays. */
  splitter?: {
    axis: Axis;
    thickness(params: z.infer<S>, lookup: StockLookup, inheritedStockId?: string): number;
    /** The Bay modes this splitter sets for the space after it, if any. */
    bayModes?(params: z.infer<S>): BayMode[];
    /** The id of the Part that does the splitting, given this Assembly's path. */
    partId(assemblyPath: string): string;
  };
  /** Present when this Assembly is applied over its parent's back, shrinking the parent's depth. */
  appliedBack?: {
    thickness(params: z.infer<S>, lookup: StockLookup, inheritedStockId?: string): number;
  };
  /** Present when this Assembly is applied over its parent's front, shrinking the parent's depth. */
  appliedFront?: {
    thickness(params: z.infer<S>, lookup: StockLookup, inheritedStockId?: string): number;
  };
  size(ctx: SizingContext<z.infer<S>>): SizingResult;
  editorHints: EditorHints;
  /** How the Interpreter's prompt describes this Assembly. */
  interpreterDescription: string;
};

/** A definition with its params type erased, as held by the registry. */
export type RegisteredAssembly = {
  name: string;
  paramsSchema: z.ZodType;
  root: boolean;
  childAssemblies: string[];
  splitter?: {
    axis: Axis;
    thickness(params: unknown, lookup: StockLookup, inheritedStockId?: string): number;
    bayModes?(params: unknown): BayMode[];
    partId(assemblyPath: string): string;
  };
  appliedBack?: {
    thickness(params: unknown, lookup: StockLookup, inheritedStockId?: string): number;
  };
  appliedFront?: {
    thickness(params: unknown, lookup: StockLookup, inheritedStockId?: string): number;
  };
  size(ctx: SizingContext<unknown>): SizingResult;
  editorHints: EditorHints;
  interpreterDescription: string;
};

export function defineAssembly<S extends z.ZodType>(def: AssemblyDefinition<S>): RegisteredAssembly {
  const parse = (params: unknown) => def.paramsSchema.parse(params) as z.infer<S>;
  return {
    ...def,
    splitter: def.splitter && {
      axis: def.splitter.axis,
      thickness: (params, lookup, inherited) => def.splitter!.thickness(parse(params), lookup, inherited),
      bayModes: def.splitter.bayModes && ((params) => def.splitter!.bayModes!(parse(params))),
      partId: def.splitter.partId,
    },
    appliedBack: def.appliedBack && {
      thickness: (params, lookup, inherited) => def.appliedBack!.thickness(parse(params), lookup, inherited),
    },
    appliedFront: def.appliedFront && {
      thickness: (params, lookup, inherited) => def.appliedFront!.thickness(parse(params), lookup, inherited),
    },
    size: (ctx) => def.size({ ...ctx, params: parse(ctx.params) }),
  };
}
