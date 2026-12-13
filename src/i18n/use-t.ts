import { useCallback } from "react";
import { DEFAULT_LOCALE, translate, type MessageKey } from "./messages";

/** Çeviri fonksiyonu döner. Dil seçimi eklendiğinde yalnızca bu dosya değişecek. */
export function useT() {
  const locale = DEFAULT_LOCALE;
  return useCallback(
    (key: MessageKey, params?: Record<string, string | number>) => translate(locale, key, params),
    [locale],
  );
}
