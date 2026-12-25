# 19: Build Progress

**What to build:** DIYers can tick off Parts as they cut them and Shopping List items as they buy them, and the ticks are saved with the Project. Add Build Progress to the Project (with a `schemaVersion` bump and a migration that gives existing Projects empty progress), tick and untick actions on the Plan's Cut list and Buy tabs, a "Cut N of M" count, and clearing whenever the Build Plan changes. The first edit to a Project that has ticks asks to confirm, offering "Duplicate first" or "Continue". Sample Projects have no Build Progress. Keep the screens unstyled; ticket 18 applies the design.

**Blocked by:** 11, 13

**Status:** awaiting-merge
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
