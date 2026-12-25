import { z } from "zod";
import {
  assemblyPaths,
  assemblyRegistry,
  type BayMode,
  type Design,
  type DesignNode,
  type RegisteredAssembly,
  type StockCatalog,
} from "@/engine";

/**
 * Everything the Design editor does to a Design, as pure functions over the
 * Assembly registry. Nothing here knows about any one Assembly: the forms,
 * the "Add Assembly" choices and the defaults all come from each Assembly's
 * params schema and editor hints, so a newly registered Assembly needs no
 * editor code.
 */

/** Where a node sits in a Design: its index at the root, then in each parent's children. */
export type NodePath = readonly number[];

type Registry = readonly RegisteredAssembly[];

export type SelectOption = { value: string; label: string };

/** One field of an Assembly's parameter form. */
export type ParamField =
  | { key: string; label: string; control: "stock"; inheritable: boolean }
  | { key: string; label: string; control: "select"; options: SelectOption[] }
  | { key: string; label: string; control: "length" | "number"; min: number | null; exclusiveMin: boolean }
  | { key: string; label: string; control: "bays"; itemLabel: string; count: number };

/** Plain-language names for enum values, where the value itself reads badly. */
const valueLabels: Record<string, string> = {
  "pocket-hole": "Pocket hole",
  "butt-screw": "Butt and screw",
};

function humanise(value: string): string {
  return valueLabels[value] ?? value.charAt(0).toUpperCase() + value.slice(1).replace(/-/g, " ");
}

/** The schema inside any `.default()` or `.optional()` wrappers. */
function unwrap(schema: z.ZodType): z.ZodType {
  let s: z.ZodType = schema;
  while (s instanceof z.ZodDefault || s instanceof z.ZodOptional || s instanceof z.ZodPrefault) {
    s = s.unwrap() as z.ZodType;
  }
  return s;
}

function shapeOf(def: RegisteredAssembly): Record<string, z.ZodType> {
  return def.paramsSchema instanceof z.ZodObject ? (def.paramsSchema.shape as Record<string, z.ZodType>) : {};
}

/** The smallest value a number schema allows, if it has one. */
function minimumOf(schema: z.ZodType): { min: number | null; exclusiveMin: boolean } {
  const inner = unwrap(schema);
  if (!(inner instanceof z.ZodNumber)) return { min: null, exclusiveMin: false };
  const min = inner.minValue;
  if (min === null || !Number.isFinite(min)) return { min: null, exclusiveMin: false };
  // Zod reports `.positive()` as a minimum of 0 that 0 itself fails.
  return { min, exclusiveMin: !inner.safeParse(min).success };
}

export function findDefinition(name: string, registry: Registry = assemblyRegistry): RegisteredAssembly | undefined {
  return registry.find((d) => d.name === name);
}

export function labelOf(name: string, registry: Registry = assemblyRegistry): string {
  return findDefinition(name, registry)?.editorHints.label ?? name;
}

function pluralOf(def: RegisteredAssembly | undefined, name: string): string {
  return def?.editorHints.pluralLabel ?? `${def?.editorHints.label ?? name}s`;
}

export function getNode(design: Design, path: NodePath): DesignNode | undefined {
  let nodes: DesignNode[] | undefined = design.assemblies;
  let node: DesignNode | undefined;
  for (const i of path) {
    node = nodes?.[i];
    nodes = node?.children;
  }
  return path.length === 0 ? undefined : node;
}

function parentOf(design: Design, path: NodePath): DesignNode | undefined {
  return path.length > 1 ? getNode(design, path.slice(0, -1)) : undefined;
}

/** The form for the node at `path`, generated from its Assembly's params schema and editor hints. */
export function paramFields(design: Design, path: NodePath, registry: Registry = assemblyRegistry): ParamField[] {
  const node = getNode(design, path);
  const def = node && findDefinition(node.assembly, registry);
  if (!node || !def) return [];
  const shape = shapeOf(def);
  const position = { node, parent: parentOf(design, path), index: path[path.length - 1] };
  return Object.entries(def.editorHints.params).flatMap(([key, hint]): ParamField[] => {
    const schema = shape[key];
    if (!schema) return [];
    const { label } = hint;
    switch (hint.control) {
      case "stock": {
        const empty = schema.safeParse(undefined);
        return [{ key, label, control: "stock", inheritable: empty.success && empty.data === undefined }];
      }
      case "select": {
        const inner = unwrap(schema);
        const values = inner instanceof z.ZodEnum ? (inner.options as string[]) : [];
        return [{ key, label, control: "select", options: values.map((value) => ({ value, label: humanise(value) })) }];
      }
      case "length":
      case "number":
        return [{ key, label, control: hint.control, ...minimumOf(schema) }];
      case "bays":
        return [
          {
            key,
            label,
            control: "bays",
            itemLabel: hint.itemLabel ?? "Bay",
            count: hint.count?.(position) ?? bayModesOf(node.params[key]).length,
          },
        ];
    }
  });
}

/** A node's params with the schema's defaults filled in, for showing in the form. */
export function effectiveParams(node: DesignNode, registry: Registry = assemblyRegistry): Record<string, unknown> {
  const parsed = findDefinition(node.assembly, registry)?.paramsSchema.safeParse(node.params);
  return parsed?.success ? { ...(parsed.data as Record<string, unknown>) } : { ...node.params };
}

export function bayModesOf(value: unknown): BayMode[] {
  return Array.isArray(value) ? (value as BayMode[]) : [];
}

/** The Assemblies that may be added at `parentPath` (the root of the Design when empty). */
export function addableAssemblies(design: Design, parentPath: NodePath, registry: Registry = assemblyRegistry) {
  const parent = getNode(design, parentPath);
  const names =
    parentPath.length === 0
      ? registry.filter((d) => d.root).map((d) => d.name)
      : (parent && findDefinition(parent.assembly, registry)?.childAssemblies) ?? [];
  return names.flatMap((name) => {
    const def = findDefinition(name, registry);
    return def ? [{ name, label: def.editorHints.label }] : [];
  });
}

/**
 * A new node of the Assembly `name`, with valid params: the schema's
 * defaults, and for each required Stock its hinted default Stock (when it's
 * in the catalog), else the first Stock in the catalog.
 */
export function newNode(name: string, stockCatalog: StockCatalog, registry: Registry = assemblyRegistry): DesignNode {
  const def = findDefinition(name, registry);
  if (!def) throw new Error(`There is no Assembly called "${name}".`);
  const shape = shapeOf(def);
  const seed: Record<string, unknown> = {};
  for (const [key, hint] of Object.entries(def.editorHints.params)) {
    const schema = shape[key];
    if (hint.control !== "stock" || !schema || schema.safeParse(undefined).success) continue;
    const hinted = stockCatalog.find((s) => s.id === hint.defaultStockId);
    seed[key] = (hinted ?? stockCatalog[0])?.id;
  }
  const parsed = def.paramsSchema.safeParse(seed);
  const params = parsed.success ? (parsed.data as Record<string, unknown>) : seed;
  const node: DesignNode = { assembly: name, params };
  return def.childAssemblies.length > 0 ? { ...node, children: [] } : node;
}

/** Replaces the children list that holds `path`'s node (the root list for a root node). */
function updateSiblings(design: Design, parentPath: NodePath, change: (nodes: DesignNode[]) => DesignNode[]): Design {
  const update = (nodes: DesignNode[], rest: NodePath): DesignNode[] => {
    if (rest.length === 0) return change(nodes);
    const [i, ...tail] = rest;
    return nodes.map((n, j) => (j === i ? { ...n, children: update(n.children ?? [], tail) } : n));
  };
  return { ...design, assemblies: update(design.assemblies, parentPath) };
}

/** Appends `node` to the children at `parentPath` (the root of the Design when empty). */
export function addNode(design: Design, parentPath: NodePath, node: DesignNode, registry: Registry = assemblyRegistry): Design {
  return trimBayModes(
    updateSiblings(design, parentPath, (nodes) => [...nodes, node]),
    registry,
  );
}

export function removeNode(design: Design, path: NodePath, registry: Registry = assemblyRegistry): Design {
  const index = path[path.length - 1];
  return trimBayModes(
    updateSiblings(design, path.slice(0, -1), (nodes) => nodes.filter((_, i) => i !== index)),
    registry,
  );
}

/** Moves a node one place earlier (`-1`) or later (`+1`) among its siblings. */
export function moveNode(design: Design, path: NodePath, delta: -1 | 1, registry: Registry = assemblyRegistry): Design {
  const index = path[path.length - 1];
  return trimBayModes(
    updateSiblings(design, path.slice(0, -1), (nodes) => {
      const to = index + delta;
      if (to < 0 || to >= nodes.length) return nodes;
      const next = [...nodes];
      [next[index], next[to]] = [next[to], next[index]];
      return next;
    }),
    registry,
  );
}

export type ParamUpdate = { ok: true; design: Design } | { ok: false; message: string };

/**
 * Sets one param of the node at `path`. `undefined` removes it (e.g. a Stock
 * that goes back to the parent's). The new params are checked against the
 * Assembly's schema; an invalid value is refused with a plain message.
 */
export function setParam(
  design: Design,
  path: NodePath,
  key: string,
  value: unknown,
  registry: Registry = assemblyRegistry,
): ParamUpdate {
  const node = getNode(design, path);
  const def = node && findDefinition(node.assembly, registry);
  if (!node || !def) return { ok: false, message: "That Assembly is no longer in the Design." };
  const params = { ...node.params };
  if (value === undefined) delete params[key];
  else params[key] = def.editorHints.params[key]?.control === "bays" ? compactBayModes(bayModesOf(value)) : value;
  const parsed = def.paramsSchema.safeParse(params);
  if (!parsed.success) {
    const label = def.editorHints.params[key]?.label ?? key;
    return { ok: false, message: `${label}: ${parsed.error.issues[0].message}` };
  }
  const index = path[path.length - 1];
  return {
    ok: true,
    design: updateSiblings(design, path.slice(0, -1), (nodes) =>
      nodes.map((n, i) => (i === index ? { ...n, params } : n)),
    ),
  };
}

/** Drops trailing `even` entries: a Bay without an entry is even anyway. */
export function compactBayModes(modes: BayMode[]): BayMode[] {
  let end = modes.length;
  while (end > 0 && modes[end - 1].mode === "even") end -= 1;
  return modes.slice(0, end);
}

/**
 * After a structural edit, drops Bay mode entries for Bays that no longer
 * exist (e.g. after a Shelf is removed), so the Design doesn't fail with
 * more Bay sizes than Bays.
 */
function trimBayModes(design: Design, registry: Registry): Design {
  const trim = (nodes: DesignNode[], parent: DesignNode | undefined): DesignNode[] =>
    nodes.map((node, index) => {
      const def = findDefinition(node.assembly, registry);
      let params = node.params;
      for (const [key, hint] of Object.entries(def?.editorHints.params ?? {})) {
        const modes = params[key];
        if (hint.control !== "bays" || !hint.count || !Array.isArray(modes)) continue;
        const count = hint.count({ node, parent, index });
        if (modes.length > count) params = { ...params, [key]: compactBayModes(modes.slice(0, count)) };
      }
      const children = node.children && trim(node.children, node);
      return params === node.params && children === node.children ? node : { ...node, params, ...(children && { children }) };
    });
  return { ...design, assemblies: trim(design.assemblies, undefined) };
}

/** A one-line summary of a node for its card header, e.g. "Carcass · 3 Shelves, 1 Back Panel". */
export function nodeSummary(node: DesignNode, registry: Registry = assemblyRegistry): string {
  const label = labelOf(node.assembly, registry);
  const counts = new Map<string, number>();
  for (const child of node.children ?? []) counts.set(child.assembly, (counts.get(child.assembly) ?? 0) + 1);
  const parts = [...counts].map(([name, n]) => {
    const def = findDefinition(name, registry);
    return `${n} ${n === 1 ? (def?.editorHints.label ?? name) : pluralOf(def, name)}`;
  });
  return parts.length === 0 ? label : `${label} · ${parts.join(", ")}`;
}

/** Every node's Assembly path (as carried by its Parts), keyed by its NodePath joined with "/". */
export function assemblyPathsByNode(design: Design): Map<string, string> {
  const out = new Map<string, string>();
  const walk = (nodes: DesignNode[], parentPath: string, at: number[]) => {
    assemblyPaths(nodes, parentPath).forEach(({ assemblyPath }, i) => {
      out.set([...at, i].join("/"), assemblyPath);
      walk(nodes[i].children ?? [], `${assemblyPath}/`, [...at, i]);
    });
  };
  walk(design.assemblies, "", []);
  return out;
}
