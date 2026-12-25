# 08: Divider and Face Frame

**What to build:** Users can split a carcass into columns and add a lumber face frame. Add the **Divider** Assembly (vertical splits that make horizontal Bays, using the same Bay modes) and the **Face Frame** Assembly (1x stiles and rails on the front of a Carcass).

**Blocked by:** 06
**Stacked on:** issue/07-desk-top-and-table-base

**Status:** awaiting-merge
**Pull Request:** https://github.com/layugjohann/builder_bro/pull/6

Spec: `.scratch/v1/spec.md`

- [ ] Hand-derived behaviour tests through `buildPlan` for a Carcass with 1 Divider and Shelves in each column, with the arithmetic shown in test comments
- [ ] Hand-derived tests for a Face Frame on Example A's carcass, including how it changes the carcass depth within the Target Dimensions
- [ ] Bay modes and the bay-too-small warning work for Divider columns
- [ ] Face Frame Joints produce the right Hardware and Tools

## Comments

Usage: Implementer 34 input, 35,595 output, 92,697 cache creation, 1,259,497 cache read; Review Session 10 input, 5,213 output, 60,440 cache creation, 265,873 cache read.

**Review Session: Non-critical Findings**

- Face Frame does not check that its Stock is lumber. With sheet Stock (width 1220) its rails come out negative, and the Build Error wrongly blames the Target Dimensions rather than the Stock choice. Table Base has the same gap.
- carcass.ts defines its own `capitalise` helper, duplicating the one in bays.ts.
- shelf.ts writes its Part id template (`${assemblyPath}/shelf`) twice instead of reusing the new splitter.partId helper in its size function, as divider.ts does.
- When every column width is fixed and they don't fill the interior width, the fixed-bays-underfill message says 'Every Bay is fixed' rather than naming columns.

**Gate passed**: every command exited 0 (log: `.sandcastle/logs/gate-08-2026-12-25T11-18-00-989Z.log`).

Usage: Body writer 2 input, 1,660 output, 41,273 cache creation, 12,023 cache read.

**Pull Request opened**: https://github.com/layugjohann/builder_bro/pull/6

Stacked on Base Issue 07: this Pull Request targets `issue/07-desk-top-and-table-base`, the branch of https://github.com/layugjohann/builder_bro/pull/5. Merge that Pull Request first.
