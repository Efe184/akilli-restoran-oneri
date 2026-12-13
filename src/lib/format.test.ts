import { describe, expect, it } from "vitest";
import { formatDistance, formatPriceLevel } from "./format";

describe("formatDistance", () => {
  it("1000 m altını metre olarak yazar", () => {
    expect(formatDistance(350, "tr")).toBe("350 m");
    expect(formatDistance(0, "tr")).toBe("0 m");
    expect(formatDistance(349.6, "en")).toBe("350 m");
  });

  it("999,6 m yuvarlanınca 1000 m yazılmaz, kilometreye geçer", () => {
    expect(formatDistance(999.6, "tr")).toBe("1,0 km");
  });

  it("1000 m ve üstünü kilometre olarak yazar", () => {
    expect(formatDistance(1000, "tr")).toBe("1,0 km");
    expect(formatDistance(1234, "tr")).toBe("1,2 km");
    expect(formatDistance(5000, "en")).toBe("5.0 km");
  });

  it("ondalık ayırıcıyı dile göre verir", () => {
    expect(formatDistance(1234, "tr")).toContain(",");
    expect(formatDistance(1234, "en")).toBe("1.2 km");
  });
});

describe("formatPriceLevel", () => {
  it("seviye kadar ₺ yazar", () => {
    expect(formatPriceLevel(1)).toBe("₺");
    expect(formatPriceLevel(2)).toBe("₺₺");
    expect(formatPriceLevel(3)).toBe("₺₺₺");
  });
});
