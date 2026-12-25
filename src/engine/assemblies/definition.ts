import type { z } from "zod";
import type { Axis } from "../geometry";
import type { Bay, BuildError, Joint, Part, Placement, Stock, StockCatalog } from "../types";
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
  /** How thick a child applied over this Assembly's back is, if it is one. */
  appliedBackThickness(child: DesignNode, inheritedStockId?: string): number | undefined;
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


export type ParamHint = {
  label: string;
  control: "stock" | "select" | "number" | "bays";
};

export type EditorHints = {
  label: string;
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
  };
  /** Present when this Assembly is applied over its parent's back, shrinking the parent's depth. */
  appliedBack?: {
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
  };
  appliedBack?: {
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
    },
    appliedBack: def.appliedBack && {
      thickness: (params, lookup, inherited) => def.appliedBack!.thickness(parse(params), lookup, inherited),
    },
    size: (ctx) => def.size({ ...ctx, params: parse(ctx.params) }),
  };
}
