import { z } from "zod";
import {
  createDesignSchema,
  type Design,
  type DesignNode,
  type RegisteredAssembly,
  type StockCatalog,
  type TargetDimensions,
} from "@/engine";

/** The features v1 can't build that the AI must name exactly, so the UI can explain them. */
export const knownIgnoredFeatures = ["doors", "drawers"] as const;

/** The AI's answer before validation of Stock choices: a Design, or why the photo can't be planned. */
export type InterpreterAnswer =
  | { kind: "design"; design: Design; ignoredFeatures: string[] }
  | { kind: "unsupported"; reason: string };

/** A Bay mode the AI may choose: never `fixed`, which is a measurement for the user to enter. */
const interpreterBayModeSchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("even") }),
  z.object({ mode: z.literal("ratio"), weight: z.number().positive() }),
]);

/** Params the AI must leave out because they are measurements (e.g. a Top's overhangs). */
function measurementParams(def: RegisteredAssembly): string[] {
  return Object.entries(def.editorHints.params)
    .filter(([, hint]) => hint.control === "length")
    .map(([key]) => key);
}

/** Params whose values are Bay modes (even, ratio or fixed). */
function bayParams(def: RegisteredAssembly): string[] {
  return Object.entries(def.editorHints.params)
    .filter(([, hint]) => hint.control === "bays")
    .map(([key]) => key);
}

/** Params that name Stock from the Stock Catalog. */
function stockParams(def: RegisteredAssembly): string[] {
  return Object.entries(def.editorHints.params)
    .filter(([, hint]) => hint.control === "stock")
    .map(([key]) => key);
}

/**
 * An Assembly's params schema as the AI sees it: with no measurement params
 * and with Bay modes limited to even and ratio. Measurement params keep their
 * defaults, which the user corrects in the editor.
 */
function interpreterParamsSchema(def: RegisteredAssembly): z.ZodType {
  const schema = def.paramsSchema;
  if (!(schema instanceof z.ZodObject)) return schema;
  const omit = Object.fromEntries(measurementParams(def).map((key) => [key, true as const]));
  const bays = Object.fromEntries(
    bayParams(def).map((key) => [key, z.array(interpreterBayModeSchema).default([])]),
  );
  // The keys come from the editor hints, so their type is only known at runtime.
  return schema.omit(omit as never).extend(bays);
}

/** The schema the AI's answer must match, generated from the Assembly registry. */
export function createAnswerSchema(registry: readonly RegisteredAssembly[]): z.ZodType<InterpreterAnswer> {
  const designSchema = createDesignSchema(
    registry.map((def) => ({ ...def, paramsSchema: interpreterParamsSchema(def) })),
  );
  return z.discriminatedUnion("kind", [
    z.object({
      kind: z.literal("design"),
      design: designSchema.refine((design) => design.assemblies.length > 0, {
        message: "a Design needs at least one Assembly",
      }),
      ignoredFeatures: z.array(z.string()),
    }),
    z.object({ kind: z.literal("unsupported"), reason: z.string().min(1) }),
  ]) as z.ZodType<InterpreterAnswer>;
}

/** The answer schema as JSON Schema, for providers with structured (JSON-schema) output. */
export function createResponseJsonSchema(answerSchema: z.ZodType): Record<string, unknown> {
  return z.toJSONSchema(answerSchema, { io: "input", unrepresentable: "any" }) as Record<string, unknown>;
}

/** Stock ids in a Design that aren't in the Stock Catalog, with where they are. */
export function unknownStockChoices(
  design: Design,
  registry: readonly RegisteredAssembly[],
  stockCatalog: StockCatalog,
): string[] {
  const known = new Set(stockCatalog.map((s) => s.id));
  const problems: string[] = [];
  const visit = (node: DesignNode, path: string) => {
    const def = registry.find((d) => d.name === node.assembly);
    for (const key of def ? stockParams(def) : []) {
      const value = node.params[key];
      if (typeof value === "string" && !known.has(value)) problems.push(`${path}.params.${key} = "${value}"`);
    }
    node.children?.forEach((child, i) => visit(child, `${path}.children.${i}`));
  };
  design.assemblies.forEach((node, i) => visit(node, `design.assemblies.${i}`));
  return problems;
}

function describeParam(def: RegisteredAssembly, key: string): string {
  const hint = def.editorHints.params[key];
  const label = hint?.label ?? key;
  switch (hint?.control) {
    case "stock":
      return `\`${key}\` (${label}): a Stock id from the Stock Catalog below` +
        (def.paramsSchema instanceof z.ZodObject && def.paramsSchema.shape[key]?.safeParse(undefined).success
          ? "; leave it out to use the parent's Stock"
          : "");
    case "select": {
      const options = paramOptions(def, key);
      return `\`${key}\` (${label}): one of ${options.map((o) => `"${o}"`).join(", ")}`;
    }
    case "bays":
      return `\`${key}\` (${label}): a list of Bay modes, {"mode":"even"} or {"mode":"ratio","weight":N}`;
    default:
      return `\`${key}\` (${label})`;
  }
}

/** The options of an enum param, read from its schema. */
function paramOptions(def: RegisteredAssembly, key: string): string[] {
  const schema = def.paramsSchema;
  if (!(schema instanceof z.ZodObject)) return [];
  const json = z.toJSONSchema(schema.shape[key] as z.ZodType, { io: "input", unrepresentable: "any" }) as {
    enum?: unknown[];
  };
  return (json.enum ?? []).map(String);
}

function describeAssembly(def: RegisteredAssembly): string {
  const measurements = new Set(measurementParams(def));
  const params = Object.keys(def.editorHints.params).filter((key) => !measurements.has(key));
  const lines = [
    `### \`${def.name}\` (${def.editorHints.label})`,
    def.interpreterDescription,
    def.root ? "May be a root Assembly of the Design." : "Never a root Assembly.",
    def.childAssemblies.length > 0
      ? `Allowed children: ${def.childAssemblies.map((c) => `\`${c}\``).join(", ")}.`
      : "Has no children.",
    params.length > 0 ? `Params:\n${params.map((key) => `- ${describeParam(def, key)}`).join("\n")}` : "Params: none.",
  ];
  if (measurements.size > 0) {
    lines.push(`Never output ${[...measurements].map((k) => `\`${k}\``).join(", ")}: these are measurements.`);
  }
  return lines.join("\n");
}

/**
 * The Interpreter prompt, generated from the Assembly registry and the Stock
 * Catalog. It forbids measurements: the AI chooses structure, counts, Bay
 * modes and ratios, Joint types and Stock only. The Engine works out every size.
 */
export function createInterpreterPrompt(
  registry: readonly RegisteredAssembly[],
  stockCatalog: StockCatalog,
  targetDimensions: TargetDimensions,
): string {
  const { width, height, depth } = targetDimensions;
  return [
    "You turn a photo of a piece of furniture (the Reference Image) into a Design for a beginner DIYer.",
    "A Design is a tree of Assemblies: reusable building blocks that size their own Parts. It holds structure only.",
    "",
    "## Rules",
    "- NEVER output a measurement: no lengths, widths, heights, depths, thicknesses, overhangs, spacings or sizes, " +
      "in any unit. A deterministic Engine works out every size from the Target Dimensions.",
    "- Output only structure: which Assemblies exist and how they nest, counts (e.g. how many Shelves), " +
      'Bay modes ("even", or "ratio" with a relative weight when Bays look unequal), Joint types and Stock choices.',
    '- Never use the "fixed" Bay mode: fixed sizes are measurements for the user to enter.',
    `- The user wants the piece to fill ${width} W × ${height} H × ${depth} D mm (outermost extents). ` +
      "Use this only to judge proportions; never repeat or derive sizes from it.",
    "- Only Rectilinear Furniture is supported: every Part a rectangular board, every joint at 90° " +
      "(open shelving, bookcases, open cabinets, tables, desks, benches). For anything else (curved chairs, " +
      'upholstery, turned or splayed legs), answer {"kind":"unsupported","reason":"…"} with a short plain-language ' +
      "reason for the user.",
    "- Doors and drawers are not supported yet. When the photo shows them, plan the open carcass behind them and " +
      `list each in \`ignoredFeatures\` using exactly ${knownIgnoredFeatures.map((f) => `"${f}"`).join(" or ")}. ` +
      "List any other feature you had to leave out as a short phrase. Use an empty list when nothing was left out.",
    "- Choose Stock only from the Stock Catalog below, by id.",
    "- Answer with JSON only, matching the response schema.",
    "",
    "## Assemblies",
    ...registry.map(describeAssembly).flatMap((text) => [text, ""]),
    "## Stock Catalog",
    ...stockCatalog.map((s) => `- \`${s.id}\`: ${s.name} (${s.kind === "sheet" ? "sheet good" : "lumber"})`),
    "",
    "## Answer",
    'Either {"kind":"design","design":{"schemaVersion":1,"assemblies":[…]},"ignoredFeatures":[…]} ' +
      'or {"kind":"unsupported","reason":"…"}.',
  ].join("\n");
}
