# 15: Photo-to-Design flow (Fake Interpreter)

**What to build:** Users can start a Project from a photo, end to end, on the Fake adapter. Build `interpret(referenceImage, targetDimensions)` with the prompt and output schema generated from the registry and a prompt that forbids measurements. Validate the output, retry once when it's invalid, and return Unsupported with a reason. Doors and drawers go to `ignoredFeatures`. Shrink images on the client to ≤1568 px. The AI proxy route uses the server key only when the owner passcode is present, and otherwise requires the visitor's own key, which is never logged. The upload flow shows progress and lands in the editor; Unsupported offers to start from an empty Design.

**Blocked by:** 13

**Status:** awaiting-merge
**Pull Request:** https://github.com/layugjohann/builder_bro/pull/13

Spec: `.scratch/v1/spec.md`

- [ ] Tests through `interpret` with the Fake adapter: valid Design; invalid then valid; invalid twice → Unsupported; ignored features surfaced
- [ ] The prompt and schema change automatically when an Assembly is registered
- [ ] Proxy: no passcode and no visitor key → rejected; visitor key → used and not logged; correct passcode → server key
- [ ] A visitor key is stored only in that browser
- [ ] A notice tells users not to upload sensitive photos
- [ ] The full flow works locally with the Fake adapter

## Comments

Usage: Implementer 82 input, 46,046 output, 119,827 cache creation, 3,779,285 cache read; Review Session 44 input, 9,596 output, 67,802 cache creation, 1,528,303 cache read.

**Review Session: Non-critical Findings**

- Settings → AI access shows 'Using owner access' as soon as any passcode is typed, even a wrong one; the passcode is only checked at the proxy. Something like 'Owner passcode set' would be more accurate.
- When the request has a wrong owner passcode and a visitor key, the proxy quietly falls back to the visitor key without telling the user the passcode was wrong.
- errorMessage() is duplicated in photo-project-flow.tsx and settings.tsx; measurementParams/bayParams/stockParams in prompt.ts repeat the same filter-by-control logic and could share one helper.
- The contract test 'reads Settings saved before the owner passcode existed' uses `void _omitted` to silence the unused-variable lint; a rest-omit helper or a lint-ignore pattern would be cleaner.
- Not verified in a browser (no browser in the sandbox): a person should run the full Fake-adapter flow, covering photo upload, the progress display, landing in the editor, the Unsupported → empty Design path and the doors notice. The full test suite, lint and typecheck also couldn't be re-run after the fix because `npm ci` couldn't reach the npm registry and left node_modules empty.

**Gate passed**: every command exited 0 (log: `.sandcastle/logs/gate-15-2026-12-25T19-24-18-357Z.log`).

Usage: Body writer 2 input, 1,555 output, 62,569 cache creation, 0 cache read.

**Pull Request opened**: https://github.com/layugjohann/builder_bro/pull/13
