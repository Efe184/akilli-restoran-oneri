import type { Coordinates } from "@/lib/geo";
import { shouldRefetch, type LastFetch } from "@/stores/places-store";

/**
 * Yeni istek gerekip gerekmediği. Karşılaştırma, EN SON HEDEFLENEN isteğe göre yapılır
 * (başarılı olsun olmasın): aksi halde A → B → A geçişinde B isteği sürerken A'ya dönüldüğünde
 * `lastFetch` (hâlâ A) "gerek yok" der ve kullanıcı A'dayken B'nin mekanları gösterilir.
 * `requested` boşsa (bileşen yeni bağlandı) depodaki son başarılı istek esas alınır.
 */
export function needsPlacesFetch(
  requested: LastFetch | null,
  lastFetch: LastFetch | null,
  center: Coordinates,
  radiusM: number,
): boolean {
  return shouldRefetch(requested ?? lastFetch, center, radiusM);
}
