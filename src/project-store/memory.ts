import { createProjectStore, type ProjectStore, type ProjectStoreAdapter } from "./store";

/** Raw in-memory storage, optionally seeded with Project records. Records are copied in and out. */
export function createInMemoryAdapter(seed: { projects?: unknown[]; settings?: unknown } = {}): ProjectStoreAdapter {
  const projects = new Map<string, unknown>();
  for (const record of seed.projects ?? []) {
    projects.set(String((record as { id?: unknown }).id), structuredClone(record));
  }
  let settings: unknown = structuredClone(seed.settings);

  return {
    async listProjectRecords() {
      return [...projects.values()].map((r) => structuredClone(r));
    },
    async getProjectRecord(id) {
      return structuredClone(projects.get(id));
    },
    async putProjectRecord(id, record) {
      projects.set(id, structuredClone(record));
    },
    async deleteProjectRecord(id) {
      projects.delete(id);
    },
    async getSettingsRecord() {
      return structuredClone(settings);
    },
    async putSettingsRecord(record) {
      settings = structuredClone(record);
    },
  };
}

/** A Project Store that lives in memory, for tests. */
export function createInMemoryProjectStore(seed?: { projects?: unknown[]; settings?: unknown }): ProjectStore {
  return createProjectStore(createInMemoryAdapter(seed));
}
