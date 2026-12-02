# Assemblies and rules are self-contained, registered definitions

The main way Builder Bro grows is new Assemblies (doors, drawers, angled legs) and new rules (Build Warnings, Tool List, Hardware). Each Assembly is one self-contained definition — parameter schema, sizing function (params + allotted space → placed Parts and child spaces), Joints, editor hints, and its description for the Interpreter's prompt — added to a single registry. The Design schema, the Design editor, and the AI prompt are all generated from that registry, so adding an Assembly is one new file plus its tests and nothing else changes. Rules follow the same one-file-per-rule, registered pattern.

## Consequences

- The Engine (`buildPlan`) is the only place geometry is computed; every Part in a Build Plan carries its position and orientation, so the 3D view and future outputs (2D drawings, cutting layouts, PDF) only read it.
- Projects and Designs carry a `schemaVersion` with a migration chain, because v1 Projects persist in browsers and exported files after new Assemblies ship.
- v1 is a single Next.js app; the Engine lives in its own folder with a lint rule forbidding React, Next.js and browser imports, so extracting it to a package later is a folder move.
