import { describe, expect, it } from "vitest";
import { outOfAreaSnapshot, resolveDetailTarget } from "./detail-target";
import type { Place } from "./places/types";
import { scorePlace } from "./scoring";
import { DEFAULT_PREFERENCES } from "./preferences";
import type { UserData } from "./user-data";

const place: Place = {
  id: "node/1",
  name: "Test",
  kind: "cafe",
  categories: ["cafe"],
  position: { lat: 41, lon: 29 },
  address: null,
  estimatedPrice: 2,
  openingHours: null,
  phone: null,
  website: null,
};
const empty: UserData = { favorites: {}, ratings: {} };
const scored = scorePlace(place, place.position, DEFAULT_PREFERENCES, empty);

describe("resolveDetailTarget", () => {
  it("seçim yoksa null", () => {
    expect(resolveDetailTarget(null, scored ? [scored] : [], empty)).toBeNull();
  });

  it("sıralı listedeki mekanı puanlı döner", () => {
    expect(scored).not.toBeNull();
    const target = resolveDetailTarget("node/1", scored ? [scored] : [], empty);
    expect(target?.kind).toBe("scored");
  });

  it("listede olmayan favoriyi anlık görüntüden döner", () => {
    const snapshot = { id: "node/9", name: "Uzak", kind: "cafe" as const, categories: [], position: { lat: 1, lon: 1 }, address: null };
    const data: UserData = { favorites: { "node/9": { savedAt: "2026-01-01T00:00:00Z", place: snapshot } }, ratings: {} };
    expect(resolveDetailTarget("node/9", [], data)).toEqual({ kind: "snapshot", snapshot });
  });

  it("hiçbir kaynakta yoksa null", () => {
    expect(resolveDetailTarget("node/404", [], empty)).toBeNull();
  });
});

describe("outOfAreaSnapshot", () => {
  const snapshot = { id: "node/9", name: "Uzak", kind: "cafe" as const, categories: [], position: { lat: 1, lon: 1 }, address: null };
  const data: UserData = { favorites: { "node/9": { savedAt: "2026-01-01T00:00:00Z", place: snapshot } }, ratings: {} };

  it("listede olmayan seçili favori için anlık görüntüyü döner", () => {
    expect(outOfAreaSnapshot("node/9", [], data)).toEqual(snapshot);
  });
  it("seçim yoksa ya da mekan listedeyse null", () => {
    expect(outOfAreaSnapshot(null, [], data)).toBeNull();
    expect(scored).not.toBeNull();
    expect(outOfAreaSnapshot("node/1", scored ? [scored] : [], empty)).toBeNull();
  });
});
