/** Haritanın üstündeki yüzen yüzeylerin kapattığı kenar payları (piksel). */
export interface MapInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export const NO_INSETS: MapInsets = { top: 0, right: 0, bottom: 0, left: 0 };

/**
 * Ekran noktası haritanın kapanmamış (görünür) bölgesinde mi? Panel haritanın üstünde durduğu için
 * kanvasın içinde olmak yetmez; `margin` kadar kenardan içeride olması da istenir.
 */
export function isInVisibleArea(
  point: { x: number; y: number },
  size: { width: number; height: number },
  insets: MapInsets,
  margin = 0,
): boolean {
  return (
    point.x >= insets.left + margin &&
    point.x <= size.width - insets.right - margin &&
    point.y >= insets.top + margin &&
    point.y <= size.height - insets.bottom - margin
  );
}

export function sameInsets(a: MapInsets, b: MapInsets): boolean {
  return a.top === b.top && a.right === b.right && a.bottom === b.bottom && a.left === b.left;
}
