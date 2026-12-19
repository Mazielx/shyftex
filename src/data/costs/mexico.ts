/**
 * Mexico cost reference dataset.
 *
 * ⚠ EVERY VALUE IN THIS FILE IS A REFERENCE, NOT A LIVE QUOTE.
 * `provenance.isLive` is false everywhere by construction, and the cost service
 * refuses to present these numbers as current. They exist so the app can produce
 * an order-of-magnitude estimate offline; a live provider (see
 * `src/services/transportCosts.ts`) replaces them when one is configured.
 *
 * Where the values come from, and how to get the real ones:
 *
 *  - Fuel: Comisión Reguladora de Energía (CRE) publishes the price of Magna,
 *    Premium and Diésel per gas station, and Profeco ("Quién es Quién en los
 *    precios de combustibles") publishes the cheapest prices per station.
 *      https://www.gob.mx/cre/articulos/precios-vigentes-de-gasolinas-y-diesel
 *      https://combustibles.profeco.gob.mx/
 *    The numbers below are rounded reference magnitudes for a national average,
 *    not a station price. Real price varies by city and station.
 *
 *  - Public transit and taxi: tariffs are set by each city's transport authority
 *    (CDMX: Sistema de Transporte Urbano / SETCDMX, Guadalajara: SITEUR,
 *    Monterrey: Metrorrey, Puebla: RUTA). They change by concession period.
 *    The values below are rounded reference magnitudes.
 *
 *  - Speeds: model assumptions for urban travel, not measurements.
 *
 * Regenerate by editing this file together with a dated note about where each
 * number was read.
 */

import type {
  ReferenceFuelPrice,
  ReferenceTaxiTariff,
  ReferenceTransitFare,
  SpeedAssumption,
} from './types';

export const COST_REFERENCE_VERSION = '2026-10-17';

const FUEL_PROVENANCE = {
  source: 'CRE — precios vigentes de gasolinas y diésel; Profeco — Quién es Quién en combustibles',
  url: 'https://www.gob.mx/cre/articulos/precios-vigentes-de-gasolinas-y-diesel',
  asOf: COST_REFERENCE_VERSION,
  isLive: false as const,
  note: 'Promedio de referencia redondeado, no precio en vivo. El precio real cambia por estación, ciudad y día; consulta CRE o Profeco.',
};

const TRANSIT_PROVENANCE = {
  source: 'Autoridad de transporte de cada ciudad (SETCDMX, SITEUR, Metrorrey, RUTA)',
  url: 'https://www.transporte.cdmx.gob.mx/',
  asOf: COST_REFERENCE_VERSION,
  isLive: false as const,
  note: 'Tarifa base de referencia redondeada, no tarifa vigente. Cada operador fija y modifica sus tarifas por periodo de concesión.',
};

const TAXI_PROVENANCE = {
  source: 'Autoridad de transporte de cada ciudad (SETCDMX, SITEUR, Metrorrey, RUTA)',
  url: 'https://www.transporte.cdmx.gob.mx/',
  asOf: COST_REFERENCE_VERSION,
  isLive: false as const,
  note: 'Tarifa de referencia redondeada (banderazo + costo por kilómetro), no tarifa vigente.',
};

/** MXN per litre. Reference national averages. */
export const MEXICO_FUEL_PRICES: readonly ReferenceFuelPrice[] = [
  { fuelType: 'Magna', pricePerLiter: 24.5, provenance: FUEL_PROVENANCE },
  { fuelType: 'Premium', pricePerLiter: 26.9, provenance: FUEL_PROVENANCE },
  { fuelType: 'Diesel', pricePerLiter: 26.5, provenance: FUEL_PROVENANCE },
  { fuelType: 'Diesel Premium', pricePerLiter: 28.9, provenance: FUEL_PROVENANCE },
];

/** `cityCode` matches the location dataset region code (INEGI `cve_ent`). */
export const MEXICO_TRANSIT_FARES: readonly ReferenceTransitFare[] = [
  {
    cityCode: '09',
    city: 'Ciudad de México',
    systems: [
      { name: 'Metro', baseFare: 6 },
      { name: 'Metrobús', baseFare: 6 },
      { name: 'Tren suburbano', baseFare: 7 },
      { name: 'Microbús', baseFare: 12 },
    ],
    provenance: TRANSIT_PROVENANCE,
  },
  {
    cityCode: '14',
    city: 'Guadalajara',
    systems: [
      { name: 'SITEUR', baseFare: 8 },
      { name: 'Tren suburbano', baseFare: 9 },
      { name: 'Microbús', baseFare: 12 },
    ],
    provenance: TRANSIT_PROVENANCE,
  },
  {
    cityCode: '19',
    city: 'Monterrey',
    systems: [
      { name: 'Metrorrey', baseFare: 7.5 },
      { name: 'Transmetro', baseFare: 12 },
      { name: 'Microbús', baseFare: 12 },
    ],
    provenance: TRANSIT_PROVENANCE,
  },
  {
    cityCode: '21',
    city: 'Puebla',
    systems: [
      { name: 'RUTA', baseFare: 10 },
      { name: 'Microbús', baseFare: 12 },
    ],
    provenance: TRANSIT_PROVENANCE,
  },
  {
    cityCode: '22',
    city: 'Querétaro',
    systems: [
      { name: 'QroBus', baseFare: 10 },
      { name: 'MiBus', baseFare: 12 },
    ],
    provenance: TRANSIT_PROVENANCE,
  },
  {
    cityCode: '31',
    city: 'Mérida',
    systems: [
      { name: 'Transporte urbano', baseFare: 12 },
      { name: 'Microbús', baseFare: 12 },
    ],
    provenance: TRANSIT_PROVENANCE,
  },
];

export const MEXICO_TAXI_TARIFFS: readonly ReferenceTaxiTariff[] = [
  {
    cityCode: '09',
    city: 'Ciudad de México',
    baseFare: 13.5,
    perKilometer: 1.5,
    minimumFare: 26,
    provenance: TAXI_PROVENANCE,
  },
  {
    cityCode: '14',
    city: 'Guadalajara',
    baseFare: 12,
    perKilometer: 1.4,
    minimumFare: 24,
    provenance: TAXI_PROVENANCE,
  },
  {
    cityCode: '19',
    city: 'Monterrey',
    baseFare: 12.5,
    perKilometer: 1.45,
    minimumFare: 25,
    provenance: TAXI_PROVENANCE,
  },
  {
    cityCode: '21',
    city: 'Puebla',
    baseFare: 11.5,
    perKilometer: 1.3,
    minimumFare: 23,
    provenance: TAXI_PROVENANCE,
  },
  {
    cityCode: '22',
    city: 'Querétaro',
    baseFare: 12,
    perKilometer: 1.35,
    minimumFare: 24,
    provenance: TAXI_PROVENANCE,
  },
  {
    cityCode: '31',
    city: 'Mérida',
    baseFare: 12,
    perKilometer: 1.4,
    minimumFare: 24,
    provenance: TAXI_PROVENANCE,
  },
];

/**
 * Urban speed assumptions. These are model constants used to turn a distance
 * into a time; they are always listed as assumptions in the result so the user
 * can see the estimate is a model, not a route service.
 */
export const MEXICO_SPEED_ASSUMPTIONS: readonly SpeedAssumption[] = [
  { mode: 'CAR', kmPerHour: 24, note: 'Velocidad media urbana en tráfico mixto (modelo).' },
  { mode: 'PUBLIC', kmPerHour: 18, note: 'Incluye espera en_parada y transbordos (modelo).' },
  { mode: 'TAXI', kmPerHour: 20, note: 'Tráfico urbano con tarifario de taxímetro (modelo).' },
  { mode: 'BIKE', kmPerHour: 12, note: 'Ciclismo urbano con semáforo y paros (modelo).' },
  { mode: 'WALK', kmPerHour: 4.5, note: 'Marcha 1.25 m/s (supuesto estándar del modelo).' },
];
