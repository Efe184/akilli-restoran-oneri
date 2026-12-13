"use client";

import { Button } from "@/components/ui/button";
import { useT } from "@/i18n/use-t";
import type { Place, PriceLevel } from "@/lib/places/types";
import { useUserDataStore } from "@/stores/user-data-store";
import { PriceCorrection } from "./price-correction";
import { StarRating } from "./star-rating";

/** Kullanıcının oyu ve fiyat düzeltmesi. */
export function UserRating({ place, estimatedPrice }: { place: Place; estimatedPrice: PriceLevel | null }) {
  const t = useT();
  const stars = useUserDataStore((s) => s.ratings[place.id]?.stars);
  const removeRating = useUserDataStore((s) => s.removeRating);

  return (
    <>
      <section aria-labelledby="detail-rating" className="flex flex-col gap-2">
        <h3 id="detail-rating" className="text-sm font-semibold">
          {t("ratingTitle")}
        </h3>
        <StarRating place={place} />
        <div role="status" className="flex flex-wrap items-center gap-2 text-xs">
          {stars !== undefined ? (
            <>
              <span className="font-medium">{t("ratingCurrent", { stars })}</span>
              <Button type="button" variant="outline" size="xs" onClick={() => removeRating(place.id)}>
                {t("ratingRemove")}
              </Button>
            </>
          ) : (
            <span className="text-muted-foreground">{t("ratingNone")}</span>
          )}
        </div>
      </section>
      <PriceCorrection place={place} estimated={estimatedPrice} />
    </>
  );
}
