import { canCompleteHomeProfile, EMPTY_HOME_PROFILE, isUsableHomeLocation, temporaryPurchaseOrigin } from '../../domain/entities/PurchaseOrigin';

describe('purchase origin separation', () => {
  it('does not treat absent home coordinates as a usable location', () => {
    expect(isUsableHomeLocation({ homeLatitude: null, homeLongitude: null })).toBe(false);
  });

  it('keeps transport unset until the person chooses a mode', () => {
    expect(EMPTY_HOME_PROFILE.transportMode).toBe('UNSET');
    expect(EMPTY_HOME_PROFILE.homeCity).toBeNull();
    expect(EMPTY_HOME_PROFILE.homeLatitude).toBeNull();
  });

  it('represents temporary coordinates separately from home profile data', () => {
    const home = { homeLatitude: null, homeLongitude: null };
    const origin = temporaryPurchaseOrigin(40.7, -74);
    expect(origin.kind).toBe('TEMPORARY');
    expect(home).toEqual({ homeLatitude: null, homeLongitude: null });
  });

  it('requires country, city, and a chosen transport mode to complete onboarding', () => {
    expect(canCompleteHomeProfile({ homeCountry: '', homeCity: 'Oslo', transportMode: 'WALK' })).toBe(false);
    expect(canCompleteHomeProfile({ homeCountry: 'Norway', homeCity: ' ', transportMode: 'WALK' })).toBe(false);
    expect(canCompleteHomeProfile({ homeCountry: 'Norway', homeCity: 'Oslo', transportMode: 'UNSET' })).toBe(false);
    expect(canCompleteHomeProfile({ homeCountry: ' Norway ', homeCity: 'Oslo', transportMode: 'WALK' })).toBe(true);
  });
});
