import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createJSONStorage } from "zustand/middleware";
import type { Place } from "@/lib/places/types";
import { createMemoryStateStorage } from "./storage";
import {
  sanitizeSnapshot,
  sanitizeUserData,
  USER_DATA_STORAGE_KEY,
  useUserDataStore,
} from "./user-data-store";

function makePlace(id = "node/1", overrides: Partial<Place> = {}): Place {
  return {
    id,
    name: `Mekan ${id}`,
    kind: "restaurant",
    categories: ["kebab"],
    position: { lat: 41.01, lon: 28.97 },
    address: null,
    estimatedPrice: 2,
    openingHours: "Mo-Su 09:00-22:00",
    phone: "+90 212 000 00 00",
    website: "https://ornek.test",
    ...overrides,
  };
}

const state = () => useUserDataStore.getState();

beforeEach(() => {
  useUserDataStore.setState({ favorites: {}, ratings: {} });
});
afterEach(() => {
  vi.useRealTimers();
});

describe("toggleFavorite", () => {
  it("açar, anlık görüntü saklar (ek alan sızmaz)", () => {
    const place = makePlace();
    state().toggleFavorite(place);
    const saved = state().favorites["node/1"];
    expect(saved.place).toEqual({
      id: "node/1",
      name: "Mekan node/1",
      kind: "restaurant",
      categories: ["kebab"],
      position: { lat: 41.01, lon: 28.97 },
      address: null,
    });
    expect(saved.place).not.toHaveProperty("phone");
    expect(Number.isNaN(Date.parse(saved.savedAt))).toBe(false);
    // Anlık görüntü kaynak mekanla paylaşılmaz.
    expect(saved.place.categories).not.toBe(place.categories);
  });

  it("ikinci çağrıda kapatır, diğer beğenilere dokunmaz", () => {
    state().toggleFavorite(makePlace("node/1"));
    state().toggleFavorite(makePlace("node/2"));
    state().toggleFavorite(makePlace("node/1"));
    expect(Object.keys(state().favorites)).toEqual(["node/2"]);
  });
});

describe("ratePlace", () => {
  it("oy kaydeder", () => {
    state().ratePlace(makePlace(), 4);
    const rating = state().ratings["node/1"];
    expect(rating.stars).toBe(4);
    expect(rating).not.toHaveProperty("priceLevel");
    expect(rating.place.name).toBe("Mekan node/1");
  });

  it("fiyat seviyesiyle birlikte oy kaydeder", () => {
    state().ratePlace(makePlace(), 5, 3);
    expect(state().ratings["node/1"].priceLevel).toBe(3);
  });

  it("üzerine yazar; ratedAt ve anlık görüntü yenilenir, fiyat düzeltmesi korunur", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
    state().ratePlace(makePlace(), 2, 1);
    vi.setSystemTime(new Date("2026-02-01T00:00:00Z"));
    state().ratePlace(makePlace("node/1", { name: "Yeni Ad" }), 5);
    const rating = state().ratings["node/1"];
    expect(rating.stars).toBe(5);
    expect(rating.priceLevel).toBe(1);
    expect(rating.ratedAt).toBe("2026-02-01T00:00:00.000Z");
    expect(rating.place.name).toBe("Yeni Ad");
    expect(Object.keys(state().ratings)).toHaveLength(1);
  });

  it("yeni fiyat seviyesi eskisini ezer", () => {
    state().ratePlace(makePlace(), 3, 1);
    state().ratePlace(makePlace(), 3, 3);
    expect(state().ratings["node/1"].priceLevel).toBe(3);
  });

  it("geçersiz yıldızı yok sayar", () => {
    state().ratePlace(makePlace(), 0 as never);
    state().ratePlace(makePlace(), 6 as never);
    state().ratePlace(makePlace(), 2.5 as never);
    expect(state().ratings).toEqual({});
  });

  it("oy, beğeniyi etkilemez", () => {
    state().ratePlace(makePlace(), 4);
    expect(state().favorites).toEqual({});
  });
});

describe("setRatingPrice", () => {
  it("fiyat düzeltmesini ayarlar ve kaldırır", () => {
    state().ratePlace(makePlace(), 4);
    state().setRatingPrice("node/1", 3);
    expect(state().ratings["node/1"].priceLevel).toBe(3);
    state().setRatingPrice("node/1", undefined);
    expect(state().ratings["node/1"]).not.toHaveProperty("priceLevel");
    expect(state().ratings["node/1"].stars).toBe(4);
  });

  it("oyu olmayan mekanda etkisizdir", () => {
    const before = state().ratings;
    state().setRatingPrice("node/99", 2);
    expect(state().ratings).toBe(before);
  });
});

describe("removeRating", () => {
  it("oyu siler, ötekilere ve beğenilere dokunmaz", () => {
    state().ratePlace(makePlace("node/1"), 4);
    state().ratePlace(makePlace("node/2"), 2);
    state().toggleFavorite(makePlace("node/1"));
    state().removeRating("node/1");
    expect(Object.keys(state().ratings)).toEqual(["node/2"]);
    expect(Object.keys(state().favorites)).toEqual(["node/1"]);
  });

  it("olmayan oyu silmek durumu değiştirmez", () => {
    const before = state().ratings;
    state().removeRating("node/404");
    expect(state().ratings).toBe(before);
  });
});

describe("sanitizeSnapshot", () => {
  const valid = {
    id: "node/1",
    name: "A",
    kind: "cafe",
    categories: ["cafe", "eski"],
    position: { lat: 1, lon: 2 },
    address: "Adres",
  };
  it("geçerli olanı kategorileri süzerek döndürür", () => {
    expect(sanitizeSnapshot(valid)).toEqual({ ...valid, categories: ["cafe"] });
  });
  it("adresi olmayanı null yapar", () => {
    expect(sanitizeSnapshot({ ...valid, address: 5 })?.address).toBeNull();
  });
  it.each([
    ["boş", null],
    ["kimliksiz", { ...valid, id: "" }],
    ["__proto__ kimliği", { ...valid, id: "__proto__" }],
    ["ad tipi", { ...valid, name: 3 }],
    ["tür", { ...valid, kind: "bar" }],
    ["konum yok", { ...valid, position: null }],
    ["enlem aralık dışı", { ...valid, position: { lat: 95, lon: 0 } }],
    ["boylam NaN", { ...valid, position: { lat: 0, lon: Number.NaN } }],
    ["konum string", { ...valid, position: { lat: "1", lon: "2" } }],
  ])("%s geçersizdir", (_ad, raw) => {
    expect(sanitizeSnapshot(raw)).toBeNull();
  });
});

describe("sanitizeUserData", () => {
  const snap = (id: string) => ({
    id,
    name: id,
    kind: "restaurant",
    categories: [],
    position: { lat: 1, lon: 1 },
    address: null,
  });

  it.each([null, undefined, 3, "x", []])("bozuk kök (%s) boş veri verir", (raw) => {
    expect(sanitizeUserData(raw)).toEqual({ favorites: {}, ratings: {} });
  });

  it("geçerli kayıtları korur, bozukları tek tek atar", () => {
    const result = sanitizeUserData({
      favorites: {
        "node/1": { savedAt: "2026-01-01T00:00:00Z", place: snap("node/1") },
        "node/2": { savedAt: 5, place: snap("node/2") },
        "node/3": { savedAt: "x", place: { id: "node/3" } },
      },
      ratings: {
        "node/1": { stars: 5, ratedAt: "t", place: snap("node/1"), priceLevel: 2 },
        "node/2": { stars: 9, ratedAt: "t", place: snap("node/2") },
        "node/3": { stars: 3, ratedAt: "t", place: snap("node/3"), priceLevel: 7 },
        "node/4": "çöp",
      },
    });
    expect(Object.keys(result.favorites)).toEqual(["node/1"]);
    expect(Object.keys(result.ratings)).toEqual(["node/1", "node/3"]);
    expect(result.ratings["node/1"].priceLevel).toBe(2);
    // Bozuk fiyat düzeltmesi oyu silmez, yalnızca düzeltmeyi düşürür.
    expect(result.ratings["node/3"]).not.toHaveProperty("priceLevel");
  });

  it("anahtarı kayıttaki kimliğe göre düzeltir", () => {
    const result = sanitizeUserData({
      favorites: { yanlis: { savedAt: "t", place: snap("node/7") } },
    });
    expect(Object.keys(result.favorites)).toEqual(["node/7"]);
  });

  it("__proto__ anahtarı prototipi kirletmez", () => {
    const raw = JSON.parse(
      `{"favorites":{"__proto__":{"savedAt":"t","place":${JSON.stringify(snap("__proto__"))}}}}`,
    );
    const result = sanitizeUserData(raw);
    expect(Object.keys(result.favorites)).toEqual([]);
    expect(Object.getPrototypeOf(result.favorites)).toBe(Object.prototype);
  });
});

describe("kalıcılık", () => {
  it("yazar ve geri yükler; bozuk kaydı temizler", async () => {
    const memory = createMemoryStateStorage();
    useUserDataStore.persist.setOptions({ storage: createJSONStorage(() => memory) });
    state().toggleFavorite(makePlace("node/1"));
    state().ratePlace(makePlace("node/2"), 5, 2);
    const saved = JSON.parse(memory.data.get(USER_DATA_STORAGE_KEY) ?? "null");
    expect(saved.version).toBe(1);
    expect(Object.keys(saved.state)).toEqual(["favorites", "ratings"]);

    // setState de yazdığından, kaydı sıfırlamadan önce alıp sonra geri koyuyoruz.
    const raw = memory.data.get(USER_DATA_STORAGE_KEY) ?? "";
    useUserDataStore.setState({ favorites: {}, ratings: {} });
    memory.data.set(USER_DATA_STORAGE_KEY, raw);
    await useUserDataStore.persist.rehydrate();
    expect(Object.keys(state().favorites)).toEqual(["node/1"]);
    expect(state().ratings["node/2"].priceLevel).toBe(2);

    memory.data.set(
      USER_DATA_STORAGE_KEY,
      JSON.stringify({ version: 1, state: { favorites: 5, ratings: { a: 1 } } }),
    );
    await useUserDataStore.persist.rehydrate();
    expect(state().favorites).toEqual({});
    expect(state().ratings).toEqual({});
    expect(typeof state().toggleFavorite).toBe("function");
  });
});
