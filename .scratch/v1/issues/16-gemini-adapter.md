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

## Comments

**2026-12-26: Implementer, what's left for a human.** The Gemini adapter, configuration switch, recorder and replay tests are in. The agent's sandbox has no Gemini key (`.env.local` can't be read from the worktree), so it **could not record real responses or do the live manual run**. No recordings were made up to stand in for real ones. To finish:

1. Record: `npm run record:gemini` reads `GEMINI_API_KEY` / `GEMINI_MODEL` from `.env.local` and records the two Sample Project photos (bookcase, desk). Add a chair and a cabinet with doors (each ≤1568 px on the long edge):
   `RECORD_PHOTOS="chair=/path/chair.jpg=unsupported,cabinet=/path/cabinet.jpg=design+doors" npm run record:gemini`
   This uses 4 of the 20 free requests a day. It writes `src/interpreter/gemini-recordings/<name>.json` and won't write a file that contains a key. Then run `npm run test`. Each recording is replayed through the Gemini adapter and checked against its `expect`. If a real answer doesn't match the schema, add `"knownFailure": "<why>"` to that recording. The test then checks that the failure is handled (retried once, then "couldn't interpret"). Until 4 recordings exist, the test suite shows a `todo`.
2. Manual run: set `INTERPRETER_ADAPTER=gemini` (now the default when unset), then `npm run dev`. Enter the owner passcode in Settings, create a New Project from a photo, and check that the Design opens in the editor.

Not verified live: the JSON Schema sent as `responseJsonSchema` is reduced to a conservative subset. `oneOf` becomes `anyOf`, `const` becomes `enum`, and `$schema`, `default` and `not` are dropped. Gemini's acceptance of it is checked only in tests. If the live call returns 400 for the schema, look at `toGeminiSchema` in `src/interpreter/gemini.ts` first.
