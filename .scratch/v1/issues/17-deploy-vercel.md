# 17: Deploy to Vercel

**What to build:** The app is live at a public URL at zero cost. Configure the project for Vercel Hobby with the environment variables from ticket 02. The AI proxy function's timeout must comfortably cover a 30 s vision call.

**Blocked by:** 02, 03

**Status:** ready-for-agent

Spec: `.scratch/v1/spec.md`

- [ ] Pushing to main deploys, and the URL serves the app
- [ ] The server-side Gemini key and passcode come only from Vercel environment variables
- [ ] The deploy uses only free-tier features (ADR-0003)
- [ ] The URL is recorded in `## Comments`

## Comments

**2026-12-26: Implementer.**

- **Expected URL:** <https://builder-bro.vercel.app> (the default domain for the Vercel project `builder-bro` from ticket 02). **Not yet verified:** on 2026-12-26 it returned HTTP 404. No deploy from `main` with this config has happened yet, and the agent sandbox has no Vercel CLI or dashboard access. After merging, the owner should open the project's Production deployment in Vercel, confirm the domain it shows, and correct this line if it differs.
- **Config:** `vercel.json` (Next.js framework, `npm ci` install, `npm run build`, `main` deploys to production). `npm run build` succeeds locally: `/api/interpret` is the only dynamic function, and every page is static or partially prerendered.
- **Timeout:** the AI proxy route exports `maxDuration = 60`. That is twice a 30 s vision call and within Hobby's 60 s limit even without fluid compute. The Gemini call gives up at 50 s (it was 60 s) so the visitor sees "Gemini took too long" before the platform cuts the function off. `route.test.ts` checks both bounds.
- **Secrets:** `GEMINI_API_KEY`, `OWNER_PASSCODE` and `GEMINI_MODEL` are read only from `process.env` in `server-config.ts`, and nothing in the repo sets them. Leave `INTERPRETER_ADAPTER` unset in Vercel. See `docs/deploy.md`.
- **Free tier only:** no paid add-ons, storage, database or analytics are configured (ADR-0003).
- No browser could be launched here, so loading the live app is left to the owner.
