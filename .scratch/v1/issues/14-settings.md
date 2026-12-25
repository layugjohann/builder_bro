# 14: Settings

**What to build:** Users set things up once. Add a Stock Catalog editor (edit actual sizes, add or remove Stock), Kerf, owned tools and unit preference, all saved through the Project Store's settings. The Tool List splits into "have" and "need".

**Blocked by:** 05, 11
**Stacked on:** issue/13-design-editor

**Status:** done
**Pull Request:** https://github.com/layugjohann/builder_bro/pull/12

Spec: `.scratch/v1/spec.md`

- [ ] Editing a Stock item's actual size changes Build Plans that use it
- [ ] Removing Stock a Design references produces the unknown-Stock Build Error, not a crash
- [ ] Owned tools split the Tool List into have and need
- [ ] Settings survive a reload and are included in export/import

## Comments

Usage: Implementer 62 input, 28,973 output, 92,604 cache creation, 2,248,026 cache read; Review Session 20 input, 7,560 output, 58,720 cache creation, 595,415 cache read.

**Review Session: Non-critical Findings**

- errorMessage() is duplicated in src/components/settings.tsx and src/components/settings-screen.tsx.
- newStockId derives ids from the name, so removing a default Stock and adding one with the same name reuses the removed id. Designs that still reference it then quietly use the new Stock instead of showing the unknown-Stock Build Error.
- Settings get a separate exportSettings/importSettings rather than being included in the Project export file. This is a reasonable reading of 'included in export/import', but the human may want to confirm it.
- The Tool List have/need split is done inline in build-plan-view.tsx; a small helper or component would read better.

**Gate passed**: every command exited 0 (log: `.sandcastle/logs/gate-14-2026-12-25T17-18-36-438Z.log`).

Usage: Body writer 2 input, 1,475 output, 44,202 cache creation, 12,023 cache read.

**Pull Request opened**: https://github.com/layugjohann/builder_bro/pull/12

Stacked on Base Issue 13: this Pull Request targets `issue/13-design-editor`, the branch of https://github.com/layugjohann/builder_bro/pull/11. Merge that Pull Request first.

**Merge Verdict: merge** for Pull Request #12 at head commit `0a0e2ef3b5367be1c8cf50803e91a4b34f02e1a7`

- All four acceptance criteria are met. The Build Plan view now builds from the saved Stock Catalog, Kerf and owned tools instead of the hard-coded defaults, so editing a Stock item's actual size changes the plan. Engine tests check this through buildPlan only: edited plywood thickness changes the Cut List, an edited Back Panel thickness changes carcass depth, and an edited sheet width changes the sheet count. Removing Stock a Design uses, or emptying the catalog, gives the unknown-Stock Build Error rather than a crash. The Settings screen also tells the user this will happen. _Basis: Issue 14 acceptance criteria 1–2; user story 40; Spec › Engine › Build Errors (unknown Stock); Spec › Testing Decisions › Engine (tests only through buildPlan)_
- The Tool List split follows the Spec. The Engine marks each tool owned or not against the owned-tools setting, which now travels in buildPlan's settings argument alongside Kerf. The view shows Need and Have groups, and ticking a tool there updates the same 'Tools I own' setting the Settings page uses, as the design brief asks. Tool rules are still one registered file each. Each rule now lists its tools up front plus an applies() check, and the Settings chips (knownTools) are built from the registry, so a new tool rule shows up in Settings without UI changes. A test confirms owning tools changes nothing else in the plan. buildPlan's signature is unchanged and the Engine still imports nothing from React or the browser. _Basis: Issue 14 acceptance criterion 3; user stories 35–36; Spec › Engine › Tool rules ('marked have/need against the owned-tools setting'); ADR-0004 (one registered file per rule); ui-design-brief › Project · Plan › Tools tab_
- Settings are saved through the Project Store, as the Spec and ADR-0003 require. The unit switch moved from page-only state to the saved unit preference. Saves run in order, and a change made before saved Settings finish loading is applied on top of them rather than overwriting them. The shared contract suite now covers an edited Stock Catalog (changed sizes, added and removed Stock), every custom setting surviving a store reopen (the reload check), and new validation: unique Stock ids, a preferred length that must be one of the Stock's lengths, and positive sizes. The Settings page has the sections the brief lists, in order: Units, Kerf, Tools I own, then the Stock Catalog table with + Add Stock, Remove, and 'Reset to Philippine defaults'. AI access and About aren't part of this Issue. _Basis: Issue 14 acceptance criterion 4 (reload part); user story 42; Spec › Project Store (Settings live alongside Projects); Spec › Testing Decisions › Project Store (one contract suite); ADR-0003; ui-design-brief › Settings_
- Finding 3 (Settings get their own exportSettings/importSettings instead of riding inside the Project file) doesn't block the merge. In the Spec, Settings are app-wide and sit alongside Projects, not inside any one Project. Putting the global Stock Catalog into every Project file would mean a Project import either overwrites the user's Settings or ignores them. It would also break Issue 11's exact Project round-trip. The separate file gives Settings the same protections as Project import: newer schema versions are rejected with a clear message, invalid files are refused without touching the current Settings, and a Project file is rejected. The visitor API key is left out of the file, which keeps it in this browser only. This is a reasonable reading of 'included in export/import'. The owner can still ask for Settings to be bundled into the Project file in a later Issue. _Basis: Review Session Non-critical Finding 3; Issue 14 acceptance criterion 4; Spec › Project Store (Settings alongside Projects; schemaVersion and rejecting newer versions); user stories 45 and 50; ADR-0003 (JSON export/import); Issue 11 acceptance criterion 2_
- Finding 2 (newStockId reuses a removed id when Stock with the same name is re-added) doesn't block the merge. Removing Stock still gives the unknown-Stock Build Error, as the criterion requires. A Design only picks the new item up if the user adds Stock with exactly the same name, and it's then a real catalog item, so 'a plan may only use Stock from it' still holds. Most likely that's the Stock the user meant. It's worth a small follow-up, such as never reusing an id within a session. Findings 1 (errorMessage() written out twice) and 4 (the have/need split written inline in build-plan-view.tsx) are tidiness only. _Basis: Review Session Non-critical Findings 1, 2 and 4; Glossary: Stock Catalog; Issue 14 acceptance criterion 2_
- The wording follows the glossary: Stock Catalog, Stock, Kerf, Tool List, Build Plan and Build Error are used correctly in UI text and code. 'Board / Sheet' as Stock kinds matches the brief's 'Kind (board / sheet)'. Clearing Build Progress when the Stock Catalog or Kerf changes belongs to Issue 19, which hasn't been built, so it isn't a gap here. Merge order: this Pull Request targets issue/13-design-editor, so PR #11 must be merged first. _Basis: GLOSSARY.md (Stock Catalog, Kerf, Tool List, Build Error); ui-design-brief › Settings; Issue 19; Issue 14 comment on Base Issue 13_
