import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Place, PlacesResponse } from "@/lib/places/types";
import {
  INVALID_RESPONSE_ERROR,
  NETWORK_ERROR,
  REFETCH_DISTANCE_M,
  roundCoordinate,
  shouldRefetch,
  usePlacesStore,
  type LastFetch,
} from "./places-store";

const CENTER = { lat: 41.0082, lon: 28.9784 };

function makePlace(id: string): Place {
  return {
    id,
    name: id,
    kind: "cafe",
    categories: ["cafe"],
    position: { lat: 41, lon: 29 },
    address: null,
    estimatedPrice: 2,
    openingHours: null,
    phone: null,
    website: null,
  };
}

function okResponse(places: Place[]): Response {
  const body: PlacesResponse = { places, fetchedAt: "2026-01-01T00:00:00Z" };
  return Response.json(body);
}

const state = () => usePlacesStore.getState();

beforeEach(() => {
  usePlacesStore.setState({
    places: [],
    status: "idle",
    error: null,
    selectedPlaceId: null,
    lastFetch: null,
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("shouldRefetch", () => {
  const last: LastFetch = { center: CENTER, radiusM: 1500 };
  // Boylam derecesi ~84 km; enlem derecesi ~111,2 km. Kuzeye ofset eklemek mesafeyi doğrusal artırır.
  const north = (meters: number) => ({ lat: CENTER.lat + meters / 111_195, lon: CENTER.lon });

  it("önceki istek yoksa true", () => {
    expect(shouldRefetch(null, CENTER, 1500)).toBe(true);
  });
  it("aynı merkez ve yarıçapta false", () => {
    expect(shouldRefetch(last, CENTER, 1500)).toBe(false);
  });
  it("yarıçap değiştiyse true", () => {
    expect(shouldRefetch(last, CENTER, 1750)).toBe(true);
    expect(shouldRefetch(last, CENTER, 1499)).toBe(true);
  });
  it("eşik değerler: 100 m dahil değil, üstü evet", () => {
    expect(REFETCH_DISTANCE_M).toBe(100);
    expect(shouldRefetch(last, north(99), 1500)).toBe(false);
    expect(shouldRefetch(last, north(101), 1500)).toBe(true);
  });
  it("her yöne uzaklaşmayı yakalar", () => {
    expect(shouldRefetch(last, { lat: CENTER.lat, lon: CENTER.lon + 0.002 }, 1500)).toBe(true);
  });
});

describe("roundCoordinate", () => {
  it("3 ondalığa yuvarlar", () => {
    expect(roundCoordinate(41.00824)).toBe(41.008);
    expect(roundCoordinate(28.9786)).toBe(28.979);
    expect(roundCoordinate(-0.0004)).toBe(-0);
  });
});

describe("fetchPlaces", () => {
  it("başarıda durumu günceller ve koordinatı yuvarlayarak istek atar", async () => {
    const fetchMock = vi.fn().mockResolvedValue(okResponse([makePlace("node/1")]));
    vi.stubGlobal("fetch", fetchMock);

    const promise = state().fetchPlaces(CENTER, 1500);
    expect(state().status).toBe("loading");
    await promise;

    const url = new URL(String(fetchMock.mock.calls[0][0]), "http://localhost");
    expect(url.pathname).toBe("/api/places");
    expect(url.searchParams.get("lat")).toBe("41.008");
    expect(url.searchParams.get("lon")).toBe("28.978");
    expect(url.searchParams.get("radius")).toBe("1500");

    expect(state().status).toBe("ready");
    expect(state().error).toBeNull();
    expect(state().places.map((p) => p.id)).toEqual(["node/1"]);
    // lastFetch gerçek (yuvarlanmamış) merkezi tutar.
    expect(state().lastFetch).toEqual({ center: CENTER, radiusM: 1500 });
  });

  it("API hatasında sunucunun iletisini yazar, eski mekanları ve lastFetch'i korur", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(okResponse([makePlace("node/1")])));
    await state().fetchPlaces(CENTER, 1500);

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(Response.json({ error: "Overpass yanıt vermedi" }, { status: 502 })),
    );
    await state().fetchPlaces(CENTER, 2000);
    expect(state().status).toBe("error");
    expect(state().error).toBe("Overpass yanıt vermedi");
    expect(state().places).toHaveLength(1);
    expect(state().lastFetch?.radiusM).toBe(1500);
  });

  it("gövdesi JSON olmayan hatada durum kodunu yazar", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("<html>", { status: 500 })));
    await state().fetchPlaces(CENTER, 1500);
    expect(state().status).toBe("error");
    expect(state().error).toBe("http_500");
  });

  it("ağ hatasını API hatasından ayırır", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    await state().fetchPlaces(CENTER, 1500);
    expect(state().status).toBe("error");
    expect(state().error).toBe(NETWORK_ERROR);
  });

  it("beklenmeyen gövdeyi hata sayar", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ foo: 1 })));
    await state().fetchPlaces(CENTER, 1500);
    expect(state().status).toBe("error");
    expect(state().error).toBe(INVALID_RESPONSE_ERROR);
  });

  it("başarılı istek sonrası hata temizlenir", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("x")));
    await state().fetchPlaces(CENTER, 1500);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(okResponse([])));
    await state().fetchPlaces(CENTER, 1500);
    expect(state().status).toBe("ready");
    expect(state().error).toBeNull();
  });

  it("üst üste iki istekte ilkini iptal eder ve sonucunu yok sayar", async () => {
    const signals: AbortSignal[] = [];
    const resolvers: Array<(response: Response) => void> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn((_url: string, init?: RequestInit) => {
        signals.push(init?.signal as AbortSignal);
        return new Promise<Response>((resolve) => resolvers.push(resolve));
      }),
    );

    const first = state().fetchPlaces(CENTER, 1500);
    const second = state().fetchPlaces({ lat: 40, lon: 29 }, 2000);
    expect(signals[0].aborted).toBe(true);
    expect(signals[1].aborted).toBe(false);

    // Eski istek, iptale rağmen geç de olsa yanıt verirse durumu ezmemeli.
    resolvers[0](okResponse([makePlace("eski")]));
    await first;
    expect(state().status).toBe("loading");
    expect(state().places).toEqual([]);
    expect(state().lastFetch).toBeNull();

    resolvers[1](okResponse([makePlace("yeni")]));
    await second;
    expect(state().status).toBe("ready");
    expect(state().places.map((p) => p.id)).toEqual(["yeni"]);
    expect(state().lastFetch).toEqual({ center: { lat: 40, lon: 29 }, radiusM: 2000 });
  });

  it("iptal edilen isteğin AbortError'u hata durumuna düşmez", async () => {
    const resolvers: Array<(response: Response) => void> = [];
    vi.stubGlobal(
      "fetch",
      vi.fn((_url: string, init?: RequestInit) => {
        return new Promise<Response>((resolve, reject) => {
          resolvers.push(resolve);
          init?.signal?.addEventListener("abort", () =>
            reject(new DOMException("Aborted", "AbortError")),
          );
        });
      }),
    );
    const first = state().fetchPlaces(CENTER, 1500);
    const second = state().fetchPlaces(CENTER, 1500);
    await first;
    expect(state().status).toBe("loading");
    expect(state().error).toBeNull();
    resolvers[1](okResponse([makePlace("node/2")]));
    await second;
    expect(state().status).toBe("ready");
  });

  it("yükleme sırasında önceki mekanlar ekranda kalır", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(okResponse([makePlace("node/1")])));
    await state().fetchPlaces(CENTER, 1500);
    vi.stubGlobal("fetch", vi.fn(() => new Promise<Response>(() => {})));
    void state().fetchPlaces(CENTER, 2000);
    expect(state().status).toBe("loading");
    expect(state().places).toHaveLength(1);
  });
});

describe("selectPlace", () => {
  it("seçer ve temizler", () => {
    state().selectPlace("node/5");
    expect(state().selectedPlaceId).toBe("node/5");
    state().selectPlace(null);
    expect(state().selectedPlaceId).toBeNull();
  });
});

describe("focusPosition", () => {
  it("konumu kaydeder, aynı konum yeniden istenince belirteç değişir", () => {
    state().focusPosition({ lat: 1, lon: 2 });
    const first = state().focusTarget;
    expect(first?.position).toEqual({ lat: 1, lon: 2 });
    state().focusPosition({ lat: 1, lon: 2 });
    expect(state().focusTarget?.token).not.toBe(first?.token);
  });

  it("seçili mekanı değiştirmez", () => {
    state().selectPlace("node/5");
    state().focusPosition({ lat: 1, lon: 2 });
    expect(state().selectedPlaceId).toBe("node/5");
  });
});
