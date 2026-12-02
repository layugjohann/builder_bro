# 02: Accounts and keys

**What to build:** The owner creates and configures the third-party accounts that only a human can log in to, so agents can connect the real AI provider and deploy.

**Blocked by:** None (can start immediately)

**Status:** ready-for-human

Spec: `.scratch/v1/spec.md`

- [ ] A Gemini API key has been created in Google AI Studio (free tier, no billing)
- [ ] The real free-tier per-minute and per-day request limits for the chosen Flash-class model are read in the AI Studio console and recorded in `## Comments`
- [ ] A Vercel Hobby account exists, and the repo is linked to a Vercel project
- [ ] The Vercel project's environment variables are set: the Gemini key and an owner passcode (never committed to the repo)
- [ ] The model id to use and the environment variable names are recorded in `## Comments` for tickets 16 and 17
