import { describe, expect, it } from "vitest";
import { isInVisibleArea, NO_INSETS, sameInsets } from "./map-viewport";

const SIZE = { width: 1000, height: 800 };

describe("isInVisibleArea", () => {
  it("payı olmayan haritada kanvasın içi görünürdür", () => {
    expect(isInVisibleArea({ x: 10, y: 10 }, SIZE, NO_INSETS)).toBe(true);
    expect(isInVisibleArea({ x: -1, y: 10 }, SIZE, NO_INSETS)).toBe(false);
  });

  it("sol paneldeki nokta kanvasta olsa da görünür sayılmaz", () => {
    const insets = { top: 0, right: 0, bottom: 0, left: 400 };
    expect(isInVisibleArea({ x: 300, y: 400 }, SIZE, insets)).toBe(false);
    expect(isInVisibleArea({ x: 500, y: 400 }, SIZE, insets)).toBe(true);
  });

  it("alt panel ve kenar boşluğu hesaba katılır", () => {
    const insets = { top: 0, right: 0, bottom: 300, left: 0 };
    expect(isInVisibleArea({ x: 500, y: 450 }, SIZE, insets)).toBe(true);
    expect(isInVisibleArea({ x: 500, y: 450 }, SIZE, insets, 60)).toBe(false);
    expect(isInVisibleArea({ x: 500, y: 600 }, SIZE, insets)).toBe(false);
  });
});

describe("sameInsets", () => {
  it("dört kenarı karşılaştırır", () => {
    expect(sameInsets(NO_INSETS, { top: 0, right: 0, bottom: 0, left: 0 })).toBe(true);
    expect(sameInsets(NO_INSETS, { top: 0, right: 0, bottom: 1, left: 0 })).toBe(false);
  });
});
