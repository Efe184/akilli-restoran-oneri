"use client";

import { MapPin } from "lucide-react";
import { useT } from "@/i18n/use-t";

interface PlaceMentionProps {
  name: string;
  onOpen: () => void;
}

/**
 * Metindeki `[#n]` işaretinin yerine çizilen küçük iğne. Model mekan adını metinde zaten yazdığı için
 * ad tekrarlanmaz; erişilebilir ad mekanı söyler. Dokunma alanı görünenden geniştir.
 */
export function PlaceMention({ name, onOpen }: PlaceMentionProps) {
  const t = useT();
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={t("chatShowOnMap", { name })}
      title={t("chatShowOnMap", { name })}
      className="pressable relative mx-0.5 inline-flex size-5 translate-y-[0.1875rem] items-center justify-center rounded-full bg-tint align-baseline text-tint-foreground outline-none after:absolute after:-inset-2 after:content-[''] hover:bg-primary/20 focus-visible:ring-3 focus-visible:ring-ring/60"
    >
      <MapPin className="size-3" aria-hidden />
    </button>
  );
}
