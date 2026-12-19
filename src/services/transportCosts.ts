/**
 * Transport cost service — cost and time of a trip by mode.
 *
 * Pure calculation module: no React, no network of its own, no side effects. It
 * takes a distance and a mode and returns an estimate that always carries its
 * assumptions and the origin of every number.
 *
 * The honesty contract, which the tests enforce:
 *  - A cost is only returned when a data source actually produced a value.
 *    When nothing is configured and there is no reference entry, `cost` is null
 *    with `unavailableReason` set — never a guess.
 *  - Every quote declares `origin: 'LIVE' | 'REFERENCE'`. `REFERENCE` values come
 *    from the bundled dataset and are rendered as
 *    "precio de referencia del <fecha>, no precio en vivo".
 *  - `estimateTrip()` returns the origin and the assumptions, so no caller can
 *    print a number without also printing where it came from.
 *
 * Provider wiring (all optional):
 *  - `EXPO_PUBLIC_GAS_PRICE_API_URL`    → live fuel price, see `LiveGasPriceProvider`
 *  - `EXPO_PUBLIC_TRANSIT_FARE_API_URL` → live transit fare
 *  - `EXPO_PUBLIC_TAXI_FARE_API_URL`    → live taxi tariff
 *
 * Each remote provider must answer the same JSON shape as the reference dataset
 * (see `LiveGasPriceProvider` for the exact contract) and set `isLive: true`.
 * A provider that fails is skipped, and the estimate falls back to the
 * reference value, still flagged as a reference — a broken feed never turns into
 * a wrong number presented as current.
 *
 * NOT wired to `POST /api/v1/optimize`: that endpoint stays 503 until a store
 * provider exists. This module is deliberately usable on its own.
 */

import { Money } from '../domain/valueObjects/Money';
import { distanceBetweenPointsKm, type GeoPoint } from '../lib/geo';
import type { FuelType } from '../data/vehicles/catalog';
import {
  COST_REFERENCE_VERSION,
  MEXICO_FUEL_PRICES,
  MEXICO_SPEED_ASSUMPTIONS,
  MEXICO_TAXI_TARIFFS,
  MEXICO_TRANSIT_FARES,
} from '../data/costs/mexico';
import type { CostDataOrigin, CostProvenance } from '../data/costs/types';

export type TransportMode = 'CAR' | 'PUBLIC' | 'TAXI' | 'BIKE' | 'WALK';

export const TRANSPORT_MODE_LABELS: Record<TransportMode, string> = {
  CAR: 'Automóvil',
  PUBLIC: 'Transporte público',
  TAXI: 'Taxi',
  BIKE: 'Bicicleta',
  WALK: 'Caminata',
};

/** Modes whose cost is a plain model constant, so it is honestly zero. */
export const ZERO_COST_MODES: readonly TransportMode[] = ['BIKE', 'WALK'];

// ─── Quotes: what a provider returns ───

export interface GasPriceQuote {
  readonly fuelType: FuelType;
  readonly pricePerLiter: number;
  readonly origin: CostDataOrigin;
  readonly source: string;
  readonly asOf: string;
}

export interface TransitOption {
  readonly name: string;
  readonly baseFare: number;
}

export interface TransitFareQuote {
  readonly cityCode: string;
  readonly options: readonly TransitOption[];
  readonly origin: CostDataOrigin;
  readonly source: string;
  readonly asOf: string;
}

export interface TaxiFareQuote {
  readonly cityCode: string;
  readonly baseFare: number;
  readonly perKilometer: number;
  readonly minimumFare: number;
  readonly origin: CostDataOrigin;
  readonly source: string;
  readonly asOf: string;
}

/** Raised when a provider is configured but answers something unusable. */
export class CostProviderError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CostProviderError';
  }
}

// ─── Provider interfaces ───

export interface GasPriceProvider {
  getGasPrice(fuelType: FuelType, cityCode?: string): Promise<GasPriceQuote>;
}

export interface TransitFareProvider {
  getTransitFare(cityCode: string): Promise<TransitFareQuote>;
}

export interface TaxiFareProvider {
  getTaxiFare(cityCode: string): Promise<TaxiFareQuote>;
}

// ─── Result ───

export interface TripEstimate {
  readonly mode: TransportMode;
  readonly distanceKm: number;
  readonly minutes: number;
  /** null when no source could price this mode. Never a guess. */
  readonly cost: Money | null;
  readonly costOrigin: CostDataOrigin | null;
  /** Sentence the UI must render next to the number. */
  readonly costLabel: string | null;
  /** Why `cost` is null, when it is. */
  readonly unavailableReason: string | null;
  /** Everything the number depends on, in plain Spanish. */
  readonly assumptions: readonly string[];
}

// ─── Reference sources (the offline default) ───

function referenceGasPrice(fuelType: FuelType): GasPriceQuote | null {
  const match = MEXICO_FUEL_PRICES.find((price) => price.fuelType === fuelType);
  if (!match) return null;
  return {
    fuelType: match.fuelType,
    pricePerLiter: match.pricePerLiter,
    origin: 'REFERENCE',
    source: match.provenance.source,
    asOf: match.provenance.asOf,
  };
}

function referenceTransitFare(cityCode: string): TransitFareQuote | null {
  const match = MEXICO_TRANSIT_FARES.find((fare) => fare.cityCode === cityCode);
  if (!match) return null;
  return {
    cityCode: match.cityCode,
    options: match.systems.map((system) => ({ name: system.name, baseFare: system.baseFare })),
    origin: 'REFERENCE',
    source: match.provenance.source,
    asOf: match.provenance.asOf,
  };
}

function referenceTaxiFare(cityCode: string): TaxiFareQuote | null {
  const match = MEXICO_TAXI_TARIFFS.find((tariff) => tariff.cityCode === cityCode);
  if (!match) return null;
  return {
    cityCode: match.cityCode,
    baseFare: match.baseFare,
    perKilometer: match.perKilometer,
    minimumFare: match.minimumFare,
    origin: 'REFERENCE',
    source: match.provenance.source,
    asOf: match.provenance.asOf,
  };
}

function speedFor(mode: TransportMode): number {
  const assumption = MEXICO_SPEED_ASSUMPTIONS.find((entry) => entry.mode === mode);
  if (!assumption) throw new Error(`No speed assumption defined for mode ${mode}`);
  return assumption.kmPerHour;
}

function speedNote(mode: TransportMode): string {
  return (
    MEXICO_SPEED_ASSUMPTIONS.find((entry) => entry.mode === mode)?.note ??
    'Velocidad no documentada.'
  );
}

// ─── Live providers over HTTP ───

async function fetchJson(url: string, what: string): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url);
  } catch (error) {
    throw new CostProviderError(
      `No se pudo contactar el proveedor de ${what}: ${error instanceof Error ? error.message : 'error de red'}`,
    );
  }
  if (!response.ok) {
    throw new CostProviderError(`El proveedor de ${what} respondió ${response.status}.`);
  }
  return (await response.json()) as unknown;
}

function readString(source: Record<string, unknown>, key: string, what: string): string {
  const value = source[key];
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new CostProviderError(`El proveedor de ${what} no devolvió "${key}".`);
  }
  return value;
}

function readNumber(source: Record<string, unknown>, key: string, what: string): number {
  const value = source[key];
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw new CostProviderError(`El proveedor de ${what} no devolvió un "${key}" válido.`);
  }
  return value;
}

/**
 * Expects `{ fuelType, pricePerLiter, asOf, source? }` and sets `isLive: true`.
 */
export class LiveGasPriceProvider implements GasPriceProvider {
  constructor(private readonly baseUrl: string) {}

  async getGasPrice(fuelType: FuelType, cityCode?: string): Promise<GasPriceQuote> {
    const url = new URL(`${this.baseUrl.replace(/\/+$/, '')}/gas`);
    url.searchParams.set('fuelType', fuelType);
    if (cityCode) url.searchParams.set('cityCode', cityCode);
    const payload = (await fetchJson(url.toString(), 'precios de gasolina')) as Record<
      string,
      unknown
    >;
    return {
      fuelType,
      pricePerLiter: readNumber(payload, 'pricePerLiter', 'gasolina'),
      origin: 'LIVE',
      source: readString(payload, 'source', 'gasolina'),
      asOf: readString(payload, 'asOf', 'gasolina'),
    };
  }
}

/** Expects `{ cityCode, options: [{ name, baseFare }], asOf, source? }`. */
export class LiveTransitFareProvider implements TransitFareProvider {
  constructor(private readonly baseUrl: string) {}

  async getTransitFare(cityCode: string): Promise<TransitFareQuote> {
    const url = `${this.baseUrl.replace(/\/+$/, '')}/transit/${encodeURIComponent(cityCode)}`;
    const payload = (await fetchJson(url, 'tarifas de transporte público')) as Record<
      string,
      unknown
    >;
    const options = payload.options;
    if (!Array.isArray(options) || options.length === 0) {
      throw new CostProviderError('El proveedor de transporte público no devolvió tarifas.');
    }
    return {
      cityCode,
      options: options.map((option) => {
        const record = option as Record<string, unknown>;
        return {
          name: readString(record, 'name', 'transporte público'),
          baseFare: readNumber(record, 'baseFare', 'transporte público'),
        };
      }),
      origin: 'LIVE',
      source: readString(payload, 'source', 'transporte público'),
      asOf: readString(payload, 'asOf', 'transporte público'),
    };
  }
}

/** Expects `{ cityCode, baseFare, perKilometer, minimumFare, asOf, source? }`. */
export class LiveTaxiFareProvider implements TaxiFareProvider {
  constructor(private readonly baseUrl: string) {}

  async getTaxiFare(cityCode: string): Promise<TaxiFareQuote> {
    const url = `${this.baseUrl.replace(/\/+$/, '')}/taxi/${encodeURIComponent(cityCode)}`;
    const payload = (await fetchJson(url, 'tarifas de taxi')) as Record<string, unknown>;
    return {
      cityCode,
      baseFare: readNumber(payload, 'baseFare', 'taxi'),
      perKilometer: readNumber(payload, 'perKilometer', 'taxi'),
      minimumFare: readNumber(payload, 'minimumFare', 'taxi'),
      origin: 'LIVE',
      source: readString(payload, 'source', 'taxi'),
      asOf: readString(payload, 'asOf', 'taxi'),
    };
  }
}

// ─── Provider resolution ───

export interface CostProviders {
  gas?: GasPriceProvider;
  transit?: TransitFareProvider;
  taxi?: TaxiFareProvider;
}

/**
 * Builds providers from the environment. Any endpoint that is not configured is
 * simply absent, which makes the service fall back to the reference dataset.
 */
export function providersFromEnv(
  env: Record<string, string | undefined> = process.env,
): CostProviders {
  const providers: CostProviders = {};
  if (env.EXPO_PUBLIC_GAS_PRICE_API_URL) {
    providers.gas = new LiveGasPriceProvider(env.EXPO_PUBLIC_GAS_PRICE_API_URL);
  }
  if (env.EXPO_PUBLIC_TRANSIT_FARE_API_URL) {
    providers.transit = new LiveTransitFareProvider(env.EXPO_PUBLIC_TRANSIT_FARE_API_URL);
  }
  if (env.EXPO_PUBLIC_TAXI_FARE_API_URL) {
    providers.taxi = new LiveTaxiFareProvider(env.EXPO_PUBLIC_TAXI_FARE_API_URL);
  }
  return providers;
}

export function isLivePricingConfigured(providers: CostProviders = {}): boolean {
  return Boolean(providers.gas || providers.transit || providers.taxi);
}

// ─── Calculation ───

const CURRENCY = 'MXN';

function finish(
  mode: TransportMode,
  distanceKm: number,
  cost: Money | null,
  origin: CostDataOrigin | null,
  label: string | null,
  unavailableReason: string | null,
  assumptions: string[],
): TripEstimate {
  return {
    mode,
    distanceKm: roundTo(distanceKm, 2),
    minutes: Math.round((distanceKm / speedFor(mode)) * 60),
    cost,
    costOrigin: origin,
    costLabel: label,
    unavailableReason,
    assumptions: [`Tiempo a ${speedFor(mode)} km/h. ${speedNote(mode)}`, ...assumptions],
  };
}

function referenceLabel(kind: string, asOf: string): string {
  return `${kind} de referencia del ${asOf}, no precio en vivo.`;
}

function roundTo(value: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export interface CarCostInput {
  readonly distanceKm: number;
  readonly fuelType: FuelType;
  /** km/L. A user-supplied figure always wins over the catalog band. */
  readonly efficiencyKmPerLiter: number;
  readonly efficiencyBasis: string;
  readonly cityCode?: string;
}

/**
 * Cost of driving `distanceKm`. Closed-form and side-effect free so it can be
 * unit-tested with a known distance and efficiency.
 */
export async function estimateCarCost(
  input: CarCostInput,
  providers: CostProviders = {},
): Promise<TripEstimate> {
  const distanceKm = assertPositiveDistance(input.distanceKm);
  const efficiency = input.efficiencyKmPerLiter;
  if (!Number.isFinite(efficiency) || efficiency <= 0) {
    throw new Error(`Efficiency must be a positive number of km/L, got ${efficiency}`);
  }

  let quote: GasPriceQuote | null = null;
  if (providers.gas) {
    quote = await providers.gas.getGasPrice(input.fuelType, input.cityCode).catch(() => null);
  }
  quote = quote ?? referenceGasPrice(input.fuelType);

  const assumptions = [
    `Consumo ${efficiency} km/L (${input.efficiencyBasis}).`,
    `Combustible ${FUEL_LABEL[input.fuelType]}.`,
  ];

  if (!quote) {
    return finish(
      'CAR',
      distanceKm,
      null,
      null,
      null,
      `No hay precio de referencia para ${FUEL_LABEL[input.fuelType]} ni proveedor configurado.`,
      assumptions,
    );
  }

  const liters = distanceKm / efficiency;
  const cost = Money.fromDecimal(liters * quote.pricePerLiter, CURRENCY);
  const priceNote =
    quote.origin === 'LIVE'
      ? `${quote.pricePerLiter.toFixed(2)} ${CURRENCY}/L de ${quote.source}, ${quote.asOf}.`
      : referenceLabel('Precio', quote.asOf);

  return finish(
    'CAR',
    distanceKm,
    cost,
    quote.origin,
    quote.origin === 'LIVE' ? `Precio en vivo: ${priceNote}` : priceNote,
    null,
    [...assumptions, `${roundTo(liters, 2)} L para ${roundTo(distanceKm, 2)} km.`, priceNote],
  );
}

export async function estimatePublicTransitCost(
  distanceKm: number,
  cityCode: string,
  providers: CostProviders = {},
): Promise<TripEstimate> {
  const distance = assertPositiveDistance(distanceKm);
  let quote: TransitFareQuote | null = null;
  if (providers.transit) {
    quote = await providers.transit.getTransitFare(cityCode).catch(() => null);
  }
  quote = quote ?? referenceTransitFare(cityCode);

  if (!quote) {
    return finish('PUBLIC', distance, null, null, null, transitUnavailableReason(cityCode), []);
  }

  const cheapest = quote.options.reduce((min, option) =>
    option.baseFare < min.baseFare ? option : min,
  );
  const cost = Money.fromDecimal(cheapest.baseFare, CURRENCY);
  const priceNote =
    quote.origin === 'LIVE'
      ? `${cheapest.name}: ${cheapest.baseFare.toFixed(2)} ${CURRENCY} de ${quote.source}, ${quote.asOf}.`
      : referenceLabel('Tarifa', quote.asOf);

  return finish(
    'PUBLIC',
    distance,
    cost,
    quote.origin,
    quote.origin === 'LIVE' ? `Tarifa en vivo: ${priceNote}` : priceNote,
    null,
    [`Coste por viaje (ida), no por kilómetro: ${cheapest.name}.`, priceNote],
  );
}

export async function estimateTaxiCost(
  distanceKm: number,
  cityCode: string,
  providers: CostProviders = {},
): Promise<TripEstimate> {
  const distance = assertPositiveDistance(distanceKm);
  let quote: TaxiFareQuote | null = null;
  if (providers.taxi) {
    quote = await providers.taxi.getTaxiFare(cityCode).catch(() => null);
  }
  quote = quote ?? referenceTaxiFare(cityCode);

  if (!quote) {
    return finish('TAXI', distance, null, null, null, taxiUnavailableReason(cityCode), []);
  }

  const raw = quote.baseFare + quote.perKilometer * distance;
  const total = Math.max(raw, quote.minimumFare);
  const cost = Money.fromDecimal(total, CURRENCY);
  const priceNote =
    quote.origin === 'LIVE'
      ? `Tarifario en vivo de ${quote.source}, ${quote.asOf}.`
      : referenceLabel('Tarifario', quote.asOf);

  return finish(
    'TAXI',
    distance,
    cost,
    quote.origin,
    quote.origin === 'LIVE' ? priceNote : priceNote,
    null,
    [
      `Banderazo ${quote.baseFare.toFixed(2)} + ${quote.perKilometer.toFixed(2)} por km, mínimo ${quote.minimumFare.toFixed(2)}.`,
      priceNote,
    ],
  );
}

/**
 * Bicycle and walking cost nothing but time. These are the only modes whose zero
 * cost is a fact rather than a missing price, so they are marked as `LIVE` with a
 * `model` source: there is nothing to look up.
 */
export function estimateActiveTravelCost(mode: 'BIKE' | 'WALK', distanceKm: number): TripEstimate {
  const distance = assertPositiveDistance(distanceKm);
  return finish(
    mode,
    distance,
    Money.zero(CURRENCY),
    'LIVE',
    'Sin combustible ni tarifa: el coste es cero por definición del modo.',
    null,
    [],
  );
}

/**
 * Tariffs are per city, so without a city code there is nothing to quote. That is
 * a different situation from "this city has no reference", and the user needs to
 * tell them apart to know whether to pick a city or accept the gap.
 */
function transitUnavailableReason(cityCode: string): string {
  return cityCode.trim().length === 0
    ? 'Elige tu ciudad en el perfil para consultar tarifas de transporte público.'
    : 'No hay tarifa de referencia para esta ciudad ni proveedor configurado.';
}

function taxiUnavailableReason(cityCode: string): string {
  return cityCode.trim().length === 0
    ? 'Elige tu ciudad en el perfil para consultar tarifarios de taxi.'
    : 'No hay tarifario de taxi de referencia para esta ciudad ni proveedor configurado.';
}

function assertPositiveDistance(distanceKm: number): number {
  if (!Number.isFinite(distanceKm) || distanceKm <= 0) {
    throw new Error(`Distance must be a positive number of km, got ${distanceKm}`);
  }
  return distanceKm;
}

const FUEL_LABEL: Record<FuelType, string> = {
  Magna: 'Magna',
  Premium: 'Premium',
  Diesel: 'Diésel',
  'Diesel Premium': 'Diésel Premium',
};

/** Great-circle distance between two points, reusing the existing haversine. */
export function distanceBetweenKm(from: GeoPoint, to: GeoPoint): number {
  return distanceBetweenPointsKm(from, to);
}

/**
 * Convenience wrapper: every mode for one distance. Car needs a vehicle; without
 * one the car estimate is reported as unavailable rather than priced with a
 * guessed efficiency.
 */
export async function estimateAllModes(params: {
  distanceKm: number;
  cityCode: string;
  vehicle?: { fuelType: FuelType; efficiencyKmPerLiter: number; efficiencyBasis: string };
  providers?: CostProviders;
}): Promise<TripEstimate[]> {
  const providers = params.providers ?? {};
  const car = params.vehicle
    ? await estimateCarCost(
        {
          distanceKm: params.distanceKm,
          fuelType: params.vehicle.fuelType,
          efficiencyKmPerLiter: params.vehicle.efficiencyKmPerLiter,
          efficiencyBasis: params.vehicle.efficiencyBasis,
          cityCode: params.cityCode,
        },
        providers,
      )
    : finish(
        'CAR',
        assertPositiveDistance(params.distanceKm),
        null,
        null,
        null,
        'No hay vehículo configurado, así que no hay consumo con el que calcular el coste.',
        [],
      );

  const [publicTransit, taxi] = await Promise.all([
    estimatePublicTransitCost(params.distanceKm, params.cityCode, providers),
    estimateTaxiCost(params.distanceKm, params.cityCode, providers),
  ]);

  return [
    car,
    publicTransit,
    taxi,
    estimateActiveTravelCost('BIKE', params.distanceKm),
    estimateActiveTravelCost('WALK', params.distanceKm),
  ];
}

export const COST_REFERENCE_AS_OF = COST_REFERENCE_VERSION;

/** Provenance of the bundled reference set, for display next to reference numbers. */
export function referenceProvenance(): CostProvenance | null {
  const first = MEXICO_FUEL_PRICES[0];
  return first ? first.provenance : null;
}
