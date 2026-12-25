import type { Design } from "@/engine";

/** A Reference Image as sent to the AI: a base64-encoded image, already shrunk on the client. */
export type ReferenceImageData = {
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  /** The image bytes, base64-encoded (no `data:` prefix). */
  base64: string;
};

/** What `interpret` returns: a Design (with any features it had to leave out), or why it couldn't make one. */
export type InterpretResult =
  | {
      kind: "design";
      design: Design;
      /** Features seen in the Reference Image that v1 can't build, e.g. "doors" or "drawers". */
      ignoredFeatures: string[];
    }
  | { kind: "unsupported"; reason: string };

/** One request to an AI provider: the prompt, the JSON schema its answer must follow, and the image. */
export type InterpreterRequest = {
  prompt: string;
  /** A JSON Schema (draft 2020-12) for the answer, generated from the Assembly registry. */
  responseSchema: Record<string, unknown>;
  image: ReferenceImageData;
};

/**
 * An AI provider adapter (Fake, Gemini, the browser's proxy client). It returns
 * the model's raw answer text; `interpret` parses and validates it. Swapping
 * providers means writing one of these.
 */
export interface InterpreterProvider {
  generate(request: InterpreterRequest): Promise<string>;
}
