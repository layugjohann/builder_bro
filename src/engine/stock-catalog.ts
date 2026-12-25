import type { Stock, StockCatalog } from "./types";

/** 8, 10 and 12 ft boards. */
const lumberLengths = [2438, 3048, 3658];
const preferredLumberLength = 2438;

function lumber(id: string, thickness: number, width: number): Stock {
  return {
    id,
    name: `${id} S4S`,
    kind: "lumber",
    thickness,
    width,
    lengths: lumberLengths,
    preferredLength: preferredLumberLength,
  };
}

/** A 4×8 ft sheet: 1220 × 2440 mm. */
function sheet(id: string, name: string, thickness: number): Stock {
  return {
    id,
    name,
    kind: "sheet",
    thickness,
    width: 1220,
    lengths: [2440],
    preferredLength: 2440,
  };
}

/** The default Philippine Stock Catalog (S4S actual sizes). Coco lumber is excluded. */
export const defaultStockCatalog: StockCatalog = [
  lumber("1x2", 19, 38),
  lumber("1x3", 19, 64),
  lumber("1x4", 19, 89),
  lumber("1x6", 19, 140),
  lumber("1x8", 19, 184),
  lumber("1x12", 19, 286),
  lumber("2x2", 38, 38),
  lumber("2x3", 38, 64),
  lumber("2x4", 38, 89),
  sheet("plywood-1/4", 'Plywood 1/4"', 5.5),
  sheet("plywood-1/2", 'Plywood 1/2"', 12),
  sheet("plywood-3/4", 'Plywood 3/4"', 18),
  sheet("mdf-3/4", 'MDF 3/4"', 18),
];

export const defaultSettings = { kerf: 3 };
