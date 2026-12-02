# 11: Project Store and Sample Projects

**What to build:** Users' work is saved, and visitors have something to explore. Build the Project Store interface (`list / get / save / delete / export / import`) with IndexedDB and in-memory adapters, Projects that carry `schemaVersion` with a migration chain, and Settings stored alongside. Add Project list, open, rename, duplicate, delete and autosave. Ship Examples A and B as read-only Sample Projects; opening one for editing duplicates it into the store.

**Blocked by:** 03

**Status:** ready-for-agent

Spec: `.scratch/v1/spec.md`

- [ ] One shared contract test suite passes against both adapters (IndexedDB on a shim)
- [ ] Export then import round-trips a Project exactly
- [ ] A v1 fixture loads through the migration chain, and a Project from a newer, unknown version is rejected with a clear message
- [ ] Sample Projects can't be modified; editing creates a copy
- [ ] Projects autosave and survive a page reload
