"use client";

import { memo, useEffect, useRef } from "react";
import { FavoriteButton } from "@/components/favorite-button";
import { Badge } from "@/components/ui/badge";
import { placeLabelKeys, reasonMessageKey } from "@/i18n/keys";
import { useLocale, useT } from "@/i18n/use-t";
import { formatDistance, formatPriceLevel } from "@/lib/format";
import type { ScoredPlace } from "@/lib/scoring";
import { cn } from "@/lib/utils";
import { ScoreBadge } from "./score-badge";

interface PlaceRowProps {
  scored: ScoredPlace;
  rank: number;
  selected: boolean;
  onSelect: (id: string) => void;
}

/**
 * Hiyerarşi: ad (en belirgin) → tür, mesafe ve fiyat tek ikincil satırda → neden etiketleri.
 * Sağda puan rozeti ve kalp; seçili satır vurgu renginin hafif tonuyla dolar.
 */
function PlaceRowImpl({ scored, rank, selected, onSelect }: PlaceRowProps) {
  const t = useT();
  const locale = useLocale();
  const { place, score, distanceM, price, priceIsEstimated, reasons } = scored;
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Haritadan seçilen mekanın satırı görünür alana kayar. Kaydırma yalnızca panelin kendi içinde olur.
  useEffect(() => {
    if (selected) buttonRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selected]);

  const labels = placeLabelKeys(place.kind, place.categories).map((key) => t(key));

  return (
    <li
      data-place-id={place.id}
      className={cn(
        "flex items-center rounded-card transition-colors duration-150",
        "has-[>[data-row]:active]:bg-fill-strong",
        selected ? "bg-tint shadow-[inset_0_0_0_0.09375rem_color-mix(in_srgb,var(--primary)_45%,transparent)]" : "hover:bg-fill",
      )}
    >
      <button
        ref={buttonRef}
        data-row
        type="button"
        onClick={() => onSelect(place.id)}
        aria-current={selected ? "true" : undefined}
        className={cn(
          "flex min-w-0 flex-1 items-start gap-2.5 rounded-card py-3 pr-1 pl-2 text-left outline-none",
          "focus-visible:ring-3 focus-visible:ring-ring/60",
        )}
      >
        <span
          className={cn(
            "mt-0.5 w-5 shrink-0 text-right text-caption font-semibold tabular-nums",
            selected ? "text-tint-foreground" : "text-muted-foreground",
          )}
        >
          {rank}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="truncate text-headline">{place.name}</span>
          <span className="flex flex-wrap items-center gap-x-1.5 text-footnote text-muted-foreground">
            <span>{labels.join(" · ")}</span>
            <span aria-hidden>·</span>
            <span className="text-foreground tabular-nums">{formatDistance(distanceM, locale)}</span>
            <span aria-hidden>·</span>
            <span aria-label={t("priceLevelLabel", { level: price })}>
              <span className="font-semibold text-foreground">{formatPriceLevel(price)}</span>
              {priceIsEstimated && <span className="ml-1 italic">({t("priceEstimated")})</span>}
            </span>
          </span>
          {reasons.length > 0 && (
            <span className="mt-0.5 flex flex-wrap gap-1">
              {reasons.map((reason) => (
                <Badge key={reason} variant="outline" className="whitespace-normal">
                  {t(reasonMessageKey(reason))}
                </Badge>
              ))}
            </span>
          )}
        </span>
        <ScoreBadge score={score} label={t("scoreBadge", { score })} />
      </button>
      {/* Kardeş öğe: düğmenin içine düğme konulamaz, tıklaması da satırı seçmez. */}
      <FavoriteButton place={place} className="mt-2 mr-1 self-start" />
    </li>
  );
}

export const PlaceRow = memo(PlaceRowImpl);
