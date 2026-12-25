import { z } from "zod";
import type { RegisteredAssembly } from "./assemblies/definition";
import { assemblyRegistry } from "./assemblies/registry";

export const designSchemaVersion = 1;

/** One Assembly in a Design tree. A Design holds structure only, never sizes. */
export type DesignNode = {
  assembly: string;
  params: Record<string, unknown>;
  children?: DesignNode[];
};

export type Design = {
  schemaVersion: typeof designSchemaVersion;
  assemblies: DesignNode[];
};

/**
 * Generates the Design schema from an Assembly registry: each Assembly's
 * params schema, and which Assemblies may be its children or sit at the root.
 */
export function createDesignSchema(registry: readonly RegisteredAssembly[]): z.ZodType<Design> {
  const nodeSchemas = new Map<string, z.ZodType<DesignNode>>();

  const unionOf = (names: string[]): z.ZodType<DesignNode> => {
    const options = names.map((name) => z.lazy(() => nodeSchemas.get(name)!));
    if (options.length === 0) return z.never();
    if (options.length === 1) return options[0];
    return z.union(options);
  };

  for (const def of registry) {
    nodeSchemas.set(
      def.name,
      z.object({
        assembly: z.literal(def.name),
        params: def.paramsSchema as z.ZodType<Record<string, unknown>>,
        children: z.array(unionOf(def.childAssemblies)).optional(),
      }) as z.ZodType<DesignNode>,
    );
  }

  return z.object({
    schemaVersion: z.literal(designSchemaVersion),
    assemblies: z.array(unionOf(registry.filter((d) => d.root).map((d) => d.name))),
  });
}

export const designSchema = createDesignSchema(assemblyRegistry);
