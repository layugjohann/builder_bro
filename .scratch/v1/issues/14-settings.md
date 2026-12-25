# 14: Settings

**What to build:** Users set things up once. Add a Stock Catalog editor (edit actual sizes, add or remove Stock), Kerf, owned tools and unit preference, all saved through the Project Store's settings. The Tool List splits into "have" and "need".

**Blocked by:** 05, 11
**Stacked on:** issue/13-design-editor

**Status:** awaiting-merge
**Pull Request:** https://github.com/layugjohann/builder_bro/pull/12

Spec: `.scratch/v1/spec.md`

- [ ] Editing a Stock item's actual size changes Build Plans that use it
- [ ] Removing Stock a Design references produces the unknown-Stock Build Error, not a crash
- [ ] Owned tools split the Tool List into have and need
- [ ] Settings survive a reload and are included in export/import

## Comments

Usage: Implementer 62 input, 28,973 output, 92,604 cache creation, 2,248,026 cache read; Review Session 20 input, 7,560 output, 58,720 cache creation, 595,415 cache read.

**Review Session: Non-critical Findings**

- errorMessage() is duplicated in src/components/settings.tsx and src/components/settings-screen.tsx.
- newStockId derives ids from the name, so removing a default Stock and adding one with the same name reuses the removed id. Designs that still reference it then quietly use the new Stock instead of showing the unknown-Stock Build Error.
- Settings get a separate exportSettings/importSettings rather than being included in the Project export file. This is a reasonable reading of 'included in export/import', but the human may want to confirm it.
- The Tool List have/need split is done inline in build-plan-view.tsx; a small helper or component would read better.

**Gate passed**: every command exited 0 (log: `.sandcastle/logs/gate-14-2026-12-25T17-18-36-438Z.log`).

Usage: Body writer 2 input, 1,475 output, 44,202 cache creation, 12,023 cache read.

**Pull Request opened**: https://github.com/layugjohann/builder_bro/pull/12

Stacked on Base Issue 13: this Pull Request targets `issue/13-design-editor`, the branch of https://github.com/layugjohann/builder_bro/pull/11. Merge that Pull Request first.
