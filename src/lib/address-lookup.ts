export type AddressLookup = { ok: true; address: string | null } | { ok: false };

/** `/api/address` yanıtının gövdesini doğrular: `{ address: string | null }` dışındaki her şey hatadır. */
export function parseAddressBody(body: unknown): AddressLookup {
  if (typeof body !== "object" || body === null || !("address" in body)) return { ok: false };
  const { address } = body as { address: unknown };
  if (address === null) return { ok: true, address: null };
  if (typeof address === "string") return { ok: true, address: address.trim() || null };
  return { ok: false };
}
