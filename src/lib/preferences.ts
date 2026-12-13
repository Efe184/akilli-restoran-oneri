import type { CategoryId, PriceLevel } from "@/lib/places/types";

export const MIN_DISTANCE_M = 250;
export const MAX_DISTANCE_M = 5000;
export const DISTANCE_STEP_M = 250;

export interface Preferences {
  /** Boş: hepsi kabul */
  categories: CategoryId[];
  /** MIN_DISTANCE_M…MAX_DISTANCE_M, adım DISTANCE_STEP_M */
  maxDistanceM: number;
  /** [en düşük, en yüksek] */
  priceRange: [PriceLevel, PriceLevel];
}

export const DEFAULT_PREFERENCES: Preferences = {
  categories: [],
  maxDistanceM: 1500,
  priceRange: [1, 3],
};
