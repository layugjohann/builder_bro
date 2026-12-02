# 13: Design editor

**What to build:** Users can correct or build a Design by hand. Show an Assembly tree and parameter forms generated from the registry. Users can add and remove Assemblies, set Bay modes, pick Joints and Stock per Assembly, and edit Target Dimensions. The Build Plan and 3D preview update live, and Build Errors and Warnings show in plain language. Includes "start from an empty Design" for Projects with no photo.

**Blocked by:** 06, 10, 11

**Status:** ready-for-agent

Spec: `.scratch/v1/spec.md`

- [ ] Forms are generated from the Assembly registry; adding a new Assembly needs no editor code
- [ ] Every edit rebuilds the plan, and the 3D preview, Cut List and Shopping List update immediately
- [ ] Changing Target Dimensions reflows the Design without losing edits
- [ ] A new empty Project can be built into Example A purely through the editor
- [ ] Edits are saved to the Project Store
