# 09: Units and display

**What to build:** Users see and enter dimensions in the units they think in. Add a pure mm → imperial formatter that rounds to the nearest 1/16" and simplifies fractions, a display for lumber lengths in feet, a global imperial/mm toggle (defaulting to imperial), and Target Dimensions input that accepts mm, inches (with fractions) and feet-and-inches.

**Blocked by:** 03

**Status:** awaiting-merge
**Pull Request:** https://github.com/layugjohann/builder_bro/pull/7

Spec: `.scratch/v1/spec.md`

- [ ] The formatter matches Example A's imperial column: 1800 → 70-7/8", 864 → 34", 294.5 → 11-5/8", 900 → 35-7/16"
- [ ] The input parser accepts entries such as `36`, `36in`, `3' 6"`, `35 7/16`, `900mm` and rejects nonsense with a message
- [ ] The Engine stays mm-only, and conversion happens only in display code
- [ ] The toggle switches every dimension on the page

## Comments

Usage: Implementer 30 input, 15,308 output, 50,567 cache creation, 646,403 cache read; Review Session 14 input, 5,449 output, 44,810 cache creation, 316,374 cache read.

**Review Session: Non-critical Findings**

- parse.ts defines roundToTenth, which repeats the 0.1 mm rounding already in format.ts formatMm and engine/geometry.ts. Better to share one helper.
- In imperial mode, Shopping List sheet sizes show as 96-1/16" × 48-1/16" (exact mm converted to inches). A beginner may read '4 × 8 ft' more easily, but the current display is accurate.
- example-plan.tsx uses `stock(item.stockId)?.width ?? 0`, so missing Stock silently shows as 0" instead of being handled.
- Bay-too-small and part-exceeds-stock messages are converted to inches, but stock board lengths inside messages (e.g. 3658 mm → 144") are not shown in feet like the Shopping List shows them.
- A bare fraction is always read as inches even when mm is the chosen unit, and an improper fraction like `35 17/16` is accepted. Both are documented or harmless, but may surprise a user.
- If the user toggles units while a field has text they haven't committed, the text is later parsed in the new unit. This is an edge case.

**Gate passed**: every command exited 0 (log: `.sandcastle/logs/gate-09-2026-12-25T16-21-17-402Z.log`).

Usage: Body writer 2 input, 1,282 output, 32,655 cache creation, 12,023 cache read.

**Pull Request opened**: https://github.com/layugjohann/builder_bro/pull/7
