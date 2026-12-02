# 17: Deploy to Vercel

**What to build:** The app is live at a public URL at zero cost. Configure the project for Vercel Hobby with the environment variables from ticket 02. The AI proxy function's timeout must comfortably cover a 30 s vision call.

**Blocked by:** 02, 03

**Status:** ready-for-agent

Spec: `.scratch/v1/spec.md`

- [ ] Pushing to main deploys, and the URL serves the app
- [ ] The server-side Gemini key and passcode come only from Vercel environment variables
- [ ] The deploy uses only free-tier features (ADR-0003)
- [ ] The URL is recorded in `## Comments`
