import { describe, expect, it } from "vitest";
import { geminiRequestTimeoutMs } from "@/interpreter/gemini";
import { maxDuration } from "./route";

const visionCallSeconds = 30;
const hobbyMaxDurationSeconds = 60;

describe("AI proxy timeout", () => {
  it("comfortably covers a 30 s vision call within Vercel Hobby's limit", () => {
    expect(maxDuration).toBeGreaterThanOrEqual(2 * visionCallSeconds);
    expect(maxDuration).toBeLessThanOrEqual(hobbyMaxDurationSeconds);
  });

  it("gives up on Gemini before the function is cut off, so the visitor sees why", () => {
    expect(geminiRequestTimeoutMs).toBeGreaterThan(visionCallSeconds * 1000);
    expect(geminiRequestTimeoutMs).toBeLessThan(maxDuration * 1000);
  });
});
