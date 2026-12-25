import { createHash, timingSafeEqual } from "node:crypto";
import type { InterpreterProvider } from "../types";
import {
  ownerPasscodeHeader,
  proxyRequestSchema,
  visitorApiKeyHeader,
  type ProxyErrorCode,
  type ProxyResponse,
} from "./protocol";

export type ProxyConfig = {
  /** The server's own API key. Used only when the request carries the correct owner passcode. */
  serverApiKey?: string;
  /** The owner passcode (an environment variable). Without it, owner access is off. */
  ownerPasscode?: string;
  /** Builds the AI provider adapter for one request, with the API key to use. */
  createProvider(apiKey: string): InterpreterProvider;
  /** Where failures are logged. Every message is scrubbed of API keys and passcodes first. */
  log?: (message: string) => void;
};

function json(body: ProxyResponse, status: number): Response {
  return Response.json(body, { status, headers: { "cache-control": "no-store" } });
}

function fail(code: ProxyErrorCode, message: string, status: number): Response {
  return json({ ok: false, code, message }, status);
}

/** Compares two secrets in constant time. */
function sameSecret(a: string, b: string): boolean {
  const digest = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(digest(a), digest(b));
}

/** Replaces every secret in `text` so it can be logged. */
function scrub(text: string, secrets: (string | undefined)[]): string {
  return secrets
    .filter((s): s is string => !!s && s.length > 0)
    .reduce((t, secret) => t.split(secret).join("[redacted]"), text);
}

function describeError(error: unknown): string {
  return error instanceof Error ? `${error.name}: ${error.message}` : String(error);
}

/**
 * The AI proxy: the only server code in the app. It forwards one Interpreter
 * request to the AI provider and returns the raw answer text.
 *
 * - With the correct owner passcode, it uses the server's API key.
 * - Otherwise the request must carry the visitor's own key, which is used
 *   for this request only and never logged or stored.
 * - With neither, the request is rejected.
 */
export async function handleInterpretRequest(request: Request, config: ProxyConfig): Promise<Response> {
  const log = config.log ?? ((message: string) => console.error(message));
  const passcode = request.headers.get(ownerPasscodeHeader)?.trim() || undefined;
  const visitorKey = request.headers.get(visitorApiKeyHeader)?.trim() || undefined;
  const secrets = [passcode, visitorKey, config.serverApiKey, config.ownerPasscode];

  const correctPasscode =
    passcode !== undefined && !!config.ownerPasscode && sameSecret(passcode, config.ownerPasscode);
  const ownerAccess = correctPasscode && !!config.serverApiKey;

  let apiKey: string;
  if (ownerAccess) {
    apiKey = config.serverApiKey!;
  } else if (visitorKey) {
    apiKey = visitorKey;
  } else if (correctPasscode) {
    return fail(
      "no-ai-access",
      "The owner passcode is right, but the server has no Gemini key set up. Add your own Gemini key in Settings.",
      503,
    );
  } else if (passcode !== undefined) {
    return fail("wrong-passcode", "The owner passcode is wrong. Check it in Settings, or add your own Gemini key.", 403);
  } else {
    return fail("no-ai-access", "Add a Gemini key in Settings to read photos.", 401);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return fail("bad-request", "The request body isn't valid JSON.", 400);
  }
  const parsed = proxyRequestSchema.safeParse(body);
  if (!parsed.success) {
    return fail("bad-request", "The request isn't a valid Interpreter request.", 400);
  }

  try {
    const text = await config.createProvider(apiKey).generate(parsed.data);
    return json({ ok: true, text }, 200);
  } catch (error) {
    // Provider errors can echo the key (e.g. in a URL), so only a scrubbed message is logged or returned.
    const message = scrub(describeError(error), secrets);
    log(`AI proxy: the provider failed (${ownerAccess ? "owner access" : "visitor key"}): ${message}`);
    return fail("provider-failed", `The AI couldn't be reached: ${message}`, 502);
  }
}
