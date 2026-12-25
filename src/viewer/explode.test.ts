import { describe, expect, it } from "vitest";
import { buildPlan, defaultSettings, defaultStockCatalog, type BuildPlan } from "@/engine";
import { exampleADesign, exampleATargetDimensions } from "@/samples/example-a";
import { exampleBDesign, exampleBTargetDimensions } from "@/samples/example-b";
import { explodeOffsets } from "./explode";

function plan(design: typeof exampleADesign, target: typeof exampleATargetDimensions): BuildPlan {
  const result = buildPlan(design, target, defaultStockCatalog, defaultSettings);
  if (!result.ok) throw new Error("expected a Build Plan");
  return result.plan;
}

const byName = (p: BuildPlan, name: string) => {
  const part = p.parts.find((x) => x.name === name);
  if (!part) throw new Error(`no Part named ${name}`);
  return part;
};

describe("explodeOffsets", () => {
  it("moves each Part away from the centre of the piece, along the line through its own centre", () => {
    const p = plan(exampleADesign, exampleATargetDimensions);
    const offsets = explodeOffsets(p.parts, 0.5);
    // Example A spans 900 × 300 × 1800, so the centre is (450, 150, 900).
    // Left Side's centre is (9, 147.25, 900); Back Panel's is (450, 297.25, 900).
    const left = offsets.get(byName(p, "Left Side").id)!;
    expect(left.x).toBeCloseTo((9 - 450) * 0.5);
    expect(left.y).toBeCloseTo((147.25 - 150) * 0.5);
    expect(left.z).toBeCloseTo(0);
    const back = offsets.get(byName(p, "Back Panel").id)!;
    expect(back.x).toBeCloseTo(0);
    expect(back.y).toBeCloseTo((297.25 - 150) * 0.5);
    expect(back.z).toBeCloseTo(0);
  });

  it("separates stacked Parts and keeps their order", () => {
    const p = plan(exampleADesign, exampleATargetDimensions);
    const offsets = explodeOffsets(p.parts, 0.5);
    const zs = p.parts
      .filter((part) => part.placement.size.z === 18)
      .map((part) => part.placement.min.z + offsets.get(part.id)!.z)
      .sort((a, b) => a - b);
    const gaps = zs.slice(1).map((z, i) => z - zs[i]);
    // Bays are 427.5 high with 18 mm Parts, so Parts start 445.5 apart; exploded, 1.5× that.
    for (const gap of gaps) expect(gap).toBeCloseTo(445.5 * 1.5);
  });

  it("lifts the Top of a desk and spreads its legs outward", () => {
    const p = plan(exampleBDesign, exampleBTargetDimensions);
    const offsets = explodeOffsets(p.parts);
    const top = p.parts.find((part) => part.placement.min.z === 732)!;
    expect(offsets.get(top.id)!.z).toBeGreaterThan(0);
    const legs = p.parts.filter((part) => part.placement.size.z === 732);
    expect(legs).toHaveLength(4);
    for (const leg of legs) {
      const o = offsets.get(leg.id)!;
      expect(Math.sign(o.x)).toBe(leg.placement.min.x < 600 ? -1 : 1);
      expect(Math.sign(o.y)).toBe(leg.placement.min.y < 300 ? -1 : 1);
    }
  });
});
