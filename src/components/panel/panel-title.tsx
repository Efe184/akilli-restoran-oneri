"use client";

import { UtensilsCrossed } from "lucide-react";
import { useT } from "@/i18n/use-t";
import { cn } from "@/lib/utils";

/** Uygulama adı. Masaüstünde panelin başında görünür; alt panelde yalnızca ekran okuyucuya okunur. */
export function PanelTitle({ visuallyHidden = false }: { visuallyHidden?: boolean }) {
  const t = useT();
  return (
    <div className={cn("flex items-center gap-2.5 pt-(--inset) pb-3", visuallyHidden && "sr-only")}>
      <span className="flex size-8 items-center justify-center rounded-control bg-primary text-primary-foreground shadow-raised">
        <UtensilsCrossed className="size-4" aria-hidden />
      </span>
      <h1 className="truncate text-headline">{t("appName")}</h1>
    </div>
  );
}
