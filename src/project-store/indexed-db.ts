import { createProjectStore, type ProjectStore, type ProjectStoreAdapter } from "./store";

const databaseVersion = 1;
const projectsStore = "projects";
const settingsStore = "settings";
const settingsKey = "settings";

function request<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function openDatabase(factory: IDBFactory, name: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = factory.open(name, databaseVersion);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(projectsStore)) db.createObjectStore(projectsStore);
      if (!db.objectStoreNames.contains(settingsStore)) db.createObjectStore(settingsStore);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error("The Project database is open in another tab with an older version."));
  });
}

/** Raw IndexedDB storage: one object store for Projects (keyed by id) and one for Settings. */
export function createIndexedDbAdapter(factory: IDBFactory, databaseName = "builder-bro"): ProjectStoreAdapter {
  let db: Promise<IDBDatabase> | null = null;
  const database = () => (db ??= openDatabase(factory, databaseName));

  async function run<T>(store: string, mode: IDBTransactionMode, action: (s: IDBObjectStore) => IDBRequest<T>) {
    const tx = (await database()).transaction(store, mode);
    const done = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error ?? new Error("The Project database transaction was aborted."));
    });
    // Resolves once the write is committed, not just requested.
    const [result] = await Promise.all([request(action(tx.objectStore(store))), done]);
    return result;
  }

  return {
    listProjectRecords: () => run(projectsStore, "readonly", (s) => s.getAll() as IDBRequest<unknown[]>),
    getProjectRecord: (id) => run(projectsStore, "readonly", (s) => s.get(id) as IDBRequest<unknown>),
    putProjectRecord: async (id, record) => {
      await run(projectsStore, "readwrite", (s) => s.put(record, id));
    },
    deleteProjectRecord: async (id) => {
      await run(projectsStore, "readwrite", (s) => s.delete(id));
    },
    getSettingsRecord: () => run(settingsStore, "readonly", (s) => s.get(settingsKey) as IDBRequest<unknown>),
    putSettingsRecord: async (record) => {
      await run(settingsStore, "readwrite", (s) => s.put(record, settingsKey));
    },
  };
}

/** A Project Store in the browser's IndexedDB (or any IndexedDB implementation, such as a test shim). */
export function createIndexedDbProjectStore(factory: IDBFactory, databaseName?: string): ProjectStore {
  return createProjectStore(createIndexedDbAdapter(factory, databaseName));
}
