import type { Locale } from "@/i18n/messages";
import type { Preferences } from "@/lib/preferences";
import type { ScoredPlace } from "@/lib/scoring";
import type { UserData } from "@/lib/user-data";
import { CHAT_LIMITS, type ChatContext, type ChatPlace } from "./types";

export interface BuiltChatContext {
  context: ChatContext;
  /** Sıra numarası → gerçek mekan kimliği. Sunucuya gönderilmez; arayüz `[#n]` işaretini bununla çözer. */
  placeIds: Record<number, string>;
}

/**
 * Sıralı listenin ilk `maxPlaces` mekanını modele gidecek satırlara çevirir.
 * Koordinat, adres ve OSM kimliği bilerek dışarıda bırakılır (gizlilik ve token tasarrufu).
 */
export function buildChatContext(
  ranked: readonly ScoredPlace[],
  preferences: Preferences,
  userData: UserData,
  locale: Locale,
): BuiltChatContext {
  const places: ChatPlace[] = [];
  const placeIds: Record<number, string> = {};

  ranked.slice(0, CHAT_LIMITS.maxPlaces).forEach((scored, index) => {
    const { place } = scored;
    const n = index + 1;
    placeIds[n] = place.id;
    places.push({
      n,
      name: place.name,
      kind: place.kind,
      categories: [...place.categories],
      distanceM: Math.round(scored.distanceM),
      price: scored.price,
      priceIsEstimated: scored.priceIsEstimated,
      score: scored.score,
      favorite: place.id in userData.favorites,
      stars: userData.ratings[place.id]?.stars ?? null,
    });
  });

  return {
    context: {
      locale,
      preferences: {
        categories: [...preferences.categories],
        maxDistanceM: preferences.maxDistanceM,
        priceRange: [...preferences.priceRange],
      },
      places,
    },
    placeIds,
  };
}
