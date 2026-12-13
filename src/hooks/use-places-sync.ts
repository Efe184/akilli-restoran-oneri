import { useEffect, useRef } from "react";
import { needsPlacesFetch } from "@/lib/places-fetch-policy";
import { useLocationStore } from "@/stores/location-store";
import { usePlacesStore, type LastFetch } from "@/stores/places-store";
import { usePreferencesStore } from "@/stores/preferences-store";

/**
 * İstek yarıçapına eklenen tampon (metre): istek koordinatı yaklaşık 100 m'ye yuvarlandığı için
 * kullanıcıya en uzak mekan, maksimum mesafe içinde olsa da yarıçapın dışında kalabilir.
 * Sunucu üst sınırı 5100 olduğundan 5000 + 100 sığar.
 */
export const REQUEST_RADIUS_BUFFER_M = 100;

export const requestRadius = (maxDistanceM: number) => maxDistanceM + REQUEST_RADIUS_BUFFER_M;

/** Mevcut konum ve tercihle mekanları yeniden çeker ("Tekrar dene" düğmesi için). */
export function refetchPlaces(): void {
  const position = useLocationStore.getState().position;
  if (!position) return;
  const { maxDistanceM } = usePreferencesStore.getState();
  void usePlacesStore.getState().fetchPlaces(position, requestRadius(maxDistanceM));
}

/**
 * Konum hazır olduğunda, kullanıcı son istek merkezinden 100 m'den fazla uzaklaştığında ya da
 * maksimum mesafe değiştiğinde mekanları çeker. Explorer içinde bir kez çağrılır.
 */
export function usePlacesSync(): void {
  const position = useLocationStore((s) => s.position);
  const maxDistanceM = usePreferencesStore((s) => s.maxDistanceM);
  // Sürmekte olan isteğin hedefi: GPS her güncellendiğinde, henüz bitmemiş isteği iptal edip
  // baştan başlamamak için `lastFetch` (yalnızca başarıda dolar) yetmez.
  const requestedRef = useRef<LastFetch | null>(null);

  useEffect(() => {
    if (!position) return;
    const radiusM = requestRadius(maxDistanceM);
    const { lastFetch, fetchPlaces } = usePlacesStore.getState();
    if (!needsPlacesFetch(requestedRef.current, lastFetch, position, radiusM)) return;
    requestedRef.current = { center: { ...position }, radiusM };
    void fetchPlaces(position, radiusM);
  }, [position, maxDistanceM]);
}
