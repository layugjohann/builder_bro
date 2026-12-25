export { buildPlan } from "./build-plan";
export { assemblyPaths, createDesignSchema, designSchema, designSchemaVersion, type Design, type DesignNode } from "./design";
export { assemblyRegistry, findAssembly } from "./assemblies/registry";
export { defineAssembly } from "./assemblies/definition";
export type { DesignPosition, EditorHints, ParamHint, RegisteredAssembly } from "./assemblies/definition";
export { defaultSettings, defaultStockCatalog } from "./stock-catalog";
export type * from "./types";
