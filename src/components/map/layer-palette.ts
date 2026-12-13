import type { ResolvedTheme } from "@/lib/theme";

/** Harita katmanlarının renkleri. Açık ve koyu stilde ayırt edilebilir kalmaları için iki set vardır. */
export interface LayerPalette {
  radius: string;
  accuracy: string;
  /** Küme dolgusu: 10'dan az, 10-49 ve 50+ mekan için. */
  clusterSmall: string;
  clusterMedium: string;
  clusterLarge: string;
  clusterText: string;
  /** Küme ve mekan noktalarının kenar çizgisi. */
  outline: string;
  topPlace: string;
  otherPlace: string;
  selected: string;
}

const LIGHT: LayerPalette = {
  radius: "#475569",
  accuracy: "#2563eb",
  clusterSmall: "#fb923c",
  clusterMedium: "#f97316",
  clusterLarge: "#ea580c",
  clusterText: "#ffffff",
  outline: "#ffffff",
  topPlace: "#ea580c",
  otherPlace: "#94a3b8",
  selected: "#e11d48",
};

// Koyu zeminde açık gri çizgi, daha açık mavi ve gül tonları; kümeler beyaz yazıyla yeterli karşıtlık
// verecek kadar koyu turuncu kalır, kenar çizgisi zeminden ayrılmak için koyu lacivert olur.
const DARK: LayerPalette = {
  radius: "#cbd5e1",
  accuracy: "#60a5fa",
  clusterSmall: "#ea580c",
  clusterMedium: "#c2410c",
  clusterLarge: "#9a3412",
  clusterText: "#ffffff",
  outline: "#0f172a",
  topPlace: "#fb923c",
  otherPlace: "#cbd5e1",
  selected: "#fb7185",
};

export function layerPalette(theme: ResolvedTheme): LayerPalette {
  return theme === "dark" ? DARK : LIGHT;
}
