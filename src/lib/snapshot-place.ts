import type { Place } from "@/lib/places/types";
import type { PlaceSnapshot } from "@/lib/user-data";

/**
 * Anlık görüntüyü depo eylemlerinin istediği `Place` biçimine getirir. Eylemler yalnızca
 * anlık görüntüde tutulan alanları okur; tutulmayan alanlar için gösterilmeyecek varsayılanlar konur.
 */
export function snapshotToPlace(snapshot: PlaceSnapshot): Place {
  return {
    ...snapshot,
    estimatedPrice: 2,
    openingHours: null,
    phone: null,
    website: null,
  };
}
