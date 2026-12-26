import { readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { sampleProjects } from "./index";

const publicDir = fileURLToPath(new URL("../../public", import.meta.url));
const sources = readFileSync(`${publicDir}/samples/SOURCES.md`, "utf8");

describe("Sample Project Reference Images", () => {
  const withImage = sampleProjects.filter((p) => p.referenceImage !== null);
  const withoutImage = sampleProjects.filter((p) => p.referenceImage === null);

  it.each(withImage.map((p) => [p.name, p] as const))("%s has a credited, web-sized Reference Image", (_, sample) => {
    const image = sample.referenceImage;
    expect(image?.sourceUrl).toMatch(/^https:\/\//);
    expect(image?.licence).toMatch(/CC0|public domain/i);

    // The image ships with the app and is small enough for mobile data.
    const file = statSync(`${publicDir}${image?.src}`);
    expect(file.size).toBeLessThan(300 * 1024);

    // Its source and licence are recorded next to it too.
    const fileName = image?.src.split("/").pop() ?? "";
    const row = sources.split("\n").find((line) => line.includes(`\`${fileName}\``));
    expect(row).toContain(image?.sourceUrl);
    expect(row).toContain("CC0");
  });

  it.each(withoutImage.map((p) => [p.name, p] as const))("%s has a documented reason for having no Reference Image", (name) => {
    const note = sources.split("\n").find((line) => line.startsWith(`- ${name}: no Reference Image`));
    expect(note).toBeDefined();
  });
});
