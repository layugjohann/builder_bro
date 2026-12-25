import { IDBFactory } from "fake-indexeddb";
import { createIndexedDbAdapter, createInMemoryAdapter } from "./index";
import { projectStoreContract } from "./project-store.contract";

projectStoreContract("in-memory", async () => ({ adapter: createInMemoryAdapter() }));

projectStoreContract("IndexedDB (shim)", async () => {
  // A fresh IndexedDB per test, so tests don't share data.
  const factory = new IDBFactory();
  return { adapter: createIndexedDbAdapter(factory), reopen: () => createIndexedDbAdapter(factory) };
});
