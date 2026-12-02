# 14: Settings

**What to build:** Users set things up once. Add a Stock Catalog editor (edit actual sizes, add or remove Stock), Kerf, owned tools and unit preference, all saved through the Project Store's settings. The Tool List splits into "have" and "need".

**Blocked by:** 05, 11

**Status:** ready-for-agent

Spec: `.scratch/v1/spec.md`

- [ ] Editing a Stock item's actual size changes Build Plans that use it
- [ ] Removing Stock a Design references produces the unknown-Stock Build Error, not a crash
- [ ] Owned tools split the Tool List into have and need
- [ ] Settings survive a reload and are included in export/import
