"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Slider } from "@/components/ui/slider";
import { useLocale, useT } from "@/i18n/use-t";
import { formatDistance } from "@/lib/format";
import { DISTANCE_STEP_M, MAX_DISTANCE_M, MIN_DISTANCE_M } from "@/lib/preferences";
import { usePreferencesStore } from "@/stores/preferences-store";

/** Klavyede ok tuşuna basılı tutmak her adımda "bırakma" sayılır; son değer bu kadar bekleyip yazılır. */
const COMMIT_DELAY_MS = 300;

/**
 * Değer sürüklenirken yalnızca yerel durumda tutulur, bırakılınca depoya yazılır: depo değişimi
 * mekan isteğini tetiklediği için her adımda yazmak istek yağmuruna yol açardı.
 */
export function DistanceSlider() {
  const t = useT();
  const locale = useLocale();
  const stored = usePreferencesStore((s) => s.maxDistanceM);
  const setMaxDistance = usePreferencesStore((s) => s.setMaxDistance);
  const [draft, setDraft] = useState<number | null>(null);
  const shown = draft ?? stored;
  const pending = useRef<{ timer: ReturnType<typeof setTimeout>; value: number } | null>(null);

  const flush = useCallback(() => {
    if (!pending.current) return;
    clearTimeout(pending.current.timer);
    setMaxDistance(pending.current.value);
    pending.current = null;
    setDraft(null);
  }, [setMaxDistance]);

  // Sekme değişip bileşen kaldırılırsa bekleyen değer kaybolmasın.
  useEffect(() => flush, [flush]);

  return (
    <section aria-labelledby="prefs-distance" className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <h3 id="prefs-distance" className="text-headline">
          {t("prefsDistanceTitle")}
        </h3>
        <span role="status" className="text-headline text-primary tabular-nums">
          {formatDistance(shown, locale)}
        </span>
      </div>
      <Slider
        min={MIN_DISTANCE_M}
        max={MAX_DISTANCE_M}
        step={DISTANCE_STEP_M}
        value={[shown]}
        thumbLabel={t("prefsDistanceThumb")}
        thumbValueText={formatDistance(shown, locale)}
        onValueChange={(value) => setDraft(typeof value === "number" ? value : (value[0] ?? null))}
        onValueCommitted={(value) => {
          const next = typeof value === "number" ? value : value[0];
          if (next === undefined) return;
          if (pending.current) clearTimeout(pending.current.timer);
          setDraft(next);
          pending.current = { value: next, timer: setTimeout(flush, COMMIT_DELAY_MS) };
        }}
      />
      <p className="text-footnote text-muted-foreground">{t("prefsDistanceHelp")}</p>
    </section>
  );
}
