import { createIndexedDbProjectStore } from "./indexed-db";
import type { ProjectStore } from "./store";

let store: ProjectStore | null = null;

/** The app's Project Store, in this browser's IndexedDB. Call only in the browser. */
export function getBrowserProjectStore(): ProjectStore {
  return (store ??= createIndexedDbProjectStore(indexedDB));
}
