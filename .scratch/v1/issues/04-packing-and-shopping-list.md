# 04: Packing and Shopping List

**What to build:** The Build Plan says how much Stock to buy. Add sheet-good guillotine strip packing and dimensional-lumber first-fit-decreasing packing, both with Kerf from settings (default 3 mm), exactly as the spec defines them. Keep the packing result internally, because a future cutting-layout view will reuse it. The Shopping List shows the Stock counts on the page.

**Blocked by:** 03
**Stacked on:** issue/03-tracer-bookcase-cut-list

**Status:** awaiting-merge
**Pull Request:** https://github.com/layugjohann/builder_bro/pull/2

Spec: `.scratch/v1/spec.md`

- [ ] Parts are never rotated in sheet packing; a Part's length runs along the sheet's long side
- [ ] Example A's 18 mm Parts (Back Panel still absent) pack onto 2 sheets of 3/4" plywood, as the spec derives
- [ ] A lumber test: 4 × 732 mm Parts on 8 ft 2x2 boards with 3 mm Kerf need 2 boards
- [ ] Kerf comes from settings and changes the result where it should, with a test at the boundary
- [ ] The unstyled page shows the Shopping List

## Comments

Usage: Implementer 38 input, 15,540 output, 54,079 cache creation, 944,643 cache read; Review Session 10 input, 3,822 output, 35,748 cache creation, 191,533 cache read.

**Review Session: Non-critical Findings**

- packBoards: the condition `b.layout.cuts.length > 0` is always true, because every board is created with one cut. Dead code.
- Lumber packing lets a Part longer than the preferred 8 ft board start a 10/12 ft board, which then shows on the Shopping List. The spec only says boards of the preferred length; this is a reasonable fill-in until the oversized-Part Build Error ticket, but it goes beyond the spec text.
- packSheets takes the sheet length from `preferredLength` and the width from `width`. Reading the long side from `lengths` would make this clearer.
- page.tsx: the Shopping List's 'Size (mm)' column shows only the length for lumber but length × width for sheets, so the column is inconsistent.
- ShoppingList has only `stock`; the spec's hardware items will need adding in a later ticket. The page could not be checked visually because no browser can run in the sandbox, so the human should look at it.

**Gate passed**: every command exited 0 (log: `.sandcastle/logs/gate-04-2026-12-25T10-46-43-935Z.log`).

Usage: Body writer 2 input, 1,300 output, 28,770 cache creation, 12,023 cache read.

**Pull Request opened**: https://github.com/layugjohann/builder_bro/pull/2

Stacked on Base Issue 03: this Pull Request targets `issue/03-tracer-bookcase-cut-list`, the branch of https://github.com/layugjohann/builder_bro/pull/1. Merge that Pull Request first.
