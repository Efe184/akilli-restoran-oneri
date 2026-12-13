"use client";

import { ChevronRight } from "lucide-react";
import { ScoreBadge } from "@/components/recommendations/score-badge";
import { placeLabelKeys } from "@/i18n/keys";
import { useLocale, useT } from "@/i18n/use-t";
import { formatDistance } from "@/lib/format";
import type { ScoredPlace } from "@/lib/scoring";

interface MentionedPlaceCardProps {
  scored: ScoredPlace;
  onOpen: (id: string) => void;
}

/** Yanıtta geçen mekanın kompakt kartı: ad, tür, mesafe ve puan. Dokununca detay ve harita açılır. */
export function MentionedPlaceCard({ scored, onOpen }: MentionedPlaceCardProps) {
  const t = useT();
  const locale = useLocale();
  const { place, distanceM, score } = scored;
  const labels = placeLabelKeys(place.kind, place.categories).map((key) => t(key));

  return (
    <li>
      <button
        type="button"
        onClick={() => onOpen(place.id)}
        aria-label={t("chatShowOnMap", { name: place.name })}
        className="pressable flex w-full items-center gap-2.5 rounded-card bg-card/70 p-2 pl-3 text-left shadow-raised outline-none hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/60 dark:bg-fill dark:hover:bg-fill-strong"
      >
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-subhead font-semibold">{place.name}</span>
          <span className="truncate text-caption text-muted-foreground">
            {labels.join(" · ")} · <span className="tabular-nums">{formatDistance(distanceM, locale)}</span>
          </span>
        </span>
        <ScoreBadge score={score} label={t("scoreBadge", { score })} className="size-9 text-subhead" />
        <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </button>
    </li>
  );
}
