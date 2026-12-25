# 10: 3D viewer

**What to build:** Users can see what they're building. Render a Build Plan's Part placements as boxes with react-three-fiber. Support rotate and zoom (touch and mouse), an exploded-view toggle, and tapping or clicking a Part to see its name and dimensions. The viewer does no geometry of its own.

**Blocked by:** 03
**Stacked on:** issue/09-units-and-display

**Status:** done
**Pull Request:** https://github.com/layugjohann/builder_bro/pull/8

Spec: `.scratch/v1/spec.md`

- [ ] Examples A and B render correctly from their Build Plans
- [ ] The exploded view separates Parts along directions derived from their placement, with no Assembly-specific code in the viewer
- [ ] Selecting a Part shows its name and dimensions, and highlights the matching Cut List row
- [ ] Works on a phone-sized touch screen

## Comments

Usage: Implementer 26 input, 14,688 output, 57,160 cache creation, 674,573 cache read; Review Session 14 input, 8,575 output, 51,175 cache creation, 354,199 cache read.

**Review Session: Non-critical Findings**

- The tag at the top of the view reads 'Shelf 1 · 34" × 11-5/8" × 3/4" · Shelf ×3', but the UI design brief shows 'Shelf ×3 · 34″ × 11-5/8″'. It does show the name and dimensions the Issue asks for, so it is only a wording and order difference from the brief (src/components/example-plan.tsx).
- CameraControls works out the camera distance from the vertical field of view only. On a view narrower than it is tall, the piece could be cut off at the sides. At the current 44vh/minHeight 280 sizing this hardly happens, but taking the aspect ratio into account would make 'the whole piece in view' always hold.
- The edges are drawn with lineBasicMaterial, which WebGL always draws 1 px wide. The brief asks for about 1.5 px edges.
- The highlighted Cut List row is marked with `aria-selected` on a plain <tr>. That attribute isn't valid there without a grid/row role, so screen readers may ignore it. Also, the colours are hard-coded (#ffd23f/#111111) rather than the brief's --hot/--on-hot tokens, which aren't defined in globals.css yet.
- The CameraControls fit effect lists `domElement` as a dependency even though it never uses it.

**Gate passed**: every command exited 0 (log: `.sandcastle/logs/gate-10-2026-12-25T16-27-56-750Z.log`).

Usage: Body writer 2 input, 1,171 output, 37,021 cache creation, 12,023 cache read.

**Pull Request opened**: https://github.com/layugjohann/builder_bro/pull/8

Stacked on Base Issue 09: this Pull Request targets `issue/09-units-and-display`, the branch of https://github.com/layugjohann/builder_bro/pull/7. Merge that Pull Request first.

**Merge Verdict: merge** for Pull Request #8 at head commit `2798ffc08856058e648e083fc03c4c1e9b0952ac`

- The viewer only draws the boxes in the Build Plan. `PlanViewer` reads each Part's `placement.min` and `placement.size` and draws a box of exactly that size. The only maths it does is for display: the overall bounds and centre (to aim the camera) and the exploded-view offsets. It never computes or changes a Part's size. _Basis: Spec, Implementation Decisions › Architecture ('The viewer only draws the boxes it receives in the Build Plan and does no geometry of its own'); ADR-0004 Consequences (the 3D view only reads the engine's placements); ADR-0001_
- The exploded view needs no Assembly-specific code. `explodeOffsets` moves each Part away from the centre of the whole piece, along the line through the centre of the Part's own placement. It never looks at names, Assembly paths or Assembly types. Tests check this through `buildPlan` on Examples A and B. _Basis: Issue 10 acceptance criterion 'separates Parts along directions derived from their placement, with no Assembly-specific code in the viewer'; user story 31_
- The user stories are covered. Drag rotates and pinch or scroll zooms (OrbitControls, with `touchAction: none` and 44 px buttons for phones). Explode and Reset sit at the bottom-left. Tapping a Part shows its name and dimensions in the current unit, and highlights its whole Cut List row and every identical Part. Tapping again, or tapping empty space, clears the selection. _Basis: User stories 30, 31, 32, 27; Issue 10 acceptance criteria (selection highlights the matching Cut List row; works on a phone-sized touch screen); UI design brief › 3D view behaviour_
- The new dependencies cost nothing to run. three and @react-three/fiber are MIT-licensed and run only in the browser. The viewer is loaded with `ssr: false`, so it adds no server code and no paid service. _Basis: ADR-0003 (zero-cost, client-side app); Spec › Architecture (react-three-fiber/three.js)_
- Glossary terms are used correctly: Part, Build Plan, Cut List and Bay. 'Piece' only ever means the whole piece of furniture, never a single Part, which matches how GLOSSARY.md itself describes the product. _Basis: GLOSSARY.md (Part, Build Plan, Cut List, Bay)_
- None of the five Non-critical Findings blocks the merge. (1) The tag's wording and order differ from the brief, but it still shows the name and dimensions the Issue asks for. (2) The camera fit ignores the view's aspect ratio, which hardly ever matters at the current size. (3) Edges are 1 px instead of about 1.5 px, because WebGL can't draw wider lines. (4) The colours are hard-coded because the `--hot`/`--on-hot` tokens don't exist yet, and `aria-selected` is used on a plain `<tr>`. (5) An effect lists an unused dependency. These are small cosmetic, accessibility or code-tidiness issues. None goes against the Spec, an ADR or the glossary, and they can be fixed when the UI is built. _Basis: Review Session Non-critical Findings in Issue 10's Comments; UI design brief › 3D view_
