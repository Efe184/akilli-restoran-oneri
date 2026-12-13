import { WEIGHTS, type ScoredPlace } from "@/lib/scoring";

export type BreakdownKey = keyof typeof WEIGHTS;

export interface BreakdownRow {
  key: BreakdownKey;
  /** Bileşenin toplam puandaki ağırlığı (azami puanı). */
  weight: number;
  /** Bileşenden alınan puan, tam sayıya yuvarlanmış. */
  points: number;
  /** 0…1; ilerleme çubuğunun doluluk oranı. */
  ratio: number;
}

const ORDER: readonly BreakdownKey[] = ["category", "distance", "price", "history"];

/**
 * Puan dökümü satırları. Satırlar ayrı ayrı yuvarlandığı için toplamları genel puandan
 * en fazla birkaç puan sapabilir; genel puan her zaman ham toplamdan hesaplanır.
 */
export function buildBreakdownRows(breakdown: ScoredPlace["breakdown"]): BreakdownRow[] {
  return ORDER.map((key) => {
    const ratio = Math.min(1, Math.max(0, breakdown[key]));
    return { key, weight: WEIGHTS[key], points: Math.round(ratio * WEIGHTS[key]), ratio };
  });
}
