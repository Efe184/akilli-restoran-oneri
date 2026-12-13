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

// Mekanlar arayüzün vurgu rengiyle (yanık turuncu) çizilir; kullanıcının konumu ve doğruluk çemberi
// mavi kalır ki iki anlam karışmasın. Kümeler beyaz sayıyla en az 4,5:1 verecek kadar koyu turuncu,
// diğer mekanlar nötr gri, seçili mekan ise vurgunun en koyu tonu (açık zeminde 7:1).
const LIGHT: LayerPalette = {
  radius: "#c34700",
  accuracy: "#0a6cff",
  clusterSmall: "#c2560d",
  clusterMedium: "#b04e0a",
  clusterLarge: "#8f3f06",
  clusterText: "#ffffff",
  outline: "#ffffff",
  topPlace: "#df5f0c",
  otherPlace: "#7c7c82",
  selected: "#8a3300",
};

// Koyu zeminde vurgu açılır; seçili mekan en açık ton olur (koyu zeminde en çok o öne çıkar),
// kenar çizgisi zeminden ayrılmak için panel rengiyle aynı koyu gridir.
const DARK: LayerPalette = {
  radius: "#f79040",
  accuracy: "#3b8cff",
  clusterSmall: "#c2560d",
  clusterMedium: "#a3470a",
  clusterLarge: "#833807",
  clusterText: "#ffffff",
  outline: "#1c1c1e",
  topPlace: "#f79040",
  otherPlace: "#8e8e93",
  selected: "#ffc08a",
};

export function layerPalette(theme: ResolvedTheme): LayerPalette {
  return theme === "dark" ? DARK : LIGHT;
}
