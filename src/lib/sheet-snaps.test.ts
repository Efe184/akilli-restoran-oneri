import { describe, expect, it } from "vitest";
import { computeSnapHeights, cycleSnap, snapList, stepSnap } from "./sheet-snaps";

describe("computeSnapHeights", () => {
  it("tipik telefon: küçük = başlık, yarım = ekranın yarısı, tam = üst şerit dışında her yer", () => {
    expect(computeSnapHeights({ viewportHeight: 780, peekHeight: 100, topGap: 80 })).toEqual({
      peek: 100,
      half: 390,
      full: 700,
    });
  });

  it("çok kısa ekranda da duruşlar sıralı ve ayrık kalır", () => {
    const h = computeSnapHeights({ viewportHeight: 260, peekHeight: 100, topGap: 80 });
    expect(h.peek).toBeLessThan(h.half);
    expect(h.half).toBeLessThan(h.full);
  });

  it("snapList küçükten büyüğe sıralar", () => {
    expect(snapList({ peek: 1, half: 2, full: 3 })).toEqual([1, 2, 3]);
  });
});

describe("stepSnap / cycleSnap", () => {
  it("oklarla bir duruş ilerler, uçlarda kalır", () => {
    expect(stepSnap("peek", 1)).toBe("half");
    expect(stepSnap("full", 1)).toBe("full");
    expect(stepSnap("peek", -1)).toBe("peek");
    expect(stepSnap("full", -1)).toBe("half");
  });

  it("tutamağa basmak sırayla dolaşır", () => {
    expect(cycleSnap("peek")).toBe("half");
    expect(cycleSnap("half")).toBe("full");
    expect(cycleSnap("full")).toBe("peek");
  });
});
