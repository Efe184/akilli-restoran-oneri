import type { PlaceSnapshot, Rating, UserData } from "@/lib/user-data";
import type { PriceLevel } from "@/lib/places/types";

export interface FavoriteEntry {
  place: PlaceSnapshot;
  isFavorite: boolean;
  stars: Rating["stars"] | null;
  /** Yalnızca kullanıcının düzelttiği fiyat; tahmin anlık görüntüde tutulmaz. */
  priceLevel: PriceLevel | null;
  /** En son beğenilme ya da oylanma zamanı (ISO 8601). */
  updatedAt: string;
}

function toTime(iso: string): number {
  const time = Date.parse(iso);
  return Number.isNaN(time) ? 0 : time;
}

/**
 * Beğenilen ve oylanan mekanları tek listede birleştirir; mekan her ikisindeyse tek satır olur.
 * Anlık görüntülerden çalıştığı için o an çekilmiş mekan listesine bağlı değildir.
 * Sıra: en son beğenilen/oylanan önce; eşitlikte ad, sonra kimlik.
 */
export function mergeFavorites(userData: UserData): FavoriteEntry[] {
  const entries = new Map<string, FavoriteEntry>();

  for (const favorite of Object.values(userData.favorites)) {
    entries.set(favorite.place.id, {
      place: favorite.place,
      isFavorite: true,
      stars: null,
      priceLevel: null,
      updatedAt: favorite.savedAt,
    });
  }

  for (const rating of Object.values(userData.ratings)) {
    const existing = entries.get(rating.place.id);
    const newer = existing && toTime(existing.updatedAt) > toTime(rating.ratedAt);
    entries.set(rating.place.id, {
      // Oy daha yeniyse anlık görüntü de oydakidir; böylece en güncel ad ve adres gösterilir.
      place: existing && newer ? existing.place : rating.place,
      isFavorite: existing?.isFavorite ?? false,
      stars: rating.stars,
      priceLevel: rating.priceLevel ?? null,
      updatedAt: existing && newer ? existing.updatedAt : rating.ratedAt,
    });
  }

  return [...entries.values()].sort(
    (a, b) =>
      toTime(b.updatedAt) - toTime(a.updatedAt) ||
      a.place.name.localeCompare(b.place.name, "tr") ||
      a.place.id.localeCompare(b.place.id),
  );
}
