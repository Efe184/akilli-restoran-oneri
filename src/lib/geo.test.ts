import { describe, expect, it } from "vitest";
import { distanceInMeters } from "./geo";

describe("distanceInMeters", () => {
  it("aynı nokta için sıfır döner", () => {
    const p = { lat: 39.7767, lon: 30.5206 };
    expect(distanceInMeters(p, p)).toBe(0);
  });

  it("bir enlem derecesi yaklaşık 111 km eder", () => {
    const d = distanceInMeters({ lat: 39, lon: 30 }, { lat: 40, lon: 30 });
    expect(d).toBeGreaterThan(110_500);
    expect(d).toBeLessThan(111_700);
  });

  it("yön değişince mesafe değişmez", () => {
    const a = { lat: 39.7767, lon: 30.5206 };
    const b = { lat: 39.7843, lon: 30.5102 };
    expect(distanceInMeters(a, b)).toBeCloseTo(distanceInMeters(b, a), 6);
  });
});
