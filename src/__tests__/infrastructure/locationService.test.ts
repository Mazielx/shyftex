jest.mock('expo-location', () => ({
  getForegroundPermissionsAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
  getCurrentPositionAsync: jest.fn(),
  Accuracy: { Balanced: 3 },
}));

import * as Location from 'expo-location';
import {
  LOCATION_TIMEOUT_MS,
  captureLocation,
  getSmartLocation,
  requestAndGetLocation,
} from '../../infrastructure/services/locationService';

const granted = { status: 'granted', granted: true } as Location.LocationPermissionResponse;

function position(lat: number, lon: number): Location.LocationObject {
  return { coords: { latitude: lat, longitude: lon } } as Location.LocationObject;
}

describe('location service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.useRealTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('returns null without a cached location and never asks permission implicitly', async () => {
    await expect(getSmartLocation()).resolves.toBeNull();
    expect(Location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
  });

  it('returns null when the user denies the explicit permission request', async () => {
    jest.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue({
      status: 'undetermined',
    } as Location.LocationPermissionResponse);
    jest
      .mocked(Location.requestForegroundPermissionsAsync)
      .mockResolvedValue({
        status: 'denied',
        granted: false,
      } as Location.LocationPermissionResponse);
    await expect(requestAndGetLocation()).resolves.toBeNull();
  });

  it('returns the coordinates when the fix succeeds', async () => {
    jest.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue(granted);
    jest.mocked(Location.getCurrentPositionAsync).mockResolvedValue(position(20.6737, -103.344));

    const outcome = await captureLocation();
    expect(outcome).toEqual({
      status: 'GRANTED',
      coords: { latitude: 20.6737, longitude: -103.344 },
    });
    // Only the existing permission is read when it is already granted.
    expect(Location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();
  });

  it('reports the denied permission as its own reason', async () => {
    jest.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue({
      status: 'denied',
      granted: false,
    } as Location.LocationPermissionResponse);

    const outcome = await captureLocation();
    expect(outcome).toEqual({
      status: 'FAILED',
      reason: 'PERMISSION_DENIED',
      detail: 'El permiso de ubicación fue denegado.',
    });
  });

  it('gives up when the GPS never answers instead of hanging forever', async () => {
    jest.useFakeTimers();
    jest.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue(granted);
    // Balanced accuracy can leave the promise pending indefinitely on some devices.
    jest.mocked(Location.getCurrentPositionAsync).mockReturnValue(new Promise(() => undefined));

    const pending = captureLocation({ timeoutMs: 5000 });
    // Flushes the permission microtasks first, then fires the timeout.
    await jest.advanceTimersByTimeAsync(5000);

    const outcome = await pending;
    expect(outcome).toEqual({
      status: 'FAILED',
      reason: 'TIMEOUT',
      detail: 'GPS no respondió en 5000 ms.',
    });
  });

  it('has a bounded default timeout so the screen cannot hang', async () => {
    jest.useFakeTimers();
    jest.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue(granted);
    jest.mocked(Location.getCurrentPositionAsync).mockReturnValue(new Promise(() => undefined));

    const pending = captureLocation();
    await jest.advanceTimersByTimeAsync(LOCATION_TIMEOUT_MS);
    expect((await pending).status).toBe('FAILED');
  });

  it('survives a late resolution after a timeout without an unhandled rejection', async () => {
    jest.useFakeTimers();
    jest.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue(granted);
    let settle: ((value: Location.LocationObject) => void) | undefined;
    jest.mocked(Location.getCurrentPositionAsync).mockReturnValue(
      new Promise<Location.LocationObject>((resolve) => {
        settle = resolve;
      }),
    );

    const pending = captureLocation({ timeoutMs: 1000 });
    await jest.advanceTimersByTimeAsync(1000);
    expect((await pending).status).toBe('FAILED');

    // The native call finally answers; the caller must not see it any more.
    settle?.(position(19.4326, -99.1332));
    await jest.advanceTimersByTimeAsync(10);
  });

  it('reports a native failure as unavailable, not as a timeout', async () => {
    jest.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue(granted);
    jest
      .mocked(Location.getCurrentPositionAsync)
      .mockRejectedValue(new Error('location unavailable'));

    const outcome = await captureLocation();
    expect(outcome).toMatchObject({ status: 'FAILED', reason: 'UNAVAILABLE' });
    await expect(requestAndGetLocation()).resolves.toBeNull();
  });

  it('caches a successful fix for getSmartLocation', async () => {
    jest.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue(granted);
    jest.mocked(Location.getCurrentPositionAsync).mockResolvedValue(position(25.6866, -100.3161));

    await captureLocation();
    await expect(getSmartLocation()).resolves.toEqual({
      latitude: 25.6866,
      longitude: -100.3161,
    });
  });
});
