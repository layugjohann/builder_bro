import { afterEach, describe, expect, it, vi } from "vitest";
import { createFakeProvider } from "../fake";
import { fakeAnswers } from "../fixtures";
import type { InterpreterProvider } from "../types";
import { handleInterpretRequest, type ProxyConfig } from "./handler";
import { ownerPasscodeHeader, visitorApiKeyHeader } from "./protocol";
import { createProxyProvider, AiProxyError } from "./client";

const serverKey = "server-secret-key";
const passcode = "owner-passcode";
const visitorKey = "visitor-secret-key";

const body = {
  prompt: "Interpret this photo.",
  responseSchema: { type: "object" },
  image: { mimeType: "image/jpeg", base64: "/9j/AAAA" },
};

function proxyRequest(headers: Record<string, string>, payload: unknown = body) {
  return new Request("http://localhost/api/interpret", {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(payload),
  });
}

/** A proxy config that records which API key each provider was built with. */
function recordingConfig(provider: InterpreterProvider = createFakeProvider([fakeAnswers.bookcase])) {
  const keysUsed: string[] = [];
  const logs: string[] = [];
  const config: ProxyConfig = {
    serverApiKey: serverKey,
    ownerPasscode: passcode,
    createProvider(apiKey) {
      keysUsed.push(apiKey);
      return provider;
    },
    log: (message) => logs.push(message),
  };
  return { config, keysUsed, logs };
}

describe("AI proxy", () => {
  afterEach(() => vi.restoreAllMocks());

  it("rejects a request with no passcode and no visitor key, without calling the AI", async () => {
    const { config, keysUsed } = recordingConfig();

    const response = await handleInterpretRequest(proxyRequest({}), config);

    expect(response.status).toBe(401);
    expect(await response.json()).toMatchObject({ ok: false, code: "no-ai-access" });
    expect(keysUsed).toEqual([]);
  });

  it("uses a visitor's own key and never logs it", async () => {
    const consoleCalls = [vi.spyOn(console, "log"), vi.spyOn(console, "error"), vi.spyOn(console, "warn"), vi.spyOn(console, "info")];
    const { config, keysUsed, logs } = recordingConfig();

    const response = await handleInterpretRequest(proxyRequest({ [visitorApiKeyHeader]: visitorKey }), config);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, text: JSON.stringify(fakeAnswers.bookcase) });
    expect(keysUsed).toEqual([visitorKey]);
    expect(logs.join("\n")).not.toContain(visitorKey);
    for (const spy of consoleCalls) expect(JSON.stringify(spy.mock.calls)).not.toContain(visitorKey);
  });

  it("never logs or returns a visitor key, even when the provider's error contains it", async () => {
    const failing: InterpreterProvider = {
      generate: async () => {
        throw new Error(`401 from https://ai.example/v1/generate?key=${visitorKey}`);
      },
    };
    const { config, logs } = recordingConfig(failing);

    const response = await handleInterpretRequest(proxyRequest({ [visitorApiKeyHeader]: visitorKey }), config);

    expect(response.status).toBe(502);
    expect(logs).toHaveLength(1);
    expect(logs[0]).toContain("[redacted]");
    expect(logs[0]).not.toContain(visitorKey);
    expect(await response.text()).not.toContain(visitorKey);
  });

  it("uses the server's key when the request carries the correct owner passcode", async () => {
    const { config, keysUsed } = recordingConfig();

    const response = await handleInterpretRequest(proxyRequest({ [ownerPasscodeHeader]: passcode }), config);

    expect(response.status).toBe(200);
    expect(keysUsed).toEqual([serverKey]);
  });

  it("rejects a wrong owner passcode instead of using the server's key", async () => {
    const { config, keysUsed } = recordingConfig();

    const response = await handleInterpretRequest(proxyRequest({ [ownerPasscodeHeader]: "guess" }), config);

    expect(response.status).toBe(403);
    expect(await response.json()).toMatchObject({ ok: false, code: "wrong-passcode" });
    expect(keysUsed).toEqual([]);
  });

  it("says the server has no key, not that the passcode is wrong, when only the key is missing", async () => {
    const { config, keysUsed } = recordingConfig();

    const response = await handleInterpretRequest(proxyRequest({ [ownerPasscodeHeader]: passcode }), {
      ...config,
      serverApiKey: undefined,
    });

    expect(response.status).toBe(503);
    const answer = await response.json();
    expect(answer).toMatchObject({ ok: false, code: "no-ai-access" });
    expect(answer.message).toContain("no Gemini key");
    expect(keysUsed).toEqual([]);
  });

  it("never uses the server's key when no owner passcode is configured", async () => {
    const { config, keysUsed } = recordingConfig();
    const response = await handleInterpretRequest(proxyRequest({ [ownerPasscodeHeader]: "" }), {
      ...config,
      ownerPasscode: undefined,
    });

    expect(response.status).toBe(401);
    expect(keysUsed).toEqual([]);
  });

  it("rejects a body that isn't an Interpreter request", async () => {
    const { config, keysUsed } = recordingConfig();

    const response = await handleInterpretRequest(
      proxyRequest({ [visitorApiKeyHeader]: visitorKey }, { prompt: "hi" }),
      config,
    );

    expect(response.status).toBe(400);
    expect(keysUsed).toEqual([]);
  });

  it("is reached by the browser's proxy client, which sends the visitor key in a header", async () => {
    const { config, keysUsed } = recordingConfig();
    const fetchThroughProxy = (async (_url: string, init: RequestInit) =>
      handleInterpretRequest(new Request("http://localhost/api/interpret", init), config)) as typeof fetch;

    const text = await createProxyProvider({ visitorApiKey: visitorKey }, fetchThroughProxy).generate(
      body as Parameters<InterpreterProvider["generate"]>[0],
    );
    await expect(createProxyProvider({}, fetchThroughProxy).generate(body as never)).rejects.toEqual(
      new AiProxyError("no-ai-access", "Add a Gemini key in Settings to read photos."),
    );

    expect(JSON.parse(text)).toEqual(fakeAnswers.bookcase);
    expect(keysUsed).toEqual([visitorKey]);
  });
});
