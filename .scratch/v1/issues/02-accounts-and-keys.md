# 02: Accounts and keys

**What to build:** The owner creates and configures the third-party accounts that only a human can log in to, so agents can connect the real AI provider and deploy.

**Blocked by:** None (can start immediately)

**Status:** done

Spec: `.scratch/v1/spec.md`

- [x] A Gemini API key has been created in Google AI Studio (free tier, no billing)
- [x] The real free-tier per-minute and per-day request limits for the chosen Flash-class model are read in the AI Studio console and recorded in `## Comments`
- [x] A Vercel Hobby account exists, and the repo is linked to a Vercel project
- [x] The Vercel project's environment variables are set: the Gemini key and an owner passcode (never committed to the repo)
- [x] The model id to use and the environment variable names are recorded in `## Comments` for tickets 16 and 17

## Comments

**2026-12-23: accounts set up** (via `scripts/setup-accounts.sh`). Values live only in Vercel and in the git-ignored `.env.local`.

- **Model id:** `gemini-3.8-flash`
- **Free-tier limits** (read in AI Studio on 2026-12-23): **5 requests/minute**, **20 requests/day**
- **Environment variables** (Vercel production, preview and development, plus `.env.local`):
  - `GEMINI_API_KEY`: the server's Gemini key (secret)
  - `OWNER_PASSCODE`: unlocks the server key for the owner (secret)
  - `GEMINI_MODEL`: the model id above
- **Vercel project:** `builder-bro` (Hobby), connected to GitHub `layugjohann/builder_bro`
