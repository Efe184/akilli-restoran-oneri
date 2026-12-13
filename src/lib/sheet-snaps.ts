/** Alt panelin üç duruşu, küçükten büyüğe. */
export const SNAP_IDS = ["peek", "half", "full"] as const;
export type SnapId = (typeof SNAP_IDS)[number];

export type SnapHeights = Record<SnapId, number>;

interface SnapInput {
  /** Pencerenin iç yüksekliği (px). */
  viewportHeight: number;
  /** Küçük duruşta görünen yükseklik: tutamak ve sekmeler (px). */
  peekHeight: number;
  /** Tam duruşta üstte açık kalan harita şeridi (px); konum kartı orada görünür kalır. */
  topGap: number;
}

/** Yarım duruş ekranın yarısıdır; küçük ekranda bile duruşlar sıralı ve en az bu kadar aralıklı kalır. */
const MIN_STEP_PX = 48;

/** Görünen yükseklikler (px). Her zaman küçük < yarım < tam. */
export function computeSnapHeights({ viewportHeight, peekHeight, topGap }: SnapInput): SnapHeights {
  const full = Math.max(viewportHeight - topGap, peekHeight + 2 * MIN_STEP_PX);
  const half = Math.min(Math.max(Math.round(viewportHeight / 2), peekHeight + MIN_STEP_PX), full - MIN_STEP_PX);
  return { peek: Math.round(peekHeight), half, full: Math.round(full) };
}

export function snapList(heights: SnapHeights): number[] {
  return SNAP_IDS.map((id) => heights[id]);
}

/** Bir üst ya da alt duruş; uçlarda yerinde kalır. */
export function stepSnap(current: SnapId, direction: 1 | -1): SnapId {
  const index = SNAP_IDS.indexOf(current) + direction;
  return SNAP_IDS[Math.min(SNAP_IDS.length - 1, Math.max(0, index))];
}

/** Tutamağa basınca sırayla: küçük → yarım → tam → küçük. */
export function cycleSnap(current: SnapId): SnapId {
  return SNAP_IDS[(SNAP_IDS.indexOf(current) + 1) % SNAP_IDS.length];
}
