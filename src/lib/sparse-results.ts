import { DISTANCE_STEP_M, MAX_DISTANCE_M } from "@/lib/preferences";

/** Sıralı listede bundan az mekan varsa kullanıcıya aramayı genişletmesi önerilir. */
export const FEW_RESULTS_THRESHOLD = 5;

/**
 * Önerilecek yeni maksimum mesafe: mevcut mesafenin iki katı, adıma yuvarlanmış ve üst sınırla
 * kısıtlı. Mesafe zaten üst sınırdaysa genişletilecek yer yoktur: `null`.
 */
export function suggestWiderDistance(currentM: number): number | null {
  if (currentM >= MAX_DISTANCE_M) return null;
  const doubled = Math.round((currentM * 2) / DISTANCE_STEP_M) * DISTANCE_STEP_M;
  return Math.min(MAX_DISTANCE_M, Math.max(currentM + DISTANCE_STEP_M, doubled));
}

export type SparseHint =
  /** Mesafe genişletilebilir. */
  | { kind: "widen"; suggestedM: number }
  /** Mesafe zaten en geniş; az sonuç verinin kendisinin sınırlı olduğunu gösterir. */
  | { kind: "limited_data" };

/** Az sonuçta gösterilecek ipucu; yeterli mekan varsa `null`. */
export function deriveSparseHint(rankedCount: number, maxDistanceM: number): SparseHint | null {
  if (rankedCount >= FEW_RESULTS_THRESHOLD) return null;
  const suggestedM = suggestWiderDistance(maxDistanceM);
  return suggestedM === null ? { kind: "limited_data" } : { kind: "widen", suggestedM };
}
