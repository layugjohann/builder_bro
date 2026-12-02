# 10: 3D viewer

**What to build:** Users can see what they're building. Render a Build Plan's Part placements as boxes with react-three-fiber. Support rotate and zoom (touch and mouse), an exploded-view toggle, and tapping or clicking a Part to see its name and dimensions. The viewer does no geometry of its own.

**Blocked by:** 03

**Status:** ready-for-agent

Spec: `.scratch/v1/spec.md`

- [ ] Examples A and B render correctly from their Build Plans
- [ ] The exploded view separates Parts along directions derived from their placement, with no Assembly-specific code in the viewer
- [ ] Selecting a Part shows its name and dimensions, and highlights the matching Cut List row
- [ ] Works on a phone-sized touch screen
