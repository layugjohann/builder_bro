# Builder Bro v1: UI design brief

Status: approved by the owner on 2026-12-23 (ticket 01). Ticket 18 applies this brief.

**Reference prototype:** the `prototype/ui-direction` branch, `prototypes/ui-direction/index.html`, variant **D · Blueprint blend** (opens at `#d`). Open the file in a browser. It is throwaway code: copy its look, not its code. Variants A, B and C are the rejected starting points.

## Direction

**Blueprint blend.** The app looks like a technical drawing: navy paper with a faint grid, white line drawings and a yellow highlight.
- It takes **interaction** ideas from two other directions:
  - **Shop Ticket:** each Part is a ticket you tick off.
  - **Workbench Dashboard:** key numbers, and a split screen on a laptop.
- **Phone first for reading a plan** in the workshop. **Laptop first for editing.**

The word "blueprint" is only the name of this visual theme. App text always says **Plan** or **Build Plan**, never "blueprint" (see `GLOSSARY.md`).

## Theme

The app follows the system light/dark setting until the owner picks one with the light/dark toggle in the header (sun or moon icon, beside Settings). The pick is kept in this browser.

- **Dark = Blueprint.** Navy paper, white ink.
- **Light = Whiteprint.** Pale blue paper, navy ink.

### Colour tokens

| Token | Light (whiteprint) | Dark (blueprint) | Use |
|---|---|---|---|
| `--paper` | `#eaf1fb` | `#0f3d7a` | Page background, under the grid |
| `--panel` | `#ffffff` | `#0a2c5a` | Panels, sheets, sticky tab bars |
| `--ink` | `#0f3d7a` | `#dfeaff` | Text, lines, borders, 3D edges |
| `--ink-dim` | `#46628f` | `#9fc0ff` | Secondary text, hints, labels |
| `--grid` | `#0f3d7a17` | `#ffffff12` | 24 px grid lines on `--paper` |
| `--hot` | `#ffd23f` | `#ffd23f` | Selection highlight, active tab underline, progress fill, Build Warnings |
| `--on-hot` | `#111111` | `#111111` | Text on `--hot` |
| `--hot-text` | `#9a6b00` | `#ffd23f` | Warning-coloured text on `--paper` (contrast-safe in light mode) |
| `--done` | `#1d7a3c` | `#86e0a4` | Ticked tickets: check circle |
| `--error` | `#c8372d` | `#ff6b5a` | Build Errors: banner, field outline |
| `--on-error` | `#ffffff` | `#111111` | Text on `--error` |

Rules:
- **Colours keep their meaning.** Yellow means "look here" or "caution": a selection or a Build Warning. Coral-red means a Build Error and nothing else. Green means done.
- **Warnings vs errors:**
  - Warnings have hazard stripes (`#111` / `--hot`, -45°).
  - Errors are a solid fill with no stripes, so the two are never confused.
- **Focus ring:** 3 px `--hot` with a 2 px offset.

### Typography

Self-host both fonts. They are free (OFL).

- **IBM Plex Sans** (400, 600): all UI text and headings.
- **IBM Plex Mono** (400, 600): every measurement, count and quantity, plus the wordmark and the key numbers.
  - Always use `font-variant-numeric: tabular-nums` so fractions line up.

| Role | Font | Size / weight |
|---|---|---|
| Wordmark `BUILDER BRO` (`/ PLAN`, `/ EDIT` as the page) | Plex Mono | 14 / 600, letter-spacing .04em, `--ink-dim` |
| Page title (Project name) | Plex Sans | clamp(28px, 5vw, 44px) / 600 |
| Overall size line | Plex Mono | 14 / 400, `--ink-dim` |
| Ticket measurement | Plex Mono | clamp(20px, 4.6vw, 24px) / 600 (20 on laptop) |
| Key number | Plex Mono | 26 / 600 |
| Body / labels | Plex Sans | 16 / 400, labels 600 |
| Small / hints / stock line | Plex Sans 14, or Plex Mono 13 for Stock and Joint | |

### Logo

**Shelf Bro**: a flexing bookcase in a yellow hard hat and dark shades, with a deadpan face, drawn with thick outlines.

- **Header:** the whole figure, 34px high, beside the wordmark. It follows the theme, except that in dark mode the face stays pale and the shades dark.
- **Browser tab and phone home screen:** only his head, on pale blue `#eaf1fb`, the same in both themes. The whole figure can't be read that small.
- It isn't used anywhere else. The designs that weren't picked are on the `prototype/logo` branch.

### Shape and spacing

- 4 px spacing grid. Page gutter `max(16px, 3vw)`.
- Radii: 4 px for buttons and chips, 6 px for cards and tiles, 14 px for the top corners of the phone bottom sheet.
- **Line weight is the style.** Borders are 1.5 px.
  - **Dashed** border: something waiting or not done (an unticked ticket, a "need" chip, a key-number tile).
  - **Solid** border: selected, done, owned or important.
- No drop shadows. Depth comes from `--panel` on `--paper`.
- Hit targets at least 44 px.
- Respect `prefers-reduced-motion`: no grid sweep and no sheet animation.

## Components

- **Ticket:** a Part or a shopping item.
  - Layout: a 44 px circle on the left (`1/3` for "Shelf 1 of 3", or `×20` for a quantity). To its right: the name (Sans 600), the measurement (Mono 600) and the Stock · Joint line (Mono 13, `--ink-dim`).
  - States:
    - Unticked: dashed border.
    - Ticked: 60 % opacity, a line through the text, and a `--done` circle with ✓.
    - Highlighted (its group is selected in 3D): a 2 px `--hot` border plus a 6 px `--hot` bar on the left.
  - Tapping a ticket toggles it.
- **Key-number tile:** a large Mono number with a small label, in a dashed box. A Build Warning tile has a solid `--hot` border and `--hot-text` number.
- **Progress bar:** "Cut N of M" (Mono) and a 10 px outlined bar filled with `--hot`.
- **Tabs:**
  - Plain text, `--ink-dim`.
  - The active tab is `--ink` with a 3 px `--hot` underline.
  - The tab bar sticks to the top of its panel.
- **Chip:** "have / need" for tools.
  - Need: dashed border, "Need · Clamps".
  - Have: solid `--ink` fill, "✓ Clamps".
- **Hazard card:** a Build Warning. A 10 px stripe band on top, a 2 px `--hot` border, a bold title and a plain-language explanation that gives the numbers in the current units.
- **Error banner:** a Build Error. Solid `--error` fill with `--on-error` text, pinned above the 3D view. The field at fault gets a 2 px `--error` outline.
- **Buttons:**
  - Normal: 1.5 px `--ink` outline on `--panel`.
  - Pressed or on (Explode, units): `--ink` fill with `--panel` text.
  - Main action (e.g. New Project, Open in editor): `--hot` fill with `--on-hot` text. Use at most one per screen.
- **Segmented switch:** for in/mm and Edit | Plan. Looks like a pair of the buttons above.
- **Dashed card:** a Project or Sample, in lists.

## 3D view (three.js)

Copy the prototype's drawing style:
- **Faces:** see-through. Dark mode: white at 8–15 % opacity. Light mode: navy at 4–8 %.
- **Edges:** crisp, in `--ink`, about 1.5 px on screen (`EdgesGeometry` + lines).
- **Background:** transparent, so the paper grid shows through.

Behaviour:
- **Tap / click a Part:** highlights its whole group (identical Parts) in `--hot`, with faces about 80 % opaque. A `--hot` tag at the top shows "Shelf ×3 · 34″ × 11-5/8″". Tap again or tap empty space to clear it.
- **Cut parts** (Build Progress): drawn solid in `--ink-dim` at about 60 % opacity.
- **Laptop hover:** hovering a ticket highlights its group in 3D.
- **Controls:**
  - Explode and Reset sit at the bottom-left of the view.
  - Drag rotates.
  - Pinch or scroll zooms.
- **Default camera:** looking down at three-quarters from the front-right, the whole piece in view.

## Navigation

There are four places, with no tab bar:

1. **Home** `/`
2. **New Project** `/new`
3. **Project** `/p/:id`, with a segmented **Edit | Plan** switch in its header
4. **Settings** `/settings`

- **Header:** the logo and wordmark (one link to Home) on the left, and a Settings icon button on the right.
- **Build Warning count:** a small `--hot` badge beside the Edit | Plan switch, or on its top-right corner on a phone, so the header controls stay on one row.
- **Which side a Project opens on:** Plan if it has a Build Plan, otherwise Edit.
- **Errors:** Plan is disabled (greyed out, with a tooltip saying why) while the Design has a Build Error.

## Screens

Every phone sketch is about 390 px wide. "Laptop" means 900 px and wider.

### Home

Phone: one column. Laptop: the same order, with cards in a grid (`auto-fill, minmax(260px, 1fr)`).

```
BUILDER BRO                              [⚙]
[ + New Project ▾ ]   (--hot; menu: From a photo / From scratch)

Your Projects                       Import ↥
┌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌┐
╎ [line   ]  Bookcase              [⋯]   ╎   ⋯ = Rename, Duplicate,
╎ [drawing]  35-7/16″ × 70-7/8″ × 11-…  ╎       Export, Delete
╎            Cut 3 of 8  ▰▰▰▱▱▱▱▱       ╎
└╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌╌┘

Sample Projects
[photo] Bookcase · 900 × 1800 × 300     [photo] Desk · …
```

- **First visit (no Projects):** Sample Projects move to the top, under the intro line "See a plan in 10 seconds". "Your Projects" is hidden.
- **Card drawing:** a small line drawing of the Project, in the same style as the 3D view.

### New Project (photo flow)

One page with a step indicator `1 Photo · 2 Size · 3 Reading · 4 Result`.

1. **Photo:**
   - Buttons: **Take a photo** (camera) and **Choose from library**.
   - Link: "Start from scratch instead".
   - Note under the buttons: "Don't upload sensitive photos; the free AI may use them for training."
   - The photo is shrunk before upload.
2. **Size (Target Dimensions):**
   - Three large Mono fields, W, H and D. Each accepts `35 1/2"`, `2' 11"` or `900 mm`.
   - Beside them, a box outline of the furniture. The dimension being edited lights up in `--hot`.
   - Note: "Measure to the outermost edges: tops, overhangs and legs."
3. **Reading (the Interpreter is running):**
   - The photo is shown with a `--grid` sweep moving across it.
   - The status line changes every few seconds ("Finding panels…", "Counting shelves…").
   - With reduced motion, the grid is static and the text still changes.
4. **Result:**
   - The 3D view of the Design.
   - Any flags appear as hazard cards, e.g. "Doors aren't supported yet, so we planned the open carcass".
   - Main action: **Open in editor**.

Other outcomes:
- **Not Rectilinear Furniture:** a plain explanation, plus **Start from an empty Design** (main action) and **Browse Samples**.
- **No AI access** (no key and no passcode): steps 1–2 still work. Step 3 is replaced by a card: "Add a Gemini key in Settings to read photos", with buttons **Go to Settings**, **Start from scratch** and **Browse Samples**.

### Project · Plan (the prototyped screen)

**Phone:**
```
BUILDER BRO / PLAN        [Edit|Plan] [in]
Bookcase
35-7/16″ W × 70-7/8″ H × 11-13/16″ D
┌╌╌╌╌┐┌╌╌╌╌┐┌╌╌╌╌┐   key numbers: parts cut,
╎0/8 ╎╎ 3  ╎╎ 63 ╎   sheets, screws, tools to
└╌╌╌╌┘└╌╌╌╌┘└╌╌╌╌┘   get, warnings (wraps)
Cut 0 of 8  ▱▱▱▱▱▱▱▱▱▱
        [ 3D, ~44vh ]
[Explode] [Reset]
━━ Cut list │ Buy │ Tools │ Warnings (2) ━━  (sticky)
Tap a ticket when the part is cut.
( 1/2 ) Left side   70-7/8″ × 11-5/8″
        ¾″ plywood · Full height
…
```

**Laptop:** the header, key numbers and progress run full width. Below them:
- **Left:** the 3D view, sticky, height `100vh − 250px`.
- **Right:** a `--panel` column with the tabs, holding tickets in two columns.

**Tabs:**
- **Cut list:** one ticket per Part, not grouped. Ticking adds to Build Progress.
- **Buy:** one ticket per Shopping List item, Stock then Hardware. Ticking also adds to Build Progress.
- **Tools:** have/need chips. They edit the "Tools I own" setting.
- **Warnings:** hazard cards.

**Further notes:**
- The units switch changes the whole app and is saved as the unit preference.
- Sample Projects show the Plan read-only, with no tick-off. A `--hot` button, **Make my own copy**, duplicates the Sample into Your Projects.

### Project · Edit (the Design editor)

**Laptop:** the same split as Plan.
- **Left:** the 3D view, which updates live as you edit.
- **Right:**
  1. **Target Dimensions:** three Mono fields at the top.
  2. **The Assembly tree:** one card per Assembly that expands, nested the way the Design is.
     - The card header shows the Assembly name and a summary ("Carcass · 3 shelves").
     - Expanded, it shows:
       - its parameter fields;
       - its **Bays**, each with a segmented Even / Ratio / Fixed control and a value field;
       - **Joint** and **Stock** pickers;
       - a "Remove" text button.
  3. **+ Add Assembly** at the bottom: a menu of the Assemblies the registry allows here.

**Phone:** the 3D view takes the top ~35vh and stays pinned. The tree scrolls below it, with cards that expand.

**Both:**
- Tapping a Part in 3D expands and scrolls to the Assembly it belongs to, and highlights it.
- **Build Errors:** an error banner pinned above the 3D view, in plain language with the numbers, e.g. "Fixed Bays total 95 cm but only 86 cm of interior height is available". The fields at fault get the error outline.
- **Build Warnings:** shown as a small `--hot` count next to the Edit|Plan switch, never as a banner.

**Clearing Build Progress:** the first edit to a Project that has any ticks opens a confirm dialog:

> This changes your plan and clears 3 cut ticks.
> [Duplicate first] [Continue]

- **Duplicate first:** copies the Project and applies the edit to the copy.
- **Continue:** applies the edit to this Project, and the ticks are cleared.
- After that, edits in this session go through without asking.

### Settings

One page with these sections in order. Laptop: max-width 760 px, centred.

1. **Units:** in / mm (segmented).
2. **Kerf:** one Mono field (default 3 mm / 1/8″).
3. **Tools I own:** have/need chips.
4. **Stock Catalog:** an editable table.
   - Columns: Name, Kind (board / sheet), actual thickness × width, lengths.
   - Each row can be deleted. A "+ Add Stock" row sits at the end.
   - A text button: **Reset to Philippine defaults**.
5. **AI access:**
   - A password field to paste a Gemini API key.
   - Note: "Stored only in this browser. Each photo request sends it through the app's server to Google, which uses it for that request only and never stores or logs it."
   - A link: "How to get a free key".
   - A separate **Owner passcode** field.
   - Shows the current state: "Using your key", "Using owner access" or "No AI access".
6. **About:** the app version and a link to the GitHub repo.

## Accessibility and the workshop

- Contrast: text on `--paper` and `--panel` must reach WCAG AA in both themes. In light mode, use `--hot-text` and never raw yellow text.
- Tickets, tiles and the 3D view need text labels; colour is never the only signal (✓, line-through, "Need ·").
- A phone at arm's length: measurements are never smaller than 20 px.
- The app must be usable one-handed. Main actions sit low on the screen or in the header, and nothing important hides behind hover.
