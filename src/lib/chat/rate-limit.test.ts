import { describe, expect, it } from "vitest";
import { createRateLimiter } from "./rate-limit";

describe("createRateLimiter", () => {
  const options = { maxRequests: 3, windowMs: 1_000, maxKeys: 2 };

  it("eşiğe kadar izin verir, sonra reddeder", () => {
    const limiter = createRateLimiter(options);
    for (let i = 0; i < 3; i++) expect(limiter.check("a", i).allowed).toBe(true);
    const denied = limiter.check("a", 10);
    expect(denied.allowed).toBe(false);
    expect(denied.retryAfterMs).toBe(990);
  });
  it("pencere kayınca yeniden izin verir", () => {
    const limiter = createRateLimiter(options);
    for (let i = 0; i < 3; i++) limiter.check("a", 0);
    expect(limiter.check("a", 999).allowed).toBe(false);
    expect(limiter.check("a", 1_000).allowed).toBe(true);
  });
  it("reddedilen istekler sayaca yazılmaz", () => {
    const limiter = createRateLimiter(options);
    for (let i = 0; i < 3; i++) limiter.check("a", 0);
    for (let t = 1; t < 500; t += 100) limiter.check("a", t);
    expect(limiter.check("a", 1_000).allowed).toBe(true);
  });
  it("anahtarlar birbirinden bağımsızdır", () => {
    const limiter = createRateLimiter(options);
    for (let i = 0; i < 3; i++) limiter.check("a", 0);
    expect(limiter.check("b", 0).allowed).toBe(true);
  });
  it("anahtar sayısını sınırlar: en eski kayıt atılır, süresi dolanlar temizlenir", () => {
    const limiter = createRateLimiter(options);
    for (let i = 0; i < 3; i++) limiter.check("a", 0);
    limiter.check("b", 0);
    limiter.check("c", 0); // yer yok: "a" atılır
    expect(limiter.check("a", 0).allowed).toBe(true);
    // Süresi dolmuş kayıtlar yeni anahtar eklenirken temizlenir.
    const other = createRateLimiter(options);
    other.check("x", 0);
    other.check("y", 0);
    other.check("z", 5_000);
    expect(other.check("x", 5_000).allowed).toBe(true);
  });
});
