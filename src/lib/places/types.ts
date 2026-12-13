import type { Coordinates } from "@/lib/geo";

export const PLACE_KINDS = ["restaurant", "fast_food", "cafe", "bakery", "ice_cream"] as const;
export type PlaceKind = (typeof PLACE_KINDS)[number];

export const PRICE_LEVELS = [1, 2, 3] as const;
export type PriceLevel = (typeof PRICE_LEVELS)[number];

export const CATEGORY_IDS = [
  "home_cooking", // Ev Yemekleri
  "kebab", // Kebap ve Döner
  "pide", // Pide ve Lahmacun
  "pizza", // Pizza ve İtalyan
  "burger", // Burger
  "chicken", // Tavuk
  "seafood", // Balık ve Deniz Ürünleri
  "street_food", // Sokak Lezzetleri
  "breakfast", // Kahvaltı
  "cafe", // Kafe
  "dessert", // Tatlı ve Pastane
  "world", // Dünya Mutfağı
] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];

export interface Place {
  /** OSM türü ve kimliği: "node/123456" */
  id: string;
  name: string;
  kind: PlaceKind;
  /** Boş dizi: mutfak türü bilinmiyor */
  categories: CategoryId[];
  position: Coordinates;
  /** OSM addr:* etiketlerinden; yoksa null */
  address: string | null;
  /** Türden ve kategoriden türetilen tahmin */
  estimatedPrice: PriceLevel;
  openingHours: string | null;
  phone: string | null;
  website: string | null;
}

export interface PlacesResponse {
  places: Place[];
  /** ISO 8601 */
  fetchedAt: string;
}

export interface ApiError {
  error: string;
}
