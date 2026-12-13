"use client";

import { useT } from "@/i18n/use-t";
import type { MessageKey } from "@/i18n/messages";
import { formatPriceLevel } from "@/lib/format";
import { PRICE_LEVELS, type PriceLevel } from "@/lib/places/types";
import { updatePriceRange, type PriceBound } from "@/lib/price-range";
import { cn } from "@/lib/utils";
import { usePreferencesStore } from "@/stores/preferences-store";

interface BoundPickerProps {
  caption: MessageKey;
  label: MessageKey;
  value: PriceLevel;
  onPick: (level: PriceLevel) => void;
}

function BoundPicker({ caption, label, value, onPick }: BoundPickerProps) {
  const t = useT();
  return (
    <div className="flex flex-col gap-1.5">
      <span aria-hidden className="text-footnote text-muted-foreground">
        {t(caption)}
      </span>
      <div role="group" aria-label={t(label)} className="flex gap-0.5 rounded-control bg-fill p-0.5">
        {PRICE_LEVELS.map((level) => (
          <button
            key={level}
            type="button"
            aria-pressed={value === level}
            aria-label={t("priceLevelLabel", { level })}
            onClick={() => onPick(level)}
            className={cn(
              "pressable h-8 min-w-0 flex-1 rounded-[calc(var(--radius-control)-0.125rem)] px-1 text-subhead font-semibold max-md:h-10",
              "focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none",
              value === level
                ? "bg-primary text-primary-foreground shadow-raised"
                : "text-foreground hover:bg-fill-strong active:bg-fill-strong",
            )}
          >
            {formatPriceLevel(level)}
          </button>
        ))}
      </div>
    </div>
  );
}

/** En düşük ve en yüksek fiyat seviyesi; ters aralık oluşmaz (bkz. updatePriceRange). */
export function PriceRange() {
  const t = useT();
  const range = usePreferencesStore((s) => s.priceRange);
  const setPriceRange = usePreferencesStore((s) => s.setPriceRange);
  const pick = (bound: PriceBound) => (level: PriceLevel) => setPriceRange(updatePriceRange(range, bound, level));

  return (
    <section aria-labelledby="prefs-price" className="flex flex-col gap-3">
      <h3 id="prefs-price" className="text-headline">
        {t("prefsPriceTitle")}
      </h3>
      <div className="grid grid-cols-2 gap-3">
        <BoundPicker caption="prefsPriceMin" label="prefsPriceMinLabel" value={range[0]} onPick={pick("min")} />
        <BoundPicker caption="prefsPriceMax" label="prefsPriceMaxLabel" value={range[1]} onPick={pick("max")} />
      </div>
      <p className="text-footnote text-muted-foreground">{t("prefsPriceNote")}</p>
    </section>
  );
}
