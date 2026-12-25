# Deploying

Builder Bro runs on **Vercel Hobby** (free) as the Vercel project `builder-bro`, connected to GitHub
`layugjohann/builder_bro` (ticket 02). Everything is free-tier (ADR-0003): no paid add-ons, no database,
no storage, no analytics.

- **Production:** every push to `main` builds and deploys to <https://builder-bro.vercel.app>.
- **Previews:** other branches get preview URLs from the same GitHub integration.
- **Config:** `vercel.json` (framework, install and build commands). The only server code is the AI proxy,
  `src/app/api/interpret/route.ts`, whose `maxDuration` is 60 s: double a 30 s vision call and within
  Hobby's limit. The Gemini call inside it gives up at 50 s so the visitor gets a clear "took too long".

## Environment variables

Set in Vercel → Project → Settings → Environment Variables (production, preview and development). They are
never committed; `.env.example` lists them for local `.env.local` use.

| Variable | Secret | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | yes | The server's Gemini key, used only with the owner passcode |
| `OWNER_PASSCODE` | yes | Unlocks the server key; entered under Settings → AI access |
| `GEMINI_MODEL` | no | The Gemini model id (`gemini-3.8-flash`) |

`INTERPRETER_ADAPTER` and `FAKE_INTERPRETER_ANSWER` are for local development only; leave them unset in
Vercel so production uses Gemini.

After changing a variable, redeploy (Deployments → ⋯ → Redeploy) so the function picks it up.
