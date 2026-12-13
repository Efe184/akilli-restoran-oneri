"use client";

import { Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n/use-t";
import type { Place } from "@/lib/places/types";
import { cn } from "@/lib/utils";
import { useUserDataStore } from "@/stores/user-data-store";

interface FavoriteButtonProps {
  place: Place;
  /** Doluysa kalbin yanında "Beğen" metni de görünür (mekan detayı). */
  showText?: boolean;
  className?: string;
}

/** Beğeni düğmesi; durumu `aria-pressed` ile bildirir. Satırlarda ve detayda ortak kullanılır. */
export function FavoriteButton({ place, showText = false, className }: FavoriteButtonProps) {
  const t = useT();
  const active = useUserDataStore((s) => place.id in s.favorites);
  const toggleFavorite = useUserDataStore((s) => s.toggleFavorite);

  return (
    <Button
      type="button"
      variant={showText ? "outline" : "ghost"}
      size={showText ? "default" : "icon"}
      aria-pressed={active}
      aria-label={t("favoriteLabel", { name: place.name })}
      onClick={() => toggleFavorite(place)}
      className={cn("rounded-full", showText && active && "bg-heart/12 hover:bg-heart/18", className)}
    >
      <Heart
        className={cn(
          "size-[1.125rem] transition-[color,fill,scale] duration-200",
          active ? "scale-110 fill-heart text-heart" : "text-muted-foreground",
        )}
        aria-hidden
      />
      {showText && <span aria-hidden>{t("favoriteButton")}</span>}
    </Button>
  );
}
