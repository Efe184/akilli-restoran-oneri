import { describe, expect, it } from "vitest";
import { DARK_STYLE_URL, LIBERTY_STYLE_URL, mapStyleUrl } from "./map-style";

describe("mapStyleUrl", () => {
  it("temaya göre OpenFreeMap stilini seçer", () => {
    expect(mapStyleUrl("light")).toBe(LIBERTY_STYLE_URL);
    expect(mapStyleUrl("dark")).toBe(DARK_STYLE_URL);
    expect(DARK_STYLE_URL).toBe("https://tiles.openfreemap.org/styles/dark");
  });
});
