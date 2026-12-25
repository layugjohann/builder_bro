import { z } from "zod";

/**
 * A recorded real Gemini response, replayed in tests through the Gemini
 * adapter's parsing. Written by `npm run record:gemini`; never holds an API key.
 */
export const geminiRecordingSchema = z.object({
  /** A short name for the photo, e.g. "bookcase". Also the file name. */
  name: z.string().min(1),
  /** Where the photo came from (a path or URL), for re-recording. */
  photo: z.string(),
  model: z.string().min(1),
  /** ISO date-time of the recording. */
  recordedAt: z.string(),
  targetDimensions: z.object({ width: z.number(), height: z.number(), depth: z.number() }),
  /** What `interpret` should make of this photo. */
  expect: z.discriminatedUnion("kind", [
    z.object({ kind: z.literal("design"), ignoredFeatures: z.array(z.string()).default([]) }),
    z.object({ kind: z.literal("unsupported") }),
  ]),
  /**
   * Set by hand when the recorded answer is known not to match the schema:
   * why. The test then checks the failure is handled (retried, then "couldn't interpret").
   */
  knownFailure: z.string().optional(),
  /** The raw `generateContent` response body, as Gemini sent it. */
  response: z.unknown(),
});

export type GeminiRecording = z.infer<typeof geminiRecordingSchema>;

/** Google API keys start with "AIza"; no recording may contain one. */
export const googleApiKeyPattern = /AIza[0-9A-Za-z_-]{20,}/;
