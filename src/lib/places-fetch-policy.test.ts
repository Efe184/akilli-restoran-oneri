import { describe, expect, it } from "vitest";
import type { LastFetch } from "@/stores/places-store";
import { needsPlacesFetch } from "./places-fetch-policy";

const A = { lat: 39.7767, lon: 30.5206 };
const B = { lat: 39.8, lon: 30.55 }; // A'dan birkaç km uzak
const target = (center: typeof A, radiusM = 1600): LastFetch => ({ center, radiusM });

describe("needsPlacesFetch", () => {
  it("ilk yüklemede çeker", () => {
    expect(needsPlacesFetch(null, null, A, 1600)).toBe(true);
  });

  it("aynı yerde ve aynı yarıçapta çekmez", () => {
    expect(needsPlacesFetch(target(A), target(A), A, 1600)).toBe(false);
  });

  it("yarıçap değişince çeker", () => {
    expect(needsPlacesFetch(target(A), target(A), A, 2100)).toBe(true);
  });

  it("A → B → A: B isteği sürerken A'ya dönülünce yeniden çeker", () => {
    // lastFetch hâlâ A, en son hedeflenen istek B.
    expect(needsPlacesFetch(target(B), target(A), A, 1600)).toBe(true);
  });

  it("başarısız istekten sonra aynı yerde kalınca yeniden denemez", () => {
    // İstek hata verdi: lastFetch eski (null), requested hedefte; sonsuz yeniden deneme olmamalı.
    expect(needsPlacesFetch(target(A), null, A, 1600)).toBe(false);
  });

  it("yeniden bağlanınca (requested boş) son başarılı isteğe bakar", () => {
    expect(needsPlacesFetch(null, target(A), A, 1600)).toBe(false);
    expect(needsPlacesFetch(null, target(A), B, 1600)).toBe(true);
  });
});
