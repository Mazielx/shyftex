/**
 * Expands the compact rows of a generated dataset into the public shape.
 *
 * Kept separate from the data files so a malformed row fails in one obvious place
 * instead of silently producing a picker entry with an empty name.
 */

import type { LocationRegion, RegionRow } from './types';

function isNonEmpty(value: string): boolean {
  return value.trim().length > 0;
}

export function buildRegions(rows: readonly RegionRow[]): readonly LocationRegion[] {
  return rows.map(([code, name, municipalities]) => {
    if (!isNonEmpty(code) || !isNonEmpty(name)) {
      throw new Error(`Location dataset row is missing a region code or name: ${code}`);
    }

    const cities = municipalities.map(([cityCode, cityName]) => {
      if (!isNonEmpty(cityCode) || !isNonEmpty(cityName)) {
        throw new Error(`Region ${code} has a municipality row with no code or name`);
      }
      return { code: cityCode, name: cityName };
    });

    return { code, name, cities };
  });
}