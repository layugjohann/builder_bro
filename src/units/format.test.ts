import { describe, expect, it } from "vitest";
import { formatFeet, formatInches, formatLength, formatLumberLength, formatMessageLengths, formatMm } from "./format";

describe("formatInches", () => {
  it("matches Example A's imperial column", () => {
    expect(formatInches(1800)).toBe('70-7/8"');
    expect(formatInches(864)).toBe('34"');
    expect(formatInches(294.5)).toBe('11-5/8"');
    expect(formatInches(900)).toBe('35-7/16"');
  });

  it("rounds to the nearest 1/16 inch and simplifies the fraction", () => {
    // 12.7 mm is exactly 1/2"; 3 mm is 1.89 sixteenths, so 1/8".
    expect(formatInches(12.7)).toBe('1/2"');
    expect(formatInches(3)).toBe('1/8"');
    expect(formatInches(25.4 * 3.75)).toBe('3-3/4"');
    expect(formatInches(18)).toBe('11/16"');
    expect(formatInches(5.5)).toBe('3/16"');
  });

  it("rounds up into the next whole inch", () => {
    // 25.39 mm is 0.9996", which rounds to 16/16.
    expect(formatInches(25.39)).toBe('1"');
  });

  it("shows zero and negative lengths", () => {
    expect(formatInches(0)).toBe('0"');
    expect(formatInches(-12.7)).toBe('-1/2"');
  });
});

describe("formatFeet", () => {
  it("shows the default lumber lengths as whole feet", () => {
    expect(formatFeet(2438)).toBe("8 ft");
    expect(formatFeet(3048)).toBe("10 ft");
    expect(formatFeet(3658)).toBe("12 ft");
  });

  it("shows the inches left over after whole feet", () => {
    // 7 ft 6-1/2" = 90.5" = 2298.7 mm.
    expect(formatFeet(2298.7)).toBe('7 ft 6-1/2"');
    expect(formatFeet(25.4 * 6)).toBe('6"');
  });
});

describe("formatMm", () => {
  it("shows mm to 0.1 mm", () => {
    expect(formatMm(294.5)).toBe("294.5 mm");
    expect(formatMm(864)).toBe("864 mm");
    expect(formatMm(900.06)).toBe("900.1 mm");
  });
});

describe("formatLength and formatLumberLength", () => {
  it("follow the chosen unit", () => {
    expect(formatLength(900, "imperial")).toBe('35-7/16"');
    expect(formatLength(900, "mm")).toBe("900 mm");
    expect(formatLumberLength(2438, "imperial")).toBe("8 ft");
    expect(formatLumberLength(2438, "mm")).toBe("2438 mm");
  });
});

describe("formatMessageLengths", () => {
  const message = "Shelf 1 spans 864 mm between supports, and 3/4\" plywood sags over more than 800 mm.";

  it("rewrites every mm length in imperial", () => {
    expect(formatMessageLengths(message, "imperial")).toBe(
      'Shelf 1 spans 34" between supports, and 3/4" plywood sags over more than 31-1/2".',
    );
  });

  it("leaves the message alone in mm", () => {
    expect(formatMessageLengths(message, "mm")).toBe(message);
  });

  it("handles decimals", () => {
    expect(formatMessageLengths("only 294.5 mm deep", "imperial")).toBe('only 11-5/8" deep');
  });
});
