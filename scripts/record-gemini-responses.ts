/**
 * Records real Gemini responses for representative photos, for the replay
 * tests in `src/interpreter/gemini.test.ts`. This calls the live API, so it
 * is never part of `npm run test`. Run it by hand:
 *
 *   npm run record:gemini
 *
 * It reads `GEMINI_API_KEY` (and `GEMINI_MODEL`) from the environment or
 * `.env.local`. The photos default to the two Sample Project images; add more with
 * `RECORD_PHOTOS`, a comma-separated list of `name=path=expect[=WxHxD]`, where
 * `expect` is `design`, `unsupported` or `design+doors` (or `+drawers`), and
 * WxHxD are Target Dimensions in mm. Photos must already be ≤1568 px on the
 * long edge (JPEG, PNG or WebP). For example:
 *
 *   RECORD_PHOTOS="chair=$HOME/Pictures/chair.jpg=unsupported,cabinet=$HOME/Pictures/cabinet.jpg=design+doors" \
 *     npm run record:gemini
 *
 * Each response is written to `src/interpreter/gemini-recordings/<name>.json`.
 * The key is sent in a header, never in the body or URL, and every recording
 * is checked for keys before it is written.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { extname, resolve } from "node:path";
import { it } from "vitest";
import { createInterpreter } from "@/interpreter";
import { createGeminiProvider, defaultGeminiModel } from "@/interpreter/gemini";
import { googleApiKeyPattern, type GeminiRecording } from "@/interpreter/gemini-recording";
import type { ReferenceImageData } from "@/interpreter/types";

const root = resolve(__dirname, "..");
const outDir = resolve(root, "src/interpreter/gemini-recordings");

const defaultPhotos = [
  "bookcase=public/samples/bookcase.webp=design=900x1800x300",
  "desk=public/samples/desk.webp=design=1200x750x600",
];

const mimeTypes: Record<string, ReferenceImageData["mimeType"]> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

function parsePhoto(spec: string) {
  const [name, path, expectSpec = "design", size = "900x1800x300"] = spec.split("=").map((s) => s.trim());
  if (!name || !path || !/^[a-z0-9-]+$/.test(name)) throw new Error(`Bad photo "${spec}": use name=path=expect[=WxHxD].`);
  const [kind, ...ignored] = expectSpec.split("+");
  if (kind !== "design" && kind !== "unsupported") throw new Error(`Bad expectation "${expectSpec}" for ${name}.`);
  const [width, height, depth] = size.split("x").map(Number);
  if (![width, height, depth].every((n) => n > 0)) throw new Error(`Bad Target Dimensions "${size}" for ${name}.`);
  const expect: GeminiRecording["expect"] =
    kind === "design" ? { kind, ignoredFeatures: ignored } : { kind: "unsupported" };
  return { name, path, expect, targetDimensions: { width, height, depth } };
}

it("records real Gemini responses", { timeout: 10 * 60_000 }, async () => {
  if (existsSync(resolve(root, ".env.local"))) process.loadEnvFile(resolve(root, ".env.local"));
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) throw new Error("Set GEMINI_API_KEY (or add it to .env.local) to record.");
  const model = process.env.GEMINI_MODEL?.trim() || defaultGeminiModel;
  const extra = process.env.RECORD_PHOTOS?.split(",").filter((s) => s.trim()) ?? [];
  const photos = [...defaultPhotos, ...extra].map(parsePhoto);

  for (const [i, photo] of photos.entries()) {
    // The free tier allows 5 requests a minute.
    if (i > 0) await new Promise((r) => setTimeout(r, 13_000));
    const path = resolve(root, photo.path);
    const mimeType = mimeTypes[extname(path).toLowerCase()];
    if (!mimeType) throw new Error(`${photo.path}: use a JPEG, PNG or WebP photo.`);
    const image: ReferenceImageData = { mimeType, base64: readFileSync(path).toString("base64") };

    let rawBody: unknown;
    const recordingFetch: typeof fetch = async (input, init) => {
      const response = await fetch(input, init);
      rawBody = await response.clone().json().catch(() => undefined);
      return response;
    };
    const provider = createGeminiProvider({ apiKey, model, fetchImpl: recordingFetch });
    const request = createInterpreter({ provider }).request(image, photo.targetDimensions);
    try {
      await provider.generate(request);
    } catch (error) {
      console.warn(`${photo.name}: Gemini failed (${error instanceof Error ? error.message : error}); recording it anyway.`);
    }
    if (rawBody === undefined) throw new Error(`${photo.name}: Gemini sent no JSON body.`);

    const recording: GeminiRecording = {
      name: photo.name,
      photo: photo.path,
      model,
      recordedAt: new Date().toISOString(),
      targetDimensions: photo.targetDimensions,
      expect: photo.expect,
      response: rawBody,
    };
    const text = `${JSON.stringify(recording, null, 2).split(apiKey).join("[redacted]")}\n`;
    if (googleApiKeyPattern.test(text)) throw new Error(`${photo.name}: the recording contains an API key; not written.`);
    writeFileSync(resolve(outDir, `${photo.name}.json`), text);
    console.log(`Recorded ${photo.name} → src/interpreter/gemini-recordings/${photo.name}.json`);
  }
});
