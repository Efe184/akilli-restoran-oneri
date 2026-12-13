import { describe, expect, it } from "vitest";
import { MAX_DISTANCE_M } from "./preferences";
import { deriveSparseHint, FEW_RESULTS_THRESHOLD, suggestWiderDistance } from "./sparse-results";

describe("suggestWiderDistance", () => {
  it("mesafeyi iki katına çıkarır", () => {
    expect(suggestWiderDistance(1500)).toBe(3000);
    expect(suggestWiderDistance(250)).toBe(500);
  });
  it("adıma yuvarlar ve üst sınırla kısıtlar", () => {
    expect(suggestWiderDistance(1750)).toBe(3500);
    expect(suggestWiderDistance(3000)).toBe(MAX_DISTANCE_M);
    expect(suggestWiderDistance(4750)).toBe(MAX_DISTANCE_M);
  });
  it("üst sınırdaysa öneri yok", () => {
    expect(suggestWiderDistance(MAX_DISTANCE_M)).toBeNull();
  });
  it("öneri her zaman mevcut mesafeden büyüktür", () => {
    for (let m = 250; m < MAX_DISTANCE_M; m += 250) expect(suggestWiderDistance(m)).toBeGreaterThan(m);
  });
});

describe("deriveSparseHint", () => {
  it("eşikten az mekanda genişletme önerir", () => {
    expect(deriveSparseHint(FEW_RESULTS_THRESHOLD - 1, 1500)).toEqual({ kind: "widen", suggestedM: 3000 });
    expect(deriveSparseHint(0, 1500)).toEqual({ kind: "widen", suggestedM: 3000 });
  });
  it("yeterli mekanda ipucu yok", () => {
    expect(deriveSparseHint(FEW_RESULTS_THRESHOLD, 1500)).toBeNull();
  });
  it("üst sınırda ve az mekanda veri sınırlı der", () => {
    expect(deriveSparseHint(2, MAX_DISTANCE_M)).toEqual({ kind: "limited_data" });
  });
});
