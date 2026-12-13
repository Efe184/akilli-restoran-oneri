import { describe, expect, it } from "vitest";
import { buildBreakdownRows } from "./score-breakdown";

describe("buildBreakdownRows", () => {
  it("dört bileşeni sabit sırada ve ağırlıklarıyla döner", () => {
    const rows = buildBreakdownRows({ category: 1, distance: 0.7, price: 0.5, history: 0 });
    expect(rows.map((r) => r.key)).toEqual(["category", "distance", "price", "history"]);
    expect(rows.map((r) => r.weight)).toEqual([45, 30, 15, 10]);
  });

  it("puanı ağırlıkla çarpıp yuvarlar (Yakınlık 21 / 30)", () => {
    const rows = buildBreakdownRows({ category: 1, distance: 0.7, price: 0.5, history: 0.5 });
    expect(rows.map((r) => r.points)).toEqual([45, 21, 8, 5]);
  });

  it("aralık dışı değerleri 0…1'e sıkıştırır", () => {
    const rows = buildBreakdownRows({ category: 2, distance: -1, price: 0, history: 1 });
    expect(rows[0]).toMatchObject({ points: 45, ratio: 1 });
    expect(rows[1]).toMatchObject({ points: 0, ratio: 0 });
  });
});
