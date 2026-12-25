import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { designSchema } from "@/engine";
import { couldNotInterpretReason, createInterpreter, fakeAnswers } from ".";
import { createGeminiProvider, GeminiError, toGeminiSchema } from "./gemini";
import { geminiRecordingSchema, googleApiKeyPattern } from "./gemini-recording";
import { proxyConfigFromEnv } from "./proxy/server-config";

const photo = { mimeType: "image/jpeg" as const, base64: "/9j/AAAA" };
const bookcaseSize = { width: 900, height: 1800, depth: 300 };
const testKey = "test-gemini-key";

/** A `generateContent` response body with this answer text, written by hand. */
const geminiBody = (text: string, extra: object = {}) => ({
  candidates: [{ content: { role: "model", parts: [{ text }] }, finishReason: "STOP", index: 0 }],
  modelVersion: "gemini-3.8-flash",
  ...extra,
});

type Sent = { url: string; init: RequestInit };

/** A fetch that answers each call with the next body (the last repeats) and records what was sent. No live API. */
function replayFetch(bodies: unknown[], status = 200) {
  const sent: Sent[] = [];
  const fetchImpl = (async (url: string, init: RequestInit) => {
    const body = bodies[Math.min(sent.length, bodies.length - 1)];
    sent.push({ url, init });
    return Response.json(body, { status });
  }) as typeof fetch;
  return { fetchImpl, sent };
}

const geminiInterpreter = (bodies: unknown[], status = 200) => {
  const replay = replayFetch(bodies, status);
  const provider = createGeminiProvider({ apiKey: testKey, model: "gemini-3.8-flash", fetchImpl: replay.fetchImpl });
  return { ...replay, interpreter: createInterpreter({ provider }) };
};

describe("Gemini adapter", () => {
  it("asks Gemini for JSON-schema output, with the photo and the prompt, keeping the key out of the URL", async () => {
    const { interpreter, sent } = geminiInterpreter([geminiBody(JSON.stringify(fakeAnswers.bookcase))]);

    const result = await interpreter.interpret(photo, bookcaseSize);

    expect(result.kind).toBe("design");
    expect(sent).toHaveLength(1);
    expect(sent[0].url).toBe(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
    );
    expect(sent[0].url).not.toContain(testKey);
    expect((sent[0].init.headers as Record<string, string>)["x-goog-api-key"]).toBe(testKey);
    const body = JSON.parse(sent[0].init.body as string);
    expect(body.generationConfig.responseMimeType).toBe("application/json");
    expect(body.generationConfig.responseJsonSchema).toMatchObject({ anyOf: expect.any(Array) });
    expect(body.contents[0].parts).toEqual([
      { inlineData: { mimeType: "image/jpeg", data: photo.base64 } },
      { text: expect.stringContaining("NEVER output a measurement") },
    ]);
  });

  it("sends a schema in the subset Gemini accepts", () => {
    const { interpreter } = geminiInterpreter([{}]);
    const schema = JSON.stringify(toGeminiSchema(interpreter.request(photo, bookcaseSize).responseSchema));

    for (const keyword of ['"$schema"', '"oneOf"', '"const"', '"not"', '"default"', '"exclusiveMinimum"']) {
      expect(schema).not.toContain(keyword);
    }
    expect(schema).toContain('"enum":["carcass"]');
  });

  it("joins the answer's text parts and leaves out thought parts", async () => {
    const answer = JSON.stringify(fakeAnswers.desk);
    const body = {
      candidates: [
        {
          content: {
            parts: [
              { text: "Thinking about the legs…", thought: true },
              { text: answer.slice(0, 20), thoughtSignature: "c2ln" },
              { text: answer.slice(20) },
            ],
          },
          finishReason: "STOP",
        },
      ],
    };
    const { interpreter } = geminiInterpreter([body]);

    const result = await interpreter.interpret(photo, { width: 1200, height: 750, depth: 600 });

    expect(result).toMatchObject({ kind: "design", ignoredFeatures: [] });
  });

  it("retries a cut-off answer, then returns Unsupported (couldn't interpret)", async () => {
    const cutOff = geminiBody('{"kind":"design","design":{"schema', {});
    (cutOff.candidates[0] as { finishReason: string }).finishReason = "MAX_TOKENS";
    const { interpreter, sent } = geminiInterpreter([cutOff]);

    const result = await interpreter.interpret(photo, bookcaseSize);

    expect(result).toEqual({ kind: "unsupported", reason: couldNotInterpretReason });
    expect(sent).toHaveLength(2);
  });

  it("retries an empty answer, then returns Unsupported (couldn't interpret)", async () => {
    const empty = { candidates: [{ content: { parts: [] }, finishReason: "MAX_TOKENS" }] };
    const { interpreter, sent } = geminiInterpreter([empty]);

    const result = await interpreter.interpret(photo, bookcaseSize);

    expect(result).toEqual({ kind: "unsupported", reason: couldNotInterpretReason });
    expect(sent).toHaveLength(2);
  });

  it("fails with a clear message when Gemini blocks the photo", async () => {
    const { interpreter } = geminiInterpreter([{ promptFeedback: { blockReason: "SAFETY" } }]);

    await expect(interpreter.interpret(photo, bookcaseSize)).rejects.toThrow(
      new GeminiError("Gemini blocked the photo (SAFETY)."),
    );
  });

  it("says the free quota is used up when Gemini answers 429", async () => {
    const { interpreter } = geminiInterpreter(
      [{ error: { code: 429, status: "RESOURCE_EXHAUSTED", message: "Quota exceeded" } }],
      429,
    );

    await expect(interpreter.interpret(photo, bookcaseSize)).rejects.toThrow(/free Gemini quota is used up/);
  });

  it("is chosen purely through configuration, as is the Fake", async () => {
    const { fetchImpl, sent } = replayFetch([geminiBody(JSON.stringify(fakeAnswers.desk))]);
    const env = { GEMINI_MODEL: "gemini-test-model" };

    const gemini = await proxyConfigFromEnv({ ...env, INTERPRETER_ADAPTER: "gemini" }, fetchImpl)
      .createProvider(testKey)
      .generate(createInterpreter({ provider: { generate: async () => "" } }).request(photo, bookcaseSize));
    const fake = await proxyConfigFromEnv({ ...env, INTERPRETER_ADAPTER: "fake" }, fetchImpl)
      .createProvider(testKey)
      .generate(createInterpreter({ provider: { generate: async () => "" } }).request(photo, bookcaseSize));

    expect(JSON.parse(gemini)).toEqual(fakeAnswers.desk);
    expect(sent).toHaveLength(1);
    expect(sent[0].url).toContain("/models/gemini-test-model:generateContent");
    expect(JSON.parse(fake)).toEqual(fakeAnswers.bookcase);
    expect(() => proxyConfigFromEnv({ INTERPRETER_ADAPTER: "claude" }).createProvider(testKey)).toThrow(
      /Unknown INTERPRETER_ADAPTER/,
    );
  });
});

const recordingsDir = new URL("./gemini-recordings/", import.meta.url);
const recordingFiles = readdirSync(recordingsDir).filter((f) => f.endsWith(".json")).sort();

describe("recorded Gemini responses", () => {
  if (recordingFiles.length < 4) {
    it.todo(
      `record at least 4 real responses (bookcase, desk, an unsupported chair, one with doors) with npm run record:gemini; ${recordingFiles.length} so far`,
    );
  }

  it.each(recordingFiles)("%s holds no API key", (file) => {
    const text = readFileSync(new URL(file, recordingsDir), "utf8");
    expect(text).not.toMatch(googleApiKeyPattern);
    expect(text).not.toMatch(/[?&]key=/);
  });

  it.each(recordingFiles)("%s replays through the Gemini adapter to the expected result", async (file) => {
    const recording = geminiRecordingSchema.parse(JSON.parse(readFileSync(new URL(file, recordingsDir), "utf8")));
    const { interpreter, sent } = geminiInterpreter([recording.response]);

    const result = await interpreter.interpret(photo, recording.targetDimensions);

    if (recording.knownFailure) {
      // A known schema mismatch is handled: retried once, then "couldn't interpret".
      expect(result).toEqual({ kind: "unsupported", reason: couldNotInterpretReason });
      expect(sent).toHaveLength(2);
      return;
    }
    expect(sent).toHaveLength(1);
    expect(result.kind).toBe(recording.expect.kind);
    if (result.kind === "design" && recording.expect.kind === "design") {
      expect(designSchema.safeParse(result.design).success).toBe(true);
      for (const feature of recording.expect.ignoredFeatures) expect(result.ignoredFeatures).toContain(feature);
    }
    if (result.kind === "unsupported") expect(result.reason).not.toBe(couldNotInterpretReason);
  });
});
