import { describe, expect, it } from "vitest";
import { DEFAULT_PREFERENCES } from "@/lib/preferences";
import type { Place } from "@/lib/places/types";
import type { ScoredPlace } from "@/lib/scoring";
import { toPlaceSnapshot, type UserData } from "@/lib/user-data";
import { buildChatContext } from "./context";
import { CHAT_LIMITS } from "./types";

function scored(i: number, overrides: Partial<ScoredPlace> = {}): ScoredPlace {
  const place: Place = {
    id: `node/${i}`,
    name: `Mekan ${i}`,
    kind: "restaurant",
    categories: ["kebab"],
    position: { lat: 41.123456, lon: 29.654321 },
    address: "Gizli Sokak 5",
    estimatedPrice: 2,
    openingHours: null,
    phone: null,
    website: null,
  };
  return {
    place,
    distanceM: 123.7,
    score: 80,
    breakdown: { category: 1, distance: 1, price: 1, history: 0.5 },
    reasons: [],
    price: 2,
    priceIsEstimated: true,
    ...overrides,
  };
}

const NO_DATA: UserData = { favorites: {}, ratings: {} };

describe("buildChatContext", () => {
  it("sıra numaraları 1'den başlar ve placeIds gerçek kimliklere eşlenir", () => {
    const { context, placeIds } = buildChatContext([scored(10), scored(20)], DEFAULT_PREFERENCES, NO_DATA, "tr");
    expect(context.places.map((p) => p.n)).toEqual([1, 2]);
    expect(placeIds).toEqual({ 1: "node/10", 2: "node/20" });
  });

  it("yalnızca ilk maxPlaces mekanı alır", () => {
    const ranked = Array.from({ length: CHAT_LIMITS.maxPlaces + 5 }, (_, i) => scored(i));
    const { context, placeIds } = buildChatContext(ranked, DEFAULT_PREFERENCES, NO_DATA, "en");
    expect(context.places).toHaveLength(CHAT_LIMITS.maxPlaces);
    expect(Object.keys(placeIds)).toHaveLength(CHAT_LIMITS.maxPlaces);
    expect(context.locale).toBe("en");
  });

  it("alanları doldurur: mesafe tam sayı, fiyat, beğeni ve yıldız", () => {
    const userData: UserData = {
      favorites: { "node/1": { savedAt: "x", place: toPlaceSnapshot(scored(1).place) } },
      ratings: { "node/1": { stars: 4, ratedAt: "x", place: toPlaceSnapshot(scored(1).place) } },
    };
    const { context } = buildChatContext(
      [scored(1, { priceIsEstimated: false, price: 3 }), scored(2)],
      DEFAULT_PREFERENCES,
      userData,
      "tr",
    );
    expect(context.places[0]).toMatchObject({
      name: "Mekan 1",
      kind: "restaurant",
      categories: ["kebab"],
      distanceM: 124,
      price: 3,
      priceIsEstimated: false,
      score: 80,
      favorite: true,
      stars: 4,
    });
    expect(context.places[1]).toMatchObject({ favorite: false, stars: null });
  });

  it("koordinat, adres ve OSM kimliği bağlama girmez; tercihler kopyalanır", () => {
    const { context } = buildChatContext([scored(7)], DEFAULT_PREFERENCES, NO_DATA, "tr");
    const json = JSON.stringify(context);
    for (const secret of ["41.123456", "29.654321", "Gizli Sokak", "node/7", "position", "address"]) {
      expect(json).not.toContain(secret);
    }
    expect(context.preferences).toEqual(DEFAULT_PREFERENCES);
    expect(context.preferences).not.toBe(DEFAULT_PREFERENCES);
  });
});
