# Zero-cost, client-side app

Builder Bro is a portfolio/learning project with a hard zero-running-cost constraint. So the engine, Design editor and 3D view all run in the browser; Projects are stored in the browser (IndexedDB) with JSON export/import; there is no database and no auth. The only server code is one function that proxies the vision-model call so no API key ships to the client. Public visitors get pre-generated Sample Projects and the editor (free to run) and may bring their own API key; the owner's free AI quota is never exposed to the public. Revisit in v2 if the project needs accounts or sync.

v1 runs the vision step on the Gemini API free tier, hosted on Vercel Hobby. Free-tier inputs may be used by Google for training, so photos must be non-sensitive. The provider sits behind one interface; OpenRouter `:free` and Cloudflare Workers AI are the known fallbacks, and Claude is the intended v2 upgrade.
