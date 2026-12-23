# 01: UI design brief

**What to build:** The owner sets the visual direction for Builder Bro and approves it, as a short design brief or an approved throwaway prototype. It covers the main screens: home and Project list, the Sample Project gallery, the photo-to-Design flow, the Design editor with its 3D preview, the Build Plan (Cut List, Shopping List, Tool List, Build Warnings) and Settings. It also covers typography, colour (light and dark), and how the layout works at phone width, since DIYers will read plans in the workshop on a phone. Agents build all screens unstyled first; ticket 18 applies this brief.

**Blocked by:** None (can start immediately). Designing against the real unstyled screens from ticket 13 may help, but isn't required.

**Status:** done

Spec: `.scratch/v1/spec.md`

- [x] A design brief or approved prototype is committed under `.scratch/v1/` and linked here in `## Comments`
- [x] It covers every screen listed above, plus phone and desktop layout
- [x] It states the light/dark colour tokens and typography

## Comments

**2026-12-23 — approved.** Brief: `.scratch/v1/ui-design-brief.md`.

- **Question:** what should Builder Bro look like?
- **How it was answered:** a throwaway prototype of the Build Plan screen, using Example A data. It lives on branch `prototype/ui-direction` (`prototypes/ui-direction/index.html`) and was never merged to main.
- **What was compared:** A Blueprint, B Shop Ticket and C Workbench Dashboard.
- **Verdict:** **D · Blueprint blend**:
  - A's visuals: navy grid paper, line-drawn 3D and a yellow highlight.
  - B's tick-off tickets.
  - C's key numbers and laptop split.
- **Other decisions:**
  - Fonts: IBM Plex Sans and Mono.
  - Light mode = whiteprint, dark mode = blueprint, following the system setting.
  - "Blueprint" never appears in the app's text.
  - The four places are Home, New Project, Project (Edit | Plan) and Settings.
- **New in scope:** Build Progress (ticking off Parts and Shopping List items) is now part of v1. It is in the glossary, spec stories 57–60 and ticket 19.
