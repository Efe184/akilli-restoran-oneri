"use client";

import { memo, useEffect, useRef } from "react";
import { FavoriteButton } from "@/components/favorite-button";
import { Badge } from "@/components/ui/badge";
import { categoryMessageKey, kindMessageKey, reasonMessageKey } from "@/i18n/keys";
import { useLocale, useT } from "@/i18n/use-t";
import { formatDistance, formatPriceLevel } from "@/lib/format";
import type { ScoredPlace } from "@/lib/scoring";
import { cn } from "@/lib/utils";

interface PlaceRowProps {
  scored: ScoredPlace;
  rank: number;
  selected: boolean;
  onSelect: (id: string) => void;
}

/** Puana göre renklenen rozet: yüksek puan yeşil, orta sarı, düşük gri. */
function scoreTone(score: number): string {
  if (score >= 75) return "bg-emerald-600 text-white";
  if (score >= 50) return "bg-amber-500 text-black";
  return "bg-muted text-muted-foreground";
}

function PlaceRowImpl({ scored, rank, selected, onSelect }: PlaceRowProps) {
  const t = useT();
  const locale = useLocale();
  const { place, score, distanceM, price, priceIsEstimated, reasons } = scored;
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Haritadan seçilen mekanın satırı görünür alana kayar. Kaydırma yalnızca panelin kendi içinde olur.
  useEffect(() => {
    if (selected) buttonRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [selected]);

  const labels = [t(kindMessageKey(place.kind)), ...place.categories.map((c) => t(categoryMessageKey(c)))];

  return (
    <li
      className={cn(
        "flex items-start rounded-lg border transition-colors hover:bg-muted/60",
        selected ? "border-primary bg-muted" : "border-transparent",
      )}
    >
      <button
        ref={buttonRef}
        type="button"
        onClick={() => onSelect(place.id)}
        aria-current={selected ? "true" : undefined}
        className={cn(
          "flex min-w-0 flex-1 items-start gap-3 rounded-lg p-3 text-left",
          "focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
        )}
      >
        <span className="mt-0.5 w-5 shrink-0 text-right text-xs font-medium text-muted-foreground tabular-nums">
          {rank}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="truncate font-medium">{place.name}</span>
          <span className="text-xs text-muted-foreground">{labels.join(" · ")}</span>
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <span>{formatDistance(distanceM, locale)}</span>
            <span aria-label={t("priceLevelLabel", { level: price })}>
              {formatPriceLevel(price)}
              {priceIsEstimated && (
                <span className="ml-1 text-muted-foreground italic">({t("priceEstimated")})</span>
              )}
            </span>
          </span>
          {reasons.length > 0 && (
            <span className="flex flex-wrap gap-1">
              {reasons.map((reason) => (
                <Badge key={reason} variant="outline" className="h-auto py-0.5 font-normal">
                  {t(reasonMessageKey(reason))}
                </Badge>
              ))}
            </span>
          )}
        </span>
        <span
          role="img"
          aria-label={t("scoreBadge", { score })}
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-bold tabular-nums",
            scoreTone(score),
          )}
        >
          {score}
        </span>
      </button>
      {/* Kardeş öğe: düğmenin içine düğme konulamaz, tıklaması da satırı seçmez. */}
      <FavoriteButton place={place} className="mt-3 mr-2" />
    </li>
  );
}

export const PlaceRow = memo(PlaceRowImpl);
