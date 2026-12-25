import { describe, expect, it } from "vitest";
import { maxImageEdge, shrunkSize } from ".";

describe("shrunkSize", () => {
  it("shrinks a landscape photo so its long edge is 1568 px", () => {
    expect(shrunkSize(4032, 3024)).toEqual({ width: 1568, height: 1176 });
  });

  it("shrinks a portrait photo by its height", () => {
    expect(shrunkSize(3024, 4032)).toEqual({ width: 1176, height: 1568 });
  });

  it("leaves a photo that's already small enough at its size", () => {
    expect(shrunkSize(1200, 800)).toEqual({ width: 1200, height: 800 });
    expect(shrunkSize(maxImageEdge, 10)).toEqual({ width: maxImageEdge, height: 10 });
  });
});
