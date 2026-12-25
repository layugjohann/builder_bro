# 18: Apply the UI design

**What to build:** Builder Bro looks and feels like the approved design. Restyle every screen to `.scratch/v1/ui-design-brief.md` (ticket 01), including phone layouts and light/dark themes, without changing behaviour.

**Blocked by:** 01, 09, 10, 13, 14, 15, 19

**Status:** ready-for-agent

Spec: `.scratch/v1/spec.md`

- [ ] Every screen in the brief matches it on phone and desktop
- [ ] Light and dark themes both work
- [ ] No behaviour changes: all existing tests still pass
- [ ] Any deviation from the brief is noted in `## Comments`

## Comments

**Implementer: deviations from the brief**

- **Units switch:** it now sits in the Project header (beside Edit | Plan) and in Settings, as the brief sketches. Home and New Project no longer show it, because the brief's header has only the wordmark and the Settings button. It still changes the whole app and is saved.
- **Cut List tickets** show L × W as the large measurement, with the actual thickness on the Stock line (`3/4" plywood · 11/16" thick · Pocket-hole`), so no dimension is lost now that the grouped Cut List table is gone. The ticket circle (`1/3`) shows each Part's group. The Joint part of the Stock line names the Joint types on that Part's Joints (e.g. "Pocket-hole"), not the prototype's prose ("Full height").
- **Hardware tickets** have no measurement line. The Hardware name already carries its size (`1-1/4" coarse pocket screw`), and the line under it says `Hardware · <count>`.
- **3D tag** reads `Shelf ×3 · 34" × 11-5/8" × 11/16"` (thickness kept), or the Part's own name when it has no identical Parts.
- **Build Warning titles** ("Shelf may sag", "Tip-over risk", "Bay too small") are mapped in the UI from the warning's rule. The body is the Engine's message, in the current units.
- **Error outlines:** Build Errors don't say which field caused them, so the outline goes by error code: `part-exceeds-stock` / `non-positive-dimension` outline the Target Dimensions, `bays-exceed-space` / `fixed-bays-underfill` outline every fixed Bay size field, and a Stock picker set to unknown Stock gets the outline.
- **Plan disabled:** the Plan button uses `aria-disabled` rather than `disabled`, so its tooltip ("Fix the Build Error first…") shows and it stays focusable. Plan is also unavailable for an empty Design, which has no Build Plan.
- **Project name, "Saved" status and Duplicate** aren't in the brief's sketches. On Edit the name is an editable title; on Plan it's a plain title. The status and a Duplicate text button sit under the size line. The Reference Image sits in a collapsible "Reference Image" on the Edit side.
- **Settings:** the existing "Export and import" (Settings file) section is kept between AI access and About. About shows the `package.json` version and links to the GitHub repo.
- **Home:** on first visit, the Import button sits next to "+ New Project", because "Your Projects" (where it normally sits) is hidden. A Project card's drawing is an SVG line drawing of its Build Plan's Parts. Without a Build Plan it shows the Reference Image or an empty box. Sample cards show their Reference Image.
- **New Project, Result:** the 3D view is drawn only when the Design builds with the current Stock Catalog. "+ Add Assembly" is now a menu button instead of a `<select>`.
- **Fonts:** IBM Plex Sans and Mono load through `next/font/google`, which downloads them at build time and serves them from the app, so it counts as self-hosted and the browser never contacts Google.
- **Not checked visually:** browsers can't launch in the sandbox. Phone/laptop layouts and the light and dark themes still need a human to look at them in a browser.
