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
      <h3 id="prefs-cuisine" className="text-headline">
        {t("prefsCuisineTitle")}
      </h3>
      <div role="group" aria-labelledby="prefs-cuisine" className="flex flex-wrap gap-2">
        {CATEGORY_IDS.map((id) => {
          const pressed = selected.includes(id);
          return (
            <button
              key={id}
              type="button"
              aria-pressed={pressed}
              onClick={() => toggleCategory(id)}
              className={cn(
                "pressable inline-flex h-8 items-center gap-1 rounded-full px-3.5 text-footnote font-semibold max-md:h-11 max-md:px-4",
                "focus-visible:ring-3 focus-visible:ring-ring/60 focus-visible:outline-none",
                pressed
                  ? "bg-primary text-primary-foreground shadow-raised"
                  : "bg-fill text-foreground hover:bg-fill-strong active:bg-fill-strong",
              )}
            >
              {t(categoryMessageKey(id))}
            </button>
          );
        })}
      </div>
      <p className="text-footnote text-muted-foreground">{t("prefsCuisineHelp")}</p>
    </section>
  );
}
