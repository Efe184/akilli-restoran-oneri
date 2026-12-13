import type { CategoryId, PlaceKind } from "@/lib/places/types";
import type { ReasonCode } from "@/lib/scoring";
import type { MessageKey } from "./messages";

// Şablon dizeler MessageKey ile derleme zamanında denetlenir: bir anahtar eksikse tip hatası verir.
export const categoryMessageKey = (id: CategoryId): MessageKey => `category_${id}`;
export const kindMessageKey = (kind: PlaceKind): MessageKey => `kind_${kind}`;
export const reasonMessageKey = (code: ReasonCode): MessageKey => `reason_${code}`;
