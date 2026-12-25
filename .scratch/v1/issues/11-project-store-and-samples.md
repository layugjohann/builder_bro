# 11: Project Store and Sample Projects

**What to build:** Users' work is saved, and visitors have something to explore. Build the Project Store interface (`list / get / save / delete / export / import`) with IndexedDB and in-memory adapters, Projects that carry `schemaVersion` with a migration chain, and Settings stored alongside. Add Project list, open, rename, duplicate, delete and autosave. Ship Examples A and B as read-only Sample Projects; opening one for editing duplicates it into the store.

**Blocked by:** 03
**Stacked on:** issue/10-3d-viewer

**Status:** awaiting-merge
**Pull Request:** https://github.com/layugjohann/builder_bro/pull/9

Spec: `.scratch/v1/spec.md`

- [ ] One shared contract test suite passes against both adapters (IndexedDB on a shim)
- [ ] Export then import round-trips a Project exactly
- [ ] A v1 fixture loads through the migration chain, and a Project from a newer, unknown version is rejected with a clear message
- [ ] Sample Projects can't be modified; editing creates a copy
- [ ] Projects autosave and survive a page reload

## Comments

Usage: Implementer 60 input, 34,840 output, 90,214 cache creation, 2,164,101 cache read; Review Session 16 input, 6,106 output, 52,422 cache creation, 435,749 cache read.

**Review Session: Non-critical Findings**

- The `Size` component in project-list.tsx uses 'size', a glossary Avoid word for Target Dimensions.
- Sample Project notes say 'Example A/B'; 'example' is a glossary Avoid word for Sample Project.
- importFile awaits file.text() outside act(), so a file read failure is unhandled and shows no message.
- errorMessage() is duplicated in project-list.tsx and project-screen.tsx.
- isSampleProjectId is exported from the project-store index but only used internally by store.ts.

**Gate passed**: every command exited 0 (log: `.sandcastle/logs/gate-11-2026-12-25T16-37-16-832Z.log`).

Usage: Body writer 2 input, 1,438 output, 43,115 cache creation, 12,023 cache read.

**Pull Request opened**: https://github.com/layugjohann/builder_bro/pull/9

Stacked on Base Issue 10: this Pull Request targets `issue/10-3d-viewer`, the branch of https://github.com/layugjohann/builder_bro/pull/8. Merge that Pull Request first.
