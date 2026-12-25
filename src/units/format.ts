/**
 * Display formatting: the Engine works in mm only, and every conversion to
 * imperial happens here, in display code.
 */

/** The unit a user sees dimensions in. */
export type DisplayUnit = "imperial" | "mm";

export const defaultDisplayUnit: DisplayUnit = "imperial";

export const mmPerInch = 25.4;
const sixteenthsPerInch = 16;
const sixteenthsPerFoot = 12 * sixteenthsPerInch;

function greatestCommonDivisor(a: number, b: number): number {
  return b === 0 ? a : greatestCommonDivisor(b, a % b);
}

/** A whole number of sixteenths of an inch, e.g. 566 → `35-3/8`. No inch mark. */
function sixteenthsToInches(sixteenths: number): string {
  const whole = Math.floor(sixteenths / sixteenthsPerInch);
  const remainder = sixteenths % sixteenthsPerInch;
  if (remainder === 0) return `${whole}`;
  const divisor = greatestCommonDivisor(remainder, sixteenthsPerInch);
  const fraction = `${remainder / divisor}/${sixteenthsPerInch / divisor}`;
  return whole === 0 ? fraction : `${whole}-${fraction}`;
}

function toSixteenths(mm: number): number {
  return Math.round((Math.abs(mm) / mmPerInch) * sixteenthsPerInch);
}

function sign(mm: number, sixteenths: number): string {
  return mm < 0 && sixteenths > 0 ? "-" : "";
}

/** A length in inches, rounded to the nearest 1/16" with the fraction simplified, e.g. 900 → `35-7/16"`. */
export function formatInches(mm: number): string {
  const sixteenths = toSixteenths(mm);
  return `${sign(mm, sixteenths)}${sixteenthsToInches(sixteenths)}"`;
}

/** A lumber length in feet, e.g. 2438 → `8 ft`, or `7 ft 6-1/2"` when it isn't whole feet. */
export function formatFeet(mm: number): string {
  const sixteenths = toSixteenths(mm);
  const feet = Math.floor(sixteenths / sixteenthsPerFoot);
  const rest = sixteenths % sixteenthsPerFoot;
  const prefix = sign(mm, sixteenths);
  if (rest === 0) return `${prefix}${feet} ft`;
  if (feet === 0) return `${prefix}${sixteenthsToInches(rest)}"`;
  return `${prefix}${feet} ft ${sixteenthsToInches(rest)}"`;
}

/** A length in mm, to at most 0.1 mm, e.g. `294.5 mm`. */
export function formatMm(mm: number): string {
  return `${Math.round(mm * 10) / 10} mm`;
}

/** A Part dimension in the chosen unit: inches to 1/16", or mm. */
export function formatLength(mm: number, unit: DisplayUnit): string {
  return unit === "imperial" ? formatInches(mm) : formatMm(mm);
}

/** A lumber board length in the chosen unit: feet, or mm. */
export function formatLumberLength(mm: number, unit: DisplayUnit): string {
  return unit === "imperial" ? formatFeet(mm) : formatMm(mm);
}

/**
 * Rewrites every `<number> mm` in an Engine message (a Build Warning or Build
 * Error) in the chosen unit, so the message follows the units toggle.
 */
export function formatMessageLengths(message: string, unit: DisplayUnit): string {
  if (unit === "mm") return message;
  return message.replace(/(-?\d+(?:\.\d+)?) ?mm\b/g, (_, value: string) => formatInches(Number(value)));
}
