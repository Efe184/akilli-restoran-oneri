import type { Place, PriceLevel } from "@/lib/places/types";
import type { UserData } from "@/lib/user-data";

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
