import { z } from "zod";

/** The AI proxy route. The browser's proxy client and the server handler share this file. */
export const interpretProxyPath = "/api/interpret";

/** Carries the owner passcode, which unlocks the server's own API key. */
export const ownerPasscodeHeader = "x-owner-passcode";

/** Carries a visitor's own API key, stored only in their browser. */
export const visitorApiKeyHeader = "x-visitor-api-key";

/** A shrunk Reference Image is well under this; the cap keeps the route from accepting huge bodies. */
const maxImageBase64Length = 8 * 1024 * 1024;

export const proxyRequestSchema = z.object({
  prompt: z.string().min(1).max(200_000),
  responseSchema: z.record(z.string(), z.unknown()),
  image: z.object({
    mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
    base64: z.string().min(1).max(maxImageBase64Length),
  }),
});

export type ProxyErrorCode = "no-ai-access" | "wrong-passcode" | "bad-request" | "provider-failed";

export type ProxyResponse = { ok: true; text: string } | { ok: false; code: ProxyErrorCode; message: string };
