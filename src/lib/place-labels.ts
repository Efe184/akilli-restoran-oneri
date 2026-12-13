import type { CategoryId, PlaceKind } from "@/lib/places/types";

/** Türle aynı şeyi söyleyen kategori: "Kafe · Kafe" gibi tekrarı önlemek için gösterimden çıkarılır. */
const KIND_TWIN: Partial<Record<PlaceKind, CategoryId>> = { cafe: "cafe", bakery: "dessert", ice_cream: "dessert" };

/** Gösterimde türün yanına yazılacak kategoriler. Yalnızca gösterim içindir; puanlama etkilenmez. */
export function displayCategories(kind: PlaceKind, categories: readonly CategoryId[]): CategoryId[] {
  return categories.filter((category) => category !== KIND_TWIN[kind]);
}
