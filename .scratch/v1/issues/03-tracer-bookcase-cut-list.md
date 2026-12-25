# 03: Tracer: bookcase Cut List

**What to build:** The first complete path from a Design to a visible Cut List. The TypeScript Next.js app is already set up, with vitest and ESLint, and the Gate runs `npm run typecheck`, `npm run lint` and `npm run test`. Put the Engine in its own module, and add a lint rule that forbids the Engine from importing React, Next.js or browser APIs (ADR-0004). Build `buildPlan(design, targetDimensions, stockCatalog, settings)` with the Assembly registry and the first two Assemblies, **Carcass** and **Shelf**: even Bays and pocket-hole Joints only. Add the default Philippine Stock Catalog from the spec. A plain, unstyled page loads Example A (without its Back Panel) and shows the Cut List in mm. See `.scratch/v1/spec.md`.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

Spec: `.scratch/v1/spec.md`

- [ ] `buildPlan` is pure and returns either `{ ok: true, plan }` or `{ ok: false, errors }`, with all lengths in mm rounded to 0.1
- [ ] Assemblies are registered definitions (params schema, sizing function, editor hints, Interpreter description), and the Design schema is generated from the registry
- [ ] Golden test: for Example A without the Back Panel, the carcass depth is the full 300 mm because there's no back. Assert Side 1800×300×18 ×2, Top/Bottom 864×300×18 ×2, Shelf 864×300×18 ×3, Bay 427.5, shelf z = 445.5 / 891 / 1336.5. Expected values are derived by hand in the test, not pasted from engine output
- [ ] Every Part has a name, assemblyPath, stockId and placement `{min, size}` in the spec's coordinate system
- [ ] The Cut List groups identical Parts with a quantity
- [ ] The default Stock Catalog matches the spec table
- [ ] The lint rule fails if the Engine imports React, Next.js or a browser API
- [ ] The unstyled page renders Example A's Cut List
