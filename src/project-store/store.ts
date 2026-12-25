import { migrateProject, ProjectReadError, type Project } from "./project";
import { isSampleProjectId } from "./samples";
import {
  appSettingsSchema,
  defaultAppSettings,
  settingsFromFile,
  settingsToFile,
  type AppSettings,
} from "./settings";

/**
 * Where Projects and Settings live. The UI talks only to this interface, so
 * a cloud adapter can be added later without UI changes.
 */
export interface ProjectStore {
  /** Every saved Project, most recently updated first. Sample Projects are not included. */
  list(): Promise<Project[]>;
  /** The Project, migrated to the current schema version, or `undefined` if there is none with this id. */
  get(id: string): Promise<Project | undefined>;
  /** Creates or replaces the Project with this id. Sample Projects are read-only and are rejected. */
  save(project: Project): Promise<void>;
  delete(id: string): Promise<void>;
  /** The Project as the contents of a JSON file. */
  export(id: string): Promise<string>;
  /** Reads an exported JSON file, migrates and validates it, and saves it. */
  import(json: string): Promise<Project>;
  getSettings(): Promise<AppSettings>;
  saveSettings(settings: AppSettings): Promise<void>;
  /** The Settings as the contents of a JSON file. The visitor API key and owner passcode are left out: they never leave this browser. */
  exportSettings(): Promise<string>;
  /** Reads an exported Settings file, validates it and saves it, keeping this browser's visitor API key and owner passcode. */
  importSettings(json: string): Promise<AppSettings>;
}

/** Raw storage behind a Project Store: records exactly as written, with no migration or validation. */
export interface ProjectStoreAdapter {
  listProjectRecords(): Promise<unknown[]>;
  getProjectRecord(id: string): Promise<unknown | undefined>;
  putProjectRecord(id: string, record: unknown): Promise<void>;
  deleteProjectRecord(id: string): Promise<void>;
  getSettingsRecord(): Promise<unknown | undefined>;
  putSettingsRecord(record: unknown): Promise<void>;
}

/** A Project Store action that can't be done, with a plain-language message. */
export class ProjectStoreError extends Error {
  override readonly name = "ProjectStoreError";
}

function assertEditable(id: string) {
  if (isSampleProjectId(id)) {
    throw new ProjectStoreError("Sample Projects are read-only. Make your own copy to edit it.");
  }
}

/** Builds a Project Store on raw storage, running the migration chain on `get` and `import`. */
export function createProjectStore(adapter: ProjectStoreAdapter): ProjectStore {
  return {
    async list() {
      const projects: Project[] = [];
      for (const record of await adapter.listProjectRecords()) {
        try {
          projects.push(migrateProject(record));
        } catch (error) {
          // One unreadable record must not hide the others; opening it still reports why.
          if (!(error instanceof ProjectReadError)) throw error;
        }
      }
      return projects.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.id.localeCompare(b.id));
    },

    async get(id) {
      const record = await adapter.getProjectRecord(id);
      return record === undefined ? undefined : migrateProject(record);
    },

    async save(project) {
      assertEditable(project.id);
      const valid = migrateProject(project);
      await adapter.putProjectRecord(valid.id, valid);
    },

    async delete(id) {
      assertEditable(id);
      await adapter.deleteProjectRecord(id);
    },

    async export(id) {
      const project = await this.get(id);
      if (!project) throw new ProjectStoreError(`There is no Project with id "${id}".`);
      return JSON.stringify(project, null, 2);
    },

    async import(json) {
      let raw: unknown;
      try {
        raw = JSON.parse(json);
      } catch {
        throw new ProjectReadError("This file isn't a Builder Bro Project: it isn't valid JSON.");
      }
      const project = migrateProject(raw);
      assertEditable(project.id);
      await adapter.putProjectRecord(project.id, project);
      return project;
    },

    async getSettings() {
      const record = await adapter.getSettingsRecord();
      if (record === undefined) return structuredClone(defaultAppSettings);
      const parsed = appSettingsSchema.safeParse(record);
      // Unreadable Settings fall back to the defaults rather than locking the user out.
      return parsed.success ? (record as AppSettings) : structuredClone(defaultAppSettings);
    },

    async saveSettings(settings) {
      const parsed = appSettingsSchema.safeParse(settings);
      if (!parsed.success) {
        const issue = parsed.error.issues[0];
        throw new ProjectStoreError(`These Settings are invalid at ${issue.path.join(".")}: ${issue.message}`);
      }
      await adapter.putSettingsRecord(structuredClone(settings));
    },

    async exportSettings() {
      return settingsToFile(await this.getSettings());
    },

    async importSettings(json) {
      const file = settingsFromFile(json);
      const { visitorApiKey, ownerPasscode } = await this.getSettings();
      const settings: AppSettings = { ...file, visitorApiKey, ownerPasscode: ownerPasscode ?? null };
      await this.saveSettings(settings);
      return settings;
    },
  };
}
