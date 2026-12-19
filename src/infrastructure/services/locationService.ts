/**
 * Location Service — wraps expo-location with permission handling,
 * caching without inventing a location when permission or GPS is unavailable.
 */

import * as Location from 'expo-location';

export interface LocationCoords {
  latitude: number;
  longitude: number;
}

const LOCATION_CACHE_KEY = 'shyftex_last_location';
const LOCATION_CACHE_MAX_AGE_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Ceiling for a single fix. On some Android devices (notably with
 * `Accuracy.Balanced`) expo-location never settles: the promise stays pending
 * while the user is left staring at a button that looks broken. Fifteen seconds
 * is long enough for a cold GPS lock on a slow device and short enough that the
 * screen never hangs.
 */
export const LOCATION_TIMEOUT_MS = 15_000;

export type LocationFailureReason = 'PERMISSION_DENIED' | 'TIMEOUT' | 'UNAVAILABLE';

export type LocationOutcome =
  | { readonly status: 'GRANTED'; readonly coords: LocationCoords }
  | { readonly status: 'FAILED'; readonly reason: LocationFailureReason; readonly detail: string };

interface CachedLocation {
  coords: LocationCoords;
  timestamp: number;
}

export interface CaptureLocationOptions {
  /** Defaults to LOCATION_TIMEOUT_MS. */
  readonly timeoutMs?: number;
}

/**
 * Request permission and read the position, always resolving.
 *
 * The caller gets the reason it failed so it can tell the user what happened
 * (denied permission, timeout, GPS unavailable) instead of a generic "no".
 */
export async function captureLocation(
  options: CaptureLocationOptions = {},
): Promise<LocationOutcome> {
  const timeoutMs = options.timeoutMs ?? LOCATION_TIMEOUT_MS;

  try {
    const { status: existingStatus } = await Location.getForegroundPermissionsAsync();

    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Location.requestForegroundPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      console.warn('[LocationService] Permission denied');
      return {
        status: 'FAILED',
        reason: 'PERMISSION_DENIED',
        detail: 'El permiso de ubicación fue denegado.',
      };
    }

    const coords = await withTimeout(
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }).then(
        (location) => ({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
        }),
      ),
      timeoutMs,
    );

    // Caching is best-effort and must never break the result.
    try {
      lastLocation = { coords, timestamp: Date.now() };
    } catch {
      // ignore
    }

    return { status: 'GRANTED', coords };
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    if (isTimeoutError(error)) {
      console.warn(`[LocationService] Timed out after ${timeoutMs}ms`);
      return { status: 'FAILED', reason: 'TIMEOUT', detail };
    }
    console.warn('[LocationService] Failed to get location:', error);
    return { status: 'FAILED', reason: 'UNAVAILABLE', detail };
  }
}

/**
 * Request location permission and get current position.
 * Returns null if permission denied, the fix timed out, or location is
 * unavailable. Use `captureLocation` when the reason matters to the user.
 */
export async function requestAndGetLocation(): Promise<LocationCoords | null> {
  const outcome = await captureLocation();
  return outcome.status === 'GRANTED' ? outcome.coords : null;
}

class LocationTimeoutError extends Error {
  constructor(timeoutMs: number) {
    super(`GPS no respondió en ${timeoutMs} ms.`);
    this.name = 'LocationTimeoutError';
  }
}

function isTimeoutError(error: unknown): boolean {
  return error instanceof LocationTimeoutError;
}

/**
 * Races a promise against a timer. The timer is always cleared, and a late
 * resolution of the inner promise is swallowed rather than rejecting unhandled.
 */
function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new LocationTimeoutError(timeoutMs)), timeoutMs);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      },
    );
  });
}

/**
 * Get cached location if still fresh, otherwise return null. This method never
 * requests permission; permission requests must follow an explicit user action.
 */
export async function getSmartLocation(): Promise<LocationCoords | null> {
  // Check in-memory cache first
  if (lastLocation && Date.now() - lastLocation.timestamp < LOCATION_CACHE_MAX_AGE_MS) {
    return lastLocation.coords;
  }

  return null;
}

/**
 * Check if location permission is granted.
 */
export async function hasLocationPermission(): Promise<boolean> {
  try {
    const { status } = await Location.getForegroundPermissionsAsync();
    return status === 'granted';
  } catch {
    return false;
  }
}

/**
 * Calculate distance between two points in km (Haversine).
 *
 * The implementation lives in `src/lib/geo.ts` so it can be tested without the
 * native location module; re-exported here to keep the existing import path.
 */
export { haversineDistanceKm as calculateDistance } from '../../lib/geo';

// ─── Module-level cache ───

let lastLocation: CachedLocation | null = null;
