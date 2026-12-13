"use client";

import { Star } from "lucide-react";
import { useRef, type KeyboardEvent } from "react";
import { useT } from "@/i18n/use-t";
import type { Place } from "@/lib/places/types";
import { cn } from "@/lib/utils";
import { useUserDataStore } from "@/stores/user-data-store";

const STARS = [1, 2, 3, 4, 5] as const;
type Stars = (typeof STARS)[number];

/** 1–5 yıldız; radyo grubu gibi çalışır: tek sekme durağı, oklarla gezinme ve oy verme. */
export function StarRating({ place }: { place: Place }) {
  const t = useT();
  const current = useUserDataStore((s) => s.ratings[place.id]?.stars ?? 0);
  const ratePlace = useUserDataStore((s) => s.ratePlace);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const rate = (value: Stars) => {
    ratePlace(place, value);
    buttons.current[value - 1]?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent, value: Stars) => {
    const step: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 };
    let next: number | undefined = step[event.key] !== undefined ? value + step[event.key] : undefined;
    if (event.key === "Home") next = 1;
    if (event.key === "End") next = 5;
    if (next === undefined) return;
    event.preventDefault();
    rate(Math.min(5, Math.max(1, next)) as Stars);
  };

  return (
    <div role="radiogroup" aria-label={t("ratingGroup")} className="-ml-1.5 flex">
      {STARS.map((value) => (
        <button
          key={value}
          ref={(node) => {
            buttons.current[value - 1] = node;
          }}
          type="button"
          role="radio"
          aria-checked={current === value}
          aria-label={t("ratingStar", { count: value })}
          // Seçili yıldız (yoksa ilki) sekme durağıdır; geri kalanlara oklarla geçilir.
          tabIndex={value === (current || 1) ? 0 : -1}
          onClick={() => rate(value)}
          onKeyDown={(event) => handleKeyDown(event, value)}
          className="pressable flex size-11 items-center justify-center rounded-full outline-none hover:bg-fill focus-visible:ring-3 focus-visible:ring-ring/60 active:bg-fill-strong"
        >
          <Star
            aria-hidden
            className={cn(
              "size-7 transition-[color,fill] duration-200",
              value <= current ? "fill-star text-star-stroke" : "text-muted-foreground",
            )}
          />
        </button>
      ))}
    </div>
  );
}
