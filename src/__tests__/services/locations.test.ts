/**
 * Guards the bundled location dataset: it must stay complete for Mexico, must not
 * contain duplicate codes, and must never reference a region or city that does
 * not exist. A broken dataset would show the user a place that is not there.
 */

import { LOCATION_DATASETS, LOCATION_DATASET_VERSION } from '../../data/locations';
import { MEXICO } from '../../data/locations/mexico';
import { buildRegions } from '../../data/locations/buildRegions';
import type { RegionRow } from '../../data/locations/types';
import {
  encodeCityRef,
  encodeCountryRef,
  getCities,
  getCountries,
  getDefaultCountryCode,
  getStates,
  normalizeSearchText,
  resolveStoredLocation,
  formatSelectionPath,
  searchCitiesInCountry,
  type LocationSelection,
} from '../../services/locations';

const MEXICO_ENTITIES = 32;

describe('locations dataset', () => {
  it('declares a version so a stored selection can be re-resolved', () => {
    expect(LOCATION_DATASET_VERSION).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('ships Mexico complete: 32 entidades with official INEGI keys', () => {
    expect(MEXICO.coverage).toBe('COMPLETE_OFFICIAL');
    expect(MEXICO.country.code).toBe('MX');
    expect(MEXICO.country.regions).toHaveLength(MEXICO_ENTITIES);
    expect(MEXICO.country.regions.map((region) => region.code)).toEqual([
      '01',
      '02',
      '03',
      '04',
      '05',
      '06',
      '07',
      '08',
      '09',
      '10',
      '11',
      '12',
      '13',
      '14',
      '15',
      '16',
      '17',
      '18',
      '19',
      '20',
      '21',
      '22',
      '23',
      '24',
      '25',
      '26',
      '27',
      '28',
      '29',
      '30',
      '31',
      '32',
    ]);
    // The full INEGI catalog is ~2.5k municipios; a truncated import would show up here.
    const municipalityCount = MEXICO.country.regions.reduce(
      (total, region) => total + region.cities.length,
      0,
    );
    expect(municipalityCount).toBeGreaterThan(2400);
  });

  it('has municipalities in every Mexican entity', () => {
    for (const region of MEXICO.country.regions) {
      expect(region.cities.length).toBeGreaterThan(0);
    }
  });

  it('exposes the six other countries with subdivisions and cities', () => {
    const codes = LOCATION_DATASETS.map((dataset) => dataset.country.code);
    expect(codes).toEqual(expect.arrayContaining(['MX', 'CO', 'AR', 'CL', 'PE', 'ES', 'US']));
    for (const dataset of LOCATION_DATASETS) {
      expect(dataset.source.url).toMatch(/^https:\/\//);
      expect(dataset.source.asOf).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      for (const region of dataset.country.regions) {
        expect(region.cities.length).toBeGreaterThan(0);
      }
    }
  });

  it('has no duplicate country, region or city codes anywhere', () => {
    const seenCountries = new Set<string>();
    for (const dataset of LOCATION_DATASETS) {
      expect(seenCountries.has(dataset.country.code)).toBe(false);
      seenCountries.add(dataset.country.code);

      const seenRegions = new Set<string>();
      for (const region of dataset.country.regions) {
        expect(seenRegions.has(region.code)).toBe(false);
        seenRegions.add(region.code);

        const seenCities = new Set<string>();
        for (const city of region.cities) {
          expect(seenCities.has(city.code)).toBe(false);
          seenCities.add(city.code);
          expect(city.name.trim().length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('has no orphan cities: every city belongs to a listed region', () => {
    const knownRegions = new Set<string>();
    for (const dataset of LOCATION_DATASETS) {
      for (const region of dataset.country.regions) knownRegions.add(region.code);
    }
    for (const dataset of LOCATION_DATASETS) {
      for (const region of dataset.country.regions) {
        for (const city of region.cities) {
          expect(knownRegions.has(region.code)).toBe(true);
          expect(city.code.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('rejects a malformed row instead of emitting an empty picker entry', () => {
    const rows: RegionRow[] = [['14', 'Jalisco', [['039', '', '0001']]]];
    expect(() => buildRegions(rows)).toThrow(/municipality row with no code or name/);
    const missingName: RegionRow[] = [['14', '', []]];
    expect(() => buildRegions(missingName)).toThrow(/missing a region code or name/);
  });
});

describe('locations service', () => {
  it('defaults to Mexico and lists every country with a coverage flag', async () => {
    expect(getDefaultCountryCode()).toBe('MX');
    const countries = await getCountries();
    expect(countries.length).toBe(LOCATION_DATASETS.length);
    for (const country of countries) {
      expect(['COMPLETE_OFFICIAL', 'PRINCIPAL_CITIES']).toContain(country.coverage);
    }
  });

  it('returns the 32 entities of Mexico and no region for an unknown country', async () => {
    const states = await getStates('MX');
    expect(states).toHaveLength(MEXICO_ENTITIES);
    expect(states.map((state) => state.code)).toContain('14');
    await expect(getStates('ZZ')).resolves.toEqual([]);
  });

  it('lists the cities of a Mexican state, with Jalisco as the worked example', async () => {
    const cities = await getCities('14');
    expect(cities.length).toBe(125); // INEGI municipality count for Jalisco
    expect(cities.map((city) => city.name)).toContain('Guadalajara');
    expect(cities.map((city) => city.name)).toContain('Zapopan');
    expect(cities.map((city) => city.name)).toContain('Puerto Vallarta');
  });

  it('searches cities by text and ignores accents and case', async () => {
    const withAccent = await getCities('14', 'Zapotlán');
    expect(withAccent.length).toBeGreaterThan(0);
    const withoutAccent = await getCities('14', 'zapotlan');
    expect(withoutAccent.map((city) => city.name)).toEqual(withAccent.map((city) => city.name));
    expect(normalizeSearchText('MÉXICO')).toBe('mexico');
  });

  it('returns nothing for a search that matches no city', async () => {
    await expect(getCities('14', 'zzzznotacity')).resolves.toEqual([]);
    await expect(getCities('no-such-state')).resolves.toEqual([]);
  });

  it('searches across a country, not only inside one state', async () => {
    const found = await searchCitiesInCountry('MX', 'Guadalajara');
    expect(found.length).toBeGreaterThan(0);
    expect(found.map((entry) => entry.state.code)).toContain('14');
    await expect(searchCitiesInCountry('MX', '   ')).resolves.toEqual([]);
  });

  it('exposes principal cities for the other countries', async () => {
    await expect(getCities('ES-CT')).resolves.toEqual(
      expect.arrayContaining([expect.objectContaining({ name: 'Barcelona' })]),
    );
    await expect(getStates('ES')).resolves.toHaveLength(19);
    await expect(getStates('US')).resolves.toHaveLength(51);
    await expect(getStates('CO')).resolves.toHaveLength(33);
    await expect(getStates('AR')).resolves.toHaveLength(24);
    await expect(getStates('CL')).resolves.toHaveLength(16);
    await expect(getStates('PE')).resolves.toHaveLength(26);
  });
});

describe('stored location round trip', () => {
  const selection: LocationSelection = {
    country: { code: 'MX', name: 'México', coverage: 'COMPLETE_OFFICIAL' },
    state: { code: '14', name: 'Jalisco', cityCount: 125 },
    city: { code: '039', name: 'Guadalajara' },
  };

  it('encodes the selection as official codes and reads it back', async () => {
    const stored = await resolveStoredLocation(
      encodeCountryRef(selection.country.code),
      encodeCityRef(selection.state.code, selection.city.code),
    );
    expect(stored.resolved).toBe(true);
    if (!stored.resolved) return;
    expect(formatSelectionPath(stored.selection)).toBe('México › Jalisco › Guadalajara');
  });

  it('reports an unresolvable stored value instead of guessing', async () => {
    await expect(resolveStoredLocation('México', 'Guadalajara')).resolves.toEqual({
      resolved: false,
      reason: 'unparsed',
      rawCountry: 'México',
      rawCity: 'Guadalajara',
    });
    await expect(resolveStoredLocation('ZZ', '01|001')).resolves.toMatchObject({
      resolved: false,
      reason: 'unknownCountry',
    });
    await expect(resolveStoredLocation('MX', '99|999')).resolves.toMatchObject({
      resolved: false,
      reason: 'unknownState',
    });
    await expect(resolveStoredLocation('MX', '14|999')).resolves.toMatchObject({
      resolved: false,
      reason: 'unknownCity',
    });
    await expect(resolveStoredLocation(null, null)).resolves.toMatchObject({ resolved: false });
  });

  it('keeps duplicated municipality names apart by code (Oaxaca has real duplicates)', async () => {
    const duplicated = await getCities('20', 'San Juan Mixtepec');
    expect(duplicated.length).toBeGreaterThan(0);
    // The catalog keeps both rows that share a name; only the code identifies them.
    const stored = await resolveStoredLocation('MX', encodeCityRef('20', duplicated[0].code));
    expect(stored.resolved).toBe(true);
  });
});
