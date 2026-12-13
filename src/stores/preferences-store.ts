import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  DEFAULT_PREFERENCES,
  DISTANCE_STEP_M,
  MAX_DISTANCE_M,
  MIN_DISTANCE_M,
  type Preferences,
} from "@/lib/preferences";
import { CATEGORY_IDS, PRICE_LEVELS, type CategoryId, type PriceLevel } from "@/lib/places/types";
import { createAppStorage } from "./storage";

export const PREFERENCES_STORAGE_KEY = "aro:preferences";

interface PreferencesState extends Preferences {
  toggleCategory: (id: CategoryId) => void;
  setCategories: (ids: readonly CategoryId[]) => void;
  setMaxDistance: (meters: number) => void;
  setPriceRange: (range: readonly [PriceLevel, PriceLevel]) => void;
  reset: () => void;
}

export function isCategoryId(value: unknown): value is CategoryId {
  return typeof value === "string" && (CATEGORY_IDS as readonly string[]).includes(value);
}

export function isPriceLevel(value: unknown): value is PriceLevel {
  return typeof value === "number" && (PRICE_LEVELS as readonly number[]).includes(value);
}

/** Tanınmayan kimlikleri ve yinelenenleri atar; CATEGORY_IDS sırasını korumaz, verilen sırayı korur. */
export function normalizeCategories(ids: readonly unknown[]): CategoryId[] {
  const result: CategoryId[] = [];
  for (const id of ids) {
    if (isCategoryId(id) && !result.includes(id)) result.push(id);
  }
  return result;
}

/** Aralığa sıkıştırır ve adıma yuvarlar. Sonlu olmayan değerde `null` döner. */
export function normalizeDistance(meters: number): number | null {
  if (!Number.isFinite(meters)) return null;
  const stepped = Math.round(meters / DISTANCE_STEP_M) * DISTANCE_STEP_M;
  return Math.min(MAX_DISTANCE_M, Math.max(MIN_DISTANCE_M, stepped));
}

/** Ters verilmiş aralığı düzeltir (min ≤ max). */
export function normalizePriceRange(a: PriceLevel, b: PriceLevel): [PriceLevel, PriceLevel] {
  return a <= b ? [a, b] : [b, a];
}

/**
 * LocalStorage'dan gelen, güvenilmeyen veriyi geçerli `Preferences`e çevirir.
 * Alanlar tek tek kurtarılır: biri bozuksa yalnızca o alan varsayılana döner.
 */
export function sanitizePreferences(raw: unknown): Preferences {
  const source = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};

  const categories = Array.isArray(source.categories)
    ? normalizeCategories(source.categories as unknown[])
    : [...DEFAULT_PREFERENCES.categories];

  const maxDistanceM =
    typeof source.maxDistanceM === "number"
      ? (normalizeDistance(source.maxDistanceM) ?? DEFAULT_PREFERENCES.maxDistanceM)
      : DEFAULT_PREFERENCES.maxDistanceM;

  const range = source.priceRange;
  const priceRange: [PriceLevel, PriceLevel] =
    Array.isArray(range) && range.length === 2 && isPriceLevel(range[0]) && isPriceLevel(range[1])
      ? normalizePriceRange(range[0], range[1])
      : [...DEFAULT_PREFERENCES.priceRange];

  return { categories, maxDistanceM, priceRange };
}

function defaults(): Preferences {
  return sanitizePreferences(DEFAULT_PREFERENCES);
}

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      ...defaults(),

      toggleCategory: (id) => {
        if (!isCategoryId(id)) return;
        set((state) => ({
          categories: state.categories.includes(id)
            ? state.categories.filter((existing) => existing !== id)
            : [...state.categories, id],
        }));
      },

      setCategories: (ids) => set({ categories: normalizeCategories(ids) }),

      setMaxDistance: (meters) => {
        const next = normalizeDistance(meters);
        if (next !== null) set({ maxDistanceM: next });
      },

      setPriceRange: ([a, b]) => {
        if (!isPriceLevel(a) || !isPriceLevel(b)) return;
        set({ priceRange: normalizePriceRange(a, b) });
      },

      reset: () => set(defaults()),
    }),
    {
      name: PREFERENCES_STORAGE_KEY,
      version: 1,
      storage: createAppStorage<Preferences>(),
      // Yükleme elle, tarayıcıda tetiklenir (bkz. hydration.ts); sunucu çizimiyle uyumsuzluk olmaz.
      skipHydration: true,
      partialize: ({ categories, maxDistanceM, priceRange }) => ({
        categories,
        maxDistanceM,
        priceRange,
      }),
      // Sürüm eşleşse bile içerik bozuk olabileceğinden temizleme hem migrate'te hem merge'de yapılır.
      migrate: (persisted) => sanitizePreferences(persisted),
      merge: (persisted, current) => ({ ...current, ...sanitizePreferences(persisted) }),
    },
  ),
);
