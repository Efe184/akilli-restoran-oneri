import { describe, expect, it } from "vitest";
import { displayCategories } from "./place-labels";

describe("displayCategories", () => {
  it("kafe türünde kafe kategorisini tekrar etmez", () => {
    expect(displayCategories("cafe", ["cafe"])).toEqual([]);
    expect(displayCategories("cafe", ["cafe", "dessert"])).toEqual(["dessert"]);
  });

  it("fırın ve dondurmacıda dessert kategorisini tekrar etmez", () => {
    expect(displayCategories("bakery", ["dessert"])).toEqual([]);
    expect(displayCategories("ice_cream", ["dessert", "cafe"])).toEqual(["cafe"]);
  });

  it("diğer türlerde kategorileri olduğu gibi bırakır", () => {
    expect(displayCategories("restaurant", ["cafe", "kebab"])).toEqual(["cafe", "kebab"]);
    expect(displayCategories("fast_food", ["burger"])).toEqual(["burger"]);
  });

  it("girdiyi değiştirmez", () => {
    const input = ["cafe", "dessert"] as const;
    displayCategories("cafe", input);
    expect(input).toEqual(["cafe", "dessert"]);
  });
});
