"use client";

import { Check, SlidersHorizontal, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocale, useT } from "@/i18n/use-t";
import { applyPreferencePatch, describePreferencePatch, isNoopPatch } from "@/lib/chat/preference-patch";
import type { PreferencePatch } from "@/lib/chat/types";
import type { Preferences } from "@/lib/preferences";
import { useShallow } from "zustand/react/shallow";
import { usePreferencesStore } from "@/stores/preferences-store";

interface ProposalButtonProps {
  patch: PreferencePatch;
  /** Uygulandıysa önceki tercihler (tek adımlık geri alma için); uygulanmadıysa `undefined`. */
  previous: Preferences | undefined;
  onApplied: (previous: Preferences) => void;
  onUndone: () => void;
}

function writePreferences(next: Preferences) {
  const { setCategories, setMaxDistance, setPriceRange } = usePreferencesStore.getState();
  setCategories(next.categories);
  setMaxDistance(next.maxDistanceM);
  setPriceRange(next.priceRange);
}

/**
 * Asistanın tercih teklifi. Asistan hiçbir ayarı kendisi değiştirmez: değişiklik yalnızca bu düğmeye
 * basınca uygulanır ve tek adımda geri alınabilir. Teklif mevcut tercihlerle aynıysa hiç çizilmez.
 */
export function ProposalButton({ patch, previous, onApplied, onUndone }: ProposalButtonProps) {
  const t = useT();
  const locale = useLocale();
  const current: Preferences = usePreferencesStore(
    useShallow((s) => ({ categories: s.categories, maxDistanceM: s.maxDistanceM, priceRange: s.priceRange })),
  );
  const changes = describePreferencePatch(patch, locale, t).join(" · ");
  const applied = previous !== undefined;

  if (!applied && isNoopPatch(patch, current)) return null;

  if (applied) {
    return (
      <div role="status" className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-footnote font-medium text-foreground">
          <Check className="size-4 text-score-high" aria-hidden />
          {t("chatApplied", { changes })}
        </span>
        <Button
          type="button"
          variant="outline"
          size="xs"
          onClick={() => {
            writePreferences(previous);
            onUndone();
          }}
        >
          <Undo2 aria-hidden />
          {t("chatUndo")}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-1.5">
      <Button
        type="button"
        variant="tinted"
        size="sm"
        className="h-auto min-h-8 py-1.5 text-left whitespace-normal"
        onClick={() => {
          onApplied(current);
          writePreferences(applyPreferencePatch(current, patch));
        }}
      >
        <SlidersHorizontal aria-hidden />
        {t("chatApply", { changes })}
      </Button>
      <p className="text-caption text-muted-foreground">{t("chatProposalNote")}</p>
    </div>
  );
}
