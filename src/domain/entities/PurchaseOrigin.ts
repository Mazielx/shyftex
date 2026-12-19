/** Location supplied for one shopping request; never part of the saved home profile. */
export interface PurchaseOrigin {
  kind: 'HOME' | 'TEMPORARY';
  latitude: number;
  longitude: number;
}

export const EMPTY_HOME_PROFILE = {
  homeCountry: null,
  homeCity: null,
  homeLatitude: null,
  homeLongitude: null,
  transportMode: 'UNSET' as const,
};

export function isUsableHomeLocation(profile: {
  homeLatitude: number | null;
  homeLongitude: number | null;
}): boolean {
  return profile.homeLatitude !== null && profile.homeLongitude !== null;
}

export function canCompleteHomeProfile(profile: {
  homeCountry: string;
  homeCity: string;
  transportMode: string;
}): boolean {
  return profile.homeCountry.trim().length > 0 && profile.homeCity.trim().length > 0 &&
    profile.transportMode !== 'UNSET';
}

export function temporaryPurchaseOrigin(latitude: number, longitude: number): PurchaseOrigin {
  return { kind: 'TEMPORARY', latitude, longitude };
}
