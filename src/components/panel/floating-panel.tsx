"use client";

import type { Ref } from "react";
import { SidePanel } from "@/components/side-panel";
import type { ScoredPlace } from "@/lib/scoring";
import { PanelTitle } from "./panel-title";

interface FloatingPanelProps {
  ranked: ScoredPlace[];
  ref: Ref<HTMLElement>;
}

/**
 * Masaüstü paneli: haritanın üstünde, kenarlardan `--gutter` kadar içeride yüzen kalın malzeme.
 * Harita panelin altından devam eder; kamera payı panelin sağ kenarından ölçülür.
 */
export function FloatingPanel({ ranked, ref }: FloatingPanelProps) {
  return (
    <aside
      ref={ref}
      className="material-thick materialize absolute top-(--gutter) bottom-(--gutter) left-(--gutter) flex w-(--panel-width) flex-col overflow-clip rounded-surface"
    >
      <SidePanel ranked={ranked} top={<PanelTitle />} />
    </aside>
  );
}
