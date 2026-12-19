/**
 * Shared types for the location cascade dataset (country -> state -> city).
 *
 * Every entry carries the official code of the source that produced it, so the
 * picker never has to match on a name that could be ambiguous or outdated.
 */

/** Third level of the cascade: a municipality (Mexico) or a principal city. */
export interface LocationCity {
  /** Official code. INEGI `cve_mun` for Mexico; a dataset-local slug elsewhere. */
  readonly code: string;
  readonly name: string;
}

/** Second level of the cascade: entity, state, province, region, department. */
export interface LocationRegion {
  /** Official subdivision code (INEGI `cve_ent`, ISO 3166-2, ...). */
  readonly code: string;
  readonly name: string;
  readonly cities: readonly LocationCity[];
}

/** First level of the cascade. `code` is ISO 3166-1 alpha-2. */
export interface LocationCountry {
  readonly code: string;
  readonly name: string;
  readonly regions: readonly LocationRegion[];
}

/**
 * How complete a country's dataset is. The picker states this out loud instead of
 * implying that a curated list is an exhaustive official catalog.
 */
export type LocationCoverage =
  /** Every subdivision of the official catalog is present (currently: Mexico). */
  | 'COMPLETE_OFFICIAL'
  /** Subdivisions are complete; cities are the principal ones only. */
  | 'PRINCIPAL_CITIES';

/** Provenance for a dataset. Required on every country — no unsourced data. */
export interface LocationSource {
  readonly name: string;
  readonly url: string;
  /** ISO date (YYYY-MM-DD) the data was taken from the source. */
  readonly asOf: string;
  readonly notes: string;
}

export interface LocationDataset {
  readonly country: LocationCountry;
  readonly coverage: LocationCoverage;
  readonly source: LocationSource;
}

/**
 * Compact row for a municipality inside a generated data file:
 * `[municipalityKey, municipalityName, seatLocalityKey]`.
 */
export type MunicipalityRow = readonly [string, string, string];

/** Compact row for a region: `[regionCode, regionName, cities]`. */
export type RegionRow = readonly [string, string, readonly MunicipalityRow[]];