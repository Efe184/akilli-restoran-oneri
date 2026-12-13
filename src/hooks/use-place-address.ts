import { useCallback, useEffect, useState } from "react";
import type { Coordinates } from "@/lib/geo";
import { parseAddressBody } from "@/lib/address-lookup";

export type AddressStatus = "found" | "loading" | "not_found" | "error";

export interface PlaceAddress {
  status: AddressStatus;
  address: string | null;
  retry: () => void;
}

interface Target {
  id: string;
  address: string | null;
  position: Coordinates;
}

interface Settled {
  /** Hangi mekan ve hangi denemenin sonucu olduğu; eski sonuç yeni mekana sızmasın diye. */
  key: string;
  status: "found" | "not_found" | "error";
  address: string | null;
}

// Oturum boyunca aynı mekan için yeniden istek atılmaz. Hatalar saklanmaz: "Tekrar dene" çalışsın.
const cache = new Map<string, string | null>();

/** Testler için. */
export function clearAddressCache(): void {
  cache.clear();
}

/**
 * Mekanın adresi; OSM'de yoksa `/api/address` ile istenir. Mekan değişince ya da bileşen
 * kaldırılınca süren istek iptal edilir.
 */
export function usePlaceAddress({ id, address, position }: Target): PlaceAddress {
  const [attempt, setAttempt] = useState(0);
  const [settled, setSettled] = useState<Settled | null>(null);
  const { lat, lon } = position;
  const needsLookup = address === null && !cache.has(id);
  const key = `${id}#${attempt}`;

  useEffect(() => {
    if (!needsLookup) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ lat: String(lat), lon: String(lon) });

    fetch(`/api/address?${params}`, { signal: controller.signal })
      .then(async (response) => {
        const parsed = response.ok ? parseAddressBody(await response.json()) : { ok: false as const };
        if (controller.signal.aborted) return;
        if (!parsed.ok) {
          setSettled({ key, status: "error", address: null });
          return;
        }
        cache.set(id, parsed.address);
        setSettled({ key, status: parsed.address === null ? "not_found" : "found", address: parsed.address });
      })
      .catch(() => {
        if (!controller.signal.aborted) setSettled({ key, status: "error", address: null });
      });

    return () => controller.abort();
  }, [needsLookup, id, lat, lon, key]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  if (address !== null) return { status: "found", address, retry };
  if (cache.has(id)) {
    const cached = cache.get(id) ?? null;
    return { status: cached === null ? "not_found" : "found", address: cached, retry };
  }
  if (settled?.key === key) return { status: settled.status, address: settled.address, retry };
  return { status: "loading", address: null, retry };
}
