import type { InterpreterProvider } from "../types";
import {
  interpretProxyPath,
  ownerPasscodeHeader,
  visitorApiKeyHeader,
  type ProxyErrorCode,
  type ProxyResponse,
} from "./protocol";

/** How the browser reaches the AI: the visitor's own key, the owner passcode, or both. */
export type AiAccess = { visitorApiKey?: string | null; ownerPasscode?: string | null };

/** The AI proxy refused or failed the request; `code` says why. */
export class AiProxyError extends Error {
  override readonly name = "AiProxyError";
  constructor(
    readonly code: ProxyErrorCode,
    message: string,
  ) {
    super(message);
  }
}

/** Whether the browser has any way to reach the AI. */
export function hasAiAccess(access: AiAccess): boolean {
  return !!access.visitorApiKey?.trim() || !!access.ownerPasscode?.trim();
}

/**
 * The browser's provider adapter: sends each request through the app's AI
 * proxy, with the visitor's key or the owner passcode in a header.
 */
export function createProxyProvider(access: AiAccess, fetchImpl: typeof fetch = fetch): InterpreterProvider {
  return {
    async generate(request) {
      const headers: Record<string, string> = { "content-type": "application/json" };
      if (access.ownerPasscode?.trim()) headers[ownerPasscodeHeader] = access.ownerPasscode.trim();
      if (access.visitorApiKey?.trim()) headers[visitorApiKeyHeader] = access.visitorApiKey.trim();
      let response: Response;
      try {
        response = await fetchImpl(interpretProxyPath, { method: "POST", headers, body: JSON.stringify(request) });
      } catch {
        throw new AiProxyError("provider-failed", "The app's server couldn't be reached. Check your connection.");
      }
      let body: ProxyResponse;
      try {
        body = (await response.json()) as ProxyResponse;
      } catch {
        throw new AiProxyError("provider-failed", `The app's server answered with an error (${response.status}).`);
      }
      if (!body.ok) throw new AiProxyError(body.code, body.message);
      return body.text;
    },
  };
}
