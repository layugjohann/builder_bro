# 10: 3D viewer

**What to build:** Users can see what they're building. Render a Build Plan's Part placements as boxes with react-three-fiber. Support rotate and zoom (touch and mouse), an exploded-view toggle, and tapping or clicking a Part to see its name and dimensions. The viewer does no geometry of its own.

**Blocked by:** 03
**Stacked on:** issue/09-units-and-display

**Status:** awaiting-merge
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
