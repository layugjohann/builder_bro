# 13: Design editor

**What to build:** Users can correct or build a Design by hand. Show an Assembly tree and parameter forms generated from the registry. Users can add and remove Assemblies, set Bay modes, pick Joints and Stock per Assembly, and edit Target Dimensions. The Build Plan and 3D preview update live, and Build Errors and Warnings show in plain language. Includes "start from an empty Design" for Projects with no photo.

**Blocked by:** 06, 10, 11
**Stacked on:** issue/12-sample-project-photos

**Status:** awaiting-merge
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
