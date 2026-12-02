# 08: Divider and Face Frame

**What to build:** Users can split a carcass into columns and add a lumber face frame. Add the **Divider** Assembly (vertical splits that make horizontal Bays, using the same Bay modes) and the **Face Frame** Assembly (1x stiles and rails on the front of a Carcass).

**Blocked by:** 06

**Status:** ready-for-agent

Spec: `.scratch/v1/spec.md`

- [ ] Hand-derived behaviour tests through `buildPlan` for a Carcass with 1 Divider and Shelves in each column, with the arithmetic shown in test comments
- [ ] Hand-derived tests for a Face Frame on Example A's carcass, including how it changes the carcass depth within the Target Dimensions
- [ ] Bay modes and the bay-too-small warning work for Divider columns
- [ ] Face Frame Joints produce the right Hardware and Tools
