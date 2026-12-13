import { describe, expect, it } from "vitest";
import { distanceInMeters, type Coordinates } from "./geo";
import type { Place } from "./places/types";
import { DEFAULT_PREFERENCES, type Preferences } from "./preferences";
import {
  categoryScore,
  distanceScore,
  historyScore,
  priceScore,
  rankPlaces,
  scorePlace,
  WEIGHTS,
  type UserData,
} from "./scoring";
import { toPlaceSnapshot, type Rating } from "./user-data";

// Eskişehir merkezi
const ORIGIN: Coordinates = { lat: 39.7767, lon: 30.5206 };
const METERS_PER_DEGREE_LAT = 111_195;

/** Başlangıç noktasının yaklaşık `meters` metre kuzeyinde bir konum. */
function northOf(meters: number): Coordinates {
  return { lat: ORIGIN.lat + meters / METERS_PER_DEGREE_LAT, lon: ORIGIN.lon };
}

function makePlace(overrides: Partial<Place> = {}): Place {
  return {
    id: "node/1",
    name: "Test Lokantası",
    kind: "restaurant",
    categories: [],
    position: northOf(500),
    address: null,
    estimatedPrice: 2,
    openingHours: null,
    phone: null,
    website: null,
    ...overrides,
  };
}

function makePrefs(overrides: Partial<Preferences> = {}): Preferences {
  return { ...DEFAULT_PREFERENCES, ...overrides };
}

const EMPTY_USER_DATA: UserData = { favorites: {}, ratings: {} };

function makeRating(place: Place, stars: Rating["stars"], priceLevel?: Rating["priceLevel"]): Rating {
  return { stars, priceLevel, ratedAt: "2026-01-01T00:00:00Z", place: toPlaceSnapshot(place) };
}

function withRating(place: Place, stars: Rating["stars"], priceLevel?: Rating["priceLevel"]): UserData {
  return { favorites: {}, ratings: { [place.id]: makeRating(place, stars, priceLevel) } };
}

function withFavorite(place: Place): UserData {
  return {
    favorites: { [place.id]: { savedAt: "2026-01-01T00:00:00Z", place: toPlaceSnapshot(place) } },
    ratings: {},
  };
}

function mustScore(place: Place, prefs = makePrefs(), userData = EMPTY_USER_DATA) {
  const scored = scorePlace(place, ORIGIN, prefs, userData);
  if (!scored) throw new Error("mekan elenmemeliydi");
  return scored;
}

describe("categoryScore", () => {
  it("tercih listesi boşsa 1 döner", () => {
    expect(categoryScore(["kebab"], [])).toBe(1);
    expect(categoryScore([], [])).toBe(1);
  });

  it("mekanın kategorisi bilinmiyorsa 0,5 döner", () => {
    expect(categoryScore([], ["pizza"])).toBe(0.5);
  });

  it("kesişim varsa 1 döner", () => {
    expect(categoryScore(["kebab", "pide"], ["pide", "burger"])).toBe(1);
  });

  it("kesişim yoksa 0 döner", () => {
    expect(categoryScore(["kebab"], ["pizza"])).toBe(0);
  });
});

describe("distanceScore", () => {
  it("aynı noktada 1, sınırda 0, ortada 0,5 döner", () => {
    expect(distanceScore(0, 1000)).toBe(1);
    expect(distanceScore(1000, 1000)).toBe(0);
    expect(distanceScore(500, 1000)).toBe(0.5);
  });

  it("sonucu 0…1 aralığında tutar", () => {
    expect(distanceScore(2000, 1000)).toBe(0);
  });
});

describe("priceScore", () => {
  it("aralıktaki seviye için 1 döner", () => {
    expect(priceScore(2, [1, 3])).toBe(1);
    expect(priceScore(1, [1, 2])).toBe(1);
    expect(priceScore(2, [1, 2])).toBe(1);
  });

  it("aralığın üstündeki her seviye için 0,5 düşer", () => {
    expect(priceScore(2, [1, 1])).toBe(0.5);
    expect(priceScore(3, [1, 1])).toBe(0);
  });

  it("aralığın altındaki her seviye için 0,5 düşer", () => {
    expect(priceScore(2, [3, 3])).toBe(0.5);
    expect(priceScore(1, [3, 3])).toBe(0);
  });

  it("0'ın altına inmez", () => {
    expect(priceScore(1, [3, 3])).toBeGreaterThanOrEqual(0);
  });
});

describe("historyScore", () => {
  const place = makePlace();

  it("geçmiş yoksa 0,5 döner", () => {
    expect(historyScore(undefined, false)).toBe(0.5);
  });

  it("yalnızca oy varsa (yıldız − 1) / 4 döner", () => {
    expect(historyScore(makeRating(place, 1), false)).toBe(0);
    expect(historyScore(makeRating(place, 3), false)).toBe(0.5);
    expect(historyScore(makeRating(place, 5), false)).toBe(1);
  });

  it("yalnızca beğeni varsa 1 döner", () => {
    expect(historyScore(undefined, true)).toBe(1);
  });

  it("ikisi de varsa oy puanı ile 0,75'in büyüğünü alır", () => {
    expect(historyScore(makeRating(place, 1), true)).toBe(0.75);
    expect(historyScore(makeRating(place, 5), true)).toBe(1);
  });
});

describe("scorePlace: eleme", () => {
  it("tam maxDistanceM mesafesindeki mekan elenmez", () => {
    const place = makePlace({ position: northOf(1000) });
    const exact = distanceInMeters(ORIGIN, place.position);
    const scored = scorePlace(place, ORIGIN, makePrefs({ maxDistanceM: exact }), EMPTY_USER_DATA);
    expect(scored).not.toBeNull();
    expect(scored?.breakdown.distance).toBe(0);
  });

  it("bir metre fazlası elenir", () => {
    const place = makePlace({ position: northOf(1000) });
    const exact = distanceInMeters(ORIGIN, place.position);
    expect(scorePlace(place, ORIGIN, makePrefs({ maxDistanceM: exact - 1 }), EMPTY_USER_DATA)).toBeNull();
  });
});

describe("scorePlace: toplam puan", () => {
  it("bileşenleri WEIGHTS ile ağırlıklandırıp yuvarlar", () => {
    const place = makePlace({ position: northOf(750) });
    const scored = mustScore(place, makePrefs({ categories: ["kebab"] }));
    const { category, distance, price, history } = scored.breakdown;
    const expected =
      category * WEIGHTS.category +
      distance * WEIGHTS.distance +
      price * WEIGHTS.price +
      history * WEIGHTS.history;
    expect(scored.score).toBe(Math.round(expected));
    expect(scored.distanceM).toBeCloseTo(750, 0);
  });

  it("en iyi durumda 100 verir", () => {
    const place = makePlace({ position: ORIGIN, categories: ["kebab"] });
    const scored = mustScore(place, makePrefs({ categories: ["kebab"] }), withFavorite(place));
    expect(scored.score).toBe(100);
  });

  it("her zaman 0…100 aralığında tam sayıdır", () => {
    const prefsList = [
      makePrefs(),
      makePrefs({ categories: ["pizza"], priceRange: [1, 1] }),
      makePrefs({ maxDistanceM: 250, priceRange: [3, 3] }),
    ];
    for (const prefs of prefsList) {
      for (const meters of [0, 100, 249, 700, 1499]) {
        for (const estimatedPrice of [1, 2, 3] as const) {
          const place = makePlace({ position: northOf(meters), estimatedPrice, categories: ["kebab"] });
          const scored = scorePlace(place, ORIGIN, prefs, EMPTY_USER_DATA);
          if (!scored) continue;
          expect(Number.isInteger(scored.score)).toBe(true);
          expect(scored.score).toBeGreaterThanOrEqual(0);
          expect(scored.score).toBeLessThanOrEqual(100);
        }
      }
    }
  });

  it("kategorisi bilinmeyen mekan, eşleşmeyenden yüksek, eşleşenden düşük puan alır", () => {
    const prefs = makePrefs({ categories: ["pizza"] });
    const match = mustScore(makePlace({ categories: ["pizza"] }), prefs);
    const unknown = mustScore(makePlace({ categories: [] }), prefs);
    const mismatch = mustScore(makePlace({ categories: ["kebab"] }), prefs);
    expect(unknown.score).toBeGreaterThan(mismatch.score);
    expect(unknown.score).toBeLessThan(match.score);
  });
});

describe("scorePlace: fiyat", () => {
  it("oy yoksa tahmini fiyatı kullanır", () => {
    const scored = mustScore(makePlace({ estimatedPrice: 3 }));
    expect(scored.price).toBe(3);
    expect(scored.priceIsEstimated).toBe(true);
  });

  it("kullanıcının fiyat düzeltmesi tahmini ezer", () => {
    const place = makePlace({ estimatedPrice: 3 });
    const scored = mustScore(place, makePrefs({ priceRange: [1, 1] }), withRating(place, 3, 1));
    expect(scored.price).toBe(1);
    expect(scored.priceIsEstimated).toBe(false);
    expect(scored.breakdown.price).toBe(1);
  });

  it("fiyat düzeltmesi olmayan oy tahmini korur", () => {
    const place = makePlace({ estimatedPrice: 3 });
    const scored = mustScore(place, makePrefs(), withRating(place, 3));
    expect(scored.price).toBe(3);
    expect(scored.priceIsEstimated).toBe(true);
  });
});

describe("scorePlace: geçmiş bileşeni", () => {
  const place = makePlace();

  it("dört durumu doğru yansıtır", () => {
    expect(mustScore(place).breakdown.history).toBe(0.5);
    expect(mustScore(place, makePrefs(), withRating(place, 5)).breakdown.history).toBe(1);
    expect(mustScore(place, makePrefs(), withFavorite(place)).breakdown.history).toBe(1);
    const both: UserData = {
      favorites: withFavorite(place).favorites,
      ratings: withRating(place, 1).ratings,
    };
    expect(mustScore(place, makePrefs(), both).breakdown.history).toBe(0.75);
  });

  it("başka mekanın oyunu ve beğenisini kullanmaz", () => {
    const other = makePlace({ id: "node/2" });
    expect(mustScore(place, makePrefs(), withRating(other, 5)).breakdown.history).toBe(0.5);
    expect(mustScore(place, makePrefs(), withFavorite(other)).breakdown.history).toBe(0.5);
  });
});

describe("scorePlace: reasons", () => {
  it("kategori seçilmemişse kategori etiketi vermez", () => {
    const reasons = mustScore(makePlace({ categories: ["kebab"] })).reasons;
    expect(reasons).not.toContain("category_match");
    expect(reasons).not.toContain("category_unknown");
  });

  it("kategori eşleşirse category_match verir", () => {
    const reasons = mustScore(makePlace({ categories: ["kebab"] }), makePrefs({ categories: ["kebab"] })).reasons;
    expect(reasons).toContain("category_match");
  });

  it("kategori bilinmiyorsa category_unknown verir", () => {
    const reasons = mustScore(makePlace(), makePrefs({ categories: ["kebab"] })).reasons;
    expect(reasons).toContain("category_unknown");
    expect(reasons).not.toContain("category_match");
  });

  it("kategori eşleşmiyorsa kategori etiketi vermez", () => {
    const reasons = mustScore(makePlace({ categories: ["pizza"] }), makePrefs({ categories: ["kebab"] })).reasons;
    expect(reasons).not.toContain("category_match");
    expect(reasons).not.toContain("category_unknown");
  });

  it("300 m ve altı very_close, üstü close, ikisi birlikte verilmez", () => {
    const at300 = mustScore(makePlace({ position: northOf(299) })).reasons;
    expect(at300).toContain("very_close");
    expect(at300).not.toContain("close");

    const at400 = mustScore(makePlace({ position: northOf(400) })).reasons;
    expect(at400).toContain("close");
    expect(at400).not.toContain("very_close");
  });

  it("maxDistanceM'nin yarısı ve ötesinde close vermez", () => {
    const reasons = mustScore(makePlace({ position: northOf(800) }), makePrefs({ maxDistanceM: 1500 })).reasons;
    expect(reasons).not.toContain("close");
    expect(reasons).not.toContain("very_close");
  });

  it("varsayılan tam fiyat aralığında price_match vermez", () => {
    expect(mustScore(makePlace()).reasons).not.toContain("price_match");
  });

  it("daraltılmış aralıkta ve aralık içindeyse price_match verir", () => {
    const reasons = mustScore(makePlace({ estimatedPrice: 2 }), makePrefs({ priceRange: [1, 2] })).reasons;
    expect(reasons).toContain("price_match");
  });

  it("daraltılmış aralığın dışındaysa price_match vermez", () => {
    const reasons = mustScore(makePlace({ estimatedPrice: 3 }), makePrefs({ priceRange: [1, 2] })).reasons;
    expect(reasons).not.toContain("price_match");
  });

  it("fiyat kullanıcının oyundan geliyorsa price_user_set verir", () => {
    const place = makePlace();
    expect(mustScore(place, makePrefs(), withRating(place, 3, 2)).reasons).toContain("price_user_set");
    expect(mustScore(place, makePrefs(), withRating(place, 3)).reasons).not.toContain("price_user_set");
    expect(mustScore(place).reasons).not.toContain("price_user_set");
  });

  it("favorite, rated_high ve rated_low etiketlerini yıldız eşiklerine göre verir", () => {
    const place = makePlace();
    expect(mustScore(place, makePrefs(), withFavorite(place)).reasons).toContain("favorite");
    expect(mustScore(place, makePrefs(), withRating(place, 4)).reasons).toContain("rated_high");
    expect(mustScore(place, makePrefs(), withRating(place, 5)).reasons).toContain("rated_high");
    expect(mustScore(place, makePrefs(), withRating(place, 3)).reasons).toEqual(
      expect.not.arrayContaining(["rated_high", "rated_low"]),
    );
    expect(mustScore(place, makePrefs(), withRating(place, 2)).reasons).toContain("rated_low");
    expect(mustScore(place, makePrefs(), withRating(place, 1)).reasons).toContain("rated_low");
  });

  it("etiketleri belirlenimli sırada üretir", () => {
    const place = makePlace({ categories: ["kebab"], position: northOf(100), estimatedPrice: 2 });
    const userData: UserData = {
      favorites: withFavorite(place).favorites,
      ratings: withRating(place, 5, 2).ratings,
    };
    const prefs = makePrefs({ categories: ["kebab"], priceRange: [1, 2] });
    expect(mustScore(place, prefs, userData).reasons).toEqual([
      "category_match",
      "very_close",
      "price_match",
      "price_user_set",
      "favorite",
      "rated_high",
    ]);
  });
});

describe("rankPlaces", () => {
  it("elenen mekanları çıkarır", () => {
    const near = makePlace({ id: "node/1", position: northOf(200) });
    const far = makePlace({ id: "node/2", position: northOf(3000) });
    const ranked = rankPlaces([far, near], ORIGIN, makePrefs(), EMPTY_USER_DATA);
    expect(ranked.map((s) => s.place.id)).toEqual(["node/1"]);
  });

  it("puana göre azalan sıralar", () => {
    const prefs = makePrefs({ categories: ["kebab"] });
    const mismatch = makePlace({ id: "node/1", position: northOf(100), categories: ["pizza"] });
    const match = makePlace({ id: "node/2", position: northOf(900), categories: ["kebab"] });
    const unknown = makePlace({ id: "node/3", position: northOf(100), categories: [] });
    const ranked = rankPlaces([mismatch, match, unknown], ORIGIN, prefs, EMPTY_USER_DATA);
    expect(ranked.map((s) => s.place.id)).toEqual(["node/2", "node/3", "node/1"]);
    const scores = ranked.map((s) => s.score);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
  });

  it("puan eşitse yakın olan önce gelir", () => {
    // Çok küçük mesafe farkı yuvarlanınca aynı puanı verir.
    const farther = makePlace({ id: "node/1", name: "A", position: northOf(501) });
    const closer = makePlace({ id: "node/2", name: "Z", position: northOf(500) });
    const ranked = rankPlaces([farther, closer], ORIGIN, makePrefs(), EMPTY_USER_DATA);
    expect(ranked[0].score).toBe(ranked[1].score);
    expect(ranked.map((s) => s.place.id)).toEqual(["node/2", "node/1"]);
  });

  it("puan ve mesafe eşitse ada göre sıralar", () => {
    const b = makePlace({ id: "node/1", name: "Beta" });
    const a = makePlace({ id: "node/2", name: "Alfa" });
    const ranked = rankPlaces([b, a], ORIGIN, makePrefs(), EMPTY_USER_DATA);
    expect(ranked.map((s) => s.place.name)).toEqual(["Alfa", "Beta"]);
  });

  it("girdi sırası ne olursa olsun aynı sonucu verir", () => {
    const places = [
      makePlace({ id: "node/1", name: "Beta" }),
      makePlace({ id: "node/2", name: "Alfa" }),
      makePlace({ id: "node/3", name: "Alfa", position: northOf(300) }),
    ];
    const forward = rankPlaces(places, ORIGIN, makePrefs(), EMPTY_USER_DATA).map((s) => s.place.id);
    const backward = rankPlaces([...places].reverse(), ORIGIN, makePrefs(), EMPTY_USER_DATA).map(
      (s) => s.place.id,
    );
    expect(backward).toEqual(forward);
  });

  it("boş listede boş dizi döner", () => {
    expect(rankPlaces([], ORIGIN, makePrefs(), EMPTY_USER_DATA)).toEqual([]);
  });

  it("girdi dizilerini ve nesnelerini değiştirmez", () => {
    const places = [
      makePlace({ id: "node/2", name: "B", position: northOf(900), categories: ["kebab"] }),
      makePlace({ id: "node/1", name: "A", position: northOf(100) }),
    ];
    const prefs = makePrefs({ categories: ["kebab"] });
    const userData = withFavorite(places[0]);
    const snapshot = structuredClone({ places, prefs, userData });

    rankPlaces(places, ORIGIN, prefs, userData);

    expect({ places, prefs, userData }).toEqual(snapshot);
  });
});
