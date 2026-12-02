# 15: Photo-to-Design flow (Fake Interpreter)

**What to build:** Users can start a Project from a photo, end to end, on the Fake adapter. Build `interpret(referenceImage, targetDimensions)` with the prompt and output schema generated from the registry and a prompt that forbids measurements. Validate the output, retry once when it's invalid, and return Unsupported with a reason. Doors and drawers go to `ignoredFeatures`. Shrink images on the client to ≤1568 px. The AI proxy route uses the server key only when the owner passcode is present, and otherwise requires the visitor's own key, which is never logged. The upload flow shows progress and lands in the editor; Unsupported offers to start from an empty Design.

**Blocked by:** 13

**Status:** ready-for-agent

Spec: `.scratch/v1/spec.md`

- [ ] Tests through `interpret` with the Fake adapter: valid Design; invalid then valid; invalid twice → Unsupported; ignored features surfaced
- [ ] The prompt and schema change automatically when an Assembly is registered
- [ ] Proxy: no passcode and no visitor key → rejected; visitor key → used and not logged; correct passcode → server key
- [ ] A visitor key is stored only in that browser
- [ ] A notice tells users not to upload sensitive photos
- [ ] The full flow works locally with the Fake adapter
