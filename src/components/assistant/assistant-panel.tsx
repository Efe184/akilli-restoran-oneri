"use client";

import { Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { useAssistantSend } from "@/hooks/use-assistant-send";
import { useT } from "@/i18n/use-t";
import { collapseRetries, indexRanked, lastUserText } from "@/lib/assistant-view";
import type { Preferences } from "@/lib/preferences";
import type { ScoredPlace } from "@/lib/scoring";
import { useChatStore } from "@/stores/chat-store";
import { useLocationStore } from "@/stores/location-store";
import { AssistantMessage } from "./assistant-message";
import { CheckingView, DisabledView } from "./availability-view";
import { Composer } from "./composer";
import { EmptyState } from "./empty-state";
import { ErrorBanner } from "./error-banner";
import { MessageList } from "./message-list";
import { UserMessage } from "./user-message";

interface AssistantPanelProps {
  ranked: ScoredPlace[];
  /** Sekme görünür mü: erişilebilirlik kontrolü sekme ilk açıldığında yapılır. */
  active: boolean;
  /** Mekan kartı ya da iğnesi: mekanı seçer (detay Öneriler'de açılır, harita oraya gider). */
  onOpenPlace: (id: string) => void;
}

/**
 * Asistan sekmesi: üstte kaydırılan mesaj alanı, altta sabit giriş. Alt panelde giriş alanı ekranın
 * altında kalmasın diye kapsayıcı, panelin ekran dışında kalan kısmı kadar alttan boşluk alır.
 */
export function AssistantPanel({ ranked, active, onOpenPlace }: AssistantPanelProps) {
  const t = useT();
  const messages = useChatStore((s) => s.messages);
  const status = useChatStore((s) => s.status);
  const error = useChatStore((s) => s.error);
  const availability = useChatStore((s) => s.availability);
  const checkAvailability = useChatStore((s) => s.checkAvailability);
  const stop = useChatStore((s) => s.stop);
  const clear = useChatStore((s) => s.clear);
  const hasPosition = useLocationStore((s) => s.position !== null);
  const send = useAssistantSend(ranked);
  const byId = useMemo(() => indexRanked(ranked), [ranked]);
  const visible = useMemo(() => collapseRetries(messages), [messages]);
  const [checkFailed, setCheckFailed] = useState(false);
  // Uygulanan teklifler: mesaj kimliği → uygulamadan önceki tercihler (tek adımlık geri alma).
  const [applied, setApplied] = useState<Record<string, Preferences>>({});

  // Kontrol başarısızsa (ağ) durum "bilinmiyor" kalır; o zaman "tekrar dene" gösterilir.
  const check = useCallback(
    () =>
      checkAvailability().then(() => {
        if (useChatStore.getState().availability === "unknown") setCheckFailed(true);
      }),
    [checkAvailability],
  );

  useEffect(() => {
    if (active && useChatStore.getState().availability === "unknown") void check();
  }, [active, check]);

  const recheck = () => {
    setCheckFailed(false);
    void check();
  };

  const busy = status !== "idle";
  const disabledReason = !hasPosition || ranked.length === 0 ? t("chatNeedsPlaces") : null;

  const retry = () => {
    const text = lastUserText(messages);
    if (text && disabledReason === null) send(text);
  };

  if (availability === "unknown") return <CheckingView failed={checkFailed} onRetry={recheck} />;
  if (availability === "disabled" || error === "not_configured") return <DisabledView />;

  return (
    <div className="flex h-full min-h-0 flex-col pb-(--sheet-hidden,0px)">
      <div className="flex shrink-0 items-center justify-between gap-2 px-(--inset) pt-(--inset)">
        <h2 className="text-title">{t("chatTitle")}</h2>
        {messages.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => {
              clear();
              setApplied({});
            }}
            aria-label={t("chatClear")}
            title={t("chatClear")}
            className="rounded-full text-muted-foreground"
          >
            <Trash2 aria-hidden />
          </Button>
        )}
      </div>

      <MessageList busy={busy}>
        {messages.length === 0 ? (
          <EmptyState onPick={send} disabled={disabledReason !== null || busy} />
        ) : (
          <ol className="flex flex-col gap-3">
            {visible.map((message) =>
              message.role === "user" ? (
                <UserMessage key={message.id} content={message.content} />
              ) : (
                <AssistantMessage
                  key={message.id}
                  message={message}
                  byId={byId}
                  onOpenPlace={onOpenPlace}
                  appliedPrevious={applied[message.id]}
                  onApplied={(id, previous) => setApplied((map) => ({ ...map, [id]: previous }))}
                  onUndone={(id) =>
                    setApplied((map) => {
                      const next = { ...map };
                      delete next[id];
                      return next;
                    })
                  }
                />
              ),
            )}
          </ol>
        )}
      </MessageList>

      <div className="flex shrink-0 flex-col gap-2 px-(--inset) pt-2 pb-(--inset)">
        {error && !busy && <ErrorBanner code={error} onRetry={disabledReason === null ? retry : null} />}
        <Composer busy={busy} disabledReason={disabledReason} onSend={send} onStop={stop} />
        <p className="px-1 text-caption text-muted-foreground">{t("chatPrivacy")}</p>
      </div>
    </div>
  );
}
