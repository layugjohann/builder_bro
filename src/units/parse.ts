import { mmPerInch, type DisplayUnit } from "./format";

export type ParsedLength = { ok: true; mm: number } | { ok: false; message: string };

const number = String.raw`\d+(?:\.\d+)?|\.\d+`;
/** Inches: `35`, `35.5`, `35 7/16`, `35-7/16` or `7/16`. */
const inches = String.raw`(?:(\d+)[\s-]+)?(\d+)\s*/\s*(\d+)|${number}`;
const inchMark = String.raw`(?:"|''|in|inch|inches)`;
const footMark = String.raw`(?:'|ft|foot|feet)`;

const metricPattern = new RegExp(String.raw`^(${number})\s*(mm|cm|m)$`);
const imperialPattern = new RegExp(
  String.raw`^(?:(${number})\s*${footMark})?\s*(?:(${inches})\s*(${inchMark})?)?$`,
);
const metricFactor = { mm: 1, cm: 10, m: 1000 } as const;

const example = `Enter a length such as 36", 35 7/16, 3' 6" or 900 mm.`;

function roundToTenth(mm: number): number {
  return Math.round(mm * 10) / 10;
}

function parseInches(whole: string | undefined, numerator: string | undefined, denominator: string | undefined, plain: string): number | undefined {
  if (numerator === undefined || denominator === undefined) return Number(plain);
  const bottom = Number(denominator);
  if (bottom === 0) return undefined;
  return Number(whole ?? 0) + Number(numerator) / bottom;
}

/**
 * Parses a length the user typed into mm, rounded to 0.1 mm. Accepts mm, cm
 * and m (`900mm`), inches with fractions (`36in`, `35 7/16"`) and feet-and-inches
 * (`3' 6"`). A bare whole or decimal number is read in `bareUnit`; a bare
 * fraction is always inches. Zero is refused unless `allowZero` is set
 * (e.g. for an overhang, where 0 means flush).
 */
export function parseLength(
  text: string,
  bareUnit: DisplayUnit = "imperial",
  { allowZero = false }: { allowZero?: boolean } = {},
): ParsedLength {
  const input = text
    .trim()
    .toLowerCase()
    .replace(/[″“”]/g, '"')
    .replace(/[′‘’]/g, "'")
    .replace(/\s+/g, " ");
  if (input === "") return { ok: false, message: `Enter a length. ${example}` };

  const result = parseMm(input, bareUnit);
  if (result === undefined) return { ok: false, message: `"${text.trim()}" isn't a length. ${example}` };
  if (!Number.isFinite(result) || result < 0 || (result === 0 && !allowZero)) {
    return { ok: false, message: allowZero ? "The length can't be negative." : "The length must be greater than zero." };
  }
  return { ok: true, mm: roundToTenth(result) };
}

function parseMm(input: string, bareUnit: DisplayUnit): number | undefined {
  const metric = metricPattern.exec(input);
  if (metric) return Number(metric[1]) * metricFactor[metric[2] as keyof typeof metricFactor];

  const imperial = imperialPattern.exec(input);
  if (!imperial) return undefined;
  const [, feet, inchText, whole, numerator, denominator, mark] = imperial;
  if (feet === undefined && inchText === undefined) return undefined;

  const inchValue = inchText === undefined ? 0 : parseInches(whole, numerator, denominator, inchText);
  if (inchValue === undefined) return undefined;

  const isBareNumber = feet === undefined && mark === undefined && numerator === undefined;
  if (isBareNumber && bareUnit === "mm") return inchValue;
  return (Number(feet ?? 0) * 12 + inchValue) * mmPerInch;
}
