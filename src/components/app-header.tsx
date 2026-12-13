"use client";

import { UtensilsCrossed } from "lucide-react";
import { useT } from "@/i18n/use-t";

/** Üst çubuk. Sağdaki kapsayıcıya tema ve dil düğmeleri eklenecek (E). */
export function AppHeader() {
  const t = useT();
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
      <UtensilsCrossed className="size-5" aria-hidden />
      <h1 className="font-semibold tracking-tight">{t("appName")}</h1>
      <div id="header-actions" className="ml-auto flex items-center gap-2" />
    </header>
  );
}
