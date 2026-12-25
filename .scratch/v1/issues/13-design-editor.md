# 13: Design editor

**What to build:** Users can correct or build a Design by hand. Show an Assembly tree and parameter forms generated from the registry. Users can add and remove Assemblies, set Bay modes, pick Joints and Stock per Assembly, and edit Target Dimensions. The Build Plan and 3D preview update live, and Build Errors and Warnings show in plain language. Includes "start from an empty Design" for Projects with no photo.

**Blocked by:** 06, 10, 11
**Stacked on:** issue/12-sample-project-photos

**Status:** done
**Pull Request:** https://github.com/layugjohann/builder_bro/pull/11

Spec: `.scratch/v1/spec.md`

- [ ] Forms are generated from the Assembly registry; adding a new Assembly needs no editor code
- [ ] Every edit rebuilds the plan, and the 3D preview, Cut List and Shopping List update immediately
- [ ] Changing Target Dimensions reflows the Design without losing edits
- [ ] A new empty Project can be built into Example A purely through the editor
- [ ] Edits are saved to the Project Store

## Comments

Usage: Implementer 44 input, 34,313 output, 103,402 cache creation, 1,774,816 cache read; Review Session 22 input, 7,002 output, 63,596 cache creation, 700,461 cache read.

**Review Session: Non-critical Findings**

- NodeCard is keyed by `${index}:${assembly}`, so expanded state and the ParamForm error belong to the position, not the Assembly; moving or removing a sibling can move open state or an error to a different card.
- Carcass and Divider bay-count editor hints hardcode the 'shelf'/'divider' Assembly names and duplicate the column/Bay counting logic in the carcass sizing function instead of sharing it or using splitter metadata.
- src/engine/build-plan.ts keeps the old doc comment for assemblyPaths ('Each node's Assembly path...'), which is now stale and sits right above groupCutList's own doc comment.
- findAssembly and createDesignSchema are newly exported from the Engine index but nothing outside the Engine uses them (dead exports).
- trimBayModes drops trailing Bay mode entries after a Shelf is removed, not the entry for the Bay next to the removed Shelf, so a ratio or fixed setting on the top Bay can be lost.
- setParam's refusal message shows Zod's raw issue text (e.g. 'Too small: expected number to be >0') after the param label, which is not really plain language.

**Gate passed**: every command exited 0 (log: `.sandcastle/logs/gate-13-2026-12-25T17-10-11-218Z.log`).

Usage: Body writer 2 input, 1,625 output, 45,840 cache creation, 12,023 cache read.

**Pull Request opened**: https://github.com/layugjohann/builder_bro/pull/11

Stacked on Base Issue 12: this Pull Request targets `issue/12-sample-project-photos`, the branch of https://github.com/layugjohann/builder_bro/pull/10. Merge that Pull Request first.

**Merge Verdict: merge** for Pull Request #11 at head commit `7cb58937da538c23d35eef1d1aadc67e12994539`

- The editor builds its forms, 'Add Assembly' choices and defaults generically from each registered Assembly's params schema and editor hints. Each Assembly's editor-specific knowledge (defaultStockId, itemLabel, the Bay count function, pluralLabel) lives in that Assembly's own definition, and a test registers a new 'plinth' Assembly and gets its form with no editor code. _Basis: ADR-0004; Issue 13 criterion 'Forms are generated from the Assembly registry; adding a new Assembly needs no editor code'; Spec user story 53_
- Each criterion has a matching change. Design edits feed into a memoised buildPlan, so the 3D preview, Cut List and Shopping List rebuild on every edit. Changing Target Dimensions leaves the Design untouched, so it reflows. A test builds Example A from an empty Design using only editor operations and checks the Spec's Cut List, Shelf heights, sheet counts and hardware counts. Edits go to the autosaved Project, and edits to a Sample Project go to a new copy. _Basis: Issue 13 acceptance criteria; Spec user stories 16-23, 43, 48; Spec Worked example A; Spec Project Store ('Opening one for editing duplicates it into the store')_
- Bays can be set to even, ratio or fixed. Joints and Stock can be chosen per Assembly, and a child's Stock can go back to its parent's. A fixed Bay that is too big gives the bays-exceed-space Build Error, as in Example C. 'New Project from scratch' starts a Project with an empty Design. _Basis: Spec user stories 6, 18-21, 24; Spec Engine 'Bays' and 'Build Errors'; Spec Worked example C_
- The Engine gains no geometry outside buildPlan and no React, Next.js or browser imports: only editor hints, a shared assemblyPaths helper and some exports. All lengths stay in mm. The overhang and fixed-Bay fields are entered and shown in the display unit, and parseLength's allowZero option accepts a flush 0 overhang. _Basis: ADR-0001; ADR-0004 Consequences (Engine folder lint rule); Spec Architecture and Engine ('All internal and output lengths are in mm')_
- User-facing text uses glossary terms correctly: Design, Assembly, Bay, Stock, Build Error, Build Warning, Build Plan, Project. None of the 'Avoid' terms appear. The editor is unstyled and does no Build Progress handling, which is in scope because Issue 18 restyles every screen and Issue 19 adds Build Progress, both blocked by this Issue. _Basis: GLOSSARY.md (Design, Assembly, Bay, Stock, Build Error, Build Warning, Project); Issues 18 and 19_
- trimBayModes keeps the first N Bay entries after a Shelf is removed. A ratio or fixed setting on the top Bay can then be lost, though the Design stays valid and still builds. The Spec doesn't say which Bay's setting should survive a merge, and the reflow criterion covers Target Dimension changes, which keep all edits. Worth a follow-up, not a block. _Basis: Finding: trimBayModes drops trailing Bay mode entries; Issue 13 criterion 'Changing Target Dimensions reflows the Design without losing edits'_
- setParam's refusal message passes Zod's raw text through (e.g. 'Bays: Too small: expected number to be >0'). This is a form-input check, not a Build Error. Build Errors and Warnings still show in the engine's plain-language messages with lengths converted to the display unit. A polish item, not a departure from the Spec. _Basis: Finding: setParam's refusal message shows Zod's raw issue text; Spec user story 24; GLOSSARY.md Build Error_
- The other Findings are about maintainability or minor UI state and don't affect conformance. They are: NodeCard keyed by position, so open/error state can move to another card; the Carcass and Divider Bay-count hints duplicating the sizing function's logic, which is acceptable because it stays inside each Assembly's own definition; a stale doc comment; and two unused exports from the Engine index. _Basis: Findings: NodeCard keying; Carcass/Divider bay-count hints; stale assemblyPaths doc comment; findAssembly/createDesignSchema dead exports; ADR-0004 (self-contained definitions)_
