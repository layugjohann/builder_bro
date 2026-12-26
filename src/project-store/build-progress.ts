import { z } from "zod";
import type { BuildPlan, HardwareItem, ShoppingListStockItem } from "@/engine";

/**
 * Which Parts of a Project's current Build Plan have been cut and which
 * Shopping List items have been bought. It belongs to one Build Plan, named by
 * `planFingerprint`, and is cleared whenever the Build Plan changes.
 */
export type BuildProgress = {
  /** The fingerprint of the Build Plan the ticks belong to, or `null` before anything is ticked. */
  planFingerprint: string | null;
  /** Ids of the Parts ticked as cut. */
  cutPartIds: string[];
  /** Ids of the Shopping List items ticked as bought (see `shoppingListItemId`). */
  boughtItemIds: string[];
};

export const buildProgressSchema = z
  .object({
    planFingerprint: z.string().nullable(),
    cutPartIds: z.array(z.string()),
    boughtItemIds: z.array(z.string()),
  })
  .strict() satisfies z.ZodType<BuildProgress>;

/** Build Progress with nothing ticked. */
export function emptyBuildProgress(): BuildProgress {
  return { planFingerprint: null, cutPartIds: [], boughtItemIds: [] };
}

/** A stable id for a Shopping List item: a Stock item by its Stock and length, a Hardware item by its id. */
export function shoppingListItemId(item: ShoppingListStockItem | HardwareItem): string {
  return "stockId" in item ? `stock:${item.stockId}:${item.length}` : `hardware:${item.id}`;
}

/** cyrb53: a fast, well-mixed 53-bit string hash. Not cryptographic; it only tells Build Plans apart. */
function hash(text: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/**
 * Names a Build Plan: two plans with the same Parts (names, Stock, sizes and
 * placements) and the same Shopping List get the same fingerprint. `null`
 * stands for "no Build Plan" (the Design has Build Errors).
 */
export function buildPlanFingerprint(plan: BuildPlan | null): string {
  if (!plan) return "no-build-plan";
  const content = JSON.stringify({
    parts: plan.parts.map((p) => [p.id, p.name, p.stockId, p.length, p.width, p.thickness, p.placement]),
    stock: plan.shoppingList.stock.map((s) => [s.stockId, s.kind, s.length, s.quantity]),
    hardware: plan.shoppingList.hardware.map((h) => [h.id, h.name, h.quantity]),
  });
  return `${hash(content)}-${content.length.toString(36)}`;
}

/**
 * The Build Progress as it applies to `plan`: unchanged when it belongs to
 * this Build Plan, and cleared when the Build Plan has changed since.
 */
export function buildProgressForPlan(progress: BuildProgress, plan: BuildPlan | null): BuildProgress {
  const planFingerprint = buildPlanFingerprint(plan);
  if (progress.planFingerprint === planFingerprint) return progress;
  return { planFingerprint, cutPartIds: [], boughtItemIds: [] };
}

/** True when anything is ticked. */
export function hasTicks(progress: BuildProgress): boolean {
  return progress.cutPartIds.length > 0 || progress.boughtItemIds.length > 0;
}

function setTicked(ids: string[], id: string, ticked: boolean): string[] {
  const without = ids.filter((i) => i !== id);
  return ticked ? [...without, id] : without;
}

/** Ticks (or unticks) a Part of `plan` as cut. */
export function setPartCut(progress: BuildProgress, plan: BuildPlan, partId: string, cut: boolean): BuildProgress {
  const current = buildProgressForPlan(progress, plan);
  return { ...current, cutPartIds: setTicked(current.cutPartIds, partId, cut) };
}

/** Ticks (or unticks) a Shopping List item of `plan`, by its `shoppingListItemId`, as bought. */
export function setShoppingListItemBought(
  progress: BuildProgress,
  plan: BuildPlan,
  itemId: string,
  bought: boolean,
): BuildProgress {
  const current = buildProgressForPlan(progress, plan);
  return { ...current, boughtItemIds: setTicked(current.boughtItemIds, itemId, bought) };
}

/** How much of `plan` is ticked off: "Cut `cut` of `parts`", "Bought `bought` of `items`". */
export function buildProgressSummary(progress: BuildProgress, plan: BuildPlan) {
  const current = buildProgressForPlan(progress, plan);
  const itemIds = [...plan.shoppingList.stock, ...plan.shoppingList.hardware].map(shoppingListItemId);
  return {
    cut: plan.parts.filter((p) => current.cutPartIds.includes(p.id)).length,
    parts: plan.parts.length,
    bought: itemIds.filter((id) => current.boughtItemIds.includes(id)).length,
    items: itemIds.length,
  };
}
