import { describe, expect, it } from "vitest";
import { exampleADesign, exampleATargetDimensions } from "@/samples/example-a";
import { exampleCFixedBayDesign, exampleCTooTallTargetDimensions } from "@/samples/example-c";
import {
  buildPlan,
  defaultSettings,
  defaultStockCatalog,
  type BayMode,
  type BuildPlan,
  type BuildPlanResult,
  type Design,
  type TargetDimensions,
} from "@/engine";

function build(design: Design = exampleADesign, target: TargetDimensions = exampleATargetDimensions): BuildPlanResult {
  return buildPlan(design, target, defaultStockCatalog, defaultSettings);
}

function planFor(design?: Design, target?: TargetDimensions): BuildPlan {
  const result = build(design, target);
  if (!result.ok) throw new Error(JSON.stringify(result.errors));
  return result.plan;
}

function errorsFor(design?: Design, target?: TargetDimensions) {
  const result = build(design, target);
  if (result.ok) throw new Error("expected Build Errors");
  expect(result).not.toHaveProperty("plan");
  return result.errors;
}

/** Example A with the given Bay modes on its Carcass, bottom to top. */
function withBays(bays: BayMode[]): Design {
  return {
    ...exampleADesign,
    assemblies: exampleADesign.assemblies.map((c) => ({ ...c, params: { ...c.params, bays } })),
  };
}

const shelfZ = (plan: BuildPlan) =>
  ["Shelf 1", "Shelf 2", "Shelf 3"].map((name) => plan.parts.find((p) => p.name === name)!.placement.min.z);

// Example A: 18 mm carcass, interior height 1800 − 2·18 = 1764, 3 Shelves take 3·18 = 54.
const t = 18;
const interiorHeight = 1764;
const shelves = 3 * t;

describe("Bay modes", () => {
  it("treats explicit even Bays exactly like the default", () => {
    const even: BayMode = { mode: "even" };
    expect(planFor(withBays([even, even, even, even])).parts).toEqual(planFor().parts);
  });

  it("subtracts fixed Bays first, then splits the rest by weight with even counting as 1", () => {
    // Bottom to top: fixed 330, ratio 2, even, ratio 1.
    const plan = planFor(withBays([{ mode: "fixed", size: 330 }, { mode: "ratio", weight: 2 }, { mode: "even" }, { mode: "ratio", weight: 1 }]));
    const rest = interiorHeight - shelves - 330; // 1380
    const unit = rest / (2 + 1 + 1); // 345
    const bays = [330, 2 * unit, unit, unit]; // 330, 690, 345, 345
    expect(rest).toBe(1380);
    expect(bays).toEqual([330, 690, 345, 345]);
    // Shelf n sits on Bay n: z = 18 + Bays below + Shelves below.
    const expected = [t + 330, t + 330 + t + 690, t + 330 + t + 690 + t + 345]; // 348, 1056, 1419
    expect(expected).toEqual([348, 1056, 1419]);
    expect(shelfZ(plan)).toEqual(expected);
    // The last Bay fills up to the Top, at 1800 − 18 = 1782.
    expect(1419 + t + 345).toBe(1782);
  });

  it("sizes Bays with unequal ratios, leaving missing Bays even", () => {
    // Bays: ratio 3, ratio 0.5, then two even (weight 1 each): total weight 5.5.
    const plan = planFor(withBays([{ mode: "ratio", weight: 3 }, { mode: "ratio", weight: 0.5 }]));
    const unit = (interiorHeight - shelves) / 5.5; // 1710 / 5.5 = 310.909…
    const z1 = t + 3 * unit; // 950.73 → 950.7
    const z2 = z1 + t + 0.5 * unit; // 1124.18 → 1124.2
    const z3 = z2 + t + unit; // 1453.09 → 1453.1
    expect(shelfZ(plan)).toEqual([950.7, 1124.2, 1453.1]);
    expect([z1, z2, z3].map((v) => Math.round(v * 10) / 10)).toEqual([950.7, 1124.2, 1453.1]);
  });

  it("accepts all-fixed Bays that fill the interior exactly", () => {
    const bay: BayMode = { mode: "fixed", size: 427.5 };
    expect(shelfZ(planFor(withBays([bay, bay, bay, bay])))).toEqual([445.5, 891, 1336.5]);
  });

  it("returns a Build Error when every Bay is fixed but they don't fill the interior", () => {
    const bay: BayMode = { mode: "fixed", size: 400 };
    const [error] = errorsFor(withBays([bay, bay, bay, bay]));
    expect(error.code).toBe("fixed-bays-underfill");
    expect(error.message).toContain("1600 mm");
    expect(error.message).toContain("1764 mm");
  });

  it("returns a Build Error when fixed Bays leave no room for the other Bays", () => {
    const [error] = errorsFor(withBays([{ mode: "fixed", size: interiorHeight - shelves }]));
    expect(error.code).toBe("bays-exceed-space");
  });

  it("returns a Build Error naming the Carcass when more Bay sizes are set than it has Bays", () => {
    const even: BayMode = { mode: "even" };
    const [error] = errorsFor(withBays([even, even, even, even, even]));
    expect(error.code).toBe("invalid-design");
    expect(error.message).toContain("Carcass has 4 Bays");
  });

  it("rejects a non-positive fixed size or weight as an invalid Design", () => {
    expect(errorsFor(withBays([{ mode: "fixed", size: 0 }]))[0].code).toBe("invalid-design");
    expect(errorsFor(withBays([{ mode: "ratio", weight: -1 }]))[0].code).toBe("invalid-design");
  });
});

describe("Build Warnings", () => {
  it("Example A: shelf sag on all 3 Shelves (864 > 800) and tip-over (1800 ≥ 4 · 300)", () => {
    const plan = planFor();
    const shelfIds = ["Shelf 1", "Shelf 2", "Shelf 3"].map((name) => plan.parts.find((p) => p.name === name)!.id);
    const sag = plan.warnings.filter((w) => w.rule === "shelf-sag");
    expect(sag.map((w) => w.partIds)).toEqual(shelfIds.map((id) => [id]));
    sag.forEach((w, i) => {
      expect(w.message).toContain(`Shelf ${i + 1}`);
      expect(w.message).toContain("864 mm");
    });
    const tip = plan.warnings.filter((w) => w.rule === "tip-over");
    expect(tip).toHaveLength(1);
    expect(tip[0].message).toContain("Anchor it to the wall");
    expect(plan.warnings).toHaveLength(4);
  });

  it("does not warn of sag for a span of exactly 800 mm", () => {
    // Inner width = 836 − 2·18 = 800.
    const plan = planFor(exampleADesign, { ...exampleATargetDimensions, width: 836 });
    expect(plan.warnings.filter((w) => w.rule === "shelf-sag")).toEqual([]);
  });

  it("measures shelf sag across the span between the sides, not along a deeper Shelf's length", () => {
    // Inner width = 300 − 2·18 = 264 between the sides; the Shelves are 1000 − 5.5 = 994.5 deep.
    const plan = planFor(exampleADesign, { width: 300, height: 900, depth: 1000 });
    expect(plan.warnings.filter((w) => w.rule === "shelf-sag")).toEqual([]);
  });

  it("warns of tip-over only when height ≥ 4 × depth and height > 1000", () => {
    const rules = (target: TargetDimensions) => planFor(exampleADesign, target).warnings.map((w) => w.rule);
    expect(rules({ width: 900, height: 1800, depth: 451 })).not.toContain("tip-over"); // 1800 < 1804
    expect(rules({ width: 900, height: 1000, depth: 250 })).not.toContain("tip-over"); // not > 1000
    expect(rules({ width: 900, height: 1200, depth: 300 })).toContain("tip-over"); // 1200 ≥ 1200
  });

  it("warns that a Bay under 100 mm high is too small, naming the Bay", () => {
    const plan = planFor(withBays([{ mode: "fixed", size: 80 }]));
    const small = plan.warnings.filter((w) => w.rule === "bay-too-small");
    expect(small).toHaveLength(1);
    expect(small[0].message).toContain("Bay 1");
    expect(small[0].message).toContain("80 mm high");
  });

  it("does not warn for a Bay of exactly 100 mm", () => {
    const plan = planFor(withBays([{ mode: "fixed", size: 100 }]));
    expect(plan.warnings.filter((w) => w.rule === "bay-too-small")).toEqual([]);
  });

  it("warns for every Bay when the depth makes them under 100 mm deep", () => {
    // Carcass depth = 105 − 5.5 = 99.5 for every Bay.
    const plan = planFor(exampleADesign, { width: 900, height: 1000, depth: 105 });
    const small = plan.warnings.filter((w) => w.rule === "bay-too-small");
    expect(small.map((w) => w.message.match(/Bay \d/)?.[0])).toEqual(["Bay 1", "Bay 2", "Bay 3", "Bay 4"]);
    for (const w of small) expect(w.message).toContain("99.5 mm deep");
  });

  it("never block a Build Plan", () => {
    const result = build(withBays([{ mode: "fixed", size: 50 }]));
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.plan.warnings.length).toBeGreaterThan(0);
      expect(result.plan.cutList.length).toBeGreaterThan(0);
    }
  });
});

describe("Build Errors", () => {
  it("Example C: at 2600 mm tall, the Side exceeds the 3/4\" plywood sheet length (2440)", () => {
    const errors = errorsFor(exampleADesign, exampleCTooTallTargetDimensions);
    const side = errors.find((e) => e.code === "part-exceeds-stock" && e.message.startsWith("Side"));
    expect(side?.message).toContain("2600 mm long");
    expect(side?.message).toContain('Plywood 3/4"');
    expect(side?.message).toContain("2440 mm");
  });

  it("Example C: one Bay fixed at 1800 exceeds the 1764 mm interior height", () => {
    const errors = errorsFor(exampleCFixedBayDesign);
    expect(errors).toHaveLength(1);
    expect(errors[0].code).toBe("bays-exceed-space");
    expect(errors[0].message).toContain("Fixed Bays total 1800 mm");
    expect(errors[0].message).toContain("1764 mm of interior height");
  });

  it("returns a Build Error naming each Part with a non-positive dimension", () => {
    // Inner width = 30 − 2·18 = −6: the Top, Bottom and every Shelf can't be cut.
    const errors = errorsFor(exampleADesign, { ...exampleATargetDimensions, width: 30 });
    expect(errors.every((e) => e.code === "non-positive-dimension")).toBe(true);
    expect(errors.map((e) => e.message.match(/^(Shelf \d|\w+)/)?.[0])).toEqual([
      "Bottom",
      "Top",
      "Shelf 1",
      "Shelf 2",
      "Shelf 3",
    ]);
    expect(errors[0].message).toContain("-6 mm");
  });

  it("returns a Build Error when the Shelves leave no interior height for the Bays", () => {
    // Interior height 90 − 36 = 54, all taken by 3 Shelves.
    const [error] = errorsFor(exampleADesign, { width: 900, height: 90, depth: 300 });
    expect(error.code).toBe("bays-exceed-space");
    expect(error.message).toContain("3 Shelves take 54 mm");
  });

  it("returns a Build Error naming the Assembly and the unknown Stock", () => {
    const design: Design = {
      ...exampleADesign,
      assemblies: exampleADesign.assemblies.map((c) => ({
        ...c,
        children: c.children?.map((child) =>
          child.assembly === "back-panel" ? { ...child, params: { ...child.params, stockId: "hardboard" } } : child,
        ),
      })),
    };
    const [error] = errorsFor(design);
    expect(error.code).toBe("unknown-stock");
    expect(error.message).toContain("Back Panel");
    expect(error.message).toContain('"hardboard"');
  });

  it("are plain language: no codes, NaN or undefined in any message", () => {
    const all = [
      ...errorsFor(exampleADesign, exampleCTooTallTargetDimensions),
      ...errorsFor(exampleCFixedBayDesign),
      ...errorsFor(exampleADesign, { ...exampleATargetDimensions, width: 30 }),
      ...planFor(withBays([{ mode: "fixed", size: 80 }])).warnings,
    ];
    for (const { message } of all) expect(message).not.toMatch(/NaN|undefined|null|[a-z]+-[a-z]+-[a-z]+/);
  });
});
