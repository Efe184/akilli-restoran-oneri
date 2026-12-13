import { useCallback } from "react";
import { useSettingsStore } from "@/stores/settings-store";
import { translate, type MessageKey } from "./messages";

/** Geçerli dil; ayarlar deposundan okunur. */
export function useLocale() {
  return useSettingsStore((s) => s.locale);
}

/** Çeviri fonksiyonu döner; dil değişince kimliği de değişir. */
export function useT() {
  const locale = useLocale();
  return useCallback(
    (key: MessageKey, params?: Record<string, string | number>) => translate(locale, key, params),
    [locale],
  );
}
