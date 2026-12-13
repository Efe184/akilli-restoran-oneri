"use client";

import { TriangleAlert } from "lucide-react";
import { Fragment, useMemo } from "react";
import { useT } from "@/i18n/use-t";
import { mentionedPlaces, resolvePlace } from "@/lib/assistant-view";
import { parseSegments } from "@/lib/chat/segments";
import type { Preferences } from "@/lib/preferences";
import type { ScoredPlace } from "@/lib/scoring";
import type { ChatMessage } from "@/stores/chat-store";
import { MentionedPlaceCard } from "./mentioned-place-card";
import { PlaceMention } from "./place-mention";
import { ProposalButton } from "./proposal-button";
import { TypingDots } from "./typing-dots";

interface AssistantMessageProps {
  message: ChatMessage;
  byId: ReadonlyMap<string, ScoredPlace>;
  onOpenPlace: (id: string) => void;
  appliedPrevious: Preferences | undefined;
  onApplied: (messageId: string, previous: Preferences) => void;
  onUndone: (messageId: string) => void;
}

/**
 * Asistan yanıtı: metin ve satır içi mekan iğneleri bir balonda; altında anılan mekanların kartları
 * ve (varsa) tercih teklifi. Akış sürerken yarım işaretler gösterilmez ve sona yazma göstergesi gelir.
 */
export function AssistantMessage({ message, byId, onOpenPlace, appliedPrevious, onApplied, onUndone }: AssistantMessageProps) {
  const t = useT();
  const streaming = message.status === "streaming";
  const segments = useMemo(() => parseSegments(message.content, { streaming }), [message.content, streaming]);
  const places = useMemo(() => mentionedPlaces(segments, message.placeIds, byId), [segments, message.placeIds, byId]);
  const proposal = segments.find((s) => s.type === "proposal");
  const hasText = segments.some((s) => s.type === "text" || s.type === "place");

  // İlk parça gelmeden önce yalnızca "düşünüyor" göstergesi.
  if (!hasText && streaming) {
    return (
      <li className="flex max-w-[92%] flex-col items-start">
        <div className="materialize-fast flex items-center gap-2 rounded-[1.125rem] rounded-bl-md bg-fill px-3.5 py-2.5 text-footnote text-muted-foreground">
          <TypingDots />
          {t("chatThinking")}
        </div>
      </li>
    );
  }
  // Hiç metin gelmeden biten (hata) yanıt balon olarak çizilmez; hata alttaki uyarıda anlatılır.
  if (!hasText && !proposal) return null;

  return (
    <li className="flex max-w-[92%] flex-col items-start gap-2">
      {hasText && (
        <div className="rounded-[1.125rem] rounded-bl-md bg-fill px-3.5 py-2.5 text-subhead whitespace-pre-wrap">
          <span className="sr-only">{t("chatTitle")}: </span>
          {segments.map((segment, index) => {
            if (segment.type === "text") return <Fragment key={index}>{segment.text}</Fragment>;
            if (segment.type !== "place") return null;
            const scored = resolvePlace(segment.n, message.placeIds, byId);
            return scored ? (
              <PlaceMention key={index} name={scored.place.name} onOpen={() => onOpenPlace(scored.place.id)} />
            ) : null;
          })}
          {streaming && <TypingDots className="ml-1 inline-flex" />}
        </div>
      )}

      {message.status === "error" && (
        <p className="flex items-center gap-1.5 px-1 text-caption text-destructive">
          <TriangleAlert className="size-3.5" aria-hidden />
          {t("chatMessageInterrupted")}
        </p>
      )}
      {message.status === "stopped" && <p className="px-1 text-caption text-muted-foreground">{t("chatMessageStopped")}</p>}

      {places.length > 0 && !streaming && (
        <ul aria-label={t("chatMentionedPlaces")} className="flex w-full flex-col gap-1.5">
          {places.map((scored) => (
            <MentionedPlaceCard key={scored.place.id} scored={scored} onOpen={onOpenPlace} />
          ))}
        </ul>
      )}

      {proposal && !streaming && (
        <ProposalButton
          patch={proposal.patch}
          previous={appliedPrevious}
          onApplied={(previous) => onApplied(message.id, previous)}
          onUndone={() => onUndone(message.id)}
        />
      )}
    </li>
  );
}
