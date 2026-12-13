import { beforeEach, describe, expect, it } from "vitest";
import { createJSONStorage } from "zustand/middleware";
import { DEFAULT_PREFERENCES } from "@/lib/preferences";
import {
  normalizeCategories,
  normalizeDistance,
  normalizePriceRange,
  PREFERENCES_STORAGE_KEY,
  sanitizePreferences,
  usePreferencesStore,
} from "./preferences-store";
import { createMemoryStateStorage } from "./storage";

const state = () => usePreferencesStore.getState();

beforeEach(() => {
  state().reset();
});

describe("eylemler", () => {
  it("varsayılanlarla başlar", () => {
    expect(state().categories).toEqual([]);
    expect(state().maxDistanceM).toBe(1500);
    expect(state().priceRange).toEqual([1, 3]);
  });

  it("toggleCategory ekler ve çıkarır", () => {
    state().toggleCategory("kebab");
    state().toggleCategory("pizza");
    expect(state().categories).toEqual(["kebab", "pizza"]);
    state().toggleCategory("kebab");
    expect(state().categories).toEqual(["pizza"]);
  });

  it("setCategories yinelenenleri ve bilinmeyenleri atar", () => {
    state().setCategories(["burger", "burger", "yok" as never, "cafe"]);
    expect(state().categories).toEqual(["burger", "cafe"]);
  });

  it("setMaxDistance aralığa sıkıştırır ve adıma yuvarlar", () => {
    state().setMaxDistance(100);
    expect(state().maxDistanceM).toBe(250);
    state().setMaxDistance(99_999);
    expect(state().maxDistanceM).toBe(5000);
    state().setMaxDistance(1300);
    expect(state().maxDistanceM).toBe(1250);
    state().setMaxDistance(1375);
    expect(state().maxDistanceM).toBe(1500);
    state().setMaxDistance(-50);
    expect(state().maxDistanceM).toBe(250);
  });

  it("setMaxDistance sonlu olmayan değeri yok sayar", () => {
    state().setMaxDistance(2000);
    state().setMaxDistance(Number.NaN);
    state().setMaxDistance(Number.POSITIVE_INFINITY);
    expect(state().maxDistanceM).toBe(2000);
  });

  it("setPriceRange ters aralığı düzeltir", () => {
    state().setPriceRange([3, 1]);
    expect(state().priceRange).toEqual([1, 3]);
    state().setPriceRange([2, 2]);
    expect(state().priceRange).toEqual([2, 2]);
    state().setPriceRange([4 as never, 1]);
    expect(state().priceRange).toEqual([2, 2]);
  });

  it("reset varsayılana döndürür ve varsayılan nesneyi bozmaz", () => {
    state().toggleCategory("kebab");
    state().setMaxDistance(4000);
    state().setPriceRange([2, 3]);
    state().reset();
    expect(state().categories).toEqual([]);
    expect(state().maxDistanceM).toBe(1500);
    expect(state().priceRange).toEqual([1, 3]);
    expect(DEFAULT_PREFERENCES.categories).toEqual([]);
    expect(state().priceRange).not.toBe(DEFAULT_PREFERENCES.priceRange);
  });
});

describe("yardımcılar", () => {
  it("normalizeDistance", () => {
    expect(normalizeDistance(Number.NaN)).toBeNull();
    expect(normalizeDistance(1)).toBe(250);
    expect(normalizeDistance(5100)).toBe(5000);
    expect(normalizeDistance(1624)).toBe(1500);
  });
  it("normalizePriceRange", () => {
    expect(normalizePriceRange(3, 2)).toEqual([2, 3]);
    expect(normalizePriceRange(1, 1)).toEqual([1, 1]);
  });
  it("normalizeCategories", () => {
    expect(normalizeCategories(["pide", 3, null, "pide", "world"])).toEqual(["pide", "world"]);
  });
});

describe("sanitizePreferences", () => {
  it("geçerli veriyi aynen korur", () => {
    const valid = { categories: ["kebab"], maxDistanceM: 2000, priceRange: [2, 3] };
    expect(sanitizePreferences(valid)).toEqual(valid);
  });

  it.each([null, undefined, 5, "x", [], true])("bozuk kök (%s) varsayılana döner", (raw) => {
    expect(sanitizePreferences(raw)).toEqual(DEFAULT_PREFERENCES);
  });

  it("artık var olmayan kategoriyi atar, geçerlileri kurtarır", () => {
    expect(
      sanitizePreferences({ categories: ["kebab", "eski_kategori", 7] }).categories,
    ).toEqual(["kebab"]);
  });

  it("aralık dışı mesafeyi sıkıştırır, yanlış tipi varsayılana çevirir", () => {
    expect(sanitizePreferences({ maxDistanceM: 90_000 }).maxDistanceM).toBe(5000);
    expect(sanitizePreferences({ maxDistanceM: "2000" }).maxDistanceM).toBe(1500);
    expect(sanitizePreferences({ maxDistanceM: null }).maxDistanceM).toBe(1500);
  });

  it("fiyat aralığını doğrular ve sıralar", () => {
    expect(sanitizePreferences({ priceRange: [3, 1] }).priceRange).toEqual([1, 3]);
    expect(sanitizePreferences({ priceRange: [1, 9] }).priceRange).toEqual([1, 3]);
    expect(sanitizePreferences({ priceRange: [1] }).priceRange).toEqual([1, 3]);
    expect(sanitizePreferences({ priceRange: "1-3" }).priceRange).toEqual([1, 3]);
  });

  it("döndürülen nesne varsayılanla paylaşılmaz", () => {
    const result = sanitizePreferences(null);
    expect(result.categories).not.toBe(DEFAULT_PREFERENCES.categories);
    expect(result.priceRange).not.toBe(DEFAULT_PREFERENCES.priceRange);
  });
});

describe("kalıcılık", () => {
  function useMemory() {
    const memory = createMemoryStateStorage();
    usePreferencesStore.persist.setOptions({ storage: createJSONStorage(() => memory) });
    return memory;
  }

  it("değişiklikleri yazar, yalnızca veri alanlarını saklar", () => {
    const memory = useMemory();
    state().toggleCategory("pizza");
    const saved = JSON.parse(memory.data.get(PREFERENCES_STORAGE_KEY) ?? "null");
    expect(saved.version).toBe(1);
    expect(saved.state).toEqual({ categories: ["pizza"], maxDistanceM: 1500, priceRange: [1, 3] });
  });

  it("bozuk kaydı sürüm eşleşse bile temizleyerek yükler", async () => {
    const memory = useMemory();
    memory.data.set(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify({
        version: 1,
        state: { categories: ["kebab", "silinmis"], maxDistanceM: 123_456, priceRange: [3, 2] },
      }),
    );
    await usePreferencesStore.persist.rehydrate();
    expect(state().categories).toEqual(["kebab"]);
    expect(state().maxDistanceM).toBe(5000);
    expect(state().priceRange).toEqual([2, 3]);
    expect(typeof state().toggleCategory).toBe("function");
  });

  it("eski sürümü migrate ile yükler", async () => {
    const memory = useMemory();
    memory.data.set(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify({ version: 0, state: { maxDistanceM: "çok" } }),
    );
    await usePreferencesStore.persist.rehydrate();
    expect(state().maxDistanceM).toBe(1500);
  });

  it("JSON olmayan kayıtta çökmez, durum korunur", async () => {
    const memory = useMemory();
    state().setMaxDistance(3000);
    memory.data.set(PREFERENCES_STORAGE_KEY, "{bozuk");
    await expect(usePreferencesStore.persist.rehydrate()).resolves.not.toThrow();
    expect(state().maxDistanceM).toBe(3000);
  });
});
