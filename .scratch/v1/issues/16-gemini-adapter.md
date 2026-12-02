# 16: Gemini adapter and recorded responses

**What to build:** The real AI works. Connect the Gemini adapter (model id and environment variable names from ticket 02) using JSON-schema output, then record a small set of real responses for representative photos (a bookcase, a desk, one unsupported chair, one with doors) and replay them in tests through the adapter's parsing.

**Blocked by:** 02, 15

**Status:** ready-for-agent

Spec: `.scratch/v1/spec.md`

- [ ] The adapter is swappable with the Fake purely through configuration
- [ ] At least 4 recorded responses are committed and pass schema validation in tests (or the test documents a known failure that's handled)
- [ ] Recordings contain no API keys
- [ ] No tests call the live API
- [ ] A manual run against the live API from a local dev server produces a Design that opens in the editor
