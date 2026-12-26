# 19: Build Progress

**What to build:** DIYers can tick off Parts as they cut them and Shopping List items as they buy them, and the ticks are saved with the Project. Add Build Progress to the Project (with a `schemaVersion` bump and a migration that gives existing Projects empty progress), tick and untick actions on the Plan's Cut list and Buy tabs, a "Cut N of M" count, and clearing whenever the Build Plan changes. The first edit to a Project that has ticks asks to confirm, offering "Duplicate first" or "Continue". Sample Projects have no Build Progress. Keep the screens unstyled; ticket 18 applies the design.

**Blocked by:** 11, 13

**Status:** done
**Pull Request:** https://github.com/layugjohann/builder_bro/pull/16

Spec: `.scratch/v1/spec.md` (stories 57–60, Project Store). Design: `.scratch/v1/ui-design-brief.md` (Project · Plan, Project · Edit).

- [ ] Ticking a Part or Shopping List item persists across a page reload
- [ ] An edit that changes the Build Plan clears all ticks; an edit that produces an identical Build Plan keeps them
- [ ] The first edit to a Project with ticks shows the confirm; "Duplicate first" applies the edit to a copy and leaves the original's ticks untouched
- [ ] A Project saved before this ticket loads through the migration with empty Build Progress
- [ ] Sample Projects show no tick controls

## Comments

Usage: Implementer 40 input, 23,368 output, 78,650 cache creation, 1,310,638 cache read; Review Session 18 input, 5,765 output, 53,266 cache creation, 493,013 cache read.

**Review Session: Non-critical Findings**

- buildProgressSummary is used only by tests; BuildPlanView duplicates the 'Cut N of M' counting logic instead of reusing it.
- saveCopy's `failure` parameter is always passed the same string.
- Settings changes (Stock Catalog/Kerf) clear a Project's ticks on next open without a confirm. This fits the brief, which scopes the confirm to Project edits, but the human may want a warning.
- The plain 'Duplicate' button carries the ticks into the copy; neither the Spec nor the brief says what it should do.

**Gate passed**: every command exited 0 (log: `.sandcastle/logs/gate-19-2026-12-25T23-33-00-599Z.log`).

Usage: Body writer 2 input, 1,527 output, 36,530 cache creation, 12,023 cache read.

**Pull Request opened**: https://github.com/layugjohann/builder_bro/pull/16

**Merge Verdict: merge** for Pull Request #16 at head commit `b485cf65610593c4c40def9ae939b7792e83a54e`

- Ticks are saved with the Project through a proper schema bump. projectSchemaVersion goes from 1 to 2, a step-1 migration gives older Projects empty Build Progress, and buildProgress is a strict field in the Project schema. The shared contract suite now covers the v1 migration on get and import, reading ticks back after reopening the store, export/import round-trips, invalid Build Progress, and rejecting a newer version (now 3). _Basis: Spec: Project Store (schemaVersion, migration chain on get and import) and Testing Decisions (shared contract suite); user stories 46, 57, 58 and 59; ADR-0004 Consequences (schemaVersion with a migration chain)_
- Ticks are tied to a fingerprint of the Build Plan's Parts and Shopping List. Any change to the Design, Target Dimensions, Stock Catalog or Kerf that produces a different plan, or no plan at all, clears every tick. An edit that gives an identical plan keeps them. Changing owned tools doesn't touch the fingerprint, so it never clears ticks. This matches the glossary definition: ticks belong to the current Build Plan and are cleared when it changes. _Basis: Glossary: Build Progress; Spec: Project Store ('cleared whenever the Build Plan changes (any Design, Target Dimensions, Stock Catalog or Kerf change that produces a different plan)')_
- Edits to a Project with ticks open a confirm dialog with 'Duplicate first' (the edit goes to a copy; the original keeps its ticks) and 'Continue'. One small departure from the brief: if the user ticks again after Continue and then makes another edit that would clear those ticks, the dialog asks again. The brief says later edits go through without asking. The change only adds a warning and follows story 60's intent that the user is warned before an edit clears ticks, so it doesn't block the merge. _Basis: User story 60; ui-design-brief.md 'Project · Edit: Clearing Build Progress'_
- Sample Projects show no tick controls: SampleProjectScreen passes no buildProgress to BuildPlanView, so the checkboxes and the 'Cut N of M' count don't appear. Samples are also given empty Build Progress, so a copy made with 'Make my own copy' starts with nothing ticked. _Basis: Spec: Project Store ('Sample Projects have no Build Progress'); ui-design-brief.md 'Project · Plan' (Sample Projects read-only, no tick-off); Issue acceptance criterion 5_
- The screens stay unstyled, as the Issue asks. Tick controls are one per Part (not grouped) and one per Shopping List item, Stock then Hardware, with a 'Cut N of M' count. Ticket 18 handles the visual design. No Engine code changes, nothing runs on a server, and UI text uses glossary terms (Part, Shopping List, Build Plan) without the terms the glossary says to avoid. _Basis: Issue 19 'What to build'; ui-design-brief.md Project · Plan tabs; ADR-0001; ADR-0003; GLOSSARY.md_
- None of the Non-critical Findings blocks the merge. The unused buildProgressSummary helper and the always-identical saveCopy failure message are code-quality points. Clearing ticks without a confirm after a Settings change follows the Spec, which lists Stock Catalog and Kerf changes as clearing triggers; the brief scopes the confirm to Project edits. The plain Duplicate copying ticks isn't covered by the Spec or the brief, and it fits the glossary, because the copy has the same Build Plan. The owner may still want to decide those last two as product questions. _Basis: Review Session Non-critical Findings 1–4; Spec: Project Store; GLOSSARY.md Build Progress_
