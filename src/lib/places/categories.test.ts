import { describe, expect, it } from "vitest";
import { deriveCategories, estimatePrice } from "./categories";
import { CATEGORY_IDS } from "./types";

describe("deriveCategories", () => {
  it("amenity=cafe her zaman cafe kategorisini alır", () => {
    expect(deriveCategories("cafe", undefined)).toEqual(["cafe"]);
    expect(deriveCategories("cafe", "kebab")).toEqual(["cafe", "kebab"]);
  });

  it("cuisine yoksa ve kafe değilse boş döner", () => {
    expect(deriveCategories("restaurant", undefined)).toEqual([]);
    expect(deriveCategories("restaurant", "")).toEqual([]);
  });

  it("noktalı virgülle ayrılmış değerleri ayrı ayrı eşler, bilinmeyeni atar", () => {
    expect(deriveCategories("fast_food", "burger;fast_food;coffee_shop")).toEqual(["burger", "cafe"]);
    expect(deriveCategories("restaurant", "turkish;kebab;mumbar;kuzu_şiş")).toEqual([
      "home_cooking",
      "kebab",
    ]);
  });

  it("büyük harf, boşluk ve tireyi normalleştirir", () => {
    expect(deriveCategories("restaurant", " Kebab ; ICE CREAM ")).toEqual(["kebab", "dessert"]);
    expect(deriveCategories("restaurant", "ice-cream")).toEqual(["dessert"]);
  });

  it("aynı kategoriyi tekrar etmez", () => {
    expect(deriveCategories("cafe", "coffee_shop;coffee;tea")).toEqual(["cafe"]);
  });

  it("yaygın Türkiye değerlerini doğru kategoriye eşler", () => {
    const expected: Record<string, string> = {
      kebab: "kebab",
      doner: "kebab",
      turkish: "home_cooking",
      regional: "home_cooking",
      local: "home_cooking",
      pide: "pide",
      lahmacun: "pide",
      pizza: "pizza",
      italian: "pizza",
      burger: "burger",
      chicken: "chicken",
      fish: "seafood",
      seafood: "seafood",
      sandwich: "street_food",
      kumpir: "street_food",
      breakfast: "breakfast",
      coffee_shop: "cafe",
      dessert: "dessert",
      ice_cream: "dessert",
      cake: "dessert",
      asian: "world",
      chinese: "world",
      sushi: "world",
      mexican: "world",
      indian: "world",
    };
    for (const [cuisine, category] of Object.entries(expected)) {
      expect(deriveCategories("restaurant", cuisine), cuisine).toEqual([category]);
    }
  });

  it("yalnızca geçerli kategori kimlikleri üretir", () => {
    const result = deriveCategories("cafe", "kebab;pizza;sushi;waffle;breakfast;tea;steak_house");
    for (const id of result) expect(CATEGORY_IDS).toContain(id);
  });

  it("Object prototipindeki adları kategori sanmaz", () => {
    expect(deriveCategories("restaurant", "constructor;toString;__proto__")).toEqual([]);
  });
});

describe("yeni türler", () => {
  it("bakery ve ice_cream her zaman dessert alır, cuisine ile birleşir", () => {
    expect(deriveCategories("bakery", undefined)).toEqual(["dessert"]);
    expect(deriveCategories("ice_cream", "ice_cream")).toEqual(["dessert"]);
    expect(deriveCategories("bakery", "turkish;pastry")).toEqual(["dessert", "home_cooking"]);
  });
});

describe("estimatePrice", () => {
  it("bakery ve ice_cream için 1", () => {
    expect(estimatePrice("bakery", ["dessert"])).toBe(1);
    expect(estimatePrice("ice_cream", ["dessert"])).toBe(1);
  });

  it("türe göre taban fiyatı verir", () => {
    expect(estimatePrice("fast_food", [])).toBe(1);
    expect(estimatePrice("cafe", ["cafe"])).toBe(2);
    expect(estimatePrice("restaurant", [])).toBe(2);
  });

  it("seafood 3'e, street_food 1'e çeker", () => {
    expect(estimatePrice("restaurant", ["seafood"])).toBe(3);
    expect(estimatePrice("fast_food", ["seafood"])).toBe(3);
    expect(estimatePrice("restaurant", ["street_food"])).toBe(1);
    expect(estimatePrice("cafe", ["street_food"])).toBe(1);
  });

  it("diğer kategoriler fiyatı değiştirmez", () => {
    expect(estimatePrice("restaurant", ["kebab", "pizza"])).toBe(2);
    expect(estimatePrice("fast_food", ["burger"])).toBe(1);
  });
});
