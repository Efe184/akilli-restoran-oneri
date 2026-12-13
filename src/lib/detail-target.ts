import type { ScoredPlace } from "@/lib/scoring";
import type { PlaceSnapshot, UserData } from "@/lib/user-data";

/** Detay görünümünün gösterebileceği iki kaynak: puanlı mekan ya da kayıtlı anlık görüntü. */
export type DetailTarget =
  | { kind: "scored"; scored: ScoredPlace }
  | { kind: "snapshot"; snapshot: PlaceSnapshot };

/**
 * Seçili kimliğe karşılık gelen detay kaynağı. Mekan sıralı listedeyse puan dökümü olan tam görünüm;
 * değilse (başka bir şehirdeki favori gibi) anlık görüntü; ikisi de yoksa `null` (liste gösterilir).
 */
export function resolveDetailTarget(
  selectedId: string | null,
  ranked: readonly ScoredPlace[],
  userData: UserData,
): DetailTarget | null {
  if (selectedId === null) return null;
  const scored = ranked.find((item) => item.place.id === selectedId);
  if (scored) return { kind: "scored", scored };
  const snapshot = userData.ratings[selectedId]?.place ?? userData.favorites[selectedId]?.place;
  return snapshot ? { kind: "snapshot", snapshot } : null;
}
