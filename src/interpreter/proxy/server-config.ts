import { createFakeProvider } from "../fake";
import { fakeAnswers, isFakeAnswerName } from "../fixtures";
import { createGeminiProvider, defaultGeminiModel } from "../gemini";
import type { ProxyConfig } from "./handler";

type Env = Record<string, string | undefined>;

/** The provider adapters the AI proxy can use, chosen with `INTERPRETER_ADAPTER`. */
export const interpreterAdapters = ["gemini", "fake"] as const;

/**
 * The AI proxy's configuration, read from the server's environment:
 * - `GEMINI_API_KEY`: the server's own key, used only with the owner passcode
 * - `OWNER_PASSCODE`: unlocks the server's key
 * - `INTERPRETER_ADAPTER`: which provider adapter answers: `gemini` (the default) or `fake`
 * - `GEMINI_MODEL`: the Gemini model id (default `gemini-3.8-flash`)
 * - `FAKE_INTERPRETER_ANSWER`: which canned answer the Fake returns (default `bookcase`)
 */
export function proxyConfigFromEnv(env: Env = process.env, fetchImpl?: typeof fetch): ProxyConfig {
  const adapter = env.INTERPRETER_ADAPTER?.trim() || "gemini";
  return {
    serverApiKey: env.GEMINI_API_KEY || undefined,
    ownerPasscode: env.OWNER_PASSCODE || undefined,
    createProvider(apiKey) {
      if (adapter === "gemini") {
        return createGeminiProvider({ apiKey, model: env.GEMINI_MODEL?.trim() || defaultGeminiModel, fetchImpl });
      }
      if (adapter !== "fake") {
        throw new Error(`Unknown INTERPRETER_ADAPTER "${adapter}". Use one of: ${interpreterAdapters.join(", ")}.`);
      }
      const name = env.FAKE_INTERPRETER_ANSWER?.trim() || "bookcase";
      if (!isFakeAnswerName(name)) {
        throw new Error(`Unknown FAKE_INTERPRETER_ANSWER "${name}". Use one of: ${Object.keys(fakeAnswers).join(", ")}.`);
      }
      return createFakeProvider([fakeAnswers[name]]);
    },
  };
}
