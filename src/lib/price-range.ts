import type { PriceLevel } from "@/lib/places/types";

export type PriceBound = "min" | "max";

/**
 * Bir ucu değiştirir; diğer uç ters düşecekse onu da seçilen seviyeye çeker (min ≤ max korunur).
 * Böylece kullanıcının seçtiği uç her zaman seçtiği değerde kalır.
 */
export function updatePriceRange(
  range: readonly [PriceLevel, PriceLevel],
  bound: PriceBound,
  level: PriceLevel,
): [PriceLevel, PriceLevel] {
  const [min, max] = range;
  if (bound === "min") return [level, max < level ? level : max];
  return [min > level ? level : min, level];
}
