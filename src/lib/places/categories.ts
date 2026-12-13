import type { CategoryId, PlaceKind, PriceLevel } from "./types";

/**
 * OSM `cuisine` değeri → kategori. Anahtarlar küçük harf ve alt çizgilidir.
 * Türkiye'de "turkish", "regional" ve "local" çoğunlukla esnaf lokantası/ev yemeği
 * anlamında kullanıldığı için home_cooking'e gider.
 */
const CUISINE_TO_CATEGORY: Readonly<Record<string, CategoryId>> = {
  // Ev yemekleri
  turkish: "home_cooking",
  regional: "home_cooking",
  local: "home_cooking",
  traditional: "home_cooking",
  anatolian: "home_cooking",
  home_cooking: "home_cooking",
  lokanta: "home_cooking",
  ottoman: "home_cooking",
  soup: "home_cooking",
  stew: "home_cooking",
  // Kebap ve döner
  kebab: "kebab",
  kebap: "kebab",
  doner: "kebab",
  doner_kebab: "kebab",
  shawarma: "kebab",
  gyros: "kebab",
  grill: "kebab",
  barbecue: "kebab",
  bbq: "kebab",
  steak_house: "kebab",
  steak: "kebab",
  meat: "kebab",
  ocakbasi: "kebab",
  iskender: "kebab",
  // Pide ve lahmacun
  pide: "pide",
  lahmacun: "pide",
  turkish_pizza: "pide",
  borek: "pide",
  gozleme: "pide",
  manti: "home_cooking",
  // Pizza ve İtalyan
  pizza: "pizza",
  italian: "pizza",
  pasta: "pizza",
  // Burger
  burger: "burger",
  hamburger: "burger",
  // Tavuk
  chicken: "chicken",
  fried_chicken: "chicken",
  chicken_wings: "chicken",
  wings: "chicken",
  // Balık ve deniz ürünleri
  fish: "seafood",
  seafood: "seafood",
  fish_and_chips: "seafood",
  friture: "seafood",
  // Sokak lezzetleri
  street_food: "street_food",
  sandwich: "street_food",
  kumpir: "street_food",
  baked_potato: "street_food",
  tantuni: "street_food",
  kokorec: "street_food",
  toast: "street_food",
  hot_dog: "street_food",
  wrap: "street_food",
  kebab_wrap: "street_food",
  bagel: "street_food",
  deli: "street_food",
  tacos: "world",
  // Kahvaltı
  breakfast: "breakfast",
  brunch: "breakfast",
  kahvalti: "breakfast",
  // Kafe
  coffee_shop: "cafe",
  coffee: "cafe",
  cafe: "cafe",
  kahve: "cafe",
  espresso: "cafe",
  latte: "cafe",
  tea: "cafe",
  tea_house: "cafe",
  bubble_tea: "cafe",
  // Tatlı ve pastane
  dessert: "dessert",
  desserts: "dessert",
  ice_cream: "dessert",
  icecream: "dessert",
  cake: "dessert",
  pastry: "dessert",
  bakery: "dessert",
  patisserie: "dessert",
  baklava: "dessert",
  waffle: "dessert",
  crepe: "dessert",
  donut: "dessert",
  chocolate: "dessert",
  sweets: "dessert",
  candy: "dessert",
  frozen_yogurt: "dessert",
  // Dünya mutfağı
  asian: "world",
  chinese: "world",
  japanese: "world",
  korean: "world",
  thai: "world",
  vietnamese: "world",
  indian: "world",
  pakistani: "world",
  mexican: "world",
  american: "world",
  french: "world",
  frenk: "world",
  spanish: "world",
  greek: "world",
  mediterranean: "world",
  arab: "world",
  lebanese: "world",
  middle_eastern: "world",
  persian: "world",
  german: "world",
  russian: "world",
  georgian: "world",
  international: "world",
  fusion: "world",
  vegetarian: "world",
  vegan: "world",
  salad: "world",
  fine_dining: "world",
  noodle: "world",
  sushi: "world",
  ramen: "world",
  beef_bowl: "world",
};

/** Etiket değerini eşleme anahtarına çevirir: küçük harf, kırpılmış, boşluk/tire → alt çizgi. */
function normalizeKey(raw: string): string {
  return raw
    .trim()
    .toLocaleLowerCase("en-US")
    .replace(/[\s-]+/g, "_");
}

/** Türü tek başına "tatlı" anlamına gelen mekanlar: kafe türünün her zaman `cafe` alması gibi `dessert` alırlar. */
const DESSERT_KINDS: readonly string[] = ["bakery", "ice_cream"];

/**
 * Mekan türü (`PlaceKind`) ve OSM `cuisine` etiketinden kategori listesi türetir.
 * `cuisine` noktalı virgülle ayrılmış olabilir; eşleşmeyen değerler yok sayılır.
 * Sonuç tekrarsızdır ve ilk görülme sırasını korur.
 */
export function deriveCategories(
  kind: string | undefined,
  cuisine: string | undefined,
): CategoryId[] {
  const result = new Set<CategoryId>();
  const normalizedKind = kind === undefined ? undefined : normalizeKey(kind);
  if (normalizedKind === "cafe") result.add("cafe");
  if (normalizedKind !== undefined && DESSERT_KINDS.includes(normalizedKind)) result.add("dessert");
  if (cuisine) {
    for (const part of cuisine.split(";")) {
      const key = normalizeKey(part);
      if (key === "") continue;
      const category = Object.hasOwn(CUISINE_TO_CATEGORY, key) ? CUISINE_TO_CATEGORY[key] : undefined;
      if (category) result.add(category);
    }
  }
  return [...result];
}

/**
 * Tür ve kategoriden fiyat tahmini. Önce türe göre taban belirlenir
 * (fast_food, bakery ve ice_cream 1, diğerleri 2); seafood 3'e, street_food 1'e çeker.
 * seafood ve street_food birlikteyse pahalı olan kazanır.
 */
export function estimatePrice(kind: PlaceKind, categories: readonly CategoryId[]): PriceLevel {
  if (categories.includes("seafood")) return 3;
  if (categories.includes("street_food")) return 1;
  return kind === "fast_food" || kind === "bakery" || kind === "ice_cream" ? 1 : 2;
}
