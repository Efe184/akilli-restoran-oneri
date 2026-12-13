import { describe, expect, it } from "vitest";
import { mergeFavorites } from "./favorites-list";
import type { Favorite, PlaceSnapshot, Rating, UserData } from "./user-data";

function snap(id: string, name = id): PlaceSnapshot {
  return { id, name, kind: "cafe", categories: ["cafe"], position: { lat: 1, lon: 2 }, address: null };
}
const fav = (id: string, savedAt: string, name?: string): Favorite => ({ savedAt, place: snap(id, name) });
const rate = (id: string, ratedAt: string, stars: Rating["stars"], priceLevel?: Rating["priceLevel"]): Rating => ({
  stars,
  ratedAt,
  place: snap(id),
  ...(priceLevel ? { priceLevel } : {}),
});

describe("mergeFavorites", () => {
  it("veri yoksa boş liste döner", () => {
    expect(mergeFavorites({ favorites: {}, ratings: {} })).toEqual([]);
  });

  it("hem beğenilen hem oylanan mekanı tek satırda birleştirir", () => {
    const data: UserData = {
      favorites: { a: fav("a", "2026-01-01T00:00:00Z") },
      ratings: { a: rate("a", "2026-01-02T00:00:00Z", 4, 3) },
    };
    const [entry, ...rest] = mergeFavorites(data);
    expect(rest).toEqual([]);
    expect(entry).toMatchObject({ isFavorite: true, stars: 4, priceLevel: 3, updatedAt: "2026-01-02T00:00:00Z" });
  });

  it("yalnızca beğenileni ve yalnızca oylananı da içerir", () => {
    const data: UserData = {
      favorites: { a: fav("a", "2026-01-01T00:00:00Z") },
      ratings: { b: rate("b", "2026-01-02T00:00:00Z", 2) },
    };
    const entries = mergeFavorites(data);
    expect(entries.find((e) => e.place.id === "a")).toMatchObject({ isFavorite: true, stars: null });
    expect(entries.find((e) => e.place.id === "b")).toMatchObject({ isFavorite: false, stars: 2, priceLevel: null });
  });

  it("en son eklenen ya da oylanan önce gelir", () => {
    const data: UserData = {
      favorites: { a: fav("a", "2026-01-01T00:00:00Z"), c: fav("c", "2026-03-01T00:00:00Z") },
      ratings: { b: rate("b", "2026-02-01T00:00:00Z", 5) },
    };
    expect(mergeFavorites(data).map((e) => e.place.id)).toEqual(["c", "b", "a"]);
  });

  it("beğeni oydan yeniyse beğeninin zamanı ve anlık görüntüsü esas alınır", () => {
    const data: UserData = {
      favorites: { a: fav("a", "2026-05-01T00:00:00Z", "Yeni Ad") },
      ratings: { a: rate("a", "2026-01-01T00:00:00Z", 3) },
    };
    const [entry] = mergeFavorites(data);
    expect(entry.updatedAt).toBe("2026-05-01T00:00:00Z");
    expect(entry.place.name).toBe("Yeni Ad");
  });

  it("bozuk tarihli kayıtlar sona düşer, çökmez", () => {
    const data: UserData = {
      favorites: { a: fav("a", "bozuk"), b: fav("b", "2026-01-01T00:00:00Z") },
      ratings: {},
    };
    expect(mergeFavorites(data).map((e) => e.place.id)).toEqual(["b", "a"]);
  });

  it("zamanlar eşitse ada göre sıralar", () => {
    const t = "2026-01-01T00:00:00Z";
    const data: UserData = { favorites: { x: fav("x", t, "Zeytin"), y: fav("y", t, "Ayran") }, ratings: {} };
    expect(mergeFavorites(data).map((e) => e.place.name)).toEqual(["Ayran", "Zeytin"]);
  });
});
