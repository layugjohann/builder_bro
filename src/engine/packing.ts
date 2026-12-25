import { roundLength } from "./geometry";
import type { BoardLayout, Part, SheetLayout, ShoppingListStockItem, Stock, StockLayout } from "./types";

/**
 * Packs every Part onto Stock, Stock item by Stock item, with `kerf` between
 * every cut. Sheet goods use guillotine strip packing; lumber uses
 * first-fit decreasing. Parts are taken in a deterministic order.
 */
export function packParts(parts: Part[], stockFor: (id: string) => Stock, kerf: number): StockLayout[] {
  const byStock = new Map<string, Part[]>();
  for (const p of parts) {
    const list = byStock.get(p.stockId);
    if (list) list.push(p);
    else byStock.set(p.stockId, [p]);
  }
  const layouts: StockLayout[] = [];
  for (const [stockId, stockParts] of byStock) {
    const stock = stockFor(stockId);
    layouts.push(...(stock.kind === "sheet" ? packSheets(stockParts, stock, kerf) : packBoards(stockParts, stock, kerf)));
  }
  return layouts;
}

/** Longest first; ties keep their Cut List order, so packing is deterministic. */
function longestFirst(parts: Part[]): Part[] {
  return parts.map((p, i) => ({ p, i })).sort((a, b) => b.p.length - a.p.length || a.i - b.i).map(({ p }) => p);
}

type OpenStrip = { strip: SheetLayout["strips"][number]; used: number; sheet: OpenSheet };
type OpenSheet = { layout: SheetLayout; usedWidth: number; full: boolean };

/**
 * Guillotine strip packing. Parts are never rotated: a Part's length runs
 * along the sheet's long side. Strips are ripped along the sheet's length,
 * each as wide as its widest Part, and Parts go first-fit along the strips.
 */
function packSheets(parts: Part[], stock: Stock, kerf: number): SheetLayout[] {
  const sheetLength = stock.preferredLength;
  const sheetWidth = stock.width;
  const sheets: OpenSheet[] = [];
  const strips: OpenStrip[] = [];

  // The width a sheet's strips would take with one more strip `extra` wide (Kerf between strips).
  const widthWith = (sheet: OpenSheet, extra: number) =>
    sheet.layout.strips.length === 0 ? extra : sheet.usedWidth + kerf + extra;

  const newSheet = (): OpenSheet => {
    const sheet: OpenSheet = {
      layout: { kind: "sheet", stockId: stock.id, length: sheetLength, width: sheetWidth, strips: [] },
      usedWidth: 0,
      full: false,
    };
    sheets.push(sheet);
    return sheet;
  };

  for (const part of longestFirst(parts)) {
    // A Part larger than the sheet is a Build Error elsewhere; here it simply gets a sheet of its own.
    const oversized = part.length > sheetLength || part.width > sheetWidth;

    const fits = (s: OpenStrip) => {
      if (oversized || s.used + kerf + part.length > sheetLength) return false;
      if (part.width <= s.strip.width) return true;
      // Widening the strip must still leave every strip on the sheet.
      return s.sheet.usedWidth - s.strip.width + part.width <= sheetWidth;
    };
    const open = strips.find(fits);

    if (open) {
      if (part.width > open.strip.width) {
        open.sheet.usedWidth = roundLength(open.sheet.usedWidth - open.strip.width + part.width);
        open.strip.width = part.width;
        restackStrips(open.sheet.layout, kerf);
      }
      open.strip.cuts.push({ partId: part.id, offset: roundLength(open.used + kerf), length: part.length, width: part.width });
      open.used = roundLength(open.used + kerf + part.length);
      continue;
    }

    const sheet = oversized ? newSheet() : (sheets.find((s) => !s.full && widthWith(s, part.width) <= sheetWidth) ?? newSheet());
    const offset = sheet.layout.strips.length === 0 ? 0 : roundLength(sheet.usedWidth + kerf);
    const strip = { offset, width: part.width, cuts: [{ partId: part.id, offset: 0, length: part.length, width: part.width }] };
    sheet.layout.strips.push(strip);
    sheet.usedWidth = roundLength(offset + part.width);
    if (oversized) sheet.full = true;
    else strips.push({ strip, used: part.length, sheet });
  }
  return sheets.map((s) => s.layout);
}

function restackStrips(layout: SheetLayout, kerf: number) {
  let offset = 0;
  for (const strip of layout.strips) {
    strip.offset = roundLength(offset);
    offset += strip.width + kerf;
  }
}

/** First-fit decreasing onto boards of the Stock's preferred length. */
function packBoards(parts: Part[], stock: Stock, kerf: number): BoardLayout[] {
  const boards: { layout: BoardLayout; used: number }[] = [];
  for (const part of longestFirst(parts)) {
    const open = boards.find((b) => b.layout.cuts.length > 0 && b.used + kerf + part.length <= b.layout.length);
    if (open) {
      open.layout.cuts.push({ partId: part.id, offset: roundLength(open.used + kerf), length: part.length });
      open.used = roundLength(open.used + kerf + part.length);
      continue;
    }
    // A Part longer than the preferred board takes the shortest board it fits
    // (or the longest sold, if none: that is a Build Error elsewhere).
    const length =
      part.length <= stock.preferredLength
        ? stock.preferredLength
        : ([...stock.lengths].sort((a, b) => a - b).find((l) => l >= part.length) ?? Math.max(...stock.lengths));
    boards.push({
      layout: { kind: "board", stockId: stock.id, length, cuts: [{ partId: part.id, offset: 0, length: part.length }] },
      used: part.length,
    });
  }
  return boards.map((b) => b.layout);
}

/** The Shopping List's Stock: how many of each Stock item (and board length) to buy. */
export function countStock(layouts: StockLayout[]): ShoppingListStockItem[] {
  const items = new Map<string, ShoppingListStockItem>();
  for (const layout of layouts) {
    const key = `${layout.stockId}|${layout.length}`;
    const item = items.get(key);
    if (item) item.quantity += 1;
    else items.set(key, { stockId: layout.stockId, kind: layout.kind === "sheet" ? "sheet" : "lumber", length: layout.length, quantity: 1 });
  }
  return [...items.values()];
}
