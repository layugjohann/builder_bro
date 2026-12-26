# 16: Gemini adapter and recorded responses

**What to build:** The real AI works. Connect the Gemini adapter (model id and environment variable names from ticket 02) using JSON-schema output, then record a small set of real responses for representative photos (a bookcase, a desk, one unsupported chair, one with doors) and replay them in tests through the adapter's parsing.

**Blocked by:** 02, 15
**Stacked on:** issue/15-photo-to-design-fake

**Status:** done
**Pull Request:** https://github.com/layugjohann/builder_bro/pull/14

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

Usage: Implementer 66 input, 24,012 output, 77,513 cache creation, 1,923,827 cache read; Review Session 26 input, 6,872 output, 111,033 cache creation, 607,815 cache read.

**Review Session: Non-critical Findings**

- Acceptance items still open and needing a human: no real recordings are committed (only .gitkeep; the replay suite shows a todo), and the manual live run from a local dev server, including whether Gemini accepts toGeminiSchema's reduced schema, hasn't been done. The Implementer documented the steps in the Issue's Comments.
- User-facing failure text stacks prefixes: the existing handler's describeError adds the error name, so the user sees e.g. 'Couldn't read your photo: The AI couldn't be reached: GeminiError: the free Gemini quota is used up for now.' The new GeminiError messages would read better without the 'GeminiError:' prefix and 'couldn't be reached' framing (e.g. for quota or a blocked photo).
- describeHttpFailure says 'Check the Gemini key' for any 400, but a 400 is also what Gemini returns for a rejected responseJsonSchema, which the Issue's Comments name as the likely first live failure. The message includes Gemini's own detail, but the hint can mislead.
- src/interpreter/index.ts re-exports createGeminiProvider/GeminiError from the barrel the browser UI imports, so the server-only adapter becomes part of the client module surface. No key leaks (the key is passed in only on the server), but the proxy imports it directly from ../gemini anyway, so the export isn't needed.
- The recorder writes a recording even when Gemini returned an HTTP error body (e.g. a 400 or 429). Replaying such a body makes the adapter throw, so the replay test fails, and knownFailure can't express it (it expects retry then 'couldn't interpret'). The recorder could refuse to write non-2xx responses.

**Gate passed**: every command exited 0 (log: `.sandcastle/logs/gate-16-2026-12-25T23-07-49-145Z.log`).

Usage: Body writer 2 input, 1,286 output, 35,635 cache creation, 12,023 cache read.

**Pull Request opened**: https://github.com/layugjohann/builder_bro/pull/14

Stacked on Base Issue 15: this Pull Request targets `issue/15-photo-to-design-fake`, the branch of https://github.com/layugjohann/builder_bro/pull/13. Merge that Pull Request first.

**Merge Verdict: escalate** for Pull Request #14 at head commit `5d1435c6d250d8a5b6f604a27be35ef3baa81d9a`

- No real Gemini recordings are committed. The PR adds only an empty `src/interpreter/gemini-recordings/.gitkeep`, so the replay suite has nothing to replay and shows a `todo`. The Issue asks for at least 4 committed recordings (bookcase, desk, an unsupported chair, one with doors) that pass schema validation. The Implementer says this needs a human with the Gemini key and gives the steps. _Basis: Issue 16 acceptance criterion 'At least 4 recorded responses are committed and pass schema validation in tests'; Spec, Testing Decisions → Interpreter ('A small set of recorded real Gemini responses is replayed through the Gemini adapter's parsing'); Review Session Non-critical Finding 1_
- Nobody has run the app against the live Gemini API yet. So it's unknown whether Gemini accepts the reduced `responseJsonSchema` from `toGeminiSchema` and whether a real answer gives a Design that opens in the editor. The Implementer names a schema 400 as the likely first live failure. _Basis: Issue 16 acceptance criterion 'A manual run against the live API from a local dev server produces a Design that opens in the editor'; Review Session Non-critical Finding 1_
- Merging now would close Issue 16 with this work still open. Under the sandcastle-pro workflow, a merged Pull Request is marked `done` at the start of the next Run. Under the Spec's ticket rule, this is the only agent ticket that ticket 02 (the Gemini key) blocks, so no other ticket would pick up the live recording and verification. _Basis: docs/agents/sandcastle-pro-issues.md, Statuses → `done`; Spec, Further Notes → Ticket rule_
- The recording script, which the human has to use to finish the Issue, saves Gemini HTTP error bodies (for example a 400 or 429) as recordings. Those recordings would fail replay, and `knownFailure` can't describe them. This alone wouldn't block a merge, but it's worth fixing, or at least knowing about, before using up the 20 free requests a day. _Basis: Review Session Non-critical Finding 5; Issue 02 Comments (free tier: 5 requests/minute, 20/day)_
- The rest conforms. The model id `gemini-3.8-flash` and the variables `GEMINI_API_KEY`, `OWNER_PASSCODE` and `GEMINI_MODEL` match ticket 02. Gemini and the Fake are swapped purely through `INTERPRETER_ADAPTER`. Output uses JSON-schema mode. A cut-off or empty answer is retried once, then becomes Unsupported ('couldn't interpret'). The prompt still forbids measurements. The key travels in a header and is only used on the server, and no test calls the live API. The other Findings (stacked error-message prefixes, the 'Check the Gemini key' hint shown for every 400, the barrel re-export) are wording and tidiness issues that don't break the ADRs. The barrel re-export carries no key to the client. _Basis: Spec, Implementation Decisions → Interpreter; user story 55; ADR-0001; ADR-0003; Issue 02 Comments; Review Session Non-critical Findings 2–4_

**2026-12-26: Owner run (with Claude).** The recorder now refuses to save an HTTP error or a timeout as a recording. It also keeps each photo's source URL (or file name), never a local path. The live API **accepts the reduced `responseJsonSchema`**: `desk.json` is recorded, and Gemini (`gemini-3.8-flash`) returned a valid Top on Table Base Design that replays green. The other three timed out or returned 503 ("high demand") in two tries, so they're still to record:
- the Bookcase Sample photo (the recorder's default);
- a chair, expected Unsupported: https://wordpress.org/photos/photo/5476a15c52/ (CC0);
- a cabinet with a door and drawers, expected design+doors+drawers: https://wordpress.org/photos/photo/49068b71f5/ (CC0).

Download the two photos at ≤1568 px, then run:
`RECORD_PHOTOS="chair=<chair.jpg>=unsupported=500x900x500=<chair URL>,cabinet=<cabinet.jpg>=design+doors+drawers=1200x1000x450=<cabinet URL>" npm run record:gemini`
The manual run from the dev server is still to do too, once Gemini isn't overloaded.
