/**
 * Registry of the location datasets bundled with the app.
 *
 * Every entry carries its own provenance (`source`) so the picker can tell the
 * user what it is looking at and how old it is. Mexico is the complete official
 * INEGI catalog; the other countries have complete subdivisions (ISO 3166-2) and
 * principal cities only.
 *
 * Bump LOCATION_DATASET_VERSION whenever a dataset changes, so a stored
 * selection can be re-resolved or reported as outdated.
 */

import type { LocationDataset } from './types';
import { MEXICO } from './mexico';
import { COLOMBIA } from './colombia';
import { ARGENTINA } from './argentina';
import { CHILE } from './chile';
import { PERU } from './peru';
import { SPAIN } from './spain';
import { UNITED_STATES } from './unitedStates';

export const LOCATION_DATASET_VERSION = '2026-10-17';

export const LOCATION_DATASETS: readonly LocationDataset[] = [
  MEXICO,
  COLOMBIA,
  ARGENTINA,
  CHILE,
  PERU,
  SPAIN,
  UNITED_STATES,
];

export const DEFAULT_COUNTRY_CODE = MEXICO.country.code;