import type { ChatPlace, ChatRequest } from "./types";

/** Testlerde ortak geçerli örnekler. */
export function samplePlace(overrides: Partial<ChatPlace> = {}): ChatPlace {
  return {
    n: 1,
    name: "Köşe Kafe",
    kind: "cafe",
    categories: ["cafe", "dessert"],
    distanceM: 450,
    price: 2,
    priceIsEstimated: true,
    score: 87,
    favorite: true,
    stars: 4,
    ...overrides,
  };
}

export function sampleRequest(): ChatRequest {
  return {
    messages: [{ role: "user", content: "Tatlı için bir yer öner" }],
    context: {
      locale: "tr",
      preferences: { categories: ["dessert"], maxDistanceM: 1500, priceRange: [1, 3] },
      places: [samplePlace(), samplePlace({ n: 2, name: "Pide Evi", kind: "restaurant", categories: ["pide"], stars: null, favorite: false })],
    },
  };
}
