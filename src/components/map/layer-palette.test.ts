import { describe, expect, it } from "vitest";
import { layerPalette } from "./layer-palette";

/** WCAG göreli parlaklığı; renk karşıtlığını sınamak için. */
function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

describe("layerPalette", () => {
  it("iki temada da aynı alanlar geçerli renk kodudur", () => {
    const light = layerPalette("light");
    const dark = layerPalette("dark");
    expect(Object.keys(dark)).toEqual(Object.keys(light));
    for (const color of [...Object.values(light), ...Object.values(dark)]) {
      expect(color).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it("koyu set aydınlıktan farklıdır; seçili ve öneri noktası birbirinden ayrılır", () => {
    for (const theme of ["light", "dark"] as const) {
      const palette = layerPalette(theme);
      expect(palette.selected).not.toBe(palette.topPlace);
      expect(palette.topPlace).not.toBe(palette.otherPlace);
    }
    expect(layerPalette("dark")).not.toEqual(layerPalette("light"));
  });

  it("küme sayısı küme dolgusunun üstünde okunur (en az 4,5:1)", () => {
    for (const theme of ["light", "dark"] as const) {
      const p = layerPalette(theme);
      for (const fill of [p.clusterSmall, p.clusterMedium, p.clusterLarge]) {
        expect(contrast(p.clusterText, fill)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("konum doğruluğu ve mesafe çemberi mavi, mekan noktaları ve kümeler turuncu", () => {
    const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const isBlue = (hex: string) => {
      const [r, , b] = channels(hex);
      return b > r;
    };
    // Turuncu: kırmızı baskın, mavi zayıf, yeşil ikisinin arasında.
    const isOrange = (hex: string) => {
      const [r, g, b] = channels(hex);
      return r > g && g > b && r - b > 150;
    };
    for (const theme of ["light", "dark"] as const) {
      const p = layerPalette(theme);
      expect(isBlue(p.accuracy)).toBe(true);
      expect(isBlue(p.radius)).toBe(true);
      for (const color of [p.topPlace, p.clusterSmall, p.clusterMedium, p.clusterLarge]) {
        expect(isOrange(color), `${theme} ${color}`).toBe(true);
      }
      // Seçili mekan turuncu ailesinde kalır (koyu temada açık şeftali tonu): sıcak ve mavi değil.
      const [r, g, b] = channels(p.selected);
      expect(r > g && g > b).toBe(true);
    }
  });

  it("seçili mekan, öneri noktalarından karşıtlıkla da ayrılır", () => {
    for (const theme of ["light", "dark"] as const) {
      const p = layerPalette(theme);
      expect(contrast(p.selected, p.topPlace)).toBeGreaterThanOrEqual(1.4);
    }
  });
});
