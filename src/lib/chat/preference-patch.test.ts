import { describe, expect, it } from "vitest";
import { translate } from "@/i18n/messages";
import type { Preferences } from "@/lib/preferences";
import {
  applyPreferencePatch,
  describePreferencePatch,
  isNoopPatch,
  parsePreferencePatch,
} from "./preference-patch";

const CURRENT: Preferences = { categories: ["cafe"], maxDistanceM: 1500, priceRange: [1, 3] };

describe("parsePreferencePatch", () => {
  it("üç alanı birlikte çözer", () => {
    expect(parsePreferencePatch("mesafe=3000 fiyat=1-2 kategoriler=cafe,dessert")).toEqual({
      maxDistanceM: 3000,
      priceRange: [1, 2],
      categories: ["cafe", "dessert"],
    });
  });

  it("mesafeyi sınırlara sıkıştırır ve adıma yuvarlar", () => {
    expect(parsePreferencePatch("mesafe=99999")?.maxDistanceM).toBe(5000);
    expect(parsePreferencePatch("mesafe=10")?.maxDistanceM).toBe(5000);
    expect(parsePreferencePatch("mesafe=1300")?.maxDistanceM).toBe(1250);
  });

  it("km ekini ve virgüllü ondalığı kabul eder", () => {
    expect(parsePreferencePatch("mesafe=3km")?.maxDistanceM).toBe(3000);
    expect(parsePreferencePatch("mesafe=3 km")?.maxDistanceM).toBe(3000);
    expect(parsePreferencePatch("mesafe=2.5km")?.maxDistanceM).toBe(2500);
    expect(parsePreferencePatch("mesafe=2,5 km")?.maxDistanceM).toBe(2500);
    expect(parsePreferencePatch("mesafe=800m")?.maxDistanceM).toBe(750);
  });

  it("birimsiz küçük sayıyı kilometre sayar", () => {
    expect(parsePreferencePatch("mesafe=2")?.maxDistanceM).toBe(2000);
  });

  it("geçersiz mesafeyi atar", () => {
    expect(parsePreferencePatch("mesafe=uzak")).toBeNull();
    expect(parsePreferencePatch("mesafe=")).toBeNull();
  });

  it("fiyatı doğrular: tek değer, ters aralık, sınır dışı", () => {
    expect(parsePreferencePatch("fiyat=2")?.priceRange).toEqual([2, 2]);
    expect(parsePreferencePatch("fiyat=3-1")?.priceRange).toEqual([1, 3]);
    expect(parsePreferencePatch("fiyat=1–2")?.priceRange).toEqual([1, 2]);
    expect(parsePreferencePatch("fiyat=0-2")).toBeNull();
    expect(parsePreferencePatch("fiyat=1-4")).toBeNull();
    expect(parsePreferencePatch("fiyat=ucuz")).toBeNull();
  });

  it("kategorilerde bilinmeyenleri atar, hiç kalmazsa alanı atar", () => {
    expect(parsePreferencePatch("kategoriler=cafe,sushi,dessert")?.categories).toEqual(["cafe", "dessert"]);
    expect(parsePreferencePatch("kategoriler=cafe, dessert")?.categories).toEqual(["cafe", "dessert"]);
    expect(parsePreferencePatch("kategoriler=sushi,ramen")).toBeNull();
    expect(parsePreferencePatch("kategoriler=sushi mesafe=2000")).toEqual({ maxDistanceM: 2000 });
    expect(parsePreferencePatch("kategoriler=street-food")?.categories).toEqual(["street_food"]);
  });

  it("İngilizce anahtarları ve büyük harfi kabul eder", () => {
    expect(parsePreferencePatch("Distance=3000 Price=1-2 Categories=cafe")).toEqual({
      maxDistanceM: 3000,
      priceRange: [1, 2],
      categories: ["cafe"],
    });
    expect(parsePreferencePatch("MESAFE: 2000")?.maxDistanceM).toBe(2000);
  });

  it("geçersiz alanı atıp geçerlileri korur; hiçbiri yoksa null", () => {
    expect(parsePreferencePatch("fiyat=9 mesafe=2000")).toEqual({ maxDistanceM: 2000 });
    expect(parsePreferencePatch("")).toBeNull();
    expect(parsePreferencePatch("bilinmeyen=3")).toBeNull();
  });
});

describe("isNoopPatch", () => {
  it("aynı değerler no-op, kategori sırası önemsiz", () => {
    expect(isNoopPatch({ maxDistanceM: 1500, priceRange: [1, 3], categories: ["cafe"] }, CURRENT)).toBe(true);
    expect(
      isNoopPatch({ categories: ["dessert", "cafe"] }, { ...CURRENT, categories: ["cafe", "dessert"] }),
    ).toBe(true);
  });

  it("herhangi bir alan farklıysa no-op değil", () => {
    expect(isNoopPatch({ maxDistanceM: 2000 }, CURRENT)).toBe(false);
    expect(isNoopPatch({ priceRange: [1, 2] }, CURRENT)).toBe(false);
    expect(isNoopPatch({ categories: ["cafe", "dessert"] }, CURRENT)).toBe(false);
  });
});

describe("applyPreferencePatch", () => {
  it("yalnızca teklifteki alanları değiştirir ve yeni nesne döner", () => {
    const next = applyPreferencePatch(CURRENT, { maxDistanceM: 3000 });
    expect(next).toEqual({ categories: ["cafe"], maxDistanceM: 3000, priceRange: [1, 3] });
    expect(next).not.toBe(CURRENT);
    expect(next.categories).not.toBe(CURRENT.categories);
    expect(CURRENT.maxDistanceM).toBe(1500);
  });
});

describe("describePreferencePatch", () => {
  const t = (key: Parameters<typeof translate>[1], params?: Record<string, string | number>) =>
    translate("tr", key, params);

  it("her alan için okunur parça üretir", () => {
    expect(
      describePreferencePatch(
        { maxDistanceM: 3000, categories: ["cafe", "dessert"], priceRange: [1, 2] },
        "tr",
        t,
      ),
    ).toEqual(["Maksimum mesafe: 3,0 km", "Mutfak: Kafe, Tatlı ve Pastane", "Fiyat: ₺–₺₺"]);
  });

  it("tek fiyat seviyesini ve İngilizceyi destekler", () => {
    const en = (key: Parameters<typeof translate>[1], params?: Record<string, string | number>) =>
      translate("en", key, params);
    expect(describePreferencePatch({ priceRange: [2, 2], maxDistanceM: 500 }, "en", en)).toEqual([
      "Maximum distance: 500 m",
      "Price: ₺₺",
    ]);
  });
});
