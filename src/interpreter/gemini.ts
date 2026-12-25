import { z } from "zod";
import type { InterpreterProvider, InterpreterRequest } from "./types";

/** The Gemini model used when `GEMINI_MODEL` isn't set (ticket 02). */
export const defaultGeminiModel = "gemini-3.8-flash";

const geminiApiBase = "https://generativelanguage.googleapis.com/v1beta";

/**
 * How long one Gemini call may take before it's abandoned: well over a 30 s
 * vision call, and under the AI proxy's 60 s `maxDuration` so the visitor gets
 * "took too long" instead of the platform cutting the function off.
 */
export const geminiRequestTimeoutMs = 50_000;

export type GeminiOptions = {
  apiKey: string;
  /** The model id, e.g. `gemini-3.8-flash`. */
  model?: string;
  /** Replaced in tests so no test calls the live API. */
  fetchImpl?: typeof fetch;
};

/** Gemini gave no answer: it blocked the photo, couldn't be reached, or returned an API error. */
export class GeminiError extends Error {
  override readonly name = "GeminiError";
}

/**
 * JSON Schema keywords Gemini's structured output understands. Anything else
 * is stripped before sending; the Zod answer schema still checks the answer
 * in full, so a stripped keyword only loosens what Gemini is steered towards.
 */
const supportedKeywords = new Set([
  "type",
  "properties",
  "required",
  "items",
  "enum",
  "anyOf",
  "minItems",
  "maxItems",
  "minLength",
  "maxLength",
  "minimum",
  "maximum",
  "description",
  "title",
  "format",
  "additionalProperties",
  "$ref",
  "$defs",
]);

/** `{"not":{}}`: a schema nothing matches, e.g. the items of an Assembly's `children` when it has none. */
function matchesNothing(schema: unknown): boolean {
  return (
    typeof schema === "object" &&
    schema !== null &&
    "not" in schema &&
    Object.keys(schema).length === 1 &&
    Object.keys((schema as { not: object }).not).length === 0
  );
}

/**
 * Converts the Interpreter's response schema (JSON Schema from Zod) to the
 * subset Gemini accepts: `oneOf` becomes `anyOf`, `const` becomes a one-value
 * `enum`, `exclusiveMinimum` becomes `minimum`, arrays that must be empty are
 * dropped, and unsupported keywords are removed.
 */
export function toGeminiSchema(schema: unknown): unknown {
  if (Array.isArray(schema)) return schema.map(toGeminiSchema);
  if (typeof schema !== "object" || schema === null) return schema;
  const source = schema as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(source)) {
    if (key === "oneOf") out.anyOf = toGeminiSchema(value);
    else if (key === "const") out.enum = [value];
    else if (key === "exclusiveMinimum" && typeof value === "number" && source.minimum === undefined) out.minimum = value;
    else if (key === "properties" && typeof value === "object" && value !== null) {
      const properties: Record<string, unknown> = {};
      for (const [name, property] of Object.entries(value)) {
        const p = property as Record<string, unknown>;
        // An array whose items match nothing must be empty: leave the property out instead.
        if (p?.type === "array" && matchesNothing(p.items)) continue;
        properties[name] = toGeminiSchema(property);
      }
      out.properties = properties;
    } else if (supportedKeywords.has(key)) out[key] = toGeminiSchema(value);
  }
  if (Array.isArray(out.required) && out.properties && typeof out.properties === "object") {
    const names = new Set(Object.keys(out.properties));
    out.required = out.required.filter((name) => names.has(name as string));
  }
  return out;
}

/** The `generateContent` request body for one Interpreter request. */
export function geminiRequestBody(request: InterpreterRequest): Record<string, unknown> {
  return {
    contents: [
      {
        role: "user",
        parts: [{ inlineData: { mimeType: request.image.mimeType, data: request.image.base64 } }, { text: request.prompt }],
      },
    ],
    generationConfig: {
      responseMimeType: "application/json",
      responseJsonSchema: toGeminiSchema(request.responseSchema),
    },
  };
}

const geminiResponseSchema = z.object({
  candidates: z
    .array(
      z.object({
        content: z
          .object({
            parts: z.array(z.object({ text: z.string().optional(), thought: z.boolean().optional() })).optional(),
          })
          .optional(),
        finishReason: z.string().optional(),
      }),
    )
    .optional(),
  promptFeedback: z.object({ blockReason: z.string().optional() }).optional(),
});

const geminiErrorSchema = z.object({
  error: z.object({ code: z.number().optional(), message: z.string().optional(), status: z.string().optional() }),
});

/**
 * Reads the answer text out of a `generateContent` response body: the first
 * candidate's text parts, joined, without any thought parts. Throws a
 * GeminiError when Gemini gave no answer at all (a blocked prompt, no
 * candidate, or an error body).
 */
export function parseGeminiResponse(body: unknown): string {
  const error = geminiErrorSchema.safeParse(body);
  if (error.success) {
    const { code, status, message } = error.data.error;
    throw new GeminiError(`Gemini returned an error (${[code, status].filter(Boolean).join(" ")}): ${message ?? ""}`.trim());
  }
  const parsed = geminiResponseSchema.safeParse(body);
  if (!parsed.success) throw new GeminiError("Gemini's response isn't a generateContent response.");
  const { candidates, promptFeedback } = parsed.data;
  if (promptFeedback?.blockReason) {
    throw new GeminiError(`Gemini blocked the photo (${promptFeedback.blockReason}).`);
  }
  const candidate = candidates?.[0];
  if (!candidate) throw new GeminiError("Gemini returned no answer.");
  const text = (candidate.content?.parts ?? [])
    .filter((part) => !part.thought && typeof part.text === "string")
    .map((part) => part.text)
    .join("");
  // A cut-off or empty answer is still an answer, just an invalid one: it's returned as is, so
  // `interpret` retries once and then says "couldn't interpret" instead of reporting a failure.
  return text;
}

/** A readable message for an HTTP failure from Gemini. */
function describeHttpFailure(status: number, body: unknown): string {
  const detail = geminiErrorSchema.safeParse(body);
  const message = detail.success ? detail.data.error.message : undefined;
  if (status === 429) return "the free Gemini quota is used up for now. Try again later.";
  if (status === 400 || status === 401 || status === 403) {
    return `Gemini refused the request (${status})${message ? `: ${message}` : ""}. Check the Gemini key.`;
  }
  return `Gemini answered with an error (${status})${message ? `: ${message}` : ""}.`;
}

/**
 * The Gemini adapter: one `generateContent` call per request, with the
 * image, the prompt and JSON-schema output. The key goes in a header, never
 * in the URL, so it can't leak into logged URLs.
 */
export function createGeminiProvider(options: GeminiOptions): InterpreterProvider {
  const model = options.model?.trim() || defaultGeminiModel;
  const fetchImpl = options.fetchImpl ?? fetch;
  const url = `${geminiApiBase}/models/${encodeURIComponent(model)}:generateContent`;
  return {
    async generate(request) {
      let response: Response;
      try {
        response = await fetchImpl(url, {
          method: "POST",
          headers: { "content-type": "application/json", "x-goog-api-key": options.apiKey },
          body: JSON.stringify(geminiRequestBody(request)),
          signal: AbortSignal.timeout(geminiRequestTimeoutMs),
        });
      } catch (error) {
        const timedOut = error instanceof Error && error.name === "TimeoutError";
        throw new GeminiError(timedOut ? "Gemini took too long to answer." : "Gemini couldn't be reached.");
      }
      let body: unknown;
      try {
        body = await response.json();
      } catch {
        throw new GeminiError(`Gemini answered with an error (${response.status}).`);
      }
      if (!response.ok) throw new GeminiError(describeHttpFailure(response.status, body));
      return parseGeminiResponse(body);
    },
  };
}
