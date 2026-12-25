# 05: Back Panel, Hardware and Tool List

**What to build:** Example A is complete. Add the **Back Panel** Assembly (applied over the full back; the carcass depth shrinks by the panel thickness), **butt-screw** Joints, and registered one-file-per-rule **Hardware** and **Tool** rules exactly as the spec defines them. The Shopping List gains Hardware, and the page shows the Tool List.

**Blocked by:** 04
**Stacked on:** issue/04-packing-and-shopping-list

**Status:** awaiting-merge
**Pull Request:** https://github.com/layugjohann/builder_bro/pull/3

Spec: `.scratch/v1/spec.md`

- [ ] Example A golden test passes in full: Side 1800×294.5×18, Top/Bottom and Shelves 864×294.5×18, Back Panel 1800×900×5.5 at (0, 294.5, 0)
- [ ] Example A Shopping List: 2 sheets of 3/4" ply, 1 sheet of 1/4" ply, 20 × 1-1/4" pocket screws, 43 × #6×3/4" screws, 1 wood glue
- [ ] Example A Tool List: tape measure, speed square, clamps, drill/driver, pocket-hole jig, countersink bit, circular saw, straightedge guide
- [ ] Each Hardware and Tool rule is its own registered definition
- [ ] The unstyled page shows Hardware and the Tool List

## Comments

Usage: Implementer 32 input, 21,228 output, 69,922 cache creation, 970,137 cache read; Review Session 12 input, 4,511 output, 49,819 cache creation, 292,024 cache read.

**Review Session: Non-critical Findings**

- Duplicated aggregation: pocket-hole-screws.ts and butt-screws.ts each sum quantities per screw id in a Map, while countHardware in rules/apply.ts already sums items sharing an id. The rules could return one item per Joint.
- RuleContext.part in build-plan.ts uses a non-null assertion (partsById.get(id)!); a Joint naming a missing Part would crash a rule with an unclear error instead of a message naming the problem.
- Two Back Panel children on one Carcass stack behind each other, and the second gets butt-screw Joints to the first panel. Not a v1 case, but undefined and untested.
- Adding the Back Panel Assembly also needed changes to carcass.ts (depth shrink, child box) and definition.ts (new appliedBack and lateJoints hooks), slightly beyond the one-file-per-Assembly standard. Reasonable for an Assembly that changes its parent's depth.

**Gate passed**: every command exited 0 (log: `.sandcastle/logs/gate-05-2026-12-25T10-52-27-255Z.log`).

Usage: Body writer 2 input, 1,298 output, 38,680 cache creation, 12,023 cache read.

**Pull Request opened**: https://github.com/layugjohann/builder_bro/pull/3

Stacked on Base Issue 04: this Pull Request targets `issue/04-packing-and-shopping-list`, the branch of https://github.com/layugjohann/builder_bro/pull/2. Merge that Pull Request first.
