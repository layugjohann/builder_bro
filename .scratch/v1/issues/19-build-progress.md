# 19: Build Progress

**What to build:** DIYers can tick off Parts as they cut them and Shopping List items as they buy them, and the ticks are saved with the Project. Add Build Progress to the Project (with a `schemaVersion` bump and a migration that gives existing Projects empty progress), tick and untick actions on the Plan's Cut list and Buy tabs, a "Cut N of M" count, and clearing whenever the Build Plan changes. The first edit to a Project that has ticks asks to confirm, offering "Duplicate first" or "Continue". Sample Projects have no Build Progress. Keep the screens unstyled; ticket 18 applies the design.

**Blocked by:** 11, 13

**Status:** ready-for-agent

Spec: `.scratch/v1/spec.md` (stories 57–60, Project Store). Design: `.scratch/v1/ui-design-brief.md` (Project · Plan, Project · Edit).

- [ ] Ticking a Part or Shopping List item persists across a page reload
- [ ] An edit that changes the Build Plan clears all ticks; an edit that produces an identical Build Plan keeps them
- [ ] The first edit to a Project with ticks shows the confirm; "Duplicate first" applies the edit to a copy and leaves the original's ticks untouched
- [ ] A Project saved before this ticket loads through the migration with empty Build Progress
- [ ] Sample Projects show no tick controls
