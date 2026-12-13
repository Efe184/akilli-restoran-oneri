import { describe, expect, it } from "vitest";
import type { ScoredPlace } from "./scoring";
import {
  classifyPlacesError,
  deriveListState,
  MAX_LISTED,
  splitRecommendations,
  TOP_COUNT,
  type ListStateInput,
} from "./recommendations";

const base: ListStateInput = {
  locationStatus: "ready",
  hasPosition: true,
  placesStatus: "ready",
  placesCount: 5,
  rankedCount: 3,
};

describe("deriveListState", () => {
  it("konum yokken bekliyor ya da başarısız der", () => {
    const noPosition = { ...base, hasPosition: false };
    expect(deriveListState({ ...noPosition, locationStatus: "locating" })).toBe("waiting_location");
    expect(deriveListState({ ...noPosition, locationStatus: "idle" })).toBe("waiting_location");
    expect(deriveListState({ ...noPosition, locationStatus: "denied" })).toBe("location_failed");
    expect(deriveListState({ ...noPosition, locationStatus: "unsupported" })).toBe("location_failed");
  });

  it("konum varken hata durumu öne geçer", () => {
    expect(deriveListState({ ...base, placesStatus: "error" })).toBe("error");
  });

  it("ilk yüklemede iskelet, yenilemede eski liste", () => {
    expect(deriveListState({ ...base, placesStatus: "idle", rankedCount: 0 })).toBe("loading");
    expect(deriveListState({ ...base, placesStatus: "loading", rankedCount: 0 })).toBe("loading");
    expect(deriveListState({ ...base, placesStatus: "loading", rankedCount: 4 })).toBe("ready");
  });

  it("mekan yoksa empty_area, hepsi elendiyse no_match", () => {
    expect(deriveListState({ ...base, placesCount: 0, rankedCount: 0 })).toBe("empty_area");
    expect(deriveListState({ ...base, placesCount: 8, rankedCount: 0 })).toBe("no_match");
    expect(deriveListState(base)).toBe("ready");
  });
});

describe("splitRecommendations", () => {
  const make = (n: number) => Array.from({ length: n }, (_, i) => ({ score: i }) as unknown as ScoredPlace);

  it("ilk TOP_COUNT öneri, kalanı diğerleri", () => {
    const { top, others } = splitRecommendations(make(25));
    expect(top).toHaveLength(TOP_COUNT);
    expect(others).toHaveLength(15);
  });

  it("toplamı MAX_LISTED ile sınırlar", () => {
    const { top, others } = splitRecommendations(make(MAX_LISTED + 50));
    expect(top.length + others.length).toBe(MAX_LISTED);
  });

  it("az mekanda diğerleri boştur", () => {
    expect(splitRecommendations(make(3)).others).toEqual([]);
  });
});

describe("classifyPlacesError", () => {
  it("sabit kodları türlere ayırır, geri kalanı sunucu hatasıdır", () => {
    expect(classifyPlacesError("network_error")).toBe("network");
    expect(classifyPlacesError("invalid_response")).toBe("invalid");
    expect(classifyPlacesError("http_502")).toBe("server");
    expect(classifyPlacesError("Overpass yanıt vermedi")).toBe("server");
    expect(classifyPlacesError(null)).toBe("server");
  });
});
