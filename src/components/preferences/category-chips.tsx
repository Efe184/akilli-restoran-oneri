"use client";

import { categoryMessageKey } from "@/i18n/keys";
import { useT } from "@/i18n/use-t";
import { CATEGORY_IDS } from "@/lib/places/types";
import { cn } from "@/lib/utils";
import { usePreferencesStore } from "@/stores/preferences-store";

/** 12 mutfak türü çoklu seçilebilir çip olarak; hiçbiri seçili değilse hepsi kabul edilir. */
export function CategoryChips() {
  const t = useT();
  const selected = usePreferencesStore((s) => s.categories);
  const toggleCategory = usePreferencesStore((s) => s.toggleCategory);

  return (
    <section aria-labelledby="prefs-cuisine" className="flex flex-col gap-2">
      <h3 id="prefs-cuisine" className="text-sm font-semibold">
        {t("prefsCuisineTitle")}
      </h3>
      <div role="group" aria-labelledby="prefs-cuisine" className="flex flex-wrap gap-1.5">
        {CATEGORY_IDS.map((id) => {
          const pressed = selected.includes(id);
          return (
            <button
              key={id}
              type="button"
              aria-pressed={pressed}
              onClick={() => toggleCategory(id)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                "focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none",
                pressed
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-background hover:bg-muted",
              )}
            >
              {t(categoryMessageKey(id))}
            </button>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">{t("prefsCuisineHelp")}</p>
    </section>
  );
}
