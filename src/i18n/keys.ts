import { displayCategories } from "@/lib/place-labels";
import type { CategoryId, PlaceKind } from "@/lib/places/types";
import type { ReasonCode } from "@/lib/scoring";
import type { MessageKey } from "./messages";

// Şablon dizeler MessageKey ile derleme zamanında denetlenir: bir anahtar eksikse tip hatası verir.
export const categoryMessageKey = (id: CategoryId): MessageKey => `category_${id}`;
export const kindMessageKey = (kind: PlaceKind): MessageKey => `kind_${kind}`;
export const reasonMessageKey = (code: ReasonCode): MessageKey => `reason_${code}`;

/** Tür adı ve (tekrar etmeyen) kategori adları; satır, detay ve favorilerde ortak kullanılır. */
export const placeLabelKeys = (kind: PlaceKind, categories: readonly CategoryId[]): MessageKey[] => [
  kindMessageKey(kind),
  ...displayCategories(kind, categories).map(categoryMessageKey),
];
