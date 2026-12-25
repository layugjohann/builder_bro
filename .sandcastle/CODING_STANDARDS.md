# Project Coding Standards

<!--
Rules specific to this codebase. The Review Session checks every change against them, on top of
the Preset layer (shipped with sandcastle-pro) and your Personal layer
(~/.config/sandcastle-pro/CODING_STANDARDS.md). When rules conflict, this file wins.

Breaking a rule in this file is a Non-critical Finding: it is logged on the Issue for you to decide.
Only rules under the "## Must" heading at the bottom are fixed automatically.

Sources: GLOSSARY.md, docs/adr/0001-0004, and .scratch/v1/spec.md (Implementation and Testing Decisions).
-->

## Naming

- Code, types, test titles and UI copy use the terms in `GLOSSARY.md` (Design, Assembly, Part, Bay, Joint, Stock, Stock Catalog, Build Plan, Cut List, Shopping List, Kerf, Build Error, Build Warning, Tool List, Build Progress), never the words it lists to avoid. "Component" is fine for a React UI component, never for an Assembly or a Part.
- Lengths in code are millimetres, and names don't carry a unit suffix for them. Any other unit is named with its unit, e.g. `inches`, `screwLengthInches`.
- An Assembly's registry key and its file share a name, e.g. `carcass` in `carcass.ts`.

## Structure

- The UI talks only to the three deep modules: Engine (`buildPlan`), Interpreter (`interpret`) and Project Store. UI code never reaches into their internals.
- Each Assembly is one self-contained registered definition in its own file: params schema, sizing function, Joints, editor hints and Interpreter description. Adding one changes only that file, its tests and the registry entry (ADR-0004).
- Each Build Warning, Hardware and Tool rule is one registered rule in its own file (ADR-0004).
- The Design schema, the Design editor and the Interpreter prompt are generated from the Assembly registry, never written by hand alongside it.
- Schemas are Zod schemas. AI output and imported Projects are validated with them before use.
- `buildPlan` is pure, synchronous and deterministic. It returns `{ ok: true, plan }` or `{ ok: false, errors }`, and never throws for a bad Design.
- All lengths inside the Engine and in the Build Plan are mm, rounded to 0.1 mm. Unit conversion and 1/16" rounding happen only in display code.
- Parts are placed as `{ min: {x,y,z}, size: {x,y,z} }` in the spec's coordinate system: origin at the front-left-bottom, x width, y depth, z height.
- The Gemini call sits behind the Interpreter's provider interface, so swapping providers changes only an adapter (ADR-0003).
- Projects and Designs carry a `schemaVersion`. A change to a stored shape adds a migration step.
- Follow `AGENTS.md` for Next.js 16: read the bundled docs in `node_modules/next/dist/docs/` before using a Next.js API.

## Testing

- Engine behaviour is tested only through `buildPlan`, asserting on observable output: Parts, placements, Cut List, Shopping List, Build Warnings and Build Errors. Tests never import an Assembly definition, the packer or a rule directly.
- Golden-test values (Examples A, B and C) come from the spec's hand-worked numbers, worked out in the test. Never paste values from running the engine.
- Interpreter tests use the Fake adapter, plus recorded Gemini responses replayed through the Gemini adapter's parsing.
- Project Store tests run one shared contract suite against both the in-memory and IndexedDB adapters.
- Display formatting (mm to imperial 1/16") is tested as a pure function.
- No unit tests for UI in v1.

## Must

- The Engine folder never imports React, Next.js or browser APIs (`window`, `document`, IndexedDB, `fetch`, etc.) (ADR-0004).
- Only the Engine computes geometry. The Interpreter's output is a Design and never a final measurement, and the 3D viewer only draws the Parts it is given (ADR-0001, ADR-0004).
- No API key reaches the browser. The Gemini key is read only by the server function that proxies the call, is never in a `NEXT_PUBLIC_` variable, and is never logged or committed (ADR-0003).
- No paid service, database, auth or server-side storage. Projects live in the browser (IndexedDB) with JSON export and import (ADR-0003).
- No test calls a live AI API.
