"use client";

import { RotateCcw } from "lucide-react";
import { CategoryChips } from "@/components/preferences/category-chips";
import { DistanceSlider } from "@/components/preferences/distance-slider";
import { PriceRange } from "@/components/preferences/price-range";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n/use-t";
import { usePreferencesStore } from "@/stores/preferences-store";

/** Tercih paneli. Değişiklikler depoya yazılır; liste ve harita aynı depodan beslendiği için anında güncellenir. */
export function PreferencesPanel() {
  const t = useT();
  const reset = usePreferencesStore((s) => s.reset);

  return (
    <div className="flex flex-col gap-7 px-(--inset) pt-(--inset)">
      <CategoryChips />
      <DistanceSlider />
      <PriceRange />
      <Button type="button" variant="outline" onClick={reset} className="self-start">
        <RotateCcw aria-hidden />
        {t("prefsReset")}
      </Button>
    </div>
  );
}
