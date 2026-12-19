/**
 * Guards the vehicle catalog and the search over it: real models, unique ids,
 * sane efficiency bands, and a fuel translation that matches what the API accepts.
 */

import { VEHICLE_CATALOG, SEGMENT_EFFICIENCY_KM_PER_LITER } from '../../data/vehicles/catalog';
import {
  BODY_TYPE_LABELS,
  BACKEND_FUEL_TYPES,
  MAX_SEARCH_RESULTS,
  describeEfficiency,
  getMakes,
  getModelsForMake,
  getVehicle,
  isValidYearFor,
  normalizeFuelType,
  resolveEfficiencyKmPerLiter,
  searchVehicles,
  toBackendFuelType,
} from '../../services/vehicles';

const CURRENT_YEAR = new Date().getFullYear();

describe('vehicle catalog', () => {
  it('covers at least 40 makes sold in Mexico', () => {
    expect(getMakes().length).toBeGreaterThanOrEqual(40);
    expect(getMakes()).toEqual(
      expect.arrayContaining([
        'Nissan',
        'Chevrolet',
        'Toyota',
        'Volkswagen',
        'Ford',
        'Honda',
        'Hyundai',
        'Kia',
        'Mazda',
        'Mitsubishi',
        'Suzuki',
        'Jeep',
        'RAM',
      ]),
    );
  });

  it('has a unique id per entry and no blank fields', () => {
    const ids = new Set<string>();
    for (const vehicle of VEHICLE_CATALOG) {
      expect(ids.has(vehicle.id)).toBe(false);
      ids.add(vehicle.id);
      expect(vehicle.make.trim().length).toBeGreaterThan(0);
      expect(vehicle.model.trim().length).toBeGreaterThan(0);
      expect(vehicle.id).not.toContain(' ');
    }
  });

  it('only uses body types and fuels that have a Spanish label', () => {
    for (const vehicle of VEHICLE_CATALOG) {
      expect(BODY_TYPE_LABELS[vehicle.bodyType]).toBeDefined();
      expect(['Magna', 'Premium', 'Diesel', 'Diesel Premium']).toContain(vehicle.fuelType);
    }
  });

  it('states where every efficiency number comes from', () => {
    for (const vehicle of VEHICLE_CATALOG) {
      expect(['SEGMENT_REFERENCE', 'MODEL_REFERENCE']).toContain(vehicle.efficiencyBasis);
      expect(vehicle.efficiencyKmPerLiter.min).toBeGreaterThan(0);
      expect(vehicle.efficiencyKmPerLiter.max).toBeGreaterThanOrEqual(
        vehicle.efficiencyKmPerLiter.min,
      );
    }
  });

  it('keeps efficiency bands inside plausible ranges and never claims a fantasy figure', () => {
    for (const vehicle of VEHICLE_CATALOG) {
      expect(vehicle.efficiencyKmPerLiter.min).toBeGreaterThan(2);
      expect(vehicle.efficiencyKmPerLiter.max).toBeLessThanOrEqual(30);
    }
    const segment = SEGMENT_EFFICIENCY_KM_PER_LITER;
    expect(segment.auto.min).toBeLessThan(segment.auto.max);
    expect(segment.pickup.min).toBeLessThan(segment.camioneta.min);
  });

  it('keeps the year window consistent and not in the future', () => {
    for (const vehicle of VEHICLE_CATALOG) {
      expect(vehicle.yearFrom).toBeLessThanOrEqual(vehicle.yearTo);
      expect(vehicle.yearFrom).toBeGreaterThanOrEqual(1980);
      expect(vehicle.yearTo).toBeLessThanOrEqual(CURRENT_YEAR);
    }
  });

  it('excludes electric-only models, which km/L cannot describe honestly', () => {
    const forbidden = ['leaf', 'dolphin', 'atto', 'bbolt', 'ioniq'];
    for (const vehicle of VEHICLE_CATALOG) {
      for (const term of forbidden) {
        expect(`${vehicle.make} ${vehicle.model}`.toLowerCase()).not.toContain(term);
      }
    }
  });
});

describe('vehicle search', () => {
  it('finds a vehicle by make', () => {
    const results = searchVehicles('nissan');
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((vehicle) => vehicle.make === 'Nissan')).toBe(true);
  });

  it('finds a vehicle by make and model together', () => {
    const results = searchVehicles('nissan versa');
    expect(results.map((vehicle) => vehicle.model)).toContain('Versa');
  });

  it('ranks the exact model above a longer name that contains it', () => {
    const results = searchVehicles('corolla');
    expect(results[0].model).toBe('Corolla');
  });

  it('ignores case and accents', () => {
    const lower = searchVehicles('versa').map((vehicle) => vehicle.id);
    const upper = searchVehicles('VERSA').map((vehicle) => vehicle.id);
    expect(lower).toEqual(upper);
    expect(lower).toContain('nissan-versa');
    const accented = searchVehicles('Mazda 3').map((vehicle) => vehicle.id);
    expect(accented).toEqual(searchVehicles('mazda 3').map((vehicle) => vehicle.id));
  });

  it('returns the whole catalog for an empty query, bounded by the picker limit', () => {
    expect(searchVehicles('').length).toBe(Math.min(VEHICLE_CATALOG.length, MAX_SEARCH_RESULTS));
    expect(searchVehicles('   ').length).toBe(searchVehicles('').length);
    expect(searchVehicles('zzznotavehicle')).toEqual([]);
  });

  it('honours the result limit', () => {
    expect(searchVehicles('', 5)).toHaveLength(5);
  });

  it('resolves a single entry by id and returns null for an unknown one', () => {
    const first = VEHICLE_CATALOG[0];
    expect(getVehicle(first.id)).toEqual(first);
    expect(getVehicle('no-such-vehicle')).toBeNull();
  });

  it('lists the models of one make and validates years against them', () => {
    const versa = getModelsForMake('Nissan').find((vehicle) => vehicle.model === 'Versa');
    expect(versa).toBeDefined();
    if (!versa) return;
    expect(isValidYearFor(versa, 2020)).toBe(true);
    expect(isValidYearFor(versa, 1990)).toBe(false);
    expect(isValidYearFor(versa, CURRENT_YEAR + 5)).toBe(false);
  });
});

describe('efficiency resolution', () => {
  const corolla = getModelsForMake('Toyota').find((vehicle) => vehicle.model === 'Corolla');
  const hilux = getModelsForMake('Toyota').find((vehicle) => vehicle.model === 'Hilux');

  it('prefers the value the user entered over the catalog band', () => {
    expect(corolla).toBeDefined();
    if (!corolla) return;
    const resolved = resolveEfficiencyKmPerLiter(corolla, 18.5);
    expect(resolved).toEqual({ value: 18.5, basis: 'USER' });
    expect(describeEfficiency(corolla, 18.5)).toContain('indicado por ti');
  });

  it('falls back to the conservative end of the band and labels it a reference', () => {
    if (!corolla || !hilux) return;
    const compact = resolveEfficiencyKmPerLiter(corolla, null);
    const pickup = resolveEfficiencyKmPerLiter(hilux, null);
    expect(compact.value).toBe(corolla.efficiencyKmPerLiter.min);
    expect(pickup.value).toBe(hilux.efficiencyKmPerLiter.min);
    expect(compact.value).toBeGreaterThan(pickup.value);
    expect(describeEfficiency(corolla)).toContain('no medida');
  });

  it('ignores a zero or negative custom efficiency instead of dividing by it', () => {
    if (!corolla) return;
    expect(resolveEfficiencyKmPerLiter(corolla, 0).basis).not.toBe('USER');
    expect(resolveEfficiencyKmPerLiter(corolla, -3).basis).not.toBe('USER');
  });
});

describe('fuel type translation', () => {
  it('maps Spanish grades to the values the API accepts', () => {
    expect(toBackendFuelType('Magna')).toBe('GASOLINE');
    expect(toBackendFuelType('Premium')).toBe('GASOLINE');
    expect(toBackendFuelType('Diesel')).toBe('DIESEL');
    expect(toBackendFuelType('Diesel Premium')).toBe('DIESEL');
    for (const fuel of [toBackendFuelType('Magna'), toBackendFuelType('Diesel')]) {
      expect(BACKEND_FUEL_TYPES).toContain(fuel);
    }
  });

  it('reads a stored backend fuel back into a catalog grade', () => {
    expect(normalizeFuelType('GASOLINE')).toBe('Magna');
    expect(normalizeFuelType('DIESEL')).toBe('Diesel');
    expect(normalizeFuelType('Diesel Premium')).toBe('Diesel Premium');
    expect(normalizeFuelType(null)).toBe('Magna');
    expect(normalizeFuelType('MAGNA')).toBe('Magna');
  });
});
