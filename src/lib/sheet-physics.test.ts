import { describe, expect, it } from "vitest";
import {
  applyRubberband,
  nearestSnapIndex,
  projectDistance,
  releaseVelocity,
  rubberband,
  selectSnapIndex,
  type PointerSample,
} from "./sheet-physics";

// Örnek duruşlar (780 px yüksek ekran): küçük, yarım, tam.
const SNAPS = [100, 390, 700];
const PEEK = 0;
const HALF = 1;
const FULL = 2;

/** `perSecond` hızla, `stepMs` aralıklarla `count` örnek. */
function samplesAt(perSecond: number, start = 390, count = 6, stepMs = 16): PointerSample[] {
  return Array.from({ length: count }, (_, i) => ({ time: i * stepMs, position: start + (perSecond * i * stepMs) / 1000 }));
}

describe("releaseVelocity", () => {
  it("düzgün harekette hızı px/s olarak verir", () => {
    const samples = samplesAt(1200);
    expect(releaseVelocity(samples, samples[samples.length - 1].time)).toBeCloseTo(1200, 6);
  });

  it("aşağı harekette negatiftir", () => {
    const samples = samplesAt(-800);
    expect(releaseVelocity(samples, samples[samples.length - 1].time)).toBeCloseTo(-800, 6);
  });

  it("yalnızca son 100 ms'ye bakar: önceki yavaş kısım sonucu düşürmez", () => {
    const slow = samplesAt(100, 300, 10, 20); // 0–180 ms, yavaş
    const lastSlow = slow[slow.length - 1];
    const fast = Array.from({ length: 6 }, (_, i) => ({
      time: lastSlow.time + (i + 1) * 16,
      position: lastSlow.position + 2 * (i + 1) * 16, // 2000 px/s
    }));
    const samples = [...slow, ...fast];
    const v = releaseVelocity(samples, samples[samples.length - 1].time);
    expect(v).toBeGreaterThan(1500);
  });

  it("parmak durup bekledikten sonra bırakılırsa hız sıfırdır", () => {
    const samples = samplesAt(1500);
    expect(releaseVelocity(samples, samples[samples.length - 1].time + 200)).toBe(0);
  });

  it("tek örnekte sıfırdır", () => {
    expect(releaseVelocity([{ time: 0, position: 10 }], 0)).toBe(0);
  });
});

describe("projectDistance", () => {
  it("Apple formülü: 1000 px/s, d = 0,998 → 499 px", () => {
    expect(projectDistance(1000)).toBeCloseTo(499, 6);
  });

  it("hızla doğrusal, yönü korur; d küçüldükçe yol kısalır", () => {
    expect(projectDistance(-500)).toBeCloseTo(-249.5, 6);
    expect(projectDistance(1000, 0.99)).toBeCloseTo(99, 6);
    expect(projectDistance(0)).toBe(0);
  });
});

describe("nearestSnapIndex", () => {
  it("en yakın duruşu seçer", () => {
    expect(nearestSnapIndex(120, SNAPS)).toBe(PEEK);
    expect(nearestSnapIndex(500, SNAPS)).toBe(HALF);
    expect(nearestSnapIndex(9999, SNAPS)).toBe(FULL);
  });
});

describe("selectSnapIndex", () => {
  it("yavaş bırakma bırakılan yere en yakın duruşu seçer", () => {
    expect(selectSnapIndex(520, 50, SNAPS)).toBe(HALF);
    expect(selectSnapIndex(580, -40, SNAPS)).toBe(FULL);
  });

  it("hızlı yukarı fırlatma bir üst duruşa çıkar (yakın olan yarım olsa da)", () => {
    expect(selectSnapIndex(400, 1200, SNAPS)).toBe(FULL);
    expect(selectSnapIndex(120, 900, SNAPS)).toBe(HALF);
  });

  it("hızlı aşağı fırlatma bir alt duruşa iner", () => {
    expect(selectSnapIndex(680, -1200, SNAPS)).toBe(HALF);
    expect(selectSnapIndex(380, -900, SNAPS)).toBe(PEEK);
  });

  it("çok güçlü fırlatma ara duruşu atlayabilir", () => {
    expect(selectSnapIndex(110, 3000, SNAPS)).toBe(FULL);
  });
});

describe("rubberband", () => {
  it("sıfır taşmada sıfır, taşma büyüdükçe artar ama hep taşmadan azdır", () => {
    expect(rubberband(0, 800)).toBe(0);
    const a = rubberband(50, 800);
    const b = rubberband(200, 800);
    expect(a).toBeGreaterThan(0);
    expect(b).toBeGreaterThan(a);
    expect(b).toBeLessThan(200);
  });

  it("direnç giderek artar: ikinci 100 px ilkinden daha az ilerletir", () => {
    const first = rubberband(100, 800);
    const second = rubberband(200, 800) - first;
    expect(second).toBeLessThan(first);
  });

  it("taşma ne kadar büyürse büyüsün boyutu aşmaz (üst sınır)", () => {
    expect(rubberband(1e9, 800)).toBeLessThan(800);
  });

  it("yönü korur", () => {
    expect(rubberband(-100, 800)).toBeCloseTo(-rubberband(100, 800), 6);
  });
});

describe("applyRubberband", () => {
  it("aralık içinde değeri olduğu gibi bırakır", () => {
    expect(applyRubberband(400, 100, 700, 800)).toBe(400);
  });

  it("üst sınırın ötesinde dirençle uzar", () => {
    const v = applyRubberband(800, 100, 700, 800);
    expect(v).toBeGreaterThan(700);
    expect(v).toBeLessThan(800);
  });

  it("alt sınırın altında dirençle iner", () => {
    const v = applyRubberband(0, 100, 700, 800);
    expect(v).toBeLessThan(100);
    expect(v).toBeGreaterThan(0);
  });
});
