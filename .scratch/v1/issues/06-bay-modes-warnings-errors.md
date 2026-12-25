# 06: Bay modes, Build Warnings and Build Errors

**What to build:** Users can size Bays precisely, and the Engine tells them when a plan is risky or impossible. Add `ratio` and `fixed` Bay modes (fixed sizes are subtracted first, then the rest is split by weight, with `even` counting as weight 1). Add registered Build Warning rules: shelf sag, tip-over and bay too small. Add Build Errors: fixed Bays overflowing the space, a Part exceeding its Stock, a non-positive dimension, and unknown Stock. Both are shown in plain language on the page.

**Blocked by:** 03

**Status:** awaiting-merge
**Pull Request:** https://github.com/layugjohann/builder_bro/pull/4

Spec: `.scratch/v1/spec.md`

- [ ] Example A raises the shelf-sag warning on all 3 Shelves and a tip-over warning
- [ ] Example C: height 2600 → Build Error that the Side exceeds the sheet length, and no plan
- [ ] Example C: one Bay fixed at 1800 → Build Error that fixed Bays exceed the 1764 mm interior, and no plan
- [ ] Hand-derived tests for a mixed fixed/ratio/even Bay layout
- [ ] Bay-too-small fires when a Bay dimension is under 100 mm
- [ ] Build Warnings never block a plan, and Build Errors always do
- [ ] Error and warning messages are plain language and name the Part or Bay involved

## Comments

Usage: Implementer 40 input, 29,273 output, 81,004 cache creation, 1,314,719 cache read; Review Session 18 input, 8,690 output, 59,783 cache creation, 537,134 cache read.

**Review Session: Non-critical Findings**

- The new 'more Bay sizes than Bays' Build Error uses the code 'invalid-design'; 'invalid' is a glossary Avoid word for Build Error.
- Bay names are ambiguous with several Carcasses: the first Carcass's Bays are 'Bay n' while later ones are 'Bay n of Carcass k' (and the first is called 'the Carcass').
- The 'fixed-bays-underfill' Build Error (all Bays fixed but not filling the space) is not in the Spec's Build Error list; it reasonably fills a gap the Spec leaves.
- carcass.ts capitalises carcassName inline, duplicating the capitalise helper in bays.ts; definition.ts gained a stray blank line; bay-too-small.ts needs 'size as number' casts because of untyped tuples.
- bayModeSchema admits 'fixed' (mm) in any Design, so AI output validated against the Design schema could carry a measurement; only the prompt text forbids it. The future Interpreter should reject fixed Bays in AI output (ADR-0001). The page was not checked visually because browsers can't launch in the sandbox.

**Gate passed**: every command exited 0 (log: `.sandcastle/logs/gate-06-2026-12-25T11-04-55-518Z.log`).

Usage: Body writer 2 input, 1,303 output, 39,340 cache creation, 12,023 cache read.

**Pull Request opened**: https://github.com/layugjohann/builder_bro/pull/4
