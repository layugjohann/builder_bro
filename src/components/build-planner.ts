"use client";

import { useCallback } from "react";
import { buildPlan, type BuildPlanResult, type Design, type TargetDimensions } from "@/engine";
import { useSettings } from "./settings";

/** Builds a Design's Build Plan with the user's Stock Catalog, Kerf and owned tools. */
export function useBuildPlanner() {
  const { settings } = useSettings();
  const { stockCatalog, kerf, ownedToolIds } = settings;
  return useCallback(
    (design: Design, targetDimensions: TargetDimensions): BuildPlanResult =>
      buildPlan(design, targetDimensions, stockCatalog, { kerf, ownedToolIds }),
    [stockCatalog, kerf, ownedToolIds],
  );
}
