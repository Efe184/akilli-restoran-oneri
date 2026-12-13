"use client";

import { Button } from "@/components/ui/button";
import { useT } from "@/i18n/use-t";
import { formatPriceLevel } from "@/lib/format";
import { PRICE_LEVELS, type Place, type PriceLevel } from "@/lib/places/types";
import { cn } from "@/lib/utils";
import { useUserDataStore } from "@/stores/user-data-store";

interface PriceCorrectionProps {
  place: Place;
  /** Türden çıkarılan tahmin; anlık görüntüde tutulmadığı için bilinmeyebilir. */
  estimated: PriceLevel | null;
}

/**
 * Fiyat düzeltmesi bir oyun parçasıdır (depo oy yokken fiyatı yok sayar); bu yüzden oy verilene
 * kadar seçenekler kapalıdır ve nedeni yazılır.
 */
export function PriceCorrection({ place, estimated }: PriceCorrectionProps) {
  const t = useT();
  const rating = useUserDataStore((s) => s.ratings[place.id]);
  const setRatingPrice = useUserDataStore((s) => s.setRatingPrice);
  const userPrice = rating?.priceLevel;
  const hasRating = rating !== undefined;

  return (
    <section aria-labelledby="detail-price" className="flex flex-col gap-2">
      <h3 id="detail-price" className="text-sm font-semibold">
        {t("detailPriceTitle")}
      </h3>
      <div
        role="group"
        aria-labelledby="detail-price"
        aria-describedby={hasRating ? undefined : "detail-price-hint"}
        className="flex gap-1"
      >
        {PRICE_LEVELS.map((level) => {
          const chosen = userPrice === level;
          const isEstimate = userPrice === undefined && estimated === level;
          return (
            <button
              key={level}
              type="button"
              disabled={!hasRating}
              aria-pressed={chosen}
              aria-label={t("priceLevelLabel", { level })}
              onClick={() => {
                if (!chosen) setRatingPrice(place.id, level);
              }}
              className={cn(
                "h-8 min-w-12 flex-1 rounded-md border px-2 text-sm transition-colors",
                "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
                "disabled:cursor-not-allowed disabled:opacity-50",
                chosen && "border-primary bg-primary text-primary-foreground",
                // Tahmin kesikli çerçeveyle, kullanıcının seçimi dolu renkle ayrışır.
                isEstimate && "border-dashed border-foreground/50 italic",
                !chosen && hasRating && "hover:bg-muted",
              )}
            >
              {formatPriceLevel(level)}
            </button>
          );
        })}
      </div>
      {!hasRating && (
        <p id="detail-price-hint" className="text-xs text-muted-foreground">
          {t("detailPriceNeedRating")}
        </p>
      )}
      <div role="status" className="flex flex-wrap items-center gap-2 text-xs">
        {userPrice !== undefined ? (
          <>
            <span className="font-medium">{t("detailPriceUserSet", { price: formatPriceLevel(userPrice) })}</span>
            <Button type="button" variant="outline" size="xs" onClick={() => setRatingPrice(place.id, undefined)}>
              {t("detailPriceReset")}
            </Button>
          </>
        ) : (
          <span className="text-muted-foreground italic">
            {estimated !== null
              ? t("detailPriceEstimated", { price: formatPriceLevel(estimated) })
              : t("detailPriceUnknown")}
          </span>
        )}
      </div>
    </section>
  );
}
