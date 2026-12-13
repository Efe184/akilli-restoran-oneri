import { describe, expect, it } from "vitest";
import { layerPalette } from "./layer-palette";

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
});
