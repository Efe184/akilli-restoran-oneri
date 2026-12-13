import { LoaderCircle } from "lucide-react";
import { DEFAULT_LOCALE, translate } from "@/i18n/messages";

/** Kalıcı depolar tarayıcıda okunana kadar gösterilen sunucu iskeleti. Dil henüz bilinmediği için varsayılan dil kullanılır. */
export function BootFallback() {
  return (
    <>
      <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
        <h1 className="font-semibold tracking-tight">{translate(DEFAULT_LOCALE, "appName")}</h1>
      </header>
      <div role="status" className="flex flex-1 items-center justify-center gap-2 text-sm text-muted-foreground">
        <LoaderCircle className="size-4 animate-spin" aria-hidden />
        {translate(DEFAULT_LOCALE, "appLoading")}
      </div>
    </>
  );
}
