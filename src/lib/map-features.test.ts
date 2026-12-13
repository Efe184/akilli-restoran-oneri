import { describe, expect, it } from "vitest";
import { circleCollection, placesToFeatureCollection, selectedToFeatureCollection, snapshotToFeatureCollection } from "./map-features";
import type { Place } from "./places/types";
import type { ScoredPlace } from "./scoring";

function scored(id: string, score: number): ScoredPlace {
  const place: Place = {
    id,
    name: `Mekan ${id}`,
    kind: "cafe",
    categories: [],
    position: { lat: 39.77, lon: 30.52 },
    address: null,
    estimatedPrice: 2,
    openingHours: null,
    phone: null,
    website: null,
  };
  return {
    place,
    distanceM: 100,
    score,
    breakdown: { category: 1, distance: 1, price: 1, history: 0.5 },
    reasons: [],
    price: 2,
    priceIsEstimated: true,
  };
}

describe("placesToFeatureCollection", () => {
  const ranked = [scored("a", 90), scored("b", 80), scored("c", 70)];

  it("sırayı korur, sıra numarası verir ve ilk N'i top işaretler", () => {
    const fc = placesToFeatureCollection(ranked, 2);
    expect(fc.features.map((f) => f.properties?.id)).toEqual(["a", "b", "c"]);
    expect(fc.features.map((f) => f.properties?.rank)).toEqual([1, 2, 3]);
    expect(fc.features.map((f) => f.properties?.top)).toEqual([true, true, false]);
  });

  it("koordinatı [boylam, enlem] sırasıyla yazar", () => {
    const fc = placesToFeatureCollection(ranked, 1);
    expect(fc.features[0].geometry.coordinates).toEqual([30.52, 39.77]);
  });

  it("boş listede boş koleksiyon döner", () => {
    expect(placesToFeatureCollection([], 10).features).toEqual([]);
  });
});

describe("selectedToFeatureCollection", () => {
  const ranked = [scored("a", 90), scored("b", 80)];

  it("seçili mekanı sırasıyla döner", () => {
    const fc = selectedToFeatureCollection(ranked, "b", 1);
    expect(fc.features).toHaveLength(1);
    expect(fc.features[0].properties).toMatchObject({ id: "b", rank: 2, top: false });
  });

  it("seçim yoksa ya da listede değilse boştur", () => {
    expect(selectedToFeatureCollection(ranked, null, 1).features).toEqual([]);
    expect(selectedToFeatureCollection(ranked, "zzz", 1).features).toEqual([]);
  });
});

describe("circleCollection", () => {
  it("merkez ya da yarıçap yoksa boştur", () => {
    expect(circleCollection(null, 500).features).toEqual([]);
    expect(circleCollection({ lat: 1, lon: 1 }, null).features).toEqual([]);
    expect(circleCollection({ lat: 1, lon: 1 }, 0).features).toEqual([]);
  });

  it("geçerliyse tek çokgen üretir", () => {
    const fc = circleCollection({ lat: 39.77, lon: 30.52 }, 1500);
    expect(fc.features).toHaveLength(1);
    expect(fc.features[0].geometry.type).toBe("Polygon");
  });
});

describe("snapshotToFeatureCollection", () => {
  it("anlık görüntü yoksa boş koleksiyon döner", () => {
    expect(snapshotToFeatureCollection(null).features).toEqual([]);
  });
  it("tek nokta üretir: [lon, lat] sırası ve ad", () => {
    const [feature] = snapshotToFeatureCollection({ id: "node/9", name: "Uzak", position: { lat: 10, lon: 20 } }).features;
    expect(feature.geometry.coordinates).toEqual([20, 10]);
    expect(feature.properties).toMatchObject({ id: "node/9", name: "Uzak", outOfArea: true });
  });
});
