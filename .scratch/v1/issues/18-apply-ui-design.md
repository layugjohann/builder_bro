# 18: Apply the UI design

**What to build:** Builder Bro looks and feels like the approved design. Restyle every screen to `.scratch/v1/ui-design-brief.md` (ticket 01), including phone layouts and light/dark themes, without changing behaviour.

**Blocked by:** 01, 09, 10, 13, 14, 15, 19
**Stacked on:** issue/19-build-progress

**Status:** done
**Pull Request:** https://github.com/layugjohann/builder_bro/pull/17

Spec: `.scratch/v1/spec.md`

- [ ] Every screen in the brief matches it on phone and desktop
- [x] Light and dark themes both work
- [x] No behaviour changes: all existing tests still pass
- [x] Any deviation from the brief is noted in `## Comments`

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

Usage: Implementer 78 input, 64,208 output, 151,290 cache creation, 4,362,968 cache read; Review Session 24 input, 13,991 output, 104,606 cache creation, 1,170,616 cache read.

**Review Session: Non-critical Findings**

- The 3D tag (.stage-tag) shows measurements at 14 px, but the brief says measurements are never under 20 px. The brief also sets the size line at 14 px, so it is not fully consistent.
- The error-outline selectors (.field input[aria-invalid], .field--error input) are more specific than :focus-visible, so fields with the error outline lose the --hot focus ring.
- On the Edit side the Project name is an <input class=title-input> with no <h1> heading.
- A Sample Project's Reference Image (with its source and licence) only shows under Edit > 'Reference Image'; the Plan side, where Samples open, doesn't show it.
- Inconsistent JSX indentation in design-editor.tsx (Provider wrapper), project-screen.tsx (SampleProjectScreen props) and settings-screen.tsx (AI key input, Reset button, table wrapper); Prettier also flags these files, but the Gate doesn't run Prettier.
- The brief's phone bottom sheet (14 px top radius) isn't built (the phone panel is a plain panel with a top border), and the deviation isn't listed in the Issue's ## Comments.
- The Cut List is now one ticket per Part (as the brief asks) rather than the spec's grouped rows with a quantity (user story 26); the 1/3 circle keeps the grouping visible, so this is not treated as a contradiction.

**Gate passed**: every command exited 0 (log: `.sandcastle/logs/gate-18-2026-12-25T23-47-12-419Z.log`).

Usage: Body writer 2 input, 1,295 output, 80,057 cache creation, 12,023 cache read.

**Pull Request opened**: https://github.com/layugjohann/builder_bro/pull/17

Stacked on Base Issue 19: this Pull Request targets `issue/19-build-progress`, the branch of https://github.com/layugjohann/builder_bro/pull/16. Merge that Pull Request first.

**Merge Verdict: escalate** for Pull Request #17 at head commit `835fbfcd8eaff17db5a42f3361b66a2aaf9bf08a`

- Nobody has checked the Issue's two main acceptance criteria. The Implementer says browsers can't launch in the sandbox, so phone and laptop layouts and both themes 'still need a human to look at them in a browser'. The whole point of this ticket is that every screen looks like the approved brief, and that has only been judged from code. The CSS tokens match the brief's colour table exactly, but whether the screens match can't be confirmed without rendering them. _Basis: Issue 18 acceptance criteria 'Every screen in the brief matches it on phone and desktop' and 'Light and dark themes both work'; Spec § UI (defers to .scratch/v1/ui-design-brief.md); Implementer comment 'Not checked visually'_
- Some departures from the brief were left out of the Implementer's deviation list and only appear because the Review Session found them. The phone bottom sheet with 14 px top corners isn't built. The 3D tag shows measurements at 14 px, below the brief's 'never smaller than 20 px' rule for reading at arm's length. Neither blocks on its own, but a human should accept them in the same browser check. _Basis: Brief § Shape and spacing (bottom-sheet radius) and § Accessibility and the workshop (20 px minimum); Issue 18 criterion 'Any deviation from the brief is noted in ## Comments'; Review Session Findings 1 and 6_
- Apart from that the change conforms and nothing else would block it. The Cut List is now one ticket per Part instead of user story 26's grouped rows. That follows the brief the owner approved ('Cut list: one ticket per Part, not grouped'), and the engine's grouped cutList still drives the 1/3 circles and the 'Shelf ×3' tag. The UI does no geometry of its own: the card drawings only project the placed boxes the engine returns, so ADR-0001 and ADR-0004 hold. Fonts are served by the app through next/font, so the browser never contacts Google (ADR-0003). Glossary terms are used correctly in the app's text, and the other Findings are minor: indentation, the focus ring on error fields, the missing h1 on Edit, and the Sample Reference Image appearing only on Edit. _Basis: Spec user story 26 vs brief § Project · Plan 'Tabs'; ADR-0001; ADR-0003; ADR-0004 Consequences; GLOSSARY.md; Review Session Findings 2–5 and 7_
- A small note on ADR-0004 that doesn't block. Build Warning titles are a lookup table in build-plan-view.tsx, keyed by the warning's rule. Adding a Build Warning rule now means editing that UI file as well as the rule file and the existing BuildWarningRule list in engine/types.ts. The compiler flags a missing title, but it moves away from one file per rule. A title field on the rule definition would keep it in one place. _Basis: ADR-0004; Spec user story 54_

**2026-12-26: Owner check (with Claude).** Every screen was screenshotted in headless Chrome on the live site and on branch `polish/v1-followups`, on phone (390 px) and laptop (1440 px), in light and dark. Both themes render as the brief describes. Fixed on that branch:
- The 3D tag is now 20 px, per the brief's 20 px minimum for measurements.
- The phone panel under the 3D view has the brief's 14 px top corners. The swipe-up sheet the Review Session asked for comes from prototype variant A, which was rejected. The approved variant D phone layout is one scrolling page with a sticky tab bar, which is what's built.
- On a phone, the Plan header's controls drop under the wordmark instead of squashing it onto three lines.
- An overall size line wraps only between W, H and D, never inside a measurement such as 11-13/16″.
- On a phone, the Settings Stock Catalog shows each Stock as a stacked card, instead of a table you have to scroll sideways.

No other deviation was found. The "Every screen matches the brief" box is left for the owner's sign-off after looking at the screenshots.
