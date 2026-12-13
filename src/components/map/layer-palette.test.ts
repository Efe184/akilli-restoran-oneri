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

  it("konum doğruluğu mavi kalır, mekan vurgusundan ayrılır", () => {
    for (const theme of ["light", "dark"] as const) {
      const p = layerPalette(theme);
      const [r, , b] = [1, 3, 5].map((i) => parseInt(p.accuracy.slice(i, i + 2), 16));
      expect(b).toBeGreaterThan(r);
      expect(p.accuracy).not.toBe(p.topPlace);
    }
  });
});
