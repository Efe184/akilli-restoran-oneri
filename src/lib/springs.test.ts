import { describe, expect, it } from "vitest";
import { SPRING_CALM, SPRING_MOMENTUM, springFromResponse } from "./springs";

describe("springFromResponse", () => {
  it("oran 1 iken sönüm kritik değere eşittir (sıçrama yok)", () => {
    const { stiffness, damping, mass } = springFromResponse(0.4, 1);
    expect(damping).toBeCloseTo(2 * Math.sqrt(stiffness * mass), 6);
  });

  it("tepki süresi sönümsüz salınımın periyodudur", () => {
    const { stiffness, mass } = springFromResponse(0.5, 1);
    expect((2 * Math.PI) / Math.sqrt(stiffness / mass)).toBeCloseTo(0.5, 6);
  });

  it("varsayılan yay sıçramasız, momentum yayı kritik değerin altında", () => {
    const critical = (s: { stiffness: number; mass: number }) => 2 * Math.sqrt(s.stiffness * s.mass);
    expect(SPRING_CALM.damping).toBeCloseTo(critical(SPRING_CALM), 6);
    expect(SPRING_MOMENTUM.damping / critical(SPRING_MOMENTUM)).toBeCloseTo(0.8, 6);
  });
});
