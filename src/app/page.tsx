import { UtensilsCrossed } from "lucide-react";
import { Explorer } from "@/components/explorer";
import { DEFAULT_LOCALE, translate } from "@/i18n/messages";

export default function Home() {
  return (
    <>
      <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
        <UtensilsCrossed className="size-5" aria-hidden />
        <h1 className="font-semibold tracking-tight">{translate(DEFAULT_LOCALE, "appName")}</h1>
      </header>
      <Explorer />
    </>
  );
}
