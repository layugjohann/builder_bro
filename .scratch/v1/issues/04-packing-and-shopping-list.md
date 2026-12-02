# 04: Packing and Shopping List

**What to build:** The Build Plan says how much Stock to buy. Add sheet-good guillotine strip packing and dimensional-lumber first-fit-decreasing packing, both with Kerf from settings (default 3 mm), exactly as the spec defines them. Keep the packing result internally, because a future cutting-layout view will reuse it. The Shopping List shows the Stock counts on the page.

**Blocked by:** 03

**Status:** ready-for-agent

Spec: `.scratch/v1/spec.md`

- [ ] Parts are never rotated in sheet packing; a Part's length runs along the sheet's long side
- [ ] Example A's 18 mm Parts (Back Panel still absent) pack onto 2 sheets of 3/4" plywood, as the spec derives
- [ ] A lumber test: 4 × 732 mm Parts on 8 ft 2x2 boards with 3 mm Kerf need 2 boards
- [ ] Kerf comes from settings and changes the result where it should, with a test at the boundary
- [ ] The unstyled page shows the Shopping List
