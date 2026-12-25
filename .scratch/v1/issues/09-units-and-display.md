# 09: Units and display

**What to build:** Users see and enter dimensions in the units they think in. Add a pure mm → imperial formatter that rounds to the nearest 1/16" and simplifies fractions, a display for lumber lengths in feet, a global imperial/mm toggle (defaulting to imperial), and Target Dimensions input that accepts mm, inches (with fractions) and feet-and-inches.

**Blocked by:** 03

**Status:** done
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

**Merge Verdict: merge** for Pull Request #7 at head commit `14cc7888588c78148c6344b9689a078ddd839080`

- The formatter rounds to the nearest 1/16" and simplifies fractions. It matches Example A's imperial column exactly: 1800 → 70-7/8", 864 → 34", 294.5 → 11-5/8", 900 → 35-7/16". This is tested as a pure function, using the Spec's hand-worked values. _Basis: Issue 09 acceptance criterion 1; Spec user story 28; Spec Testing Decisions › Display formatting; Spec Worked examples › Example A_
- parseLength accepts every entry the Issue lists: `36`, `36in`, `3' 6"`, `35 7/16` and `900mm`, plus cm and m. It rejects nonsense, zero and negative values with a plain-language message. TargetDimensionsInput uses it for the W, H and D fields. _Basis: Issue 09 acceptance criterion 2; Spec user story 5; glossary term Target Dimensions_
- The Engine is not touched. Every conversion lives in src/units and src/components, which are display code outside the Engine folder. buildPlan still receives and returns mm only, and the AI-facing path is unchanged. _Basis: Issue 09 acceptance criterion 3; Spec Implementation Decisions › Engine ('Unit conversion and 1/16" rounding happen only in display code'); ADR-0001; ADR-0004 Consequences (Engine folder free of React/browser imports)_
- One page-wide UnitProvider defaults to imperial, and UnitToggle switches every dimension on the page. That covers Target Dimensions, Cut List sizes, Shopping List sizes (lumber in feet, Parts in inches) and lengths inside Build Warning and Build Error messages. _Basis: Issue 09 acceptance criterion 4; Spec user story 29; Spec Default Stock Catalog ('The default display unit is imperial (lumber in feet, Parts in inches to 1/16"), with a mm toggle')_
- Saving the unit preference is not part of this Issue. Issue 14 (Settings) covers that through the Project Store, and the UI design brief's 'saved as the unit preference' note belongs to that later work. Leaving it out is therefore not a departure from the Spec. _Basis: Spec user story 42; .scratch/v1/issues/14-settings.md; .scratch/v1/ui-design-brief.md › Further notes_
- None of the Review Session's Non-critical Findings blocks the merge. They are a duplicated 0.1 mm rounding helper, sheet sizes shown in exact inches rather than '4 × 8 ft', a `?? 0` fallback for missing Stock, stock lengths inside messages shown in inches rather than feet, bare-fraction and improper-fraction parsing, and switching units while a field has uncommitted text. Each one is accurate, documented or an edge case. None contradicts the Spec, an ADR or the glossary. The Spec only requires feet for lumber lengths, which the Shopping List shows correctly. _Basis: Review Session Non-critical Findings (Issue 09 Comments); Spec Default Stock Catalog display-unit rule_
- Glossary terms are used correctly: Target Dimensions, Cut List, Shopping List, Stock, Build Warning, Build Error, Build Plan, Bay. No term from any Avoid list is introduced. _Basis: GLOSSARY.md_
