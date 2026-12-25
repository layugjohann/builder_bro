import { createFakeProvider } from "../fake";
import { fakeAnswers, isFakeAnswerName } from "../fixtures";
import type { ProxyConfig } from "./handler";

type Env = Record<string, string | undefined>;

/**
 * The AI proxy's configuration, read from the server's environment:
 * - `GEMINI_API_KEY`: the server's own key, used only with the owner passcode
 * - `OWNER_PASSCODE`: unlocks the server's key
 * - `INTERPRETER_ADAPTER`: which provider adapter answers. Only `fake` exists so far.
 * - `FAKE_INTERPRETER_ANSWER`: which canned answer the Fake returns (default `bookcase`)
 */
export function proxyConfigFromEnv(env: Env = process.env): ProxyConfig {
  const adapter = env.INTERPRETER_ADAPTER?.trim() || "fake";
  return {
    serverApiKey: env.GEMINI_API_KEY || undefined,
    ownerPasscode: env.OWNER_PASSCODE || undefined,
    createProvider() {
      if (adapter !== "fake") throw new Error(`Unknown INTERPRETER_ADAPTER "${adapter}". Use "fake".`);
      const name = env.FAKE_INTERPRETER_ANSWER?.trim() || "bookcase";
      if (!isFakeAnswerName(name)) {
        throw new Error(`Unknown FAKE_INTERPRETER_ANSWER "${name}". Use one of: ${Object.keys(fakeAnswers).join(", ")}.`);
      }
      return createFakeProvider([fakeAnswers[name]]);
    },
  };
}
