import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const eslint = new ESLint({ cwd: process.cwd() });

async function engineLintErrors(code: string, filePath = "src/engine/probe.ts") {
  const [result] = await eslint.lintText(code, { filePath });
  return result.messages.filter((m) => m.severity === 2).map((m) => m.ruleId);
}

describe("Engine boundary lint rule (ADR-0004)", () => {
  it.each([
    ['import { useState } from "react";\nexport const s = useState;', "no-restricted-imports"],
    ['import Link from "next/link";\nexport const l = Link;', "no-restricted-imports"],
    ['import { createRoot } from "react-dom/client";\nexport const c = createRoot;', "no-restricted-imports"],
    ["export const w = window.innerWidth;", "no-restricted-globals"],
    ['export const d = document.createElement("div");', "no-restricted-globals"],
    ['export const db = indexedDB.open("x");', "no-restricted-globals"],
    ['export const f = fetch("/api");', "no-restricted-globals"],
  ])("fails for %s", async (code, rule) => {
    expect(await engineLintErrors(code)).toContain(rule);
  });

  it("passes for plain TypeScript in the Engine", async () => {
    expect(await engineLintErrors('import { z } from "zod";\nexport const n = z.number();')).toEqual([]);
  });

  it("does not apply outside the Engine", async () => {
    expect(await engineLintErrors("export const w = window.innerWidth;", "src/app/probe.ts")).toEqual([]);
  });
}, 30_000);
