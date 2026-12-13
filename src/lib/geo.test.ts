import { describe, expect, it } from "vitest";
import { circleRing, distanceInMeters } from "./geo";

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

describe("circleRing", () => {
  const center = { lat: 39.7767, lon: 30.5206 };

  it("kapalı bir halka döner", () => {
    const ring = circleRing(center, 500, 32);
    expect(ring).toHaveLength(33);
    expect(ring[0][0]).toBeCloseTo(ring[32][0], 9);
    expect(ring[0][1]).toBeCloseTo(ring[32][1], 9);
  });

  it("her nokta merkeze yarıçap kadar uzaktadır", () => {
    for (const [lon, lat] of circleRing(center, 500, 16)) {
      expect(distanceInMeters(center, { lat, lon })).toBeCloseTo(500, 3);
    }
  });
});
