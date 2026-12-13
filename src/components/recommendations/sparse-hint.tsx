"use client";

import { Info, Maximize2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocale, useT } from "@/i18n/use-t";
import { formatDistance } from "@/lib/format";
import { deriveSparseHint } from "@/lib/sparse-results";
import { usePreferencesStore } from "@/stores/preferences-store";

interface SparseHintProps {
  rankedCount: number;
  /** Liste doluysa kısa bir bilgi cümlesi de yazılır; boş durum ekranında kendi metni vardır. */
  showSummary: boolean;
}

const HINT_BOX = "materialize flex items-start gap-2.5 rounded-card bg-fill p-3 text-footnote";

/** Az sonuçta aramayı genişletmeyi öneren düğme; mesafe zaten en genişse verinin sınırlı olduğunu söyler. */
export function SparseHint({ rankedCount, showSummary }: SparseHintProps) {
  const t = useT();
  const locale = useLocale();
  const maxDistanceM = usePreferencesStore((s) => s.maxDistanceM);
  const setMaxDistance = usePreferencesStore((s) => s.setMaxDistance);
  const hint = deriveSparseHint(rankedCount, maxDistanceM);
  if (!hint) return null;

  if (hint.kind === "limited_data") {
    return (
      <p role="status" className={HINT_BOX}>
        <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
        <span className="text-muted-foreground">{t("sparseLimitedData")}</span>
      </p>
    );
  }
  return (
    <div className={HINT_BOX}>
      <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
      <div className="flex min-w-0 flex-col items-start gap-2">
        {showSummary && <p className="text-muted-foreground">{t("sparseFew")}</p>}
        <Button type="button" variant="tinted" size="sm" onClick={() => setMaxDistance(hint.suggestedM)}>
          <Maximize2 aria-hidden />
          {t("sparseWiden", { distance: formatDistance(hint.suggestedM, locale) })}
        </Button>
      </div>
    </div>
  );
}
