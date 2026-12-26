# 17: Deploy to Vercel

**What to build:** The app is live at a public URL at zero cost. Configure the project for Vercel Hobby with the environment variables from ticket 02. The AI proxy function's timeout must comfortably cover a 30 s vision call.

**Blocked by:** 02, 03
**Stacked on:** issue/16-gemini-adapter

**Status:** done
**Pull Request:** https://github.com/layugjohann/builder_bro/pull/15

Spec: `.scratch/v1/spec.md`

- [x] Pushing to main deploys, and the URL serves the app
- [x] The server-side Gemini key and passcode come only from Vercel environment variables
- [x] The deploy uses only free-tier features (ADR-0003)
- [x] The URL is recorded in `## Comments`

## Comments

**2026-12-26: Implementer.**

- **URL:** <https://builder-bro.vercel.app> (verified 2026-12-26, see the owner check below).
- **Config:** `vercel.json` (Next.js framework, `npm ci` install, `npm run build`, `main` deploys to production). `npm run build` succeeds locally: `/api/interpret` is the only dynamic function, and every page is static or partially prerendered.
- **Timeout:** the AI proxy route exports `maxDuration = 60`. That is twice a 30 s vision call and within Hobby's 60 s limit even without fluid compute. The Gemini call gives up at 50 s (it was 60 s) so the visitor sees "Gemini took too long" before the platform cuts the function off. `route.test.ts` checks both bounds.
- **Secrets:** `GEMINI_API_KEY`, `OWNER_PASSCODE` and `GEMINI_MODEL` are read only from `process.env` in `server-config.ts`, and nothing in the repo sets them. Leave `INTERPRETER_ADAPTER` unset in Vercel. See `docs/deploy.md`.
- **Free tier only:** no paid add-ons, storage, database or analytics are configured (ADR-0003).
- No browser could be launched here, so loading the live app is left to the owner.

Usage: Implementer 30 input, 6,604 output, 37,653 cache creation, 592,640 cache read; Review Session 18 input, 3,327 output, 31,997 cache creation, 336,655 cache read.

**Review Session: Non-critical Findings**

- The 'Pushing to main deploys, and the URL serves the app' criterion is not verified: the recorded URL https://builder-bro.vercel.app returned 404 because nothing has deployed from main with this config yet, and the sandbox has no Vercel access. After merging, the owner must confirm the production domain, correct the URL in ## Comments if it differs, load the app in a browser, and tick the Issue's checkboxes.
- src/app/api/interpret/route.test.ts only checks the exported constants (maxDuration, geminiRequestTimeoutMs) against fixed bounds rather than any observable behaviour. That is fine for a config guard but is a weak behaviour test.

**Gate passed**: every command exited 0 (log: `.sandcastle/logs/gate-17-2026-12-25T23-12-16-473Z.log`).

Usage: Body writer 2 input, 1,140 output, 24,491 cache creation, 12,023 cache read.

**Pull Request opened**: https://github.com/layugjohann/builder_bro/pull/15

Stacked on Base Issue 16: this Pull Request targets `issue/16-gemini-adapter`, the branch of https://github.com/layugjohann/builder_bro/pull/14. Merge that Pull Request first.

**Merge Verdict: escalate** for Pull Request #15 at head commit `4e60d6edeec07a1b2d1339d91da3f8163d300b1a`

- The Issue's main outcome, 'The app is live at a public URL', is not shown. The only URL recorded, https://builder-bro.vercel.app, returned HTTP 404 on 2026-12-26. Two of the four acceptance criteria are unmet: 'Pushing to main deploys, and the URL serves the app' and 'The URL is recorded in ## Comments'. A URL that 404s doesn't satisfy the second. The Issue also hasn't explained the 404. Ticket 02 (done 2026-12-23) says the repo is already linked to the Vercel project `builder-bro`, and several merges have reached main since then. Vercel's GitHub integration deploys a Next.js app on every push even without vercel.json. So the claim that no deploy from main with this config has happened yet doesn't account for the 404. Either the production domain is different or deploys from main are failing. Only the owner can check this in the Vercel dashboard. _Basis: Issue 17 'What to build' and acceptance criteria 1 and 4; Issue 02 comments (Vercel project `builder-bro` connected to GitHub); Review Session Non-critical Finding 1_
- Merging closes the Issue before the owner has checked it. The Run marks an Issue `done` as soon as its Pull Request is merged, so all four checkboxes would stay unticked and the 404 would go unresolved. The Finding itself says the owner must confirm the domain, correct the recorded URL, load the app and tick the boxes. That is work for the human, so the Pull Request should go to the owner rather than be merged automatically. The same unverified URL also appears in docs/deploy.md as fact: 'every push to main builds and deploys to https://builder-bro.vercel.app'. It should be corrected once the owner confirms the domain. _Basis: Review Session Non-critical Finding 1; docs/agents/sandcastle-pro-issues.md (status `done` is set when the Pull Request is merged); docs/deploy.md_
- Apart from the deploy check, the change conforms. vercel.json targets the Next.js framework on Vercel Hobby. No paid add-ons, database, storage or analytics are configured. The AI proxy is still the only server function, and its maxDuration = 60 is within Hobby's limit and twice a 30 s vision call. The 50 s Gemini timeout is shorter than that, so the visitor sees 'took too long' before the platform cuts the function off. The server key and passcode come only from environment variables, and the server key is used only with the owner passcode. Once the owner has verified the deploy, these parts need no rework. _Basis: ADR-0003; Spec 'Implementation Decisions > Architecture' (Vercel Hobby) and 'Interpreter > AI proxy'; Issue 17 acceptance criteria 2 and 3_
- route.test.ts only checks exported constants against fixed bounds, not observable behaviour. To support it, the change also exports geminiRequestTimeoutMs from the Interpreter's Gemini module. This departs slightly from the Testing Decisions principle, but it is a reasonable guard on deploy configuration and does not block the merge on its own. _Basis: Spec 'Testing Decisions' (tests assert on observable output through the interface); Review Session Non-critical Finding 2_

**2026-12-26: Owner check (with Claude).** After the merge, GitHub shows Vercel's Production deployment of `main` as successful, and <https://builder-bro.vercel.app> returns HTTP 200 for `/`, `/new`, `/settings` and both Sample Projects. A headless Chrome run loaded every screen on phone (390 px) and laptop (1440 px), in light and dark, with no console errors. The 3D view draws and Part selection works. The earlier 404 was from before the first deploy of `main`. The key and passcode criterion is checked against the code: they're read only from `process.env` in `server-config.ts`, and nothing in the repo sets them.
