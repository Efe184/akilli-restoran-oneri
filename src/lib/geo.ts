export interface Coordinates {
  lat: number;
  lon: number;
}

const EARTH_RADIUS_M = 6_371_000;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** İki koordinat arasındaki kuş uçuşu mesafe (metre), haversine formülüyle. */
export function distanceInMeters(a: Coordinates, b: Coordinates): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLon = toRadians(b.lon - a.lon);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

/**
 * Merkezi ve yarıçapı (metre) verilen dairenin haritada çizilebilecek çokgen halkası.
 * GeoJSON sırasıyla [boylam, enlem] çiftleri döner; ilk ve son nokta aynıdır.
 */
export function circleRing(center: Coordinates, radiusM: number, steps = 64): [number, number][] {
  const angularDistance = radiusM / EARTH_RADIUS_M;
  const lat1 = toRadians(center.lat);
  const lon1 = toRadians(center.lon);
  const ring: [number, number][] = [];

  for (let i = 0; i <= steps; i++) {
    const bearing = (2 * Math.PI * i) / steps;
    const lat2 = Math.asin(
      Math.sin(lat1) * Math.cos(angularDistance) +
        Math.cos(lat1) * Math.sin(angularDistance) * Math.cos(bearing),
    );
    const lon2 =
      lon1 +
      Math.atan2(
        Math.sin(bearing) * Math.sin(angularDistance) * Math.cos(lat1),
        Math.cos(angularDistance) - Math.sin(lat1) * Math.sin(lat2),
      );
    ring.push([(lon2 * 180) / Math.PI, (lat2 * 180) / Math.PI]);
  }
  return ring;
}
