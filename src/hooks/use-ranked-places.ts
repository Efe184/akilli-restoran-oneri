import { useMemo } from "react";
import { rankPlaces, type ScoredPlace } from "@/lib/scoring";
import { useLocationStore } from "@/stores/location-store";
import { usePlacesStore } from "@/stores/places-store";
import { usePreferencesStore } from "@/stores/preferences-store";
import { useUserDataStore } from "@/stores/user-data-store";

/**
 * Konum, mekanlar, tercihler ve kullanıcı verisinden sıralı öneri listesini üretir.
 * Tek yerde (Explorer) çağrılıp liste ile haritaya prop olarak verilir; iki yüzey hep aynı sonucu görür.
 */
export function useRankedPlaces(): ScoredPlace[] {
  const position = useLocationStore((s) => s.position);
  const places = usePlacesStore((s) => s.places);
  const categories = usePreferencesStore((s) => s.categories);
  const maxDistanceM = usePreferencesStore((s) => s.maxDistanceM);
  const priceRange = usePreferencesStore((s) => s.priceRange);
  const favorites = useUserDataStore((s) => s.favorites);
  const ratings = useUserDataStore((s) => s.ratings);

  return useMemo(() => {
    if (!position) return [];
    return rankPlaces(
      places,
      position,
      { categories, maxDistanceM, priceRange },
      { favorites, ratings },
    );
  }, [position, places, categories, maxDistanceM, priceRange, favorites, ratings]);
}
