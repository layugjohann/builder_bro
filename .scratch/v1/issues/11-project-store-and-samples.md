# 11: Project Store and Sample Projects

**What to build:** Users' work is saved, and visitors have something to explore. Build the Project Store interface (`list / get / save / delete / export / import`) with IndexedDB and in-memory adapters, Projects that carry `schemaVersion` with a migration chain, and Settings stored alongside. Add Project list, open, rename, duplicate, delete and autosave. Ship Examples A and B as read-only Sample Projects; opening one for editing duplicates it into the store.

**Blocked by:** 03
**Stacked on:** issue/10-3d-viewer

**Status:** done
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

**Merge Verdict: merge** for Pull Request #9 at head commit `ed38dc42c244df74a9de257616ec9195d5687a2e`

- The Project Store matches the Spec. It exposes list / get / save / delete / export / import, and settings are stored separately. There is an IndexedDB adapter for the app and an in-memory adapter for tests. One shared contract suite (project-store.contract.ts) runs against both, using fake-indexeddb as the IndexedDB shim. The suite covers create, read, update and delete, an exact export-then-import round trip (including identical exported text), and data surviving a store reopen, which stands in for a page reload. _Basis: Spec › Implementation Decisions › Project Store; Spec › Testing Decisions › Project Store; Issue 11 acceptance criteria 1, 2 and 5; ADR-0003 (IndexedDB with JSON export/import, no server)_
- Each Project carries schemaVersion 1. A migration chain runs on get and import (and on list and save too). The v1 fixture loads through it on both import and get. A newer version is rejected with a plain message ('saved by a newer version of Builder Bro … Update the app') and never saved. The Design inside the Project keeps its own schemaVersion and passes through the same chain, which is what ADR-0004 requires. _Basis: Spec › Project Store (schemaVersion, migrations on get and import, newer versions rejected); ADR-0004 Consequences; Issue 11 acceptance criterion 3; user story 46_
- Sample Projects A and B are built from the same fixtures the engine's golden tests use. They are frozen and never stored. The store refuses to save, delete or import over them. Any edit, or 'Make my own copy', saves a new Project with a new id into the store and opens it. They ship without a Reference Image, which the Spec allows; photos are Issue 12. _Basis: Spec › Project Store and › Sample Projects; Spec › Testing Decisions (the demo and the tests share fixtures); Glossary: Sample Project; user stories 47–48; Issue 11 acceptance criterion 4_
- Settings hold exactly what the Spec lists: Stock Catalog, Kerf, owned tools, unit preference and the visitor's API key, which stays in the browser. The app doesn't read these settings yet, and Projects don't carry Build Progress yet. Both are planned later work (Issue 14 for settings, Issue 19 for Build Progress with its own schema bump), so they are not gaps in this Pull Request. List, open, rename, duplicate, delete, import/export and autosave are all present. The screens are unstyled, and Issue 18 applies the design. The old Example C demo blocks are gone from the home page. Build Errors still show in plain language in the Build Plan view, and the engine golden tests still cover them. _Basis: Spec › Project Store (Settings); Issues 14, 18 and 19; user stories 7, 8, 43, 44 and 45; Issue 06_
- None of the five Non-critical Findings should block the merge. 'Size' is an internal component name that users never see. The Sample Project notes' 'Example A/B' points to the Spec's worked examples rather than standing in for 'Sample Project', and the screen itself says 'Sample Project'. It is still copy worth fixing in Issue 12 or 18. The import's unhandled file-read failure is a rare edge case: nothing is lost or corrupted, the user just gets no message. The duplicated errorMessage() and the extra isSampleProjectId export are tidiness issues. Merge order: this Pull Request targets issue/10-3d-viewer, so PR #8 must be merged first. _Basis: Review Session Non-critical Findings 1–5; Glossary: Target Dimensions (Avoid 'size') and Sample Project (Avoid 'example'); Issue 11 comment on the base Issue 10 it is stacked on_
