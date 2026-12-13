"use client";

import { motion, useMotionValue, useMotionValueEvent, useTransform, type MotionStyle } from "motion/react";
import { useCallback, type Ref } from "react";
import { SidePanel } from "@/components/side-panel";
import { REDUCED_MOTION_QUERY, useMediaQuery } from "@/hooks/use-media-query";
import { useSheetDrag } from "@/hooks/use-sheet-drag";
import type { ScoredPlace } from "@/lib/scoring";
import type { SnapHeights, SnapId } from "@/lib/sheet-snaps";
import { PanelTitle } from "./panel-title";
import { SheetExpandContext } from "./sheet-expand";
import { SheetHandle } from "./sheet-handle";

/**
 * Panel tam duruşun da üstüne (lastik direnci, yay sıçraması) çekilebildiği için altında bu kadar
 * fazladan malzeme vardır; altta boşluk açılmaz.
 */
const OVERDRAG_PX = 160;

interface BottomSheetProps {
  ranked: ScoredPlace[];
  snap: SnapId;
  heights: SnapHeights;
  viewportHeight: number;
  onSnapChange: (snap: SnapId) => void;
  /** Her karede panelin görünen yüksekliği; harita denetimlerini panelin üstünde tutmak için. */
  onLiveHeight: (height: number) => void;
  ref: Ref<HTMLElement>;
}

/**
 * Dar ekranın sürüklenebilir alt paneli. Panelin üst kenarı ekranın altındadır ve görünen yükseklik
 * kadar yukarı kaydırılır (yalnızca `transform`; yerleşim her karede yeniden hesaplanmaz).
 * Sürükleme yalnızca başlıktan (tutamak + sekmeler) başlar; içerik kendi içinde kayar.
 */
export function BottomSheet({ ranked, snap, heights, viewportHeight, onSnapChange, onLiveHeight, ref }: BottomSheetProps) {
  const reducedMotion = useMediaQuery(REDUCED_MOTION_QUERY);
  // İlk açılışta panel ekranın altından yerine yükselir (hareket azaltılmışsa doğrudan yerindedir).
  const height = useMotionValue(reducedMotion ? heights[snap] : 0);
  const y = useTransform(height, (h) => -h);
  useMotionValueEvent(height, "change", onLiveHeight);

  const { headerProps, handleProps } = useSheetDrag({
    height,
    heights,
    snap,
    onSnapChange,
    reducedMotion,
    viewportHeight,
  });

  // İçerik, ekranın altında kalan kısım kadar alt boşluk alır (globals.css: .scroll-edge).
  const style: MotionStyle & { "--sheet-hidden": string } = {
    y,
    height: heights.full + OVERDRAG_PX,
    paddingBottom: OVERDRAG_PX,
    "--sheet-hidden": `${heights.full - heights[snap]}px`,
  };

  // Panel içinden büyütme isteği (asistanın giriş alanı): klavye ve yanıt için tam duruşa çıkar.
  const expand = useCallback(() => {
    if (snap !== "full") onSnapChange("full");
  }, [snap, onSnapChange]);

  return (
    <SheetExpandContext value={expand}>
      <motion.aside
        ref={ref}
        style={style}
        className="material-thick absolute inset-x-0 top-full flex flex-col overflow-clip rounded-t-surface will-change-transform"
      >
        <SidePanel
          ranked={ranked}
          top={
            <>
              <PanelTitle visuallyHidden />
              <SheetHandle snap={snap} {...handleProps} />
            </>
          }
          headerProps={{ ...headerProps, className: "touch-none select-none pb-2" }}
        />
      </motion.aside>
    </SheetExpandContext>
  );
}
