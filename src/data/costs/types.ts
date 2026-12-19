/**
 * Types for the local cost reference dataset.
 *
 * Every monetary value in this folder is a REFERENCE captured on a given date.
 * None of it is a live quote: fuel prices move per station per day, and transit and
 * taxi tariffs are set by each city's transport authority. The UI must show the
 * `provenance` of whatever number it displays, and the cost service refuses to
 * present a reference value as if it were current.
 */

import type { FuelType } from '../vehicles/catalog';

/** Where a number comes from. `REFERENCE` is never allowed to look live. */
export type CostDataOrigin = 'LIVE' | 'REFERENCE';

export interface CostProvenance {
  /** Organisation or dataset the value was taken from. */
  readonly source: string;
  readonly url: string;
  /** ISO date (YYYY-MM-DD) the value was recorded. */
  readonly asOf: string;
  /** Always false in this folder. A live value comes from a provider. */
  readonly isLive: false;
  readonly note: string;
}

export interface ReferenceFuelPrice {
  readonly fuelType: FuelType;
  /** MXN per litre. */
  readonly pricePerLiter: number;
  readonly provenance: CostProvenance;
}

export interface ReferenceTransitSystem {
  /** Name of the system, e.g. "Metrobús". */
  readonly name: string;
  /** MXN per ride. */
  readonly baseFare: number;
}

export interface ReferenceTransitFare {
  /** Region code of the city, matching the location dataset (e.g. '09' = CDMX). */
  readonly cityCode: string;
  readonly city: string;
  readonly systems: readonly ReferenceTransitSystem[];
  readonly provenance: CostProvenance;
}

export interface ReferenceTaxiTariff {
  readonly cityCode: string;
  readonly city: string;
  /** MXN applied when the meter starts. */
  readonly baseFare: number;
  /** MXN per kilometre. */
  readonly perKilometer: number;
  /** MXN floor for short trips. */
  readonly minimumFare: number;
  readonly provenance: CostProvenance;
}

/**
 * Speed assumptions of the travel-time model. These are model constants, not
 * market data, and are always surfaced to the user as assumptions.
 */
export interface SpeedAssumption {
  readonly mode: 'CAR' | 'PUBLIC' | 'TAXI' | 'BIKE' | 'WALK';
  readonly kmPerHour: number;
  readonly note: string;
}
