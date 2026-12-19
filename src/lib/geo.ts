/**
 * Pure geographic math.
 *
 * Kept free of any native dependency so the cost engine and the optimization
 * logic can be unit-tested without pulling in expo modules. `locationService`
 * re-exports `calculateDistance` for existing callers.
 */

export interface GeoPoint {
  readonly latitude: number;
  readonly longitude: number;
}

/** Mean Earth radius in km (WGS-84 authalic mean, rounded). */
export const EARTH_RADIUS_KM = 6371;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** Great-circle distance between two coordinates, in km (haversine). */
export function haversineDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

/** Same calculation taking points instead of loose coordinates. */
export function distanceBetweenPointsKm(from: GeoPoint, to: GeoPoint): number {
  return haversineDistanceKm(from.latitude, from.longitude, to.latitude, to.longitude);
}
