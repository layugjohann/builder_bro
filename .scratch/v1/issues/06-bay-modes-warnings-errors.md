# 06: Bay modes, Build Warnings and Build Errors

**What to build:** Users can size Bays precisely, and the Engine tells them when a plan is risky or impossible. Add `ratio` and `fixed` Bay modes (fixed sizes are subtracted first, then the rest is split by weight, with `even` counting as weight 1). Add registered Build Warning rules: shelf sag, tip-over and bay too small. Add Build Errors: fixed Bays overflowing the space, a Part exceeding its Stock, a non-positive dimension, and unknown Stock. Both are shown in plain language on the page.

**Blocked by:** 03

**Status:** ready-for-agent

Spec: `.scratch/v1/spec.md`

- [ ] Example A raises the shelf-sag warning on all 3 Shelves and a tip-over warning
- [ ] Example C: height 2600 → Build Error that the Side exceeds the sheet length, and no plan
- [ ] Example C: one Bay fixed at 1800 → Build Error that fixed Bays exceed the 1764 mm interior, and no plan
- [ ] Hand-derived tests for a mixed fixed/ratio/even Bay layout
- [ ] Bay-too-small fires when a Bay dimension is under 100 mm
- [ ] Build Warnings never block a plan, and Build Errors always do
- [ ] Error and warning messages are plain language and name the Part or Bay involved
