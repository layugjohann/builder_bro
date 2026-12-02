# 09: Units and display

**What to build:** Users see and enter dimensions in the units they think in. Add a pure mm → imperial formatter that rounds to the nearest 1/16" and simplifies fractions, a display for lumber lengths in feet, a global imperial/mm toggle (defaulting to imperial), and Target Dimensions input that accepts mm, inches (with fractions) and feet-and-inches.

**Blocked by:** 03

**Status:** ready-for-agent

Spec: `.scratch/v1/spec.md`

- [ ] The formatter matches Example A's imperial column: 1800 → 70-7/8", 864 → 34", 294.5 → 11-5/8", 900 → 35-7/16"
- [ ] The input parser accepts entries such as `36`, `36in`, `3' 6"`, `35 7/16`, `900mm` and rejects nonsense with a message
- [ ] The Engine stays mm-only, and conversion happens only in display code
- [ ] The toggle switches every dimension on the page
