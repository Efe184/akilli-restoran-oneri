import type { NextRequest } from "next/server";
import { reverseGeocode } from "@/lib/places/nominatim";
import type { ApiError } from "@/lib/places/types";

const CDN_CACHE_CONTROL = "public, s-maxage=86400, stale-while-revalidate=86400";

function errorResponse(message: string, status: number): Response {
  const body: ApiError = { error: message };
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function readNumber(params: URLSearchParams, name: string): number | null {
  const raw = params.get(name);
  if (raw === null || raw.trim() === "") return null;
  return Number(raw);
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export async function GET(request: NextRequest): Promise<Response> {
  // searchParams okumak, Cache Components altında rotayı istek zamanında (dinamik) çalıştırır.
  const params = request.nextUrl.searchParams;
  const lat = readNumber(params, "lat");
  const lon = readNumber(params, "lon");

  if (lat === null || lon === null) {
    return errorResponse("lat ve lon zorunludur", 400);
  }
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return errorResponse("lat ve lon sayı olmalıdır", 400);
  }

  try {
    const address = await reverseGeocode({
      lat: clamp(lat, -90, 90),
      lon: clamp(lon, -180, 180),
    });
    return Response.json({ address }, { headers: { "Cache-Control": CDN_CACHE_CONTROL } });
  } catch (error) {
    console.error("[api/address]", error);
    return errorResponse("Adres şu anda alınamıyor", 502);
  }
}
