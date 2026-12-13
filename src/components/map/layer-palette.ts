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

// Apple Haritalar düzeni: arayüz mavi, mekanlar canlı turuncu (sistem turuncusu #FF9500 ailesi).
// Küme sayısı turuncunun üstünde koyu yazılır (beyaz yazı canlı turuncuda 2,2:1 kalırdı; koyu 6–9:1).
// Seçili mekan turuncunun koyu, doygun kırmızımsı tonudur: hem turuncu noktalardan hem mavi konum
// noktasından ayrılır; listede aynı mekan arayüz mavisiyle, haritada adıyla birlikte gösterilir.
// Mesafe çemberi arayüz mavisiyle, doğruluk çemberi konum mavisiyle çizilir; mekanlar turuncu kalır.
const LIGHT: LayerPalette = {
  radius: "#0068d6",
  accuracy: "#0a6cff",
  clusterSmall: "#ffad33",
  clusterMedium: "#ff9500",
  clusterLarge: "#f57c00",
  clusterText: "#1d1d1f",
  outline: "#ffffff",
  topPlace: "#ff8a00",
  otherPlace: "#7c7c82",
  selected: "#d23f00",
};

// Koyu zeminde turuncu zaten parlak (8:1); kenar çizgisi panel rengiyle aynı koyu gridir. Seçili mekan
// en açık ton olur (koyu zeminde en çok o öne çıkar) ve çevresindeki halo ile turuncu noktalardan ayrılır.
const DARK: LayerPalette = {
  radius: "#409cff",
  accuracy: "#3b8cff",
  clusterSmall: "#ffb340",
  clusterMedium: "#ff9f0a",
  clusterLarge: "#ff8a00",
  clusterText: "#1d1d1f",
  outline: "#1c1c1e",
  topPlace: "#ff9f0a",
  otherPlace: "#8e8e93",
  selected: "#ffd2a1",
};

export function layerPalette(theme: ResolvedTheme): LayerPalette {
  return theme === "dark" ? DARK : LIGHT;
}
