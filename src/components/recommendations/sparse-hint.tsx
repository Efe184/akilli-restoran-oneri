"use client";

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
      <p role="status" className="rounded-lg bg-muted p-3 text-xs text-muted-foreground">
        {t("sparseLimitedData")}
      </p>
    );
  }
  return (
    <div className="flex flex-col items-start gap-2 rounded-lg bg-muted p-3 text-xs">
      {showSummary && <p className="text-muted-foreground">{t("sparseFew")}</p>}
      <Button type="button" variant="outline" size="sm" onClick={() => setMaxDistance(hint.suggestedM)}>
        {t("sparseWiden", { distance: formatDistance(hint.suggestedM, locale) })}
      </Button>
    </div>
  );
}
