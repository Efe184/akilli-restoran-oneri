import { distanceInMeters, type Coordinates } from "@/lib/geo";
import type { Preferences } from "@/lib/preferences";
import type { CategoryId, Place, PriceLevel } from "@/lib/places/types";
import type { Rating, UserData } from "@/lib/user-data";

export type { UserData };

export const WEIGHTS = { category: 45, distance: 30, price: 15, history: 10 } as const;

export type ReasonCode =
  | "category_match"
  | "category_unknown"
  | "very_close"
  | "close"
  | "price_match"
  | "price_user_set"
  | "favorite"
  | "rated_high"
  | "rated_low";

export interface ScoredPlace {
  place: Place;
  distanceM: number;
  /** 0…100, tam sayı */
  score: number;
  /** Her bileşen 0…1 */
  breakdown: Record<keyof typeof WEIGHTS, number>;
  reasons: ReasonCode[];
  /** Geçerli fiyat seviyesi */
  price: PriceLevel;
  priceIsEstimated: boolean;
}

/** Mesafe bu değer ve altındaysa "çok yakın" etiketi verilir (metre). */
export const VERY_CLOSE_DISTANCE_M = 300;
/** "Yakın" etiketi için mesafenin, maksimum mesafeye oranının üst sınırı (hariç). */
export const CLOSE_DISTANCE_RATIO = 0.5;
/** Fiyat aralığının dışındaki her seviye için fiyat bileşeninden düşen puan. */
export const PRICE_PENALTY_PER_LEVEL = 0.5;
/** Mekan beğenilmişse geçmiş bileşeninin, düşük oya rağmen inmeyeceği alt sınır. */
export const FAVORITE_HISTORY_FLOOR = 0.75;
/** Mekanın hiç geçmişi yoksa geçmiş bileşeni: ne artı ne eksi. */
export const NEUTRAL_HISTORY = 0.5;
/** Kategorisi bilinmeyen mekanın mutfak bileşeni: eşleşme ile eşleşmemenin ortası. */
export const UNKNOWN_CATEGORY_SCORE = 0.5;
/** Bu yıldız ve üstü "yüksek", bunun altı ve eşiti "düşük" oy sayılır. */
export const HIGH_RATING_MIN_STARS = 4;
export const LOW_RATING_MAX_STARS = 2;

const FULL_PRICE_RANGE: Preferences["priceRange"] = [1, 3];

/** Mutfak bileşeni (0…1). */
export function categoryScore(placeCategories: CategoryId[], preferred: CategoryId[]): number {
  if (preferred.length === 0) return 1;
  if (placeCategories.length === 0) return UNKNOWN_CATEGORY_SCORE;
  return placeCategories.some((c) => preferred.includes(c)) ? 1 : 0;
}

/** Yakınlık bileşeni (0…1): mekan origin'deyse 1, sınırdaysa 0. */
export function distanceScore(distanceM: number, maxDistanceM: number): number {
  return clamp01(1 - distanceM / maxDistanceM);
}

/** Fiyat bileşeni (0…1): aralığın dışındaki her seviye için 0,5 düşer. */
export function priceScore(level: PriceLevel, range: Preferences["priceRange"]): number {
  const [min, max] = range;
  const levelsOutside = level < min ? min - level : level > max ? level - max : 0;
  return clamp01(1 - PRICE_PENALTY_PER_LEVEL * levelsOutside);
}

/** Geçmiş bileşeni (0…1): oy ve beğeni birlikte varsa ikisinden iyisi alınır. */
export function historyScore(rating: Rating | undefined, isFavorite: boolean): number {
  const ratingScore = rating ? (rating.stars - 1) / 4 : undefined;
  if (ratingScore !== undefined && isFavorite) return Math.max(ratingScore, FAVORITE_HISTORY_FLOOR);
  if (ratingScore !== undefined) return ratingScore;
  return isFavorite ? 1 : NEUTRAL_HISTORY;
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

interface ReasonInput {
  place: Place;
  distanceM: number;
  preferences: Preferences;
  price: PriceLevel;
  priceIsEstimated: boolean;
  rating: Rating | undefined;
  isFavorite: boolean;
}

/** "Neden önerildi" etiketleri; sıra sabittir (ReasonCode tanımındaki sıra). */
export function buildReasons(input: ReasonInput): ReasonCode[] {
  const { place, distanceM, preferences, price, priceIsEstimated, rating, isFavorite } = input;
  const [minPrice, maxPrice] = preferences.priceRange;
  const reasons: ReasonCode[] = [];

  if (preferences.categories.length > 0) {
    if (place.categories.length === 0) reasons.push("category_unknown");
    else if (categoryScore(place.categories, preferences.categories) === 1) reasons.push("category_match");
  }

  if (distanceM <= VERY_CLOSE_DISTANCE_M) reasons.push("very_close");
  else if (distanceM < preferences.maxDistanceM * CLOSE_DISTANCE_RATIO) reasons.push("close");

  // Varsayılan aralıkta herkes eşleştiği için etiket bilgi taşımaz.
  const rangeNarrowed = minPrice !== FULL_PRICE_RANGE[0] || maxPrice !== FULL_PRICE_RANGE[1];
  if (rangeNarrowed && price >= minPrice && price <= maxPrice) reasons.push("price_match");
  if (!priceIsEstimated) reasons.push("price_user_set");

  if (isFavorite) reasons.push("favorite");
  if (rating && rating.stars >= HIGH_RATING_MIN_STARS) reasons.push("rated_high");
  if (rating && rating.stars <= LOW_RATING_MAX_STARS) reasons.push("rated_low");

  return reasons;
}

export function scorePlace(
  place: Place,
  origin: Coordinates,
  preferences: Preferences,
  userData: UserData,
): ScoredPlace | null {
  const distanceM = distanceInMeters(origin, place.position);
  if (distanceM > preferences.maxDistanceM) return null;

  const rating: Rating | undefined = userData.ratings[place.id];
  const isFavorite = place.id in userData.favorites;
  const userPrice = rating?.priceLevel;
  const price = userPrice ?? place.estimatedPrice;
  const priceIsEstimated = userPrice === undefined;

  const breakdown = {
    category: categoryScore(place.categories, preferences.categories),
    distance: distanceScore(distanceM, preferences.maxDistanceM),
    price: priceScore(price, preferences.priceRange),
    history: historyScore(rating, isFavorite),
  };

  const weighted =
    breakdown.category * WEIGHTS.category +
    breakdown.distance * WEIGHTS.distance +
    breakdown.price * WEIGHTS.price +
    breakdown.history * WEIGHTS.history;

  return {
    place,
    distanceM,
    score: Math.min(100, Math.max(0, Math.round(weighted))),
    breakdown,
    reasons: buildReasons({ place, distanceM, preferences, price, priceIsEstimated, rating, isFavorite }),
    price,
    priceIsEstimated,
  };
}

export function rankPlaces(
  places: Place[],
  origin: Coordinates,
  preferences: Preferences,
  userData: UserData,
): ScoredPlace[] {
  return places
    .map((place) => scorePlace(place, origin, preferences, userData))
    .filter((scored): scored is ScoredPlace => scored !== null)
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.distanceM - b.distanceM ||
        a.place.name.localeCompare(b.place.name, "tr") ||
        a.place.id.localeCompare(b.place.id),
    );
}
