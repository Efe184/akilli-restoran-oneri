"use client";

import { UtensilsCrossed } from "lucide-react";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { useT } from "@/i18n/use-t";

/** Üst çubuk: uygulama adı, sağda tema ve dil seçimi. */
export function AppHeader() {
  const t = useT();
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 border-b px-3 sm:px-4">
      <UtensilsCrossed className="size-5 shrink-0" aria-hidden />
      <h1 className="min-w-0 truncate text-sm font-semibold tracking-tight sm:text-base">{t("appName")}</h1>
      <div id="header-actions" className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
        <ThemeSwitcher />
        <LocaleSwitcher />
      </div>
    </header>
  );
}
