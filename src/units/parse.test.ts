import { describe, expect, it } from "vitest";
import { parseLength } from "./parse";

function mm(text: string, bareUnit?: "imperial" | "mm") {
  const result = parseLength(text, bareUnit);
  if (!result.ok) throw new Error(`expected "${text}" to parse, got: ${result.message}`);
  return result.mm;
}

describe("parseLength", () => {
  it("reads a bare number as inches by default", () => {
    expect(mm("36")).toBe(914.4);
  });

  it("reads a bare number as mm when mm is the chosen unit", () => {
    expect(mm("900", "mm")).toBe(900);
  });

  it("accepts inches with a unit", () => {
    expect(mm("36in")).toBe(914.4);
    expect(mm("36 in")).toBe(914.4);
    expect(mm('36"')).toBe(914.4);
    expect(mm("36 inches")).toBe(914.4);
    expect(mm("36in", "mm")).toBe(914.4);
  });

  it("accepts feet and inches", () => {
    // 3' 6" = 42" = 1066.8 mm.
    expect(mm(`3' 6"`)).toBe(1066.8);
    expect(mm(`3'6"`)).toBe(1066.8);
    expect(mm("3ft 6in")).toBe(1066.8);
    expect(mm("3 ft 6")).toBe(1066.8);
    expect(mm("3'")).toBe(914.4);
    expect(mm("3 ft", "mm")).toBe(914.4);
  });

  it("accepts inches with fractions", () => {
    // 35 7/16" = 35.4375" = 900.0625 mm, rounded to 0.1 mm.
    expect(mm("35 7/16")).toBe(900.1);
    expect(mm("35-7/16")).toBe(900.1);
    expect(mm('35 7/16"')).toBe(900.1);
    expect(mm("35 7/16", "mm")).toBe(900.1);
    expect(mm(`2' 11 1/2"`)).toBe(901.7);
    expect(mm("1/2")).toBe(12.7);
  });

  it("accepts decimal inches", () => {
    expect(mm("35.5in")).toBe(901.7);
  });

  it("accepts metric units", () => {
    expect(mm("900mm")).toBe(900);
    expect(mm("900 mm")).toBe(900);
    expect(mm("90 cm")).toBe(900);
    expect(mm("0.9m")).toBe(900);
    expect(mm("294.5 mm")).toBe(294.5);
  });

  it("ignores case and surrounding space", () => {
    expect(mm("  900 MM ")).toBe(900);
    expect(mm(" 36 IN")).toBe(914.4);
  });

  it.each(["", "   ", "abc", "36 apples", "3 6", "mm", "in", "'", "1/0", "--5", "36 in 2", "9OO mm"])(
    "rejects %j with a message",
    (text) => {
      const result = parseLength(text);
      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.message).toMatch(/length/i);
    },
  );

  it("rejects zero and negative lengths", () => {
    for (const text of ["0", "0 mm", "-5", "0' 0\""]) {
      const result = parseLength(text);
      expect(result.ok).toBe(false);
    }
  });

  it("accepts zero when allowed, e.g. for a flush overhang", () => {
    for (const text of ["0", "0 mm", "0' 0\""]) {
      expect(parseLength(text, "imperial", { allowZero: true })).toEqual({ ok: true, mm: 0 });
    }
  });
});
