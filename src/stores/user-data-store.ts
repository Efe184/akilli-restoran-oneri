import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  PLACE_KINDS,
  type Place,
  type PlaceKind,
  type PriceLevel,
} from "@/lib/places/types";
import {
  toPlaceSnapshot,
  type Favorite,
  type PlaceSnapshot,
  type Rating,
  type UserData,
} from "@/lib/user-data";
import { isPriceLevel, normalizeCategories } from "./preferences-store";
import { createAppStorage } from "./storage";

export const USER_DATA_STORAGE_KEY = "aro:user-data";

type Stars = Rating["stars"];

interface UserDataState extends UserData {
  toggleFavorite: (place: Place) => void;
  /** `priceLevel` verilmezse önceki fiyat düzeltmesi korunur. */
  ratePlace: (place: Place, stars: Stars, priceLevel?: PriceLevel) => void;
  /** Oy yoksa etkisizdir: fiyat düzeltmesi bir `Rating`in parçasıdır. */
  setRatingPrice: (placeId: string, priceLevel: PriceLevel | undefined) => void;
  removeRating: (placeId: string) => void;
}

function withoutKey<T>(record: Record<string, T>, key: string): Record<string, T> {
  const copy = { ...record };
  delete copy[key];
  return copy;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isStars(value: unknown): value is Stars {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 5;
}

function isPlaceKind(value: unknown): value is PlaceKind {
  return typeof value === "string" && (PLACE_KINDS as readonly string[]).includes(value);
}

// "__proto__" anahtarı düz nesnede prototipi değiştirir; kimlik olarak hiç kabul edilmez.
function isUsableId(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value !== "__proto__";
}

/** Geçersizse `null`. Kategoriler tek tek süzülür, kalan alanlar tam olmalıdır. */
export function sanitizeSnapshot(raw: unknown): PlaceSnapshot | null {
  if (!isRecord(raw)) return null;
  const { id, name, kind, categories, position, address } = raw;
  if (!isUsableId(id) || typeof name !== "string" || !isPlaceKind(kind)) return null;
  if (!isRecord(position)) return null;
  const { lat, lon } = position;
  if (
    typeof lat !== "number" ||
    typeof lon !== "number" ||
    !Number.isFinite(lat) ||
    !Number.isFinite(lon) ||
    Math.abs(lat) > 90 ||
    Math.abs(lon) > 180
  ) {
    return null;
  }
  return {
    id,
    name,
    kind,
    categories: Array.isArray(categories) ? normalizeCategories(categories as unknown[]) : [],
    position: { lat, lon },
    address: typeof address === "string" ? address : null,
  };
}

function sanitizeFavorite(raw: unknown): Favorite | null {
  if (!isRecord(raw) || typeof raw.savedAt !== "string") return null;
  const place = sanitizeSnapshot(raw.place);
  return place ? { savedAt: raw.savedAt, place } : null;
}

function sanitizeRating(raw: unknown): Rating | null {
  if (!isRecord(raw) || !isStars(raw.stars) || typeof raw.ratedAt !== "string") return null;
  const place = sanitizeSnapshot(raw.place);
  if (!place) return null;
  const rating: Rating = { stars: raw.stars, ratedAt: raw.ratedAt, place };
  // Bozuk fiyat düzeltmesi oyu çöpe atmaz; yalnızca düzeltme düşer.
  if (isPriceLevel(raw.priceLevel)) rating.priceLevel = raw.priceLevel;
  return rating;
}

function sanitizeRecord<T extends { place: PlaceSnapshot }>(
  raw: unknown,
  sanitizeEntry: (entry: unknown) => T | null,
): Record<string, T> {
  const result: Record<string, T> = {};
  if (!isRecord(raw)) return result;
  for (const entry of Object.values(raw)) {
    const clean = sanitizeEntry(entry);
    // Anahtar yerine kayıttaki kimlik esas alınır; ikisi tutarsızsa kayıt doğru anahtara taşınır.
    if (clean) result[clean.place.id] = clean;
  }
  return result;
}

/** Geçersiz kayıtlar tek tek atılır; geçerli olanlar korunur. */
export function sanitizeUserData(raw: unknown): UserData {
  const source = isRecord(raw) ? raw : {};
  return {
    favorites: sanitizeRecord(source.favorites, sanitizeFavorite),
    ratings: sanitizeRecord(source.ratings, sanitizeRating),
  };
}

export const useUserDataStore = create<UserDataState>()(
  persist(
    (set) => ({
      favorites: {},
      ratings: {},

      toggleFavorite: (place) =>
        set((state) => {
          if (place.id in state.favorites) {
            return { favorites: withoutKey(state.favorites, place.id) };
          }
          const favorite: Favorite = {
            savedAt: new Date().toISOString(),
            place: toPlaceSnapshot(place),
          };
          return { favorites: { ...state.favorites, [place.id]: favorite } };
        }),

      ratePlace: (place, stars, priceLevel) => {
        if (!isStars(stars) || !isUsableId(place.id)) return;
        set((state) => {
          const keptPrice = state.ratings[place.id]?.priceLevel;
          const level = priceLevel !== undefined && isPriceLevel(priceLevel) ? priceLevel : keptPrice;
          const rating: Rating = {
            stars,
            ratedAt: new Date().toISOString(),
            place: toPlaceSnapshot(place),
          };
          if (level !== undefined) rating.priceLevel = level;
          return { ratings: { ...state.ratings, [place.id]: rating } };
        });
      },

      setRatingPrice: (placeId, priceLevel) =>
        set((state) => {
          const current = state.ratings[placeId];
          if (!current) return state;
          const next: Rating = { stars: current.stars, ratedAt: current.ratedAt, place: current.place };
          if (isPriceLevel(priceLevel)) next.priceLevel = priceLevel;
          return { ratings: { ...state.ratings, [placeId]: next } };
        }),

      removeRating: (placeId) =>
        set((state) => {
          if (!(placeId in state.ratings)) return state;
          return { ratings: withoutKey(state.ratings, placeId) };
        }),
    }),
    {
      name: USER_DATA_STORAGE_KEY,
      version: 1,
      storage: createAppStorage<UserData>(),
      skipHydration: true,
      partialize: ({ favorites, ratings }) => ({ favorites, ratings }),
      migrate: (persisted) => sanitizeUserData(persisted),
      merge: (persisted, current) => ({ ...current, ...sanitizeUserData(persisted) }),
    },
  ),
);
