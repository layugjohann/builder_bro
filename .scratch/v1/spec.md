Status: ready-for-agent

# Builder Bro v1

Terms in **bold capitals** (Design, Assembly, Part, Bay, Joint, Stock, Stock Catalog, Kerf, Hardware, Build Plan, Cut List, Shopping List, Tool List, Build Warning, Build Error, Project, Sample Project, Reference Image, Target Dimensions) are defined in `GLOSSARY.md`. Respect ADRs 0001–0004 in `docs/adr/`.

## Problem Statement

A beginner DIYer sees a piece of furniture online and wants to build something like it, at their own size, from lumber and plywood they can buy locally. Today they must work out every board's size by hand. That means accounting for material thickness, how Parts join, and how many boards and sheets to buy. Beginners routinely get this wrong, waste material, or give up. Asking a general-purpose AI produces confident but inconsistent numbers that don't add up when cut.

## Solution

A web app where the user uploads a Reference Image and enters Target Dimensions. An AI proposes a Design: the furniture's structure as a tree of Assemblies, with no sizes. The user checks and corrects the Design in a structured editor with a live 3D preview. A deterministic engine then produces a Build Plan with these parts:

- a Cut List of exact Part sizes
- an interactive 3D view
- a Shopping List of Stock and Hardware
- a Tool List
- any Build Warnings

The AI never produces a measurement (ADR-0001). The app runs at zero cost (ADR-0003): everything except a single AI proxy function runs in the browser. Public visitors explore Sample Projects and the editor, and can supply their own API key to use the AI.

v1 supports Rectilinear Furniture only (open shelving, bookcases, open cabinets, tables, desks, benches), joined with butt-and-screw or pocket-hole Joints, built from S4S lumber and sheet goods available in the Philippines.

## User Stories

### Starting a Project

1. As a DIYer, I want to upload a photo of furniture I like, so that I don't have to describe its structure myself.
2. As a DIYer on my phone, I want to take or pick the photo from my camera roll, so that I can start a Project where I saw the furniture.
3. As a DIYer, I want to enter the overall width, height and depth I want, so that the plan fits my space.
4. As a DIYer, I want Target Dimensions to mean the outermost extents including tops, overhangs and legs, so that the finished piece fits exactly where I measured.
5. As a DIYer, I want to enter Target Dimensions in inches, feet-and-inches, or mm, so that I can use whatever my tape measure shows.
6. As a DIYer, I want to start a Project with no photo and build the Design from scratch in the editor, so that I can plan something I've only imagined.
7. As a DIYer, I want to give each Project a name, so that I can tell my Projects apart.
8. As a DIYer, I want to duplicate a Project, so that I can compare variants such as a 90 cm and a 120 cm version.

### AI interpretation

9. As a DIYer, I want the AI to turn my photo into a Design of Assemblies, so that I get a starting structure in seconds.
10. As a DIYer, I want the AI to infer counts and proportions from the photo (number of shelves, uneven bays, overhangs), so that the Design resembles the furniture I saw.
11. As a DIYer, I want to be told clearly when the photo isn't Rectilinear Furniture (curved chairs, upholstery), so that I don't get a wrong plan.
12. As a DIYer, when the photo shows doors or drawers, I want them flagged as "not supported yet" and the open carcass behind them planned instead, so that I still get something buildable.
13. As a DIYer, when the AI can't interpret my photo, I want the option to start from an empty Design, so that I'm never stuck.
14. As a DIYer, I want to see that the AI is working while it runs, so that a 10–30 s wait doesn't feel broken.
15. As a DIYer, I want my photo to be shrunk before upload, so that it uploads quickly on mobile data.

### Editing the Design

16. As a DIYer, I want to see the Design as a tree of Assemblies, so that I understand how the piece is structured.
17. As a DIYer, I want to change an Assembly's parameters (such as shelf count or overhang), so that I can correct what the AI got wrong.
18. As a DIYer, I want to add and remove Assemblies (a Divider, a Back Panel, a Face Frame), so that I can reshape the Design.
19. As a DIYer, I want to set each Bay to evenly spaced, ratio-sized, or a fixed size, so that I can reserve an exact space (for example, a 33 cm record cubby).
20. As a DIYer, I want to choose the Joint type where Parts meet, so that the plan matches the tools I'm comfortable with.
21. As a DIYer, I want to choose the Stock (material) for each Assembly, so that I can use plywood for a carcass and 1x lumber for a face frame.
22. As a DIYer, I want the 3D preview to update immediately as I edit, so that I can see the effect of every change.
23. As a DIYer, I want to change Target Dimensions after editing and have the Design reflow, so that I don't have to rebuild it.
24. As a DIYer, I want to see Build Errors explained in plain language (for example, "fixed Bays total 95 cm but only 86 cm of interior height is available"), so that I know what to fix.

### The Build Plan

25. As a DIYer, I want a Cut List of every Part with exact final dimensions and the Stock it's cut from, so that I can cut with confidence.
26. As a DIYer, I want identical Parts grouped with a quantity, so that the Cut List is short.
27. As a DIYer, I want each Part to have a recognisable name (for example "Left Side", "Shelf 2"), so that I can match the Cut List to the 3D view.
28. As a DIYer, I want imperial dimensions rounded to the nearest 1/16", so that I can read them off a tape measure.
29. As a DIYer, I want to toggle all dimensions between imperial and mm, so that I can work in either.
30. As a DIYer, I want to rotate and zoom the 3D view, so that I understand how the piece goes together.
31. As a DIYer, I want an exploded view, so that I can see every Part separately.
32. As a DIYer, I want to tap a Part in the 3D view to see its name and dimensions, so that I can look things up quickly.
33. As a DIYer, I want a Shopping List of how many boards and sheets to buy, accounting for Kerf, so that I buy enough without big waste.
34. As a DIYer, I want the Shopping List to include Hardware (screws, pocket-hole screws, glue) with sizes and counts, so that I only make one trip to the hardware store.
35. As a DIYer, I want a Tool List derived from the plan's Joints and cuts, so that I know what I need before I start.
36. As a DIYer, I want to mark the tools I already own, so that the Tool List splits into "have" and "need".
37. As a DIYer, I want Build Warnings for things that will build badly (sagging shelves, tip-over risk, bays too small to use), so that I can fix them or accept them knowingly.
38. As a DIYer, I want a Build Error and no Build Plan when a Part is longer than any Stock I can buy, so that I don't plan something I can't build.

### Stock Catalog

39. As a DIYer in the Philippines, I want a default Stock Catalog of local S4S lumber and 4×8 ft sheet goods, so that plans use material I can buy.
40. As a DIYer, I want to edit actual dimensions, add Stock, and remove Stock in the catalog, so that the plan matches what my store really sells.
41. As a DIYer, I want to set my saw's Kerf, so that the Shopping List is accurate for my blade.
42. As a DIYer, I want my Stock Catalog, Kerf, owned tools and unit preference remembered, so that I set them only once.

### Saving and sharing

43. As a DIYer, I want my Projects saved automatically in the browser, so that I don't lose work.
44. As a DIYer, I want to list, open and delete my Projects, so that I can manage them.
45. As a DIYer, I want to export a Project as a file and import it again, so that I can back it up or move it to another device.
46. As a DIYer, I want Projects saved by an older version of the app to still open, so that app updates never lose my work.

### Visitors and the owner

47. As a portfolio visitor, I want to open Sample Projects and explore their Build Plans, so that I can see what the app does without an account.
48. As a portfolio visitor, I want to edit a copy of a Sample Project in the editor, so that I can try the engine myself.
49. As a portfolio visitor, I want to paste my own Gemini API key to use the AI step, so that I can try the full flow at my own cost.
50. As a portfolio visitor, I want my API key kept only in my browser, so that I can trust the app with it.
51. As the owner, I want to use the AI step with my own server-side key after entering a passcode, so that visitors can't use up my free quota.
52. As the owner, I want the app to cost nothing to run, so that it can stay online indefinitely as a portfolio piece.

### Extending (developer)

53. As a developer, I want to add a new Assembly by writing one self-contained definition and registering it, so that the Design schema, editor and AI prompt pick it up automatically (ADR-0004).
54. As a developer, I want to add a Build Warning, Tool or Hardware rule as one registered file, so that rules grow without touching the engine core.
55. As a developer, I want to swap the AI provider by writing one adapter, so that moving to Claude in v2 is a contained change.
56. As a developer, I want to add a cloud Project Store adapter later without UI changes, so that sync can arrive in v2.

### Build Progress

57. As a DIYer in the workshop, I want to tick off each Part when it's cut, so that I know what's left to cut.
58. As a DIYer at the store, I want to tick off each Shopping List item when it's in the cart, so that I don't forget anything.
59. As a DIYer, I want my ticks saved with the Project, so that they're still there when I come back.
60. As a DIYer, I want to be warned before an edit clears my ticks, with the option to duplicate the Project first, so that I don't lose my progress by accident.

## Implementation Decisions

### Architecture (ADR-0001, 0003, 0004)

- A single Next.js (TypeScript) app, deployed on Vercel Hobby. The UI only talks to three deep modules: **Engine**, **Interpreter** and **Project Store**.
- The Engine folder must not import React, Next.js or browser APIs. A lint rule enforces this.
- Schemas are defined with Zod. The Design schema is generated from the Assembly registry and used both to validate AI output and to drive the editor.
- 3D rendering uses react-three-fiber/three.js. The viewer only draws the boxes it receives in the Build Plan and does no geometry of its own.

### Engine

- Interface: `buildPlan(design, targetDimensions, stockCatalog, settings) → { ok: true, plan: BuildPlan } | { ok: false, errors: BuildError[] }`. It is pure, synchronous and deterministic. `settings` carries Kerf.
- All internal and output lengths are in **mm**, rounded to 0.1 mm. Unit conversion and 1/16" rounding happen only in display code.
- **Coordinate system:** the origin is the front-left-bottom corner of the Target Dimensions bounding box. x runs left→right (width), y front→back (depth), z bottom→top (height). Every Part is axis-aligned and placed as `{ min: {x,y,z}, size: {x,y,z} }`. No rotations are needed, because the furniture is rectilinear.
- **BuildPlan** contains:
  - `parts[]`: id, name, assemblyPath, stockId, the three dimensions (length, width, thickness), placement
  - `cutList` (Parts grouped by stock and dimensions, with quantity)
  - `shoppingList`: stock items with counts, plus hardware items with counts
  - `toolList`
  - `warnings[]`
- Each Assembly definition is registered and contains:
  - a params schema
  - a sizing function: (params, allotted box, stock catalog) → placed Parts + Joints + child boxes
  - editor hints
  - an Interpreter description
- v1 Assemblies: **Carcass**, **Shelf**, **Divider**, **Back Panel**, **Face Frame**, **Table Base**, **Top**.
- **Bays:** a Carcass's interior is split into Bays by its Shelf children (vertical stacking) and Divider children (horizontal). Each Bay has a sizing mode: `even` (the default), `ratio` (a weight) or `fixed` (mm). Fixed sizes are subtracted first, then the remaining space is split by ratio weights, where `even` counts as weight 1. If the fixed Bays plus Part thicknesses exceed the available space, the result is a Build Error and nothing is shrunk.
- **Joints:** `butt-screw` and `pocket-hole` only.
- **Packing:**
  - *Sheet goods:* guillotine strip packing. Parts are sorted by length (descending) and never rotated: the Part's length runs along the sheet's long side. Strips are ripped along the sheet's length, each as wide as its widest Part, and Parts are placed first-fit along strips, with Kerf between every cut.
  - *Lumber:* first-fit decreasing onto boards of the Stock's preferred length, with Kerf between cuts.
  - The Shopping List is the resulting count per Stock item. The packing result is kept internally so a future cutting-layout view can reuse it.
- **Build Errors:**
  - fixed Bays plus thicknesses exceed the space
  - a Part exceeds the largest dimensions of its Stock
  - a Part has a non-positive dimension
  - the Design references unknown Stock
- **Build Warning rules (v1):**
  - *Shelf sag:* a Shelf in 18 mm sheet stock spans more than 800 mm between supports.
  - *Tip-over:* overall height ≥ 4 × depth and height > 1000 mm. The fix is "anchor to wall".
  - *Bay too small:* any Bay dimension is under 100 mm.
- **Hardware rules (v1):**
  - *pocket-hole:* `max(2, ceil(jointLength / 150))` coarse pocket screws per Joint. The screw is 1-1/4" for Parts 16–20 mm thick, and 1" for Parts 12–15 mm thick.
  - *butt-screw:* `max(2, ceil(jointLength / 200))` screws per Joint. The screw is #6 × 3/4" (19 mm) when attaching panels ≤ 6 mm thick, and #8 × 1-1/2" (38 mm) otherwise.
  - *Wood glue:* 1 bottle if the plan has any pocket-hole Joint.
- **Tool rules (v1):**
  - *always:* tape measure, speed square, clamps, drill/driver
  - *any pocket-hole Joint:* pocket-hole jig
  - *any butt-screw Joint:* countersink bit
  - *any sheet-good Part:* circular saw and straightedge guide
  - *any dimensional-lumber Part:* miter saw
  - The Tool List is de-duplicated and marked have/need against the owned-tools setting.

### Default Stock Catalog (Philippines, S4S, editable)

| Stock | Actual size | Lengths |
|---|---|---|
| 1x2 / 1x3 / 1x4 / 1x6 / 1x8 / 1x12 | 19 × 38 / 64 / 89 / 140 / 184 / 286 mm | 8, 10, 12 ft (2438 / 3048 / 3658 mm); preferred 8 ft |
| 2x2 / 2x3 / 2x4 | 38 × 38 / 64 / 89 mm | same |
| Plywood 1/4" / 1/2" / 3/4" | 5.5 / 12 / 18 mm thick | 1220 × 2440 mm sheet |
| MDF 3/4" | 18 mm thick | 1220 × 2440 mm sheet |

Coco lumber is excluded. The default Kerf is 3 mm (≈1/8"). The default display unit is imperial (lumber in feet, Parts in inches to 1/16"), with a mm toggle.

### Interpreter

- Interface: `interpret(referenceImage, targetDimensions) → { kind: "design", design, ignoredFeatures[] } | { kind: "unsupported", reason }`.
- There are two adapters: **Gemini** (free tier, Flash-class model, JSON-schema output) and **Fake** (returns fixtures, used for tests and offline development).
- The prompt and output schema are generated from the Assembly registry. The prompt forbids measurements: the AI outputs structure, counts, Bay modes and ratios, Joint types and Stock choices only.
- Output is validated against the Design schema, and an invalid response is retried once. A second failure returns `unsupported` with the reason "couldn't interpret". Detected doors and drawers go into `ignoredFeatures`.
- The client shrinks the image to ≤1568 px on the long edge (JPEG) before upload.
- **AI proxy:** a single server route. It uses the server's Gemini key **only** when the request carries the correct owner passcode (an environment variable). Otherwise the request must carry a visitor's own key, which is stored only in that visitor's browser and never logged.

### Project Store

- Interface: `list / get / save / delete / export / import`.
- Adapters: **IndexedDB** (the app) and **in-memory** (tests). A cloud adapter is v2.
- Settings live alongside Projects: Stock Catalog, Kerf, owned tools, unit preference and the visitor API key.
- Each Project carries `schemaVersion` (starting at 1). A chain of migrations runs on `get` and `import`, and imports from a newer, unknown version are rejected with a clear message.
- Sample Projects ship with the app and are read-only. Opening one for editing duplicates it into the store.
- A Project carries its **Build Progress**: which Part ids and Shopping List items are ticked. It is cleared whenever the Build Plan changes (any Design, Target Dimensions, Stock Catalog or Kerf change that produces a different plan). Sample Projects have no Build Progress.

### Sample Projects

- At least the two worked examples below, each with either a CC0/public-domain Reference Image whose source and licence are recorded, or no image.

### Worked examples (the reference values the engine must match)

**Example A — bookcase.** Target Dimensions 900 W × 1800 H × 300 D mm.

Design:
- a Carcass in 3/4" plywood (18 mm), with sides running full height and the top and bottom fitted between the sides using pocket-hole Joints
- 3 Shelves (4 `even` Bays) with pocket-hole Joints to the sides
- a Back Panel in 1/4" plywood (5.5 mm) applied over the full back with butt-screw Joints

| Part | Qty | Length × Width × Thickness (mm) | Imperial |
|---|---|---|---|
| Side | 2 | 1800 × 294.5 × 18 | 70-7/8" × 11-5/8" |
| Top / Bottom | 2 | 864 × 294.5 × 18 | 34" × 11-5/8" |
| Shelf | 3 | 864 × 294.5 × 18 | 34" × 11-5/8" |
| Back Panel | 1 | 1800 × 900 × 5.5 | 70-7/8" × 35-7/16" |

Derivation:
- carcass depth = 300 − 5.5 = 294.5
- inner width = 900 − 2·18 = 864
- interior height = 1800 − 2·18 = 1764
- Bay height = (1764 − 3·18) / 4 = **427.5**

Placements (`min` → `size`):
- Left Side: (0, 0, 0) → (18, 294.5, 1800)
- Right Side: (882, 0, 0)
- Bottom: (18, 0, 0) → (864, 294.5, 18)
- Top: z = 1782
- Shelves: z = **445.5**, **891**, **1336.5**
- Back Panel: (0, 294.5, 0) → (900, 5.5, 1800)

Shopping List:
- **2 sheets** of 3/4" plywood. Strips 294.5 wide: 4 fit across 1220 mm. The 2 Sides take one strip each, and the five 864-long Parts need 3 more strips at 2 per strip, so 5 strips are needed and only 4 fit on one sheet.
- **1 sheet** of 1/4" plywood.
- **20** pocket screws, 1-1/4": 10 Joints with a 294.5 mm Joint length, 2 each.
- **43** #6 × 3/4" screws:
  - Back Panel to the 2 Sides: 9 each
  - to Top and Bottom: 5 each
  - to 3 Shelves: 5 each
- **1** wood glue.

Build Warnings:
- *Shelf sag* on all 3 Shelves (864 > 800)
- *Tip-over* (1800 ≥ 4 · 300)

Tool List: tape measure, speed square, clamps, drill/driver, pocket-hole jig, countersink bit, circular saw, straightedge guide.

**Example B — desk.** Target Dimensions 1200 W × 750 H × 600 D mm.

Design:
- a Top in 3/4" plywood with a 25 mm overhang on all sides
- a Table Base with four 2x2 legs (38 × 38) and 1x4 aprons (19 × 89), with the aprons flush to the outer faces of the legs and tight under the Top
- apron-to-leg and Top-to-apron Joints are all pocket-hole

| Part | Qty | Length × Width × Thickness (mm) |
|---|---|---|
| Top | 1 | 1200 × 600 × 18 |
| Leg | 4 | 732 × 38 × 38 |
| Front/Back Apron | 2 | 1074 × 89 × 19 |
| Side Apron | 2 | 474 × 89 × 19 |

Derivation:
- leg height = 750 − 18 = 732
- base footprint = 1150 × 550, from (25, 25)
- long apron = 1150 − 2·38 = 1074
- short apron = 550 − 2·38 = 474

Placements:
- Top: (0, 0, 732)
- Legs: x ∈ {25, 1137}, y ∈ {25, 537}, z = 0
- Front Apron: (63, 25, 643) → (1074, 19, 89)
- Back Apron: y = 556
- Side Aprons: x ∈ {25, 1156}, y = 63 → (19, 474, 89)

Shopping List:
- **1 sheet** of 3/4" plywood.
- **2 boards** of 2x2 × 8 ft (3 legs fit per board: 3·732 + 2·3 = 2202 ≤ 2438).
- **2 boards** of 1x4 × 8 ft (1074 + 3 + 1074 on one board, 474 + 3 + 474 on the other).
- **40** pocket screws, 1-1/4":
  - 8 apron-to-leg Joints with a Joint length of 89, 2 each = 16
  - Top-to-apron: 2·ceil(1074/150) + 2·ceil(474/150) = 16 + 8 = 24
- **1** wood glue.

Build Warnings: none.

Tool List: tape measure, speed square, clamps, drill/driver, pocket-hole jig, circular saw, straightedge guide, miter saw.

**Example C — Build Errors.**
- Example A with height 2600 mm → Build Error: Side (2600) exceeds 3/4" plywood sheet length (2440).
- Example A with one Bay set to `fixed` 1800 mm → Build Error: fixed Bays exceed the 1764 mm interior height. No Build Plan is produced in either case.

### UI

- The approved visual direction, tokens, typography and per-screen layouts are in `.scratch/v1/ui-design-brief.md` (ticket 01).

## Testing Decisions

- A good test exercises a module only through its interface and asserts on observable output (Parts, placements, the Shopping List, warnings and errors). Tests never reach into Assembly definitions, the packer or rule internals. Refactoring internals must not break tests.
- **Engine:** built test-first through `buildPlan` only.
  - Examples A, B and C are golden tests that assert the exact values in this spec. Expected values come from this spec's hand-worked numbers, **never** from running the engine and pasting its output.
  - Each new Assembly or rule adds behaviour tests through `buildPlan`.
  - Sample Projects are loaded through the same path, so the demo and the tests share fixtures.
- **Interpreter:**
  - Tested through `interpret` using the Fake adapter: valid Design, schema-invalid then retry, double failure → unsupported, ignored features.
  - A small set of recorded real Gemini responses is replayed through the Gemini adapter's parsing to check schema compatibility.
  - No tests call the live API.
- **Project Store:**
  - One shared contract suite runs against both the in-memory and IndexedDB adapters (the latter on an IndexedDB shim). It covers CRUD, export/import round-trips, migration from a v1 fixture, and rejection of an unknown future version.
- **Display formatting:** mm → imperial 1/16" rounding is tested as a pure function, using the imperial column of Example A.
- **UI:** no unit tests in v1. No end-to-end tests against the live AI.
- **Prior art:** none. The repo has no code yet, so these tests set the pattern.

## Out of Scope

- Doors, drawers and their hardware (hinges, slides). The AI flags them as unsupported (ADR-0002).
- Non-rectilinear furniture: curves, angled or splayed joints, turned legs, upholstery.
- Joints other than butt-and-screw and pocket-hole (dados, rabbets, dowels, mortise and tenon).
- Finishing: sanding, filling, stain, paint, edge banding. A Project may carry a free-text note.
- A cutting-layout view, 2D per-Part drawings, assembly steps and PDF export. These come next; the packing result and Part placements are designed so they can reuse them.
- Grain direction, and rotating Parts during sheet packing.
- Accounts, auth, cloud sync and payments. Chat-based Design editing. A native mobile app.
- Any paid service (ADR-0003).

## Further Notes

- **Ticket rule:** every ticket derived from this spec is `ready-for-agent` except two that are `ready-for-human`:
  1. **UI design brief**: the owner sets the visual direction and approves a brief or prototype. UI build tickets are blocked by it.
  2. **Accounts and keys**: Gemini API key, checking the real daily request limit in AI Studio, Vercel signup and project link, and setting the owner passcode.

  Only one agent ticket ("connect the Gemini adapter and record real responses") may be blocked by ticket 2. All other AI-dependent work uses the Fake Interpreter.
- The Gemini free tier may use inputs for training, so the app should tell users not to upload sensitive photos.
- When the owner approves this spec, they also confirm the worked-example numbers. If an implementing agent believes a worked example is wrong, it must stop and raise it in a `## Comments` entry rather than change the expected values.
- The v2 direction is Claude as the Interpreter adapter, doors and drawers as new Assemblies, a cutting-layout view and cloud sync. None of these should require changing the three module interfaces.
