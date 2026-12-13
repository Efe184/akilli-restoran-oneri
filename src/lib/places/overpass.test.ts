import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import sample from "./__fixtures__/overpass-sample.json";
import {
  buildAddress,
  buildOverpassQuery,
  fetchPlacesFromOverpass,
  normalizeOverpassResponse,
  OVERPASS_MAX_PARALLEL,
  resetPreferredOverpassServer,
  resolvePlaceKind,
} from "./overpass";

// Fixture, overpass.openstreetmap.fr'den Eskişehir merkezi için alınmış gerçek yanıttan seçilmiş öğelerdir.
const places = normalizeOverpassResponse(sample);
const byId = (id: string) => places.find((place) => place.id === id);

describe("normalizeOverpassResponse", () => {
  it("adı olmayan node ve way öğelerini eler", () => {
    expect(byId("node/5289229757")).toBeUndefined();
    expect(byId("way/1271234818")).toBeUndefined();
    expect(places.every((place) => place.name.length > 0)).toBe(true);
    expect(places).toHaveLength(sample.elements.length - 2);
  });

  it("node için lat/lon kullanır", () => {
    expect(byId("node/4244682597")?.position).toEqual({ lat: 39.7749843, lon: 30.5189102 });
  });

  it("way için center kullanır", () => {
    const way = byId("way/278721402");
    expect(way?.position).toEqual({ lat: 39.7790463, lon: 30.507917 });
    expect(way?.id).toBe("way/278721402");
  });

  it("cuisine'den kategori ve fiyat türetir", () => {
    const burger = byId("node/6574422611");
    expect(burger?.kind).toBe("fast_food");
    expect(burger?.categories).toEqual(["burger", "cafe"]);
    expect(burger?.estimatedPrice).toBe(1);

    expect(byId("node/9731808565")?.categories).toEqual(["breakfast"]);
    expect(byId("node/6612020531")?.categories).toEqual(["chicken"]);
    expect(byId("node/6650875086")?.categories).toEqual(["home_cooking"]);
  });

  it("cuisine'i olmayan kafe cafe kategorisi alır, olmayan restoran boş kalır", () => {
    expect(byId("node/5103370135")?.categories).toEqual(["cafe"]);
    expect(byId("node/4244682597")?.categories).toEqual([]);
    expect(byId("node/4244682597")?.estimatedPrice).toBe(2);
  });

  it("addr:* etiketlerinden tek satır adres üretir, yoksa null verir", () => {
    expect(byId("node/4604820324")?.address).toBe("Oğuz Sokak 4/d, Tepebaşı, Eskişehir");
    expect(byId("node/6574422611")?.address).toBe(
      "Hatboyu-1 Caddesi 13, Eskibağlar mahallesi, Tepebaşı, Eskişehir",
    );
    expect(byId("node/4244682597")?.address).toBeNull();
    expect(byId("node/6650875086")?.address).toBeNull();
  });

  it("telefon, web sitesi ve çalışma saatini okur", () => {
    const place = byId("node/9115874426");
    expect(place?.openingHours).toBe("Mo-Su 07:30-00:00");
    expect(place?.website).toBe("https://aciktimkafedeyiz.com/");
    expect(place?.phone).toBeNull();
    expect(byId("node/6574422611")?.phone).toBe("+90222 225 52 55");
  });

  it("shop ve ice_cream öğelerini yeni türlerle ve dessert kategorisiyle alır", () => {
    expect(byId("node/9732441653")).toMatchObject({ kind: "bakery", categories: ["dessert"], estimatedPrice: 1 });
    expect(byId("node/9732993017")?.kind).toBe("bakery");
    expect(byId("node/10676517805")?.kind).toBe("bakery");
    expect(byId("node/9733273087")).toMatchObject({
      name: "Madimak",
      kind: "ice_cream",
      categories: ["dessert"],
      estimatedPrice: 1,
    });
  });

  it("cuisine etiketi olan fırının kategorileri dessert ile birleşir", () => {
    const [place] = normalizeOverpassResponse({
      elements: [{ type: "node", id: 7, lat: 1, lon: 1, tags: { shop: "bakery", name: "B", cuisine: "borek" } }],
    });
    expect(place.categories).toEqual(["dessert", "pide"]);
  });

  it("desteklenmeyen shop ve amenity değerlerini atar", () => {
    const tagsList = [
      { shop: "supermarket", name: "M" },
      { shop: "coffee", name: "K" },
      { shop: "tea", name: "T" },
      { amenity: "bar", name: "B" },
      { amenity: "pub", name: "P" },
    ];
    const elements = tagsList.map((tags, i) => ({ type: "node", id: i + 1, lat: 1, lon: 1, tags }));
    expect(normalizeOverpassResponse({ elements })).toEqual([]);
  });

  it("amenity ve shop birlikteyse amenity türü belirler", () => {
    expect(resolvePlaceKind({ amenity: "cafe", shop: "bakery" })).toBe("cafe");
    expect(resolvePlaceKind({ amenity: "bar", shop: "bakery" })).toBe("bakery");
    expect(resolvePlaceKind({ shop: "pastry" })).toBe("bakery");
    expect(resolvePlaceKind({ amenity: "ice_cream" })).toBe("ice_cream");
    expect(resolvePlaceKind({})).toBeNull();
  });

  it("aynı kimliği tekrar etmez", () => {
    const first = sample.elements[3];
    const doubled = normalizeOverpassResponse({ elements: [first, first, first] });
    expect(doubled).toHaveLength(1);
  });

  it("node ve way aynı sayısal kimliği taşısa da ayrı tutar", () => {
    const tags = { amenity: "cafe", name: "X" };
    const result = normalizeOverpassResponse({
      elements: [
        { type: "node", id: 1, lat: 1, lon: 2, tags },
        { type: "way", id: 1, center: { lat: 3, lon: 4 }, tags },
      ],
    });
    expect(result.map((place) => place.id)).toEqual(["node/1", "way/1"]);
  });

  it("konumu olmayan, amenity'si desteklenmeyen ve bozuk öğeleri atar", () => {
    const result = normalizeOverpassResponse({
      elements: [
        { type: "way", id: 2, tags: { amenity: "cafe", name: "Konumsuz" } },
        { type: "node", id: 3, lat: 1, lon: 1, tags: { amenity: "bar", name: "Bar" } },
        { type: "node", id: 4, lat: 1, lon: 1, tags: { amenity: "cafe", name: "   " } },
        null,
        "x",
        { type: "node", id: "5", lat: 1, lon: 1, tags: { amenity: "cafe", name: "Y" } },
      ],
    });
    expect(result).toEqual([]);
  });

  it("beklenmeyen gövdede boş liste döner", () => {
    expect(normalizeOverpassResponse(null)).toEqual([]);
    expect(normalizeOverpassResponse({})).toEqual([]);
    expect(normalizeOverpassResponse({ elements: "x" })).toEqual([]);
  });
});

describe("buildAddress", () => {
  it("sokaksız bina numarasını tek başına kullanmaz", () => {
    expect(buildAddress({ "addr:housenumber": "5" })).toBeNull();
    expect(buildAddress({ "addr:housenumber": "5", "addr:city": "Eskişehir" })).toBe("Eskişehir");
  });

  it("addr:full varsa onu kullanır, tekrar eden parçaları birleştirir", () => {
    expect(buildAddress({ "addr:full": " A Sk. 1 " })).toBe("A Sk. 1");
    expect(buildAddress({ "addr:district": "Merkez", "addr:city": "MERKEZ" })).toBe("Merkez");
  });
});

describe("buildOverpassQuery", () => {
  it("yarıçap, merkez ve amenity süzgecini içerir", () => {
    const query = buildOverpassQuery({ lat: 39.777, lon: 30.521 }, 800.4);
    expect(query).toContain("around:800,39.777,30.521");
    expect(query).toContain("restaurant|fast_food|cafe|ice_cream");
    expect(query).toContain('["shop"~"^(bakery|pastry|confectionery)$"]');
    // İki süzgeç tek birleşimde olmalı; aksi halde `out` yalnızca ikincisini döndürür.
    expect(query).toMatch(/\(nwr\(.*\];nwr\(.*\];\);out center tags;/);
    expect(query).not.toMatch(/bar|pub|supermarket|coffee|"tea"/);
    expect(query).toContain("out center tags");
    expect(query).toContain("[out:json]");
  });
});

describe("fetchPlacesFromOverpass", () => {
  const center = { lat: 39.7767, lon: 30.5206 };
  const servers = ["https://a.example/api", "https://b.example/api"];
  const okResponse = () => Response.json(sample);
  const calledUrls = (fetchImpl: ReturnType<typeof vi.fn<typeof fetch>>) =>
    fetchImpl.mock.calls.map((call) => String(call[0]));

  /** Yalnızca iptal edilince hata veren, asılı kalan sahte istek. */
  const hang: typeof fetch = (_input, init) =>
    new Promise((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () =>
        reject(new DOMException("aborted", "AbortError")),
      );
    });

  beforeEach(() => {
    vi.useFakeTimers();
    resetPreferredOverpassServer();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("ilk sunucu hızlı yanıt verirse ikinciye hiç istek atılmaz", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(okResponse());
    const result = await fetchPlacesFromOverpass(center, 300, { servers, fetchImpl });
    expect(result.length).toBeGreaterThan(0);
    expect(calledUrls(fetchImpl)).toEqual([servers[0]]);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("ilk sunucu asılı kalırsa gecikmeden sonra ikinci başlar, onun yanıtı döner, ilki iptal edilir", async () => {
    let firstSignal: AbortSignal | null | undefined;
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockImplementationOnce((input, init) => {
        firstSignal = init?.signal;
        return hang(input, init);
      })
      .mockResolvedValueOnce(okResponse());

    const pending = fetchPlacesFromOverpass(center, 300, { servers, hedgeDelayMs: 3_000, fetchImpl });
    await vi.advanceTimersByTimeAsync(2_999);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(firstSignal?.aborted).toBe(false);

    await vi.advanceTimersByTimeAsync(1);
    const result = await pending;
    expect(result.length).toBeGreaterThan(0);
    expect(calledUrls(fetchImpl)).toEqual(servers);
    expect(firstSignal?.aborted).toBe(true);
  });

  it("ilk sunucu hemen hata verirse ikinci gecikmeyi beklemeden başlar", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response("busy", { status: 502 }))
      .mockResolvedValueOnce(okResponse());
    const result = await fetchPlacesFromOverpass(center, 300, {
      servers,
      hedgeDelayMs: 60_000,
      fetchImpl,
    });
    expect(result.length).toBeGreaterThan(0);
    expect(calledUrls(fetchImpl)).toEqual(servers);
  });

  it("200 dönüp hata gövdesi veren sunucuyu başarısız sayar", async () => {
    const fetchImpl = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response("<html>runtime error</html>", { status: 200 }))
      .mockResolvedValueOnce(
        Response.json({ elements: [], remark: "runtime error: Query timed out" }),
      )
      .mockResolvedValue(okResponse());
    const result = await fetchPlacesFromOverpass(center, 300, {
      servers: [...servers, "https://c.example/api"],
      fetchImpl,
    });
    expect(result.length).toBeGreaterThan(0);
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it("her istek kendi zaman aşımında iptal edilir", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockImplementation(hang);
    const pending = fetchPlacesFromOverpass(center, 300, {
      servers,
      timeoutMs: 100,
      hedgeDelayMs: 50,
      fetchImpl,
    });
    const assertion = expect(pending).rejects.toThrow(
      /a\.example: zaman aşımı; b\.example: zaman aşımı|b\.example: zaman aşımı; a\.example: zaman aşımı/,
    );
    await vi.advanceTimersByTimeAsync(1_000);
    await assertion;
  });

  it("ikisi de başarısız olursa sunucu adlarıyla hata fırlatır", async () => {
    const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(new Response("x", { status: 504 }));
    await expect(
      fetchPlacesFromOverpass(center, 300, { servers, fetchImpl }),
    ).rejects.toThrow(/a\.example: HTTP 504; b\.example: HTTP 504/);
  });

  it("başarılı sunucu sonraki çağrıda ilk denenir", async () => {
    const first = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response("busy", { status: 502 }))
      .mockResolvedValueOnce(okResponse());
    await fetchPlacesFromOverpass(center, 300, { servers, fetchImpl: first });
    expect(calledUrls(first)).toEqual(servers);

    const second = vi.fn<typeof fetch>().mockResolvedValue(okResponse());
    await fetchPlacesFromOverpass(center, 300, { servers, fetchImpl: second });
    expect(calledUrls(second)).toEqual([servers[1]]);
  });

  describe("üç ve daha fazla sunucu", () => {
    const three = [...servers, "https://c.example/api"];

    it("ilk iki sunucu asılı kalırsa üçüncü 2×gecikme sonra başlar, kazanır, diğer ikisi iptal edilir", async () => {
      const signals: (AbortSignal | null | undefined)[] = [];
      const fetchImpl = vi
        .fn<typeof fetch>()
        .mockImplementationOnce((input, init) => {
          signals.push(init?.signal);
          return hang(input, init);
        })
        .mockImplementationOnce((input, init) => {
          signals.push(init?.signal);
          return hang(input, init);
        })
        .mockResolvedValueOnce(okResponse());

      const pending = fetchPlacesFromOverpass(center, 300, { servers: three, hedgeDelayMs: 3_000, fetchImpl });
      await vi.advanceTimersByTimeAsync(3_000);
      expect(fetchImpl).toHaveBeenCalledTimes(2);
      await vi.advanceTimersByTimeAsync(2_999);
      expect(fetchImpl).toHaveBeenCalledTimes(2);
      await vi.advanceTimersByTimeAsync(1);

      expect((await pending).length).toBeGreaterThan(0);
      expect(calledUrls(fetchImpl)).toEqual(three);
      expect(signals.map((signal) => signal?.aborted)).toEqual([true, true]);
    });

    it("hepsi başarısız olursa hata tüm sunucu adlarını içerir", async () => {
      const fetchImpl = vi.fn<typeof fetch>().mockResolvedValue(new Response("x", { status: 503 }));
      await expect(fetchPlacesFromOverpass(center, 300, { servers: three, fetchImpl })).rejects.toThrow(
        /a\.example: HTTP 503; b\.example: HTTP 503; c\.example: HTTP 503/,
      );
      expect(fetchImpl).toHaveBeenCalledTimes(3);
    });

    it("eşzamanlı açık istek sayısı üst sınırı aşmaz", async () => {
      const four = [...three, "https://d.example/api"];
      const fetchImpl = vi.fn<typeof fetch>().mockImplementation(hang);
      const pending = fetchPlacesFromOverpass(center, 300, {
        servers: four,
        hedgeDelayMs: 1_000,
        timeoutMs: 10_000,
        fetchImpl,
      });
      const assertion = expect(pending).rejects.toThrow(/d\.example: zaman aşımı/);

      await vi.advanceTimersByTimeAsync(5_000);
      expect(fetchImpl).toHaveBeenCalledTimes(OVERPASS_MAX_PARALLEL);
      // İlk istek zaman aşımına uğrayınca yer açılır ve dördüncü başlar.
      await vi.advanceTimersByTimeAsync(5_000);
      expect(fetchImpl).toHaveBeenCalledTimes(4);
      await vi.advanceTimersByTimeAsync(20_000);
      await assertion;
    });

    it("kapsamı sınırlı sunucu, kapsam dışı merkezde denenmez", async () => {
      const regional = "https://ovp.dresel.systems/api/interpreter";
      const fetchImpl = vi.fn<typeof fetch>().mockImplementation(async () => okResponse());
      await fetchPlacesFromOverpass({ lat: 40.7, lon: -74 }, 300, {
        servers: [regional, "https://a.example/api"],
        fetchImpl,
      });
      expect(calledUrls(fetchImpl)).toEqual(["https://a.example/api"]);

      resetPreferredOverpassServer();
      fetchImpl.mockClear();
      await fetchPlacesFromOverpass(center, 300, { servers: [regional, "https://a.example/api"], fetchImpl });
      expect(calledUrls(fetchImpl)).toEqual([regional]);
    });
  });

  it("boş sunucu listesinde hata fırlatır", async () => {
    await expect(fetchPlacesFromOverpass(center, 300, { servers: [] })).rejects.toThrow();
  });
});
