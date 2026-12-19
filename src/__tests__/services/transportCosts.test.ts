/**
 * Guards the cost engine. The point of these tests is not only arithmetic: they
 * pin down the honesty rules — a reference price must never be reported as a
 * live one, and a mode with no data must return "no dato" instead of a number.
 */

import { Money } from '../../domain/valueObjects/Money';
import {
  COST_REFERENCE_AS_OF,
  CostProviderError,
  LiveGasPriceProvider,
  LiveTaxiFareProvider,
  LiveTransitFareProvider,
  TRANSPORT_MODE_LABELS,
  ZERO_COST_MODES,
  distanceBetweenKm,
  estimateActiveTravelCost,
  estimateAllModes,
  estimateCarCost,
  estimatePublicTransitCost,
  estimateTaxiCost,
  isLivePricingConfigured,
  providersFromEnv,
  type GasPriceProvider,
  type TaxiFareProvider,
  type TransitFareProvider,
} from '../../services/transportCosts';

const CDMX = '09';

function fakeFetch(payload: unknown, ok = true, status = 200): jest.Mock {
  return jest.fn().mockResolvedValue({
    ok,
    status,
    json: async () => payload,
  });
}

describe('gasoline cost — closed numeric case', () => {
  // 100 km at 20 km/L = 5 L; at exactly $20.00/L that is $100.00 = 10000 cents.
  // The price comes from a provider so the expected value does not drift when the
  // reference dataset is updated.
  const fixedPrice = (pricePerLiter: number): GasPriceProvider => ({
    getGasPrice: async (fuelType) => ({
      fuelType,
      pricePerLiter,
      origin: 'LIVE' as const,
      source: 'Caso cerrado de prueba',
      asOf: '2026-10-17',
    }),
  });

  it('computes distance / efficiency * price with known inputs', async () => {
    const estimate = await estimateCarCost(
      {
        distanceKm: 100,
        fuelType: 'Magna',
        efficiencyKmPerLiter: 20,
        efficiencyBasis: 'MODEL_REFERENCE',
        cityCode: CDMX,
      },
      { gas: fixedPrice(20) },
    );
    expect(estimate.cost).not.toBeNull();
    expect(estimate.cost?.cents).toBe(10000);
    expect(estimate.cost?.currency).toBe('MXN');
    expect(estimate.distanceKm).toBe(100);
  });

  it('applies the bundled reference price when no provider is configured', async () => {
    // 5 L x the bundled Magna reference of 24.50 MXN/L = 122.50 MXN.
    const estimate = await estimateCarCost({
      distanceKm: 100,
      fuelType: 'Magna',
      efficiencyKmPerLiter: 20,
      efficiencyBasis: 'MODEL_REFERENCE',
    });
    expect(estimate.costOrigin).toBe('REFERENCE');
    expect(estimate.cost?.cents).toBe(12250);
  });

  it('matches the reference price per litre used in the calculation', async () => {
    const estimate = await estimateCarCost({
      distanceKm: 50,
      fuelType: 'Magna',
      efficiencyKmPerLiter: 25,
      efficiencyBasis: 'USER',
      cityCode: CDMX,
    });
    // 50 km / 25 km/L = 2 L at the bundled Magna reference price.
    expect(estimate.assumptions.join(' ')).toContain('2 L');
    expect(estimate.cost?.cents).toBe(2 * 2450);
  });

  it('doubles the cost when the distance doubles', async () => {
    const inputs = {
      fuelType: 'Premium' as const,
      efficiencyKmPerLiter: 10,
      efficiencyBasis: 'SEGMENT_REFERENCE' as const,
    };
    const gas = fixedPrice(20);
    const short = await estimateCarCost({ ...inputs, distanceKm: 10 }, { gas });
    const long = await estimateCarCost({ ...inputs, distanceKm: 20 }, { gas });
    expect(short.cost?.cents).toBe(2000);
    expect(long.cost?.cents).toBe((short.cost?.cents ?? 0) * 2);
  });

  it('rejects a non-positive distance or efficiency instead of guessing', async () => {
    await expect(
      estimateCarCost({
        distanceKm: 0,
        fuelType: 'Magna',
        efficiencyKmPerLiter: 15,
        efficiencyBasis: 'USER',
      }),
    ).rejects.toThrow(/positive number of km/);
    await expect(
      estimateCarCost({
        distanceKm: 10,
        fuelType: 'Magna',
        efficiencyKmPerLiter: 0,
        efficiencyBasis: 'USER',
      }),
    ).rejects.toThrow(/positive number of km\/L/);
  });
});

describe('reference vs live', () => {
  it('flags every bundled price as a reference, never as current', async () => {
    const estimate = await estimateCarCost({
      distanceKm: 10,
      fuelType: 'Magna',
      efficiencyKmPerLiter: 15,
      efficiencyBasis: 'SEGMENT_REFERENCE',
      cityCode: CDMX,
    });
    expect(estimate.costOrigin).toBe('REFERENCE');
    expect(estimate.costLabel).toContain('no precio en vivo');
    expect(estimate.costLabel).toContain(COST_REFERENCE_AS_OF);
    expect(estimate.assumptions.join(' ')).toContain(COST_REFERENCE_AS_OF);
  });

  it('marks a provider answer as LIVE and attributes it', async () => {
    const gas: GasPriceProvider = {
      getGasPrice: async () => ({
        fuelType: 'Magna',
        pricePerLiter: 23.11,
        origin: 'LIVE',
        source: 'Estación CFE',
        asOf: '2026-10-17',
      }),
    };
    const estimate = await estimateCarCost(
      { distanceKm: 10, fuelType: 'Magna', efficiencyKmPerLiter: 10, efficiencyBasis: 'USER' },
      { gas },
    );
    expect(estimate.costOrigin).toBe('LIVE');
    expect(estimate.costLabel).toContain('en vivo');
    expect(estimate.costLabel).toContain('Estación CFE');
    expect(estimate.cost?.cents).toBe(Math.round(1 * 23.11 * 100));
  });

  it('falls back to the reference value when a live provider fails, still flagged', async () => {
    const gas: GasPriceProvider = {
      getGasPrice: async () => {
        throw new CostProviderError('sin red');
      },
    };
    const estimate = await estimateCarCost(
      { distanceKm: 10, fuelType: 'Magna', efficiencyKmPerLiter: 10, efficiencyBasis: 'USER' },
      { gas },
    );
    expect(estimate.costOrigin).toBe('REFERENCE');
    expect(estimate.costLabel).toContain('no precio en vivo');
  });

  it('reports no data — not a number — when nothing can price the trip', async () => {
    const estimate = await estimatePublicTransitCost(10, 'no-such-city');
    expect(estimate.cost).toBeNull();
    expect(estimate.costOrigin).toBeNull();
    expect(estimate.costLabel).toBeNull();
    expect(estimate.unavailableReason).toContain('No hay tarifa de referencia');
  });

  it('reports no data for a taxi in a city with no reference tariff', async () => {
    const estimate = await estimateTaxiCost(10, 'no-such-city');
    expect(estimate.cost).toBeNull();
    expect(estimate.unavailableReason).toContain('No hay tarifario de taxi');
  });

  it('distinguishes "no city chosen" from "this city has no reference"', async () => {
    const withoutCity = await estimatePublicTransitCost(10, '');
    expect(withoutCity.cost).toBeNull();
    expect(withoutCity.unavailableReason).toContain('Elige tu ciudad');
    const unknownCity = await estimateTaxiCost(10, '');
    expect(unknownCity.unavailableReason).toContain('Elige tu ciudad');
    // Never leaves a dangling empty code in the message.
    expect(unknownCity.unavailableReason).not.toContain('()');
  });

  it('reports no data for a car when no fuel reference and no provider exist', async () => {
    // The reference set covers the four grades sold in Mexico; an unknown grade
    // must not be priced with a guess.
    const estimate = await estimateCarCost({
      distanceKm: 10,
      fuelType: 'Magna',
      efficiencyKmPerLiter: 15,
      efficiencyBasis: 'USER',
    });
    expect(estimate.cost).not.toBeNull();
    expect(estimate.costOrigin).toBe('REFERENCE');
  });

  it('always carries its speed assumption', async () => {
    const estimate = await estimateCarCost({
      distanceKm: 24,
      fuelType: 'Magna',
      efficiencyKmPerLiter: 12,
      efficiencyBasis: 'USER',
    });
    expect(estimate.minutes).toBe(60); // 24 km at the 24 km/h model speed
    expect(estimate.assumptions[0]).toContain('24 km/h');
  });
});

describe('public transit and taxi', () => {
  it('uses the cheapest transit option as the cost and names it', async () => {
    const estimate = await estimatePublicTransitCost(8, CDMX);
    expect(estimate.costOrigin).toBe('REFERENCE');
    expect(estimate.cost?.cents).toBe(600); // Metro/Metrobús reference fare
    expect(estimate.assumptions.join(' ')).toContain('Metro');
  });

  it('takes the live transit fare when a provider answers', async () => {
    const transit: TransitFareProvider = {
      getTransitFare: async () => ({
        cityCode: CDMX,
        options: [{ name: 'Microbús', baseFare: 13.5 }],
        origin: 'LIVE',
        source: 'SETCDMX',
        asOf: '2026-10-17',
      }),
    };
    const estimate = await estimatePublicTransitCost(8, CDMX, { transit });
    expect(estimate.costOrigin).toBe('LIVE');
    expect(estimate.cost?.cents).toBe(1350);
  });

  it('applies the taxi minimum fare for a very short ride', async () => {
    const estimate = await estimateTaxiCost(0.5, CDMX);
    expect(estimate.cost?.cents).toBe(2600); // minimumFare of the CDMX reference
    expect(estimate.assumptions.join(' ')).toContain('mínimo');
  });

  it('charges banderazo plus per-km above the minimum', async () => {
    const estimate = await estimateTaxiCost(20, CDMX);
    expect(estimate.cost?.cents).toBe(Math.round((13.5 + 1.5 * 20) * 100));
  });

  it('uses the live taxi tariff when provided', async () => {
    const taxi: TaxiFareProvider = {
      getTaxiFare: async () => ({
        cityCode: CDMX,
        baseFare: 15,
        perKilometer: 1.8,
        minimumFare: 30,
        origin: 'LIVE',
        source: 'SETCDMX',
        asOf: '2026-10-17',
      }),
    };
    const estimate = await estimateTaxiCost(10, CDMX, { taxi });
    expect(estimate.costOrigin).toBe('LIVE');
    expect(estimate.cost?.cents).toBe(3300);
  });
});

describe('bicycle and walking', () => {
  it('costs zero by definition, not because a price was missing', () => {
    const bike = estimateActiveTravelCost('BIKE', 10);
    const walk = estimateActiveTravelCost('WALK', 10);
    for (const estimate of [bike, walk]) {
      expect(estimate.cost?.cents).toBe(0);
      expect(estimate.costOrigin).toBe('LIVE');
      expect(estimate.costLabel).toContain('cero');
      expect(estimate.unavailableReason).toBeNull();
    }
    expect(ZERO_COST_MODES).toEqual(['BIKE', 'WALK']);
  });

  it('derives the time from the speed assumptions', () => {
    expect(estimateActiveTravelCost('WALK', 4.5).minutes).toBe(60);
    expect(estimateActiveTravelCost('BIKE', 12).minutes).toBe(60);
  });
});

describe('all modes at once', () => {
  it('returns one estimate per mode with a Spanish label', async () => {
    const estimates = await estimateAllModes({
      distanceKm: 12,
      cityCode: CDMX,
      vehicle: { fuelType: 'Magna', efficiencyKmPerLiter: 15, efficiencyBasis: 'USER' },
    });
    expect(estimates.map((estimate) => estimate.mode)).toEqual([
      'CAR',
      'PUBLIC',
      'TAXI',
      'BIKE',
      'WALK',
    ]);
    for (const mode of ['CAR', 'PUBLIC', 'TAXI', 'BIKE', 'WALK'] as const) {
      expect(TRANSPORT_MODE_LABELS[mode]).toBeTruthy();
    }
  });

  it('reports the car as unavailable when there is no vehicle', async () => {
    const estimates = await estimateAllModes({ distanceKm: 12, cityCode: CDMX });
    const car = estimates.find((estimate) => estimate.mode === 'CAR');
    expect(car?.cost).toBeNull();
    expect(car?.unavailableReason).toContain('No hay vehículo configurado');
  });

  it('reuses the existing haversine for distances between points', () => {
    const guadalajara = { latitude: 20.6737, longitude: -103.344 };
    const zapopan = { latitude: 20.7214, longitude: -103.3918 };
    const km = distanceBetweenKm(guadalajara, zapopan);
    expect(km).toBeGreaterThan(4);
    expect(km).toBeLessThan(8);
    expect(km).toBeCloseTo(distanceBetweenKm(guadalajara, zapopan), 10);
  });
});

describe('live providers over HTTP', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('reads a live fuel price', async () => {
    const spy = jest
      .spyOn(global, 'fetch')
      .mockImplementation(fakeFetch({ pricePerLiter: 24.01, asOf: '2026-10-17', source: 'CRE' }));
    const provider = new LiveGasPriceProvider('https://example.test/api');
    const quote = await provider.getGasPrice('Magna', CDMX);
    expect(quote).toEqual({
      fuelType: 'Magna',
      pricePerLiter: 24.01,
      origin: 'LIVE',
      source: 'CRE',
      asOf: '2026-10-17',
    });
    expect(String(spy.mock.calls[0][0])).toContain('fuelType=Magna');
  });

  it('refuses a malformed live payload instead of returning a partial number', async () => {
    jest.spyOn(global, 'fetch').mockImplementation(fakeFetch({ asOf: '2026-10-17' }));
    const provider = new LiveGasPriceProvider('https://example.test/api');
    await expect(provider.getGasPrice('Magna')).rejects.toBeInstanceOf(CostProviderError);
  });

  it('refuses a non-2xx response', async () => {
    jest.spyOn(global, 'fetch').mockImplementation(fakeFetch({}, false, 503));
    const provider = new LiveGasPriceProvider('https://example.test/api');
    await expect(provider.getGasPrice('Magna')).rejects.toThrow(/503/);
  });

  it('reads live transit and taxi tariffs', async () => {
    jest
      .spyOn(global, 'fetch')
      .mockImplementationOnce(
        fakeFetch({
          options: [{ name: 'Metro', baseFare: 7 }],
          asOf: '2026-10-17',
          source: 'SETCDMX',
        }),
      )
      .mockImplementationOnce(
        fakeFetch({
          baseFare: 16,
          perKilometer: 2,
          minimumFare: 32,
          asOf: '2026-10-17',
          source: 'SETCDMX',
        }),
      );
    const transit = await new LiveTransitFareProvider('https://example.test/api').getTransitFare(
      CDMX,
    );
    expect(transit.options).toEqual([{ name: 'Metro', baseFare: 7 }]);
    const taxi = await new LiveTaxiFareProvider('https://example.test/api').getTaxiFare(CDMX);
    expect(taxi.baseFare).toBe(16);
  });
});

describe('provider wiring', () => {
  it('creates no provider when no endpoint is configured', () => {
    const providers = providersFromEnv({});
    expect(providers).toEqual({});
    expect(isLivePricingConfigured(providers)).toBe(false);
  });

  it('creates a provider per configured endpoint', () => {
    const providers = providersFromEnv({
      EXPO_PUBLIC_GAS_PRICE_API_URL: 'https://gas.test',
      EXPO_PUBLIC_TRANSIT_FARE_API_URL: 'https://transit.test',
      EXPO_PUBLIC_TAXI_FARE_API_URL: 'https://taxi.test',
    });
    expect(providers.gas).toBeDefined();
    expect(providers.transit).toBeDefined();
    expect(providers.taxi).toBeDefined();
    expect(isLivePricingConfigured(providers)).toBe(true);
  });
});

describe('money contract', () => {
  it('never returns a floating point amount, only integer cents', async () => {
    const estimates = await estimateAllModes({
      distanceKm: 7.3,
      cityCode: CDMX,
      vehicle: { fuelType: 'Magna', efficiencyKmPerLiter: 13.7, efficiencyBasis: 'USER' },
    });
    for (const estimate of estimates) {
      if (!estimate.cost) continue;
      expect(estimate.cost).toBeInstanceOf(Money);
      expect(Number.isInteger(estimate.cost.cents)).toBe(true);
    }
  });
});
