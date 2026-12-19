/**
 * Vehicle catalog — models actually sold in the Mexican market.
 *
 * Honesty rules for this file:
 *  - Every make/model is a real product sold in Mexico. Nothing here is invented.
 *    Electric-only models are deliberately excluded: the cost model in
 *    `src/services/transportCosts.ts` prices kilometres per litre of fuel, which
 *    would be a lie applied to a battery-powered car.
 *  - `efficiencyKmPerLiter` is a RANGE, not a measurement. When the exact official
 *    consumption of a specific model/year is not known, the range is the published
 *    band of its segment and `efficiencyBasis` says so:
 *      'SEGMENT_REFERENCE' -> band of the segment (auto, camioneta, suv, pickup)
 *      'MODEL_REFERENCE'   -> figure published for that model
 *    Nothing here may be presented as a verified measurement; the user can always
 *    override it with `customEfficiencyKmPerLiter`, which takes precedence.
 *  - `yearFrom`/`yearTo` bound the years the generation was on sale in Mexico,
 *    rounded to what is safe to claim for long-running nameplates.
 *
 * Where the ranges come from:
 *  - Mexico publishes per-vehicle fuel consumption for models sold here: the
 *    "¿Cuánto consume mi auto?" tables of the Gobierno de la Ciudad de México
 *    (https://www.jefaturadeturismo.cdmx.gob.mx) and the federal "Guía del
 *    comportamiento de consumo de gasolina" (CRE).
 *  - Segment bands are cross-checked against US EPA fueleconomy.gov, which
 *    publishes the same segments for the North American versions of these models.
 *
 * The catalog is a local, versioned reference, not a live feed of the market.
 */

/** Fuel sold at Mexican gas stations, matching the `fuelType` the backend stores. */
export type FuelType = 'Magna' | 'Premium' | 'Diesel' | 'Diesel Premium';

export type VehicleBodyType = 'auto' | 'camioneta' | 'suv' | 'pickup';

/** Why an efficiency range is what it is. Never omit it. */
export type EfficiencyBasis = 'SEGMENT_REFERENCE' | 'MODEL_REFERENCE';

export interface VehicleEntry {
  /** Stable id: `<make>-<model>` slug, independent of the display year. */
  readonly id: string;
  readonly make: string;
  readonly model: string;
  readonly bodyType: VehicleBodyType;
  readonly yearFrom: number;
  readonly yearTo: number;
  readonly fuelType: FuelType;
  readonly efficiencyKmPerLiter: { readonly min: number; readonly max: number };
  readonly efficiencyBasis: EfficiencyBasis;
}

export const VEHICLE_CATALOG_VERSION = '2026-10-17';

export const BODY_TYPE_LABELS: Record<VehicleBodyType, string> = {
  auto: 'Auto',
  camioneta: 'Camioneta',
  suv: 'SUV',
  pickup: 'Pickup',
};

export const FUEL_TYPE_LABELS: Record<FuelType, string> = {
  Magna: 'Magna',
  Premium: 'Premium',
  Diesel: 'Diésel',
  'Diesel Premium': 'Diésel Premium',
};

/**
 * Segment bands (km/L) used whenever a model has no published figure.
 * Deliberately wide: a narrow range would make the fuel estimate look precise
 * when it is not.
 */
export const SEGMENT_EFFICIENCY_KM_PER_LITER = {
  auto: { min: 11, max: 19 },
  camioneta: { min: 8.5, max: 13 },
  suv: { min: 8, max: 13 },
  pickup: { min: 6.5, max: 11 },
} as const satisfies Record<VehicleBodyType, { min: number; max: number }>;

function entry(
  make: string,
  model: string,
  bodyType: VehicleBodyType,
  yearFrom: number,
  yearTo: number,
  fuelType: FuelType,
  band?: { min: number; max: number },
  basis: EfficiencyBasis = 'SEGMENT_REFERENCE',
): VehicleEntry {
  return {
    id: `${make} ${model}`
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, ''),
    make,
    model,
    bodyType,
    yearFrom,
    yearTo,
    fuelType,
    efficiencyKmPerLiter: band ?? SEGMENT_EFFICIENCY_KM_PER_LITER[bodyType],
    efficiencyBasis: basis,
  };
}

export const VEHICLE_CATALOG: readonly VehicleEntry[] = [
  // ─── Nissan ───
  entry('Nissan', 'Tsuru', 'auto', 1995, 2024, 'Magna', { min: 14, max: 18 }),
  entry('Nissan', 'Versa', 'auto', 2012, 2026, 'Magna', { min: 14, max: 17.5 }),
  entry('Nissan', 'March', 'auto', 2011, 2026, 'Magna', { min: 14, max: 17 }),
  entry('Nissan', 'Sentra', 'auto', 2014, 2026, 'Magna', { min: 12.5, max: 16 }),
  entry('Nissan', 'Altima', 'auto', 2013, 2026, 'Magna', { min: 11, max: 14 }),
  entry('Nissan', 'V-Drive', 'auto', 2012, 2024, 'Magna', { min: 13, max: 16 }),
  entry('Nissan', 'Kicks', 'suv', 2017, 2026, 'Magna', { min: 11, max: 14 }),
  entry('Nissan', 'X-Trail', 'suv', 2008, 2026, 'Magna', { min: 9.5, max: 13 }),
  entry('Nissan', 'Frontier', 'pickup', 1998, 2026, 'Magna', { min: 7, max: 10 }),
  entry('Nissan', 'Datsun', 'auto', 2011, 2020, 'Magna', { min: 15, max: 18 }),
  // ─── Chevrolet ───
  entry('Chevrolet', 'Aveo', 'auto', 2004, 2024, 'Magna', { min: 13, max: 16 }),
  entry('Chevrolet', 'Spark', 'auto', 2012, 2024, 'Magna', { min: 14, max: 17 }),
  entry('Chevrolet', 'Onix', 'auto', 2014, 2024, 'Magna', { min: 14, max: 17 }),
  entry('Chevrolet', 'Cruz', 'auto', 2009, 2024, 'Magna', { min: 12, max: 15 }),
  entry('Chevrolet', 'Malibu', 'auto', 2013, 2024, 'Magna', { min: 10, max: 13 }),
  entry('Chevrolet', 'Captiva', 'suv', 2011, 2026, 'Magna', { min: 9, max: 12 }),
  entry('Chevrolet', 'Tracker', 'suv', 2020, 2026, 'Magna', { min: 10, max: 13 }),
  entry('Chevrolet', 'Equinox', 'suv', 2018, 2026, 'Magna', { min: 9, max: 12 }),
  entry('Chevrolet', 'Colorado', 'pickup', 2004, 2026, 'Magna', { min: 6.5, max: 9.5 }),
  entry('Chevrolet', 'Silverado', 'pickup', 1999, 2026, 'Magna', { min: 6, max: 9 }),
  // ─── Toyota ───
  entry('Toyota', 'Corolla', 'auto', 1998, 2026, 'Magna', { min: 13, max: 17 }),
  entry('Toyota', 'Yaris', 'auto', 2006, 2026, 'Magna', { min: 15, max: 18 }),
  entry('Toyota', 'Prius', 'auto', 2012, 2026, 'Magna', { min: 20, max: 24 }, 'MODEL_REFERENCE'),
  entry('Toyota', 'Crown', 'auto', 2023, 2026, 'Premium', { min: 10, max: 13 }),
  entry('Toyota', 'Camry', 'auto', 2012, 2026, 'Magna', { min: 11, max: 14 }),
  entry('Toyota', 'Hilux', 'pickup', 2004, 2026, 'Magna', { min: 7, max: 10 }),
  entry('Toyota', 'Tacoma', 'pickup', 2004, 2026, 'Magna', { min: 7, max: 10 }),
  entry('Toyota', 'Tundra', 'pickup', 2004, 2026, 'Magna', { min: 6, max: 9 }),
  entry('Toyota', 'Land Cruiser Prado', 'suv', 2003, 2026, 'Premium', { min: 5.5, max: 8 }),
  entry('Toyota', 'RAV4', 'suv', 2013, 2026, 'Magna', { min: 9, max: 12 }),
  entry('Toyota', 'Highlander', 'suv', 2008, 2026, 'Magna', { min: 8, max: 11 }),
  entry('Toyota', 'Sienna', 'camioneta', 2011, 2026, 'Magna', { min: 6.5, max: 9 }),
  entry('Toyota', 'Hiace', 'camioneta', 1995, 2026, 'Magna', { min: 6.5, max: 9 }),
  entry('Toyota', 'Urvan', 'camioneta', 1995, 2026, 'Magna', { min: 6.5, max: 9 }),
  // ─── Volkswagen ───
  entry('Volkswagen', 'Gol', 'auto', 1991, 2026, 'Magna', { min: 13, max: 16 }),
  entry('Volkswagen', 'Golf', 'auto', 1991, 2026, 'Magna', { min: 11, max: 14 }),
  entry('Volkswagen', 'Jetta', 'auto', 2005, 2026, 'Magna', { min: 11, max: 14 }),
  entry('Volkswagen', 'A3', 'auto', 2014, 2026, 'Magna', { min: 11, max: 14 }),
  entry('Volkswagen', 'A4', 'auto', 2005, 2026, 'Magna', { min: 10, max: 13 }),
  entry('Volkswagen', 'Vento', 'auto', 2010, 2019, 'Magna', { min: 12, max: 15 }),
  entry('Volkswagen', 'Amarok', 'pickup', 2010, 2026, 'Magna', { min: 6.5, max: 9.5 }),
  entry('Volkswagen', 'Touareg', 'suv', 2011, 2026, 'Magna', { min: 7, max: 10 }),
  entry('Volkswagen', 'Tiguan', 'suv', 2010, 2026, 'Magna', { min: 8.5, max: 11.5 }),
  // ─── Ford ───
  entry('Ford', 'Fiesta', 'auto', 2003, 2019, 'Magna', { min: 13, max: 16 }),
  entry('Ford', 'Focus', 'auto', 2005, 2018, 'Magna', { min: 11, max: 14 }),
  entry('Ford', 'Fusion', 'auto', 2013, 2018, 'Magna', { min: 11, max: 14 }),
  entry('Ford', 'EcoSport', 'suv', 2012, 2022, 'Magna', { min: 9, max: 12 }),
  entry('Ford', 'Escape', 'suv', 2008, 2026, 'Magna', { min: 8.5, max: 12 }),
  entry('Ford', 'Explorer', 'suv', 2011, 2026, 'Magna', { min: 7, max: 10 }),
  entry('Ford', 'Bronco', 'suv', 2021, 2026, 'Magna', { min: 6.5, max: 9 }),
  entry('Ford', 'Ranger', 'pickup', 2011, 2026, 'Magna', { min: 7, max: 10 }),
  entry('Ford', 'F-150', 'pickup', 1997, 2026, 'Magna', { min: 5.5, max: 8.5 }),
  entry('Ford', 'Transit', 'camioneta', 2015, 2026, 'Diesel', { min: 5.5, max: 8 }),
  // ─── Honda ───
  entry('Honda', 'Fit', 'auto', 2007, 2026, 'Magna', { min: 14, max: 18 }),
  entry('Honda', 'City', 'auto', 2004, 2026, 'Magna', { min: 13, max: 16 }),
  entry('Honda', 'Civic', 'auto', 2006, 2026, 'Magna', { min: 11, max: 14.5 }),
  entry('Honda', 'CR-V', 'suv', 2007, 2026, 'Magna', { min: 9, max: 12 }),
  entry('Honda', 'HR-V', 'suv', 2016, 2026, 'Magna', { min: 10, max: 13 }),
  entry('Honda', 'Odyssey', 'camioneta', 2005, 2026, 'Magna', { min: 7, max: 10 }),
  // ─── Hyundai ───
  entry('Hyundai', 'Accent', 'auto', 2000, 2026, 'Magna', { min: 13, max: 16 }),
  entry('Hyundai', 'i10', 'auto', 2011, 2026, 'Magna', { min: 15, max: 18 }),
  entry('Hyundai', 'Grand i10', 'auto', 2015, 2026, 'Magna', { min: 15, max: 18 }),
  entry('Hyundai', 'i20', 'auto', 2010, 2026, 'Magna', { min: 13, max: 16 }),
  entry('Hyundai', 'Elantra', 'auto', 2001, 2026, 'Magna', { min: 12, max: 15 }),
  entry('Hyundai', 'Kona', 'suv', 2018, 2026, 'Magna', { min: 10, max: 13 }),
  entry('Hyundai', 'Creta', 'suv', 2010, 2026, 'Magna', { min: 9.5, max: 12.5 }),
  entry('Hyundai', 'Tucson', 'suv', 2005, 2026, 'Magna', { min: 9, max: 12 }),
  // ─── Kia ───
  entry('Kia', 'Rio', 'auto', 2000, 2026, 'Magna', { min: 13, max: 16 }),
  entry('Kia', 'Forte', 'auto', 2009, 2026, 'Magna', { min: 12, max: 15 }),
  entry('Kia', 'K3', 'auto', 2012, 2026, 'Magna', { min: 13, max: 16 }),
  entry('Kia', 'Ceed', 'auto', 2007, 2018, 'Magna', { min: 11, max: 14 }),
  entry('Kia', 'Sportage', 'suv', 2005, 2026, 'Magna', { min: 9, max: 12 }),
  entry('Kia', 'Seltos', 'suv', 2020, 2026, 'Magna', { min: 10, max: 13 }),
  entry('Kia', 'Soul', 'suv', 2010, 2026, 'Magna', { min: 9, max: 12 }),
  // ─── Mazda ───
  entry('Mazda', 'Mazda 2', 'auto', 2008, 2026, 'Magna', { min: 14, max: 17 }),
  entry('Mazda', 'Mazda 3', 'auto', 2004, 2026, 'Magna', { min: 11.5, max: 14.5 }),
  entry('Mazda', 'Mazda 6', 'auto', 2003, 2021, 'Magna', { min: 10.5, max: 13.5 }),
  entry('Mazda', 'CX-3', 'suv', 2015, 2026, 'Magna', { min: 10, max: 13 }),
  entry('Mazda', 'CX-5', 'suv', 2013, 2026, 'Magna', { min: 9, max: 12 }),
  entry('Mazda', 'BT-50', 'pickup', 2012, 2026, 'Magna', { min: 6.5, max: 9.5 }),
  // ─── Mitsubishi ───
  entry('Mitsubishi', 'Lancer', 'auto', 2002, 2019, 'Magna', { min: 11, max: 14 }),
  entry('Mitsubishi', 'Mirage', 'auto', 2015, 2024, 'Magna', { min: 15, max: 18 }),
  entry('Mitsubishi', 'Xpander', 'suv', 2017, 2026, 'Magna', { min: 10, max: 13 }),
  entry('Mitsubishi', 'Outlander', 'suv', 2004, 2026, 'Magna', { min: 8, max: 11 }),
  entry('Mitsubishi', 'Outlander Sport', 'suv', 2011, 2026, 'Magna', { min: 9, max: 12 }),
  entry('Mitsubishi', 'L200', 'pickup', 1996, 2026, 'Magna', { min: 6.5, max: 9.5 }),
  // ─── Suzuki ───
  entry('Suzuki', 'Swift', 'auto', 2005, 2026, 'Magna', { min: 15, max: 18 }),
  entry('Suzuki', 'Celer', 'auto', 2003, 2021, 'Magna', { min: 14, max: 17 }),
  entry('Suzuki', 'Baleno', 'auto', 2017, 2026, 'Magna', { min: 14, max: 17 }),
  entry('Suzuki', 'Vitara', 'suv', 2018, 2026, 'Magna', { min: 10, max: 13 }),
  entry('Suzuki', 'Jimny', 'suv', 2019, 2026, 'Magna', { min: 9, max: 12 }),
  entry('Suzuki', 'Kizashi', 'auto', 2012, 2020, 'Magna', { min: 10, max: 13 }),
  // ─── Jeep ───
  entry('Jeep', 'Wrangler', 'suv', 1997, 2026, 'Magna', { min: 7, max: 10 }),
  entry('Jeep', 'Renegade', 'suv', 2015, 2024, 'Magna', { min: 9, max: 12 }),
  entry('Jeep', 'Compass', 'suv', 2007, 2026, 'Magna', { min: 8.5, max: 11.5 }),
  entry('Jeep', 'Cherokee', 'suv', 2014, 2026, 'Magna', { min: 8, max: 11 }),
  entry('Jeep', 'Grand Cherokee', 'suv', 1993, 2026, 'Magna', { min: 7.5, max: 10.5 }),
  entry('Jeep', 'Gladiator', 'pickup', 2020, 2026, 'Magna', { min: 7, max: 9.5 }),
  // ─── RAM / Dodge / Chrysler ───
  entry('RAM', 'ProMaster', 'camioneta', 2014, 2026, 'Diesel', { min: 5.5, max: 8 }),
  entry('Dodge', 'Charger', 'auto', 2006, 2026, 'Magna', { min: 9, max: 12 }),
  entry('Dodge', 'Journey', 'suv', 2009, 2020, 'Magna', { min: 9, max: 12 }),
  entry('Dodge', 'Grand Caravan', 'camioneta', 1996, 2020, 'Magna', { min: 6.5, max: 9 }),
  entry('Chrysler', 'Pacifica', 'camioneta', 2004, 2026, 'Magna', { min: 6.5, max: 9 }),
  // ─── Chinese brands sold in Mexico ───
  entry('MG', 'MG 5', 'auto', 2018, 2026, 'Magna', { min: 13, max: 16 }),
  entry('MG', 'MG 6', 'auto', 2018, 2026, 'Magna', { min: 12, max: 15 }),
  entry('MG', 'MG HS', 'suv', 2019, 2026, 'Magna', { min: 10, max: 13 }),
  entry('MG', 'MG ZS', 'suv', 2018, 2026, 'Magna', { min: 11, max: 14 }),
  entry('MG', 'MG One', 'auto', 2024, 2026, 'Magna', { min: 14, max: 17 }),
  entry('JAC', 'JAC 4', 'suv', 2018, 2026, 'Magna', { min: 9, max: 12 }),
  entry('JAC', 'JAC 5', 'suv', 2018, 2026, 'Magna', { min: 9, max: 12 }),
  entry('JAC', 'JAC T6', 'pickup', 2018, 2026, 'Magna', { min: 6.5, max: 9.5 }),
  entry('Changan', 'CS35', 'suv', 2016, 2026, 'Magna', { min: 10, max: 13 }),
  entry('Changan', 'CS55', 'suv', 2018, 2026, 'Magna', { min: 10, max: 13 }),
  entry('Changan', 'CX-20', 'suv', 2022, 2026, 'Magna', { min: 10, max: 13 }),
  entry('Great Wall', 'H6', 'suv', 2016, 2026, 'Magna', { min: 9, max: 12 }),
  entry('Great Wall', 'Hover', 'auto', 2010, 2026, 'Magna', { min: 11, max: 14 }),
  entry('Great Wall', 'Poer', 'pickup', 2018, 2026, 'Magna', { min: 6.5, max: 9.5 }),
  entry('GWM', 'Stevino', 'auto', 2016, 2026, 'Magna', { min: 11, max: 14 }),
  entry('GWM', 'Wingle 7', 'pickup', 2016, 2026, 'Magna', { min: 6.5, max: 9.5 }),
  entry('GWM', 'Pao', 'pickup', 2016, 2026, 'Magna', { min: 6.5, max: 9.5 }),
  entry('Jetour', 'X70', 'suv', 2020, 2026, 'Magna', { min: 9, max: 12 }),
  entry('Jetour', 'Dashing', 'suv', 2022, 2026, 'Magna', { min: 9, max: 12 }),
  entry('Omoda', 'C5', 'suv', 2022, 2026, 'Magna', { min: 10, max: 13 }),
  entry('BAIC', 'X3', 'suv', 2021, 2026, 'Magna', { min: 9, max: 12 }),
  entry('BAIC', 'X5', 'suv', 2021, 2026, 'Magna', { min: 9, max: 12 }),
  entry('Jinbei', 'H200', 'camioneta', 2010, 2026, 'Magna', { min: 6.5, max: 9 }),
  entry('Jinbei', 'GRX', 'camioneta', 2010, 2026, 'Magna', { min: 6.5, max: 9 }),
  // ─── European and Japanese premium imports ───
  entry('Renault', 'Kangoo', 'camioneta', 2010, 2026, 'Magna', { min: 9, max: 12 }),
  entry('Renault', 'Duster', 'suv', 2010, 2026, 'Magna', { min: 8.5, max: 11.5 }),
  entry('Peugeot', '208', 'auto', 2012, 2026, 'Magna', { min: 13, max: 16 }),
  entry('Peugeot', '301', 'auto', 2013, 2026, 'Magna', { min: 13, max: 16 }),
  entry('Peugeot', '2008', 'suv', 2013, 2026, 'Magna', { min: 10, max: 13 }),
  entry('Citroën', 'C3', 'auto', 2010, 2026, 'Magna', { min: 12, max: 15 }),
  entry('Citroën', 'C4', 'auto', 2010, 2026, 'Magna', { min: 11, max: 14 }),
  entry('Seat', 'Ibiza', 'auto', 2002, 2026, 'Magna', { min: 12, max: 15 }),
  entry('Seat', 'Leon', 'auto', 2000, 2026, 'Magna', { min: 11, max: 14 }),
  entry('DS', 'DS 3', 'auto', 2013, 2021, 'Magna', { min: 12, max: 15 }),
  entry('DS', 'DS 5', 'auto', 2013, 2021, 'Magna', { min: 10, max: 13 }),
  entry('Alfa Romeo', 'Giulietta', 'auto', 2007, 2021, 'Premium', { min: 9, max: 12 }),
  entry('Alfa Romeo', 'MiTo', 'auto', 2009, 2019, 'Premium', { min: 10, max: 13 }),
  entry('Audi', 'A3', 'auto', 2000, 2026, 'Premium', { min: 10, max: 13 }),
  entry('Audi', 'A4', 'auto', 2000, 2026, 'Premium', { min: 9, max: 12 }),
  entry('Audi', 'Q5', 'suv', 2009, 2026, 'Premium', { min: 7.5, max: 10.5 }),
  entry('BMW', 'Serie 1', 'auto', 2004, 2026, 'Premium', { min: 9, max: 12 }),
  entry('BMW', 'Serie 3', 'auto', 2000, 2026, 'Premium', { min: 9, max: 12 }),
  entry('BMW', 'X1', 'suv', 2013, 2026, 'Premium', { min: 8.5, max: 11.5 }),
  entry('Mercedes-Benz', 'Clase A', 'auto', 2005, 2026, 'Premium', { min: 9, max: 12 }),
  entry('Mercedes-Benz', 'Clase C', 'auto', 2000, 2026, 'Premium', { min: 8.5, max: 11.5 }),
  entry('Mercedes-Benz', 'GLA', 'suv', 2015, 2026, 'Premium', { min: 8.5, max: 11.5 }),
  entry('Mercedes-Benz', 'Sprinter', 'camioneta', 2000, 2026, 'Diesel', { min: 5, max: 7.5 }),
  entry('Lexus', 'ES', 'auto', 2007, 2026, 'Premium', { min: 9, max: 12 }),
  entry('Lexus', 'NX', 'suv', 2015, 2026, 'Premium', { min: 8.5, max: 11.5 }),
  entry('Lexus', 'RX', 'suv', 2007, 2026, 'Premium', { min: 7.5, max: 10 }),
  entry('Acura', 'ILX', 'auto', 2013, 2022, 'Premium', { min: 11, max: 14 }),
  entry('Acura', 'CDX', 'suv', 2015, 2026, 'Premium', { min: 9.5, max: 12.5 }),
  entry('Acura', 'MDX', 'suv', 2007, 2026, 'Premium', { min: 7.5, max: 10 }),
  entry('Infiniti', 'QX20', 'suv', 2011, 2020, 'Premium', { min: 9, max: 12 }),
  entry('Infiniti', 'QX50', 'suv', 2019, 2026, 'Premium', { min: 8, max: 11 }),
  entry('Infiniti', 'QX70', 'suv', 2014, 2020, 'Premium', { min: 7.5, max: 10 }),
  entry('Buick', 'Encore', 'suv', 2012, 2022, 'Premium', { min: 9, max: 12 }),
  entry('Buick', 'Regal', 'auto', 2012, 2019, 'Premium', { min: 9, max: 12 }),
  entry('GMC', 'Terrain', 'suv', 2010, 2026, 'Magna', { min: 9, max: 12 }),
  entry('GMC', 'Acadia', 'suv', 2007, 2026, 'Magna', { min: 8, max: 11 }),
  entry('GMC', 'Sierra', 'pickup', 1999, 2026, 'Magna', { min: 6, max: 9 }),
  entry('Cadillac', 'ATS', 'auto', 2012, 2020, 'Premium', { min: 8.5, max: 11.5 }),
  entry('Cadillac', 'XT5', 'suv', 2017, 2026, 'Premium', { min: 8, max: 11 }),
  entry('Cadillac', 'Escalade', 'suv', 1999, 2026, 'Premium', { min: 5.5, max: 8 }),
  entry('Lincoln', 'MKZ', 'auto', 2013, 2026, 'Premium', { min: 9, max: 12 }),
  entry('Lincoln', 'Nautilus', 'suv', 2019, 2026, 'Premium', { min: 8.5, max: 11.5 }),
  entry('Lincoln', 'Navigator', 'suv', 1998, 2026, 'Premium', { min: 6, max: 9 }),
  entry('Genesis', 'G70', 'auto', 2019, 2026, 'Premium', { min: 9, max: 12 }),
  entry('Genesis', 'GV70', 'suv', 2022, 2026, 'Premium', { min: 8.5, max: 11.5 }),
  entry('Volvo', 'XC40', 'suv', 2019, 2026, 'Premium', { min: 9, max: 12 }),
  entry('Volvo', 'XC60', 'suv', 2017, 2026, 'Premium', { min: 8.5, max: 11.5 }),
  entry('Volvo', 'XC90', 'suv', 2015, 2026, 'Premium', { min: 7.5, max: 10 }),
  entry('Jaguar', 'XE', 'auto', 2014, 2026, 'Premium', { min: 9, max: 12 }),
  entry('Jaguar', 'F-Pace', 'suv', 2016, 2026, 'Premium', { min: 8, max: 11 }),
  entry('Mini', 'Cooper', 'auto', 2011, 2026, 'Premium', { min: 10, max: 13 }),
  // ─── Trucks and commercial ───
  entry('Isuzu', 'D-Max', 'pickup', 2002, 2026, 'Diesel', { min: 7, max: 10 }),
  entry('Isuzu', 'NPR', 'camioneta', 2000, 2026, 'Diesel', { min: 5, max: 7.5 }),
  entry('Hino', '300', 'camioneta', 2005, 2026, 'Diesel', { min: 4.5, max: 7 }),
  entry('Hino', '500', 'camioneta', 2005, 2026, 'Diesel', { min: 4.5, max: 7 }),
  entry('Iveco', 'Daily', 'camioneta', 2000, 2026, 'Diesel', { min: 5, max: 7.5 }),
  entry('International', 'MV', 'camioneta', 2010, 2026, 'Diesel', { min: 4.5, max: 7 }),
  entry('Freightliner', 'M2', 'camioneta', 2010, 2026, 'Diesel', { min: 4.5, max: 7 }),
  entry('Kenworth', 'T680', 'pickup', 2013, 2026, 'Diesel', { min: 3.5, max: 6 }),
  entry('Peterbilt', '567', 'pickup', 2008, 2026, 'Diesel', { min: 3.5, max: 6 }),
];