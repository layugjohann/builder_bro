import { z } from "zod";
import { designSchema, type Design, type TargetDimensions } from "@/engine";
import { buildProgressSchema, emptyBuildProgress, type BuildProgress } from "./build-progress";

/** The Project shape this app writes. A change to the stored shape bumps this and adds a migration step. */
export const projectSchemaVersion = 2;

/** An optional Reference Image, with where it came from and its licence when known. */
export type ReferenceImage = { src: string; sourceUrl?: string; licence?: string };

/**
 * The saved unit of work: an optional Reference Image, one set of Target
 * Dimensions and exactly one Design. Lengths are mm.
 */
export type Project = {
  schemaVersion: typeof projectSchemaVersion;
  id: string;
  name: string;
  /** ISO 8601 timestamps. */
  createdAt: string;
  updatedAt: string;
  referenceImage: ReferenceImage | null;
  targetDimensions: TargetDimensions;
  design: Design;
  /** A free-text note, e.g. about finishing. */
  note: string;
  /** Which Parts are cut and which Shopping List items are bought. Sample Projects have none ticked. */
  buildProgress: BuildProgress;
};

const positiveLength = z.number().positive();

export const projectSchema = z
  .object({
    schemaVersion: z.literal(projectSchemaVersion),
    id: z.string().min(1),
    name: z.string(),
    createdAt: z.string(),
    updatedAt: z.string(),
    referenceImage: z
      .object({ src: z.string(), sourceUrl: z.string().optional(), licence: z.string().optional() })
      .strict()
      .nullable(),
    targetDimensions: z.object({ width: positiveLength, height: positiveLength, depth: positiveLength }).strict(),
    design: designSchema,
    note: z.string(),
    buildProgress: buildProgressSchema,
  })
  .strict() satisfies z.ZodType<Project>;

/** A Project that can't be read: not a Project, from a newer app, or invalid. */
export class ProjectReadError extends Error {
  override readonly name = "ProjectReadError";
}

type StoredRecord = Record<string, unknown>;

/**
 * Upgrades a stored Project from schema version `n` to `n + 1`, keyed by `n`.
 * Every change to the stored shape adds one step here.
 */
const migrations: Record<number, (project: StoredRecord) => StoredRecord> = {
  // v2 adds Build Progress: a Project saved before it has nothing ticked.
  1: (project) => ({ ...project, buildProgress: emptyBuildProgress() }),
};

/**
 * Runs a stored or imported Project through the migration chain up to the
 * current schema version and validates it. Throws a `ProjectReadError` with a
 * plain-language message when it can't be read.
 */
export function migrateProject(raw: unknown): Project {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new ProjectReadError("This isn't a Builder Bro Project.");
  }
  const version = (raw as StoredRecord).schemaVersion;
  if (typeof version !== "number" || !Number.isInteger(version) || version < 1) {
    throw new ProjectReadError("This isn't a Builder Bro Project: it has no valid schemaVersion.");
  }
  if (version > projectSchemaVersion) {
    throw new ProjectReadError(
      `This Project was saved by a newer version of Builder Bro (Project schema version ${version}). ` +
        `This app reads Projects up to schema version ${projectSchemaVersion}. Update the app, then try again.`,
    );
  }

  let project = structuredClone(raw) as StoredRecord;
  for (let from = version; from < projectSchemaVersion; from++) {
    const step = migrations[from];
    if (!step) throw new ProjectReadError(`There is no migration for Project schema version ${from}.`);
    project = { ...step(project), schemaVersion: from + 1 };
  }

  const parsed = projectSchema.safeParse(project);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new ProjectReadError(
      `This Project is invalid at ${issue.path.join(".") || "its root"}: ${issue.message}`,
    );
  }
  // Validated, but returned as stored: schema defaults are not filled in, so a Project round-trips exactly.
  return project as Project;
}

/** A new random Project id. */
export function newProjectId(): string {
  return crypto.randomUUID();
}

/** A copy of `project` with a new id, a new name and fresh timestamps. */
export function duplicateProject(project: Project, name = `${project.name} (copy)`, now = new Date()): Project {
  const timestamp = now.toISOString();
  return {
    ...structuredClone(project),
    id: newProjectId(),
    name,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

/** A new Project with an empty Design. */
export function createProject(
  name: string,
  targetDimensions: TargetDimensions,
  design: Design = { schemaVersion: 1, assemblies: [] },
  now = new Date(),
): Project {
  const timestamp = now.toISOString();
  return {
    schemaVersion: projectSchemaVersion,
    id: newProjectId(),
    name,
    createdAt: timestamp,
    updatedAt: timestamp,
    referenceImage: null,
    targetDimensions,
    design,
    note: "",
    buildProgress: emptyBuildProgress(),
  };
}
