/**
 * Vehicle service — search over the bundled catalog.
 *
 * The catalog is a local, versioned reference of models sold in Mexico (see
 * `src/data/vehicles/catalog.ts` for what "real" means for each field). The
 * service only reads it; persisting a choice goes through the existing vehicle
 * CRUD (`vehiclesApi`), which stores make, model, year, fuelType and
 * customEfficiencyKmPerLiter.
 */

import {
  BODY_TYPE_LABELS,
  FUEL_TYPE_LABELS,
  VEHICLE_CATALOG,
  VEHICLE_CATALOG_VERSION,
  type FuelType,
  type VehicleBodyType,
  type VehicleEntry,
} from '../data/vehicles/catalog';

export { BODY_TYPE_LABELS, FUEL_TYPE_LABELS, VEHICLE_CATALOG_VERSION };
export type { FuelType, VehicleBodyType, VehicleEntry };

/**
 * Upper bound on how many rows one search returns. The catalog holds a few
 * hundred entries, which a FlatList renders without trouble, so the bound exists
 * to keep the picker responsive if the catalog grows a lot.
 */
export const MAX_SEARCH_RESULTS = 300;

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Free-text search over make and model. Every whitespace-separated term must
 * match, so "nissan ver" and "hilux 2020" style queries narrow down as expected.
 */
export function searchVehicles(query: string, limit = MAX_SEARCH_RESULTS): VehicleEntry[] {
  const terms = normalize(query)
    .split(/\s+/)
    .filter((term) => term.length > 0);
  const pool =
    terms.length === 0
      ? VEHICLE_CATALOG
      : VEHICLE_CATALOG.filter((vehicle) => {
          const haystack = normalize(`${vehicle.make} ${vehicle.model}`);
          return terms.every((term) => haystack.includes(term));
        });
  return [...pool].sort(byRelevance(terms)).slice(0, limit);
}

/**
 * Rank exact model name first, then prefix matches on the model, then the rest.
 * Keeps "Corolla" above "Toyota Corolla Cross" style near-misses.
 */
function byRelevance(terms: string[]): (a: VehicleEntry, b: VehicleEntry) => number {
  return (a, b) => score(b, terms) - score(a, terms);
}

function score(vehicle: VehicleEntry, terms: string[]): number {
  const model = normalize(vehicle.model);
  const make = normalize(vehicle.make);
  let total = 0;
  for (const term of terms) {
    if (model === term) total += 100;
    else if (model.startsWith(term)) total += 40;
    else if (make === term) total += 25;
    else if (make.startsWith(term)) total += 10;
  }
  return total;
}

export function getVehicle(id: string): VehicleEntry | null {
  return VEHICLE_CATALOG.find((vehicle) => vehicle.id === id) ?? null;
}

export function getMakes(): string[] {
  return [...new Set(VEHICLE_CATALOG.map((vehicle) => vehicle.make))].sort((a, b) =>
    a.localeCompare(b, 'es'),
  );
}

/** All distinct models of one make, used to filter the year dropdown. */
export function getModelsForMake(make: string): VehicleEntry[] {
  const normalizedMake = normalize(make);
  return VEHICLE_CATALOG.filter((vehicle) => normalize(vehicle.make) === normalizedMake);
}

export function isValidYearFor(vehicle: VehicleEntry, year: number): boolean {
  return Number.isInteger(year) && year >= vehicle.yearFrom && year <= vehicle.yearTo;
}

/**
 * The efficiency the cost engine should use: the user's own figure when given,
 * otherwise the conservative end of the catalog range (the worst case is the one
 * that does not understate the cost of a trip).
 */
export function resolveEfficiencyKmPerLiter(
  vehicle: VehicleEntry,
  customEfficiencyKmPerLiter?: number | null,
): { value: number; basis: 'USER' | VehicleEntry['efficiencyBasis'] } {
  if (typeof customEfficiencyKmPerLiter === 'number' && customEfficiencyKmPerLiter > 0) {
    return { value: customEfficiencyKmPerLiter, basis: 'USER' };
  }
  return { value: vehicle.efficiencyKmPerLiter.min, basis: vehicle.efficiencyBasis };
}

/** Sentence that states exactly where a number comes from. */
export function describeEfficiency(
  vehicle: VehicleEntry,
  customEfficiencyKmPerLiter?: number | null,
): string {
  const resolved = resolveEfficiencyKmPerLiter(vehicle, customEfficiencyKmPerLiter);
  if (resolved.basis === 'USER') {
    return `${resolved.value} km/L (consumo indicado por ti)`;
  }
  return resolved.basis === 'MODEL_REFERENCE'
    ? `${resolved.value} km/L (figura publicada del modelo, no medida)`
    : `${resolved.value} km/L (referencia del segmento, no medida)`;
}

export function isKnownFuelType(value: string): value is FuelType {
  return (
    value === 'Magna' || value === 'Premium' || value === 'Diesel' || value === 'Diesel Premium'
  );
}

/** Maps a stored backend `fuelType` onto the catalog union. */
export function normalizeFuelType(value: string | null | undefined): FuelType {
  if (!value) return 'Magna';
  const candidate = value.trim();
  if (candidate.toLowerCase().includes('diesel')) {
    return candidate.toLowerCase().includes('premium') ? 'Diesel Premium' : 'Diesel';
  }
  if (candidate.toLowerCase().includes('premium')) return 'Premium';
  return 'Magna';
}

// ─── Backend fuel contract ───
//
// `POST/PUT /api/v1/vehicles` validates `fuelType` against
// ['GASOLINE', 'DIESEL', 'ELECTRIC', 'HYBRID', 'LPG'], so the Spanish grade names
// the catalog uses (Magna, Premium, Diésel) cannot be sent as-is: the API answers
// 400. These helpers translate in both directions.
//
// Consequence to keep in mind: the stored value cannot distinguish Magna from
// Premium, so any screen that prices fuel must ask which grade it is quoting
// instead of assuming it from the vehicle record.

export type BackendFuelType = 'GASOLINE' | 'DIESEL' | 'ELECTRIC' | 'HYBRID' | 'LPG';

export const BACKEND_FUEL_TYPES: readonly BackendFuelType[] = [
  'GASOLINE',
  'DIESEL',
  'ELECTRIC',
  'HYBRID',
  'LPG',
];

export function toBackendFuelType(fuel: FuelType): BackendFuelType {
  switch (fuel) {
    case 'Diesel':
    case 'Diesel Premium':
      return 'DIESEL';
    case 'Magna':
    case 'Premium':
    default:
      return 'GASOLINE';
  }
}

/** Best-effort reverse mapping, used only to label an existing record. */
export function fuelTypeFromBackend(value: string | null | undefined): FuelType {
  return normalizeFuelType(value);
}
