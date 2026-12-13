"use client";

import type { KeyboardEvent } from "react";
import type { MessageKey } from "@/i18n/messages";
import { useT } from "@/i18n/use-t";
import type { SnapId } from "@/lib/sheet-snaps";

const SIZE_KEY: Record<SnapId, MessageKey> = { peek: "sheetPeek", half: "sheetHalf", full: "sheetFull" };

interface SheetHandleProps {
  snap: SnapId;
  onClick: () => void;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
}

/**
 * Tutamak: sürükleme alanının görünen parçası ve aynı zamanda klavyeyle kullanılabilen bir düğme.
 * Basınca duruşlar arasında dolaşır; yukarı/aşağı oklar bir duruş ilerletir. Dokunma alanı 44px.
 */
export function SheetHandle({ snap, onClick, onKeyDown }: SheetHandleProps) {
  const t = useT();
  return (
    <button
      type="button"
      aria-label={t("sheetHandle", { size: t(SIZE_KEY[snap]) })}
      onClick={onClick}
      onKeyDown={onKeyDown}
      className="group/handle -mx-(--inset) flex h-11 w-[calc(100%+2*var(--inset))] cursor-grab items-center justify-center rounded-t-surface outline-none active:cursor-grabbing"
    >
      <span
        aria-hidden
        className="h-[0.3125rem] w-10 rounded-full bg-foreground/25 transition-[background-color,width] duration-150 group-hover/handle:bg-foreground/40 group-focus-visible/handle:w-14 group-focus-visible/handle:bg-primary group-active/handle:bg-foreground/45"
      />
    </button>
  );
}
