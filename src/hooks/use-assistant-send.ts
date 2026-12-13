import { useCallback } from "react";
import { useLocale } from "@/i18n/use-t";
import type { ScoredPlace } from "@/lib/scoring";
import { useChatStore } from "@/stores/chat-store";
import { usePreferencesStore } from "@/stores/preferences-store";
import { useUserDataStore } from "@/stores/user-data-store";

/**
 * Mesajı o anki anlık görüntüyle gönderir: sıralı liste, tercihler, beğeni/oy ve dil. Depolar
 * gönderme anında okunur; bileşen bunlara abone olup gereksiz yere yeniden çizilmez.
 */
export function useAssistantSend(ranked: readonly ScoredPlace[]): (text: string) => void {
  const locale = useLocale();
  const send = useChatStore((s) => s.send);
  return useCallback(
    (text: string) => {
      const { categories, maxDistanceM, priceRange } = usePreferencesStore.getState();
      const { favorites, ratings } = useUserDataStore.getState();
      void send(text, {
        ranked,
        preferences: { categories, maxDistanceM, priceRange },
        userData: { favorites, ratings },
        locale,
      });
    },
    [ranked, locale, send],
  );
}
