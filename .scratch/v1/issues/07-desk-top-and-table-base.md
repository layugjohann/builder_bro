# 07: Desk: Top and Table Base

**What to build:** Users can plan tables and desks. Add the **Top** Assembly (overhang per side) and the **Table Base** Assembly (four legs, aprons flush to the outer faces of the legs, tight under the Top), sized from the bounding box inward.

**Blocked by:** 05
**Stacked on:** issue/06-bay-modes-warnings-errors

**Status:** awaiting-merge
**Pull Request:** https://github.com/layugjohann/builder_bro/pull/5

Spec: `.scratch/v1/spec.md`

- [ ] Example B golden test passes in full: Parts, quantities and every placement in the spec
- [ ] Example B Shopping List: 1 sheet of 3/4" ply, 2 × 2x2 8 ft, 2 × 1x4 8 ft, 40 × 1-1/4" pocket screws, 1 wood glue
- [ ] Example B Tool List includes a miter saw and no countersink bit, and has no Build Warnings
- [ ] Example B is available on the unstyled page

## Comments

Usage: Implementer 28 input, 14,537 output, 67,239 cache creation, 787,617 cache read; Review Session 14 input, 4,513 output, 45,642 cache creation, 317,753 cache read.

**Review Session: Non-critical Findings**

- A Top accepts any number of Table Base children and gives each the same space under the Top, so several Table Bases would overlap exactly (duplicate legs and aprons) with no Build Error or Warning.
- With topJoint set to butt-screw, the existing butt-screw rule picks a #8 × 1-1/2" (38 mm) screw for the 19 mm apron into the 18 mm Top, which would come out through the tabletop. The gap is in the Spec's butt-screw rule; this change is the first that makes it possible.
- Short names `t`, `apronT` and `apronH` in top.ts and table-base.ts don't say what they are as clearly as full names (e.g. topThickness, apronThickness, apronHeight) would.
- The Top's interpreterDescription tells the AI to leave out overhangs, which matches the Spec's ban on measurements in AI output, but user story 10 says the AI should infer overhangs from the photo. Worth deciding how that story should work before the Interpreter ticket.

**Gate passed**: every command exited 0 (log: `.sandcastle/logs/gate-07-2026-12-25T11-10-02-739Z.log`).

Usage: Body writer 2 input, 1,277 output, 30,160 cache creation, 12,023 cache read.

**Pull Request opened**: https://github.com/layugjohann/builder_bro/pull/5

Stacked on Base Issue 06: this Pull Request targets `issue/06-bay-modes-warnings-errors`, the branch of https://github.com/layugjohann/builder_bro/pull/4. Merge that Pull Request first.
