# 03: Tracer: bookcase Cut List

**What to build:** The first complete path from a Design to a visible Cut List. The TypeScript Next.js app is already set up, with vitest and ESLint, and the Gate runs `npm run typecheck`, `npm run lint` and `npm run test`. Put the Engine in its own module, and add a lint rule that forbids the Engine from importing React, Next.js or browser APIs (ADR-0004). Build `buildPlan(design, targetDimensions, stockCatalog, settings)` with the Assembly registry and the first two Assemblies, **Carcass** and **Shelf**: even Bays and pocket-hole Joints only. Add the default Philippine Stock Catalog from the spec. A plain, unstyled page loads Example A (without its Back Panel) and shows the Cut List in mm. See `.scratch/v1/spec.md`.

**Blocked by:** None (can start immediately)

**Status:** awaiting-merge
**Pull Request:** https://github.com/layugjohann/builder_bro/pull/1

Spec: `.scratch/v1/spec.md`

- [ ] `buildPlan` is pure and returns either `{ ok: true, plan }` or `{ ok: false, errors }`, with all lengths in mm rounded to 0.1
- [ ] Assemblies are registered definitions (params schema, sizing function, editor hints, Interpreter description), and the Design schema is generated from the registry
- [ ] Golden test: for Example A without the Back Panel, the carcass depth is the full 300 mm because there's no back. Assert Side 1800×300×18 ×2, Top/Bottom 864×300×18 ×2, Shelf 864×300×18 ×3, Bay 427.5, shelf z = 445.5 / 891 / 1336.5. Expected values are derived by hand in the test, not pasted from engine output
- [ ] Every Part has a name, assemblyPath, stockId and placement `{min, size}` in the spec's coordinate system
- [ ] The Cut List groups identical Parts with a quantity
- [ ] The default Stock Catalog matches the spec table
- [ ] The lint rule fails if the Engine imports React, Next.js or a browser API
- [ ] The unstyled page renders Example A's Cut List

## Comments

Usage: Implementer 38 input, 27,202 output, 55,095 cache creation, 959,167 cache read; Review Session 8 input, 4,089 output, 45,251 cache creation, 176,621 cache read.

**Review Session: Non-critical Findings**

- The golden test's 'Bay 427.5' check only asserts the hand-derived constant against itself. The Build Plan exposes no Bays, so the engine's Bay height is checked only indirectly, through the Shelf z placements (445.5 / 891 / 1336.5).
- RegisteredAssembly in src/engine/assemblies/definition.ts repeats the shape of AssemblyDefinition with the params type erased. It could be derived from AssemblyDefinition<z.ZodType> instead of written out twice.
- buildPlan's `settings` parameter is unused and silenced with an eslint-disable comment until packing arrives in ticket 04. SizingContext.stockCatalog is also passed in but no Assembly reads it.
- buildPlan re-throws any error that isn't a BuildFailure. That is fine for programming errors, but the 'never throws for a bad Design' guarantee then rests on schema validation catching everything before sizing.
- src/app/page.tsx uses each Build Error's message as its React key. Two identical messages would produce duplicate keys; using the index or code plus index would avoid it.

**Gate passed**: every command exited 0 (log: `.sandcastle/logs/gate-03-2026-12-25T10-41-24-779Z.log`).

Usage: Body writer 2 input, 1,575 output, 39,926 cache creation, 12,023 cache read.

**Pull Request opened**: https://github.com/layugjohann/builder_bro/pull/1
