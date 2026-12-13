import { useCallback } from "react";
import { useLocale } from "@/i18n/use-t";
import type { ScoredPlace } from "@/lib/scoring";
import { useChatStore, type ChatSnapshot } from "@/stores/chat-store";
import { usePreferencesStore } from "@/stores/preferences-store";
import { useUserDataStore } from "@/stores/user-data-store";

/** Gönderme anındaki anlık görüntü: depolar çağrı anında okunur, bileşen onlara abone olmaz. */
function useSnapshot(ranked: readonly ScoredPlace[]): () => ChatSnapshot {
  const locale = useLocale();
  return useCallback(() => {
    const { categories, maxDistanceM, priceRange } = usePreferencesStore.getState();
    const { favorites, ratings } = useUserDataStore.getState();
    return {
      ranked,
      preferences: { categories, maxDistanceM, priceRange },
      userData: { favorites, ratings },
      locale,
    };
  }, [ranked, locale]);
}

/** Mesajı o anki anlık görüntüyle gönderir: sıralı liste, tercihler, beğeni/oy ve dil. */
export function useAssistantSend(ranked: readonly ScoredPlace[]): (text: string) => void {
  const snapshot = useSnapshot(ranked);
  const send = useChatStore((s) => s.send);
  return useCallback((text: string) => void send(text, snapshot()), [snapshot, send]);
}

/** Başarısız son turu silip aynı soruyu yeniden gönderir (kullanıcı mesajı çoğalmaz). */
export function useAssistantRetry(ranked: readonly ScoredPlace[]): () => void {
  const snapshot = useSnapshot(ranked);
  const retry = useChatStore((s) => s.retry);
  return useCallback(() => void retry(snapshot()), [snapshot, retry]);
}
