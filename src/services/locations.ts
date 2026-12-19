/**
 * Location service — country -> state -> city cascade backed by real data.
 *
 * Two sources are supported and only one is ever active:
 *
 *  1. Bundled dataset (default). `src/data/locations/` ships Mexico complete
 *     (32 entities + 2478 municipalities, official INEGI keys) and, for Colombia,
 *     Argentina, Chile, Peru, Spain and the United States, the full ISO 3166-2
 *     subdivision list plus principal cities. Each dataset declares its own
 *     provenance and coverage; `describeCoverage()` turns that into the sentence
 *     the picker shows the user.
 *
 *  2. Remote source. Set `EXPO_PUBLIC_LOCATIONS_API_URL` to serve the same three
 *     levels from an HTTP endpoint:
 *       GET {base}/countries                  -> { countries: [{ code, name }] }
 *       GET {base}/countries/{code}/states    -> { states:    [{ code, name }] }
 *       GET {base}/states/{stateCode}/cities?q={query}
 *                                           -> { cities:    [{ code, name }] }
 *     Codes are the official subdivision codes, so the same code identifies a node
 *     in either source.
 *
 * Fail-closed rule: when a remote source is configured and anything goes wrong
 * (network, non-2xx, malformed payload) this module throws
 * `LocationsUnavailableError`. It never silently falls back to the bundled data
 * and never invents an entry, so a number or a place name shown by the app is
 * always traceable to a real dataset.
 */

import {
  DEFAULT_COUNTRY_CODE,
  LOCATION_DATASETS,
  LOCATION_DATASET_VERSION,
} from '../data/locations';
import type {
  LocationCity,
  LocationCoverage,
  LocationDataset,
  LocationRegion,
} from '../data/locations/types';

export interface CountryOption {
  /** ISO 3166-1 alpha-2. */
  readonly code: string;
  readonly name: string;
  readonly coverage: LocationCoverage;
}

export interface StateOption {
  /** Official subdivision code (INEGI `cve_ent`, ISO 3166-2, ...). */
  readonly code: string;
  readonly name: string;
  readonly cityCount: number;
}

export interface CityOption {
  readonly code: string;
  readonly name: string;
}

export interface LocationSelection {
  readonly country: CountryOption;
  readonly state: StateOption;
  readonly city: CityOption;
}

/** Thrown when the configured source cannot be read. Never swallowed. */
export class LocationsUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'LocationsUnavailableError';
  }
}

export const LOCATION_SOURCE = {
  version: LOCATION_DATASET_VERSION,
  remote: process.env.EXPO_PUBLIC_LOCATIONS_API_URL || undefined,
} as const;

// ─── Text search ───

/** Lowercases and removes diacritics so "Cordoba" finds "Córdoba". */
export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

/**
 * Every whitespace-separated term must appear in the name, so "guad cd" narrows
 * down instead of matching nothing.
 */
function matchesQuery(name: string, normalizedQuery: string): boolean {
  const terms = normalizedQuery.split(/\s+/).filter((term) => term.length > 0);
  if (terms.length === 0) return true;
  const haystack = normalizeSearchText(name);
  return terms.every((term) => haystack.includes(term));
}

// ─── Bundled dataset index ───

const datasetByCountryCode = new Map<string, LocationDataset>(
  LOCATION_DATASETS.map((dataset) => [dataset.country.code, dataset]),
);

const stateIndex = new Map<string, { dataset: LocationDataset; region: LocationRegion }>();
const cityIndex = new Map<string, { region: LocationRegion; city: LocationCity }>();
for (const dataset of LOCATION_DATASETS) {
  for (const region of dataset.country.regions) {
    stateIndex.set(region.code, { dataset, region });
    for (const city of region.cities) {
      cityIndex.set(city.code, { region, city });
    }
  }
}

// ─── Remote source ───

async function fetchJson(path: string): Promise<unknown> {
  const base = LOCATION_SOURCE.remote;
  if (!base) throw new LocationsUnavailableError('No hay fuente de ubicaciones configurada.');
  const url = `${base.replace(/\/+$/, '')}${path}`;
  let response: Response;
  try {
    response = await fetch(url);
  } catch (error) {
    throw new LocationsUnavailableError(
      `No se pudo contactar el servicio de ubicaciones (${url}). ${
        error instanceof Error ? error.message : 'Error de red.'
      }`,
    );
  }
  if (!response.ok) {
    throw new LocationsUnavailableError(
      `El servicio de ubicaciones respondió ${response.status} (${url}).`,
    );
  }
  try {
    return (await response.json()) as unknown;
  } catch {
    throw new LocationsUnavailableError(
      `El servicio de ubicaciones devolvió una respuesta ilegible (${url}).`,
    );
  }
}

function parseList(payload: unknown, level: string): { code: string; name: string }[] {
  if (typeof payload !== 'object' || payload === null) {
    throw new LocationsUnavailableError(`Formato inesperado al leer ${level}.`);
  }
  const key = level === 'país' ? 'countries' : level === 'estado' ? 'states' : 'cities';
  const list = (payload as Record<string, unknown>)[key];
  if (!Array.isArray(list)) {
    throw new LocationsUnavailableError(
      `El servicio de ubicaciones no devolvió la lista de ${level}.`,
    );
  }
  return list.map((entry) => {
    if (
      typeof entry !== 'object' ||
      entry === null ||
      typeof (entry as { code?: unknown }).code !== 'string' ||
      typeof (entry as { name?: unknown }).name !== 'string'
    ) {
      throw new LocationsUnavailableError(
        `El servicio de ubicaciones devolvió una entrada de ${level} sin código o nombre.`,
      );
    }
    const { code, name } = entry as { code: string; name: string };
    if (code.trim().length === 0 || name.trim().length === 0) {
      throw new LocationsUnavailableError(
        `El servicio de ubicaciones devolvió una entrada de ${level} vacía.`,
      );
    }
    return { code, name };
  });
}

// ─── Public API ───

export function getDatasetVersion(): string {
  return LOCATION_DATASET_VERSION;
}

export function getDefaultCountryCode(): string {
  return DEFAULT_COUNTRY_CODE;
}

/** True when a remote source replaced the bundled dataset. */
export function isRemoteSource(): boolean {
  return typeof LOCATION_SOURCE.remote === 'string' && LOCATION_SOURCE.remote.length > 0;
}

/** Sentence shown in the picker so the user knows what the list contains. */
export function describeCoverage(dataset: LocationDataset): string {
  return dataset.coverage === 'COMPLETE_OFFICIAL'
    ? `Catálogo oficial completo: ${dataset.source.name}. Actualizado al ${dataset.source.asOf}.`
    : `Solo ciudades principales por división. ${dataset.source.name}, ${dataset.source.asOf}.`;
}

export async function getCountries(): Promise<CountryOption[]> {
  if (isRemoteSource()) {
    const list = parseList(await fetchJson('/countries'), 'país');
    return list.map((country) => ({
      code: country.code,
      name: country.name,
      coverage: 'PRINCIPAL_CITIES' as LocationCoverage,
    }));
  }
  return LOCATION_DATASETS.map((dataset) => ({
    code: dataset.country.code,
    name: dataset.country.name,
    coverage: dataset.coverage,
  }));
}

export async function getStates(countryCode: string): Promise<StateOption[]> {
  if (isRemoteSource()) {
    const list = parseList(
      await fetchJson(`/countries/${encodeURIComponent(countryCode)}/states`),
      'estado',
    );
    return list.map((state) => ({ code: state.code, name: state.name, cityCount: 0 }));
  }
  const dataset = datasetByCountryCode.get(countryCode);
  if (!dataset) return [];
  return dataset.country.regions.map((region) => ({
    code: region.code,
    name: region.name,
    cityCount: region.cities.length,
  }));
}

export async function getCities(
  stateCode: string,
  query = '',
  limit?: number,
): Promise<CityOption[]> {
  const normalizedQuery = normalizeSearchText(query);

  if (isRemoteSource()) {
    const search = encodeURIComponent(normalizedQuery);
    const list = parseList(
      await fetchJson(`/states/${encodeURIComponent(stateCode)}/cities?q=${search}`),
      'ciudad',
    );
    const filtered = list.filter((city) => matchesQuery(city.name, normalizedQuery));
    return limit ? filtered.slice(0, limit) : filtered;
  }

  const entry = stateIndex.get(stateCode);
  if (!entry) return [];
  const filtered = entry.region.cities.filter((city) => matchesQuery(city.name, normalizedQuery));
  return limit ? filtered.slice(0, limit) : filtered;
}

/**
 * Search across every city of a country. Used by the "search everywhere" box of
 * the city step, where the user may not remember which state they picked.
 */
export async function searchCitiesInCountry(
  countryCode: string,
  query: string,
  limit = 50,
): Promise<{ city: CityOption; state: StateOption }[]> {
  const normalizedQuery = normalizeSearchText(query);
  if (normalizedQuery.length === 0) return [];
  if (isRemoteSource()) {
    const states = await getStates(countryCode);
    const found: { city: CityOption; state: StateOption }[] = [];
    for (const state of states) {
      const cities = await getCities(state.code, normalizedQuery);
      for (const city of cities) {
        found.push({ city, state });
        if (found.length >= limit) return found;
      }
    }
    return found;
  }
  const dataset = datasetByCountryCode.get(countryCode);
  if (!dataset) return [];
  const found: { city: CityOption; state: StateOption }[] = [];
  for (const region of dataset.country.regions) {
    for (const city of region.cities) {
      if (matchesQuery(city.name, normalizedQuery)) {
        found.push({
          city: { code: city.code, name: city.name },
          state: { code: region.code, name: region.name, cityCount: region.cities.length },
        });
        if (found.length >= limit) return found;
      }
    }
  }
  return found;
}

export function getCountryName(countryCode: string): string {
  return datasetByCountryCode.get(countryCode)?.country.name ?? countryCode;
}

export function formatSelectionPath(selection: LocationSelection): string {
  return `${selection.country.name} › ${selection.state.name} › ${selection.city.name}`;
}

// ─── Persisted selection ─────────────────────────────────────────────────────
//
// The backend stores `homeCountry` / `homeCity` as free strings. Rather than
// storing display names that would rot, the app stores official codes:
//
//   homeCountry = "MX"                     (ISO 3166-1 alpha-2)
//   homeCity    = "14|039"                 (<stateCode>|<cityCode>)
//
// Display names are resolved from the dataset on read, so a dataset update
// changes the label without touching stored rows. A value that no longer
// resolves is reported as unresolved instead of being guessed at.

const REF_SEPARATOR = '|';

export function encodeCountryRef(countryCode: string): string {
  return countryCode;
}

export function encodeCityRef(stateCode: string, cityCode: string): string {
  return `${stateCode}${REF_SEPARATOR}${cityCode}`;
}

export type ResolvedLocation =
  | { readonly resolved: true; readonly selection: LocationSelection }
  | {
      readonly resolved: false;
      readonly reason: 'unparsed' | 'unknownCountry' | 'unknownState' | 'unknownCity';
      readonly rawCountry: string | null;
      readonly rawCity: string | null;
    };

/** Resolves what was stored in the profile back into a full selection. */
export async function resolveStoredLocation(
  rawCountry: string | null,
  rawCity: string | null,
): Promise<ResolvedLocation> {
  if (!rawCountry || !rawCity) {
    return { resolved: false, reason: 'unparsed', rawCountry, rawCity };
  }
  const [stateCode, cityCode] = rawCity.split(REF_SEPARATOR);
  if (!stateCode || !cityCode) {
    return { resolved: false, reason: 'unparsed', rawCountry, rawCity };
  }
  const dataset = datasetByCountryCode.get(rawCountry);
  if (!dataset) return { resolved: false, reason: 'unknownCountry', rawCountry, rawCity };
  const region = dataset.country.regions.find((candidate) => candidate.code === stateCode);
  if (!region) return { resolved: false, reason: 'unknownState', rawCountry, rawCity };
  const city = region.cities.find((candidate) => candidate.code === cityCode);
  if (!city) return { resolved: false, reason: 'unknownCity', rawCountry, rawCity };
  return {
    resolved: true,
    selection: {
      country: {
        code: dataset.country.code,
        name: dataset.country.name,
        coverage: dataset.coverage,
      },
      state: { code: region.code, name: region.name, cityCount: region.cities.length },
      city: { code: city.code, name: city.name },
    },
  };
}

/** Plain-text label for anywhere the profile shows the saved location. */
export function describeStoredLocation(stored: ResolvedLocation): string | null {
  return stored.resolved ? formatSelectionPath(stored.selection) : null;
}
