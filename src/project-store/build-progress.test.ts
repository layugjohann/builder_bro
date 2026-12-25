import { describe, expect, it } from "vitest";
import { buildPlan, defaultSettings, defaultStockCatalog, type BuildPlan, type Design, type TargetDimensions } from "@/engine";
import { exampleADesign, exampleATargetDimensions } from "@/samples/example-a";
import {
  buildProgressForPlan,
  buildProgressSummary,
  emptyBuildProgress,
  hasTicks,
  setPartCut,
  setShoppingListItemBought,
  shoppingListItemId,
  type BuildProgress,
} from "./index";

function planFor(
  design: Design = exampleADesign,
  targetDimensions: TargetDimensions = exampleATargetDimensions,
  stockCatalog = defaultStockCatalog,
  kerf = defaultSettings.kerf,
): BuildPlan | null {
  const result = buildPlan(design, targetDimensions, stockCatalog, { ...defaultSettings, kerf });
  return result.ok ? result.plan : null;
}

const plan = planFor()!;
const glue = shoppingListItemId(plan.shoppingList.hardware.find((h) => h.id.includes("glue"))!);
const plywood = shoppingListItemId(plan.shoppingList.stock[0]);

/** Example A with the two Sides cut and the glue bought. */
function ticked(): BuildProgress {
  let progress = emptyBuildProgress();
  for (const side of plan.parts.filter((p) => p.cutListName === "Side")) progress = setPartCut(progress, plan, side.id, true);
  return setShoppingListItemBought(progress, plan, glue, true);
}

describe("Build Progress", () => {
  it("starts with nothing ticked", () => {
    expect(hasTicks(emptyBuildProgress())).toBe(false);
    expect(buildProgressSummary(emptyBuildProgress(), plan)).toEqual({
      cut: 0,
      parts: 8, // 2 Sides, Top, Bottom, 3 Shelves and the Back Panel
      bought: 0,
      items: plan.shoppingList.stock.length + plan.shoppingList.hardware.length,
    });
  });

  it("ticks and unticks Parts and Shopping List items", () => {
    const progress = ticked();
    expect(hasTicks(progress)).toBe(true);
    expect(buildProgressSummary(progress, plan)).toMatchObject({ cut: 2, parts: 8, bought: 1 });

    const sideId = progress.cutPartIds[0];
    const untickedSide = setPartCut(progress, plan, sideId, false);
    expect(untickedSide.cutPartIds).not.toContain(sideId);
    expect(buildProgressSummary(untickedSide, plan)).toMatchObject({ cut: 1, bought: 1 });

    const untickedGlue = setShoppingListItemBought(untickedSide, plan, glue, false);
    expect(buildProgressSummary(untickedGlue, plan)).toMatchObject({ cut: 1, bought: 0 });
  });

  it("ticking the same thing twice counts once", () => {
    const twice = setShoppingListItemBought(setPartCut(ticked(), plan, plan.parts[0].id, true), plan, plywood, true);
    const again = setShoppingListItemBought(setPartCut(twice, plan, plan.parts[0].id, true), plan, plywood, true);
    expect(buildProgressSummary(again, plan)).toEqual(buildProgressSummary(twice, plan));
  });

  it("keeps the ticks when an edit produces an identical Build Plan", () => {
    const progress = ticked();
    const samePlan = planFor(structuredClone(exampleADesign), { ...exampleATargetDimensions })!;
    expect(buildProgressForPlan(progress, samePlan)).toEqual(progress);
  });

  it("clears every tick when a Design change produces a different Build Plan", () => {
    const twoShelves: Design = structuredClone(exampleADesign);
    twoShelves.assemblies[0].children!.splice(0, 1);
    const cleared = buildProgressForPlan(ticked(), planFor(twoShelves));
    expect(hasTicks(cleared)).toBe(false);
  });

  it("clears every tick when the Target Dimensions change the Build Plan", () => {
    const wider = planFor(exampleADesign, { ...exampleATargetDimensions, width: 1000 });
    expect(hasTicks(buildProgressForPlan(ticked(), wider))).toBe(false);
  });

  it("clears every tick when a Stock Catalog change produces a different Build Plan", () => {
    const thinner = defaultStockCatalog.map((s) => (s.id === "plywood-3/4" ? { ...s, thickness: 17.5 } : s));
    expect(hasTicks(buildProgressForPlan(ticked(), planFor(exampleADesign, exampleATargetDimensions, thinner)))).toBe(false);
  });

  it("clears every tick when the Design has Build Errors and there is no Build Plan", () => {
    const tooTall = planFor(exampleADesign, { ...exampleATargetDimensions, height: 2600 });
    expect(tooTall).toBeNull();
    expect(hasTicks(buildProgressForPlan(ticked(), tooTall))).toBe(false);
  });

  it("ticks made after the Build Plan changed belong to the new Build Plan", () => {
    const wider = planFor(exampleADesign, { ...exampleATargetDimensions, width: 1000 })!;
    const progress = setPartCut(ticked(), wider, wider.parts[0].id, true);
    expect(buildProgressSummary(progress, wider)).toMatchObject({ cut: 1, bought: 0 });
    expect(buildProgressSummary(progress, plan)).toMatchObject({ cut: 0, bought: 0 });
  });
});
