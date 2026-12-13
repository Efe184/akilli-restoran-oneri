import { describe, expect, it } from "vitest";
import { updatePriceRange } from "./price-range";

describe("updatePriceRange", () => {
  it("en düşük ucu değiştirir", () => {
    expect(updatePriceRange([1, 3], "min", 2)).toEqual([2, 3]);
  });
  it("en yüksek ucu değiştirir", () => {
    expect(updatePriceRange([1, 3], "max", 2)).toEqual([1, 2]);
  });
  it("en düşük uç en yükseği aşarsa en yüksek de yükselir", () => {
    expect(updatePriceRange([1, 2], "min", 3)).toEqual([3, 3]);
  });
  it("en yüksek uç en düşüğün altına inerse en düşük de iner", () => {
    expect(updatePriceRange([2, 3], "max", 1)).toEqual([1, 1]);
  });
});
