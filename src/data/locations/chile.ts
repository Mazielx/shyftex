/**
 * Chile — administrative divisions and principal cities.
 *
 * Subdivision codes and names: ISO 3166-2, as distributed in the world_countries
 * dataset (https://raw.githubusercontent.com/stefangabos/world_countries/master/data/subdivisions/subdivisions.json). Retrieved 2026-10-17.
 * Cities: curated list of real principal cities per subdivision (the capital plus
 *   the largest urban centres). This is NOT an exhaustive gazetteer — the picker
 *   labels the list accordingly. Each `code` is a slug derived from the city name,
 *   used as an app-local identifier; it is not an official code.
 * 16 regiones (ISO 3166-2:CL).
 */

import type { LocationDataset } from './types';

export const CHILE: LocationDataset = {
  coverage: 'PRINCIPAL_CITIES',
  source: {
    name: 'ISO 3166-2 (subdivisions) + curated principal cities',
    url: 'https://raw.githubusercontent.com/stefangabos/world_countries/master/data/subdivisions/subdivisions.json',
    asOf: '2026-10-17',
    notes: 'Divisiones completas segun ISO 3166-2; solo ciudades principales por division.',
  },
  country: {
    code: 'CL',
    name: 'Chile',
    regions: [
    { code: 'CL-AI', name: 'Aisén del General Carlos Ibañez del Campo', cities: [{ code: 'coyhaique', name: 'Coyhaique' }, { code: 'puerto-aysen', name: 'Puerto Aysén' }] },
    { code: 'CL-AN', name: 'Antofagasta', cities: [{ code: 'antofagasta', name: 'Antofagasta' }, { code: 'calama', name: 'Calama' }, { code: 'mejillones', name: 'Mejillones' }, { code: 'tocopilla', name: 'Tocopilla' }] },
    { code: 'CL-AP', name: 'Arica y Parinacota', cities: [{ code: 'arica', name: 'Arica' }, { code: 'putre', name: 'Putre' }] },
    { code: 'CL-AR', name: 'La Araucanía', cities: [{ code: 'temuco', name: 'Temuco' }, { code: 'villarrica', name: 'Villarrica' }, { code: 'angol', name: 'Angol' }, { code: 'pucon', name: 'Pucón' }] },
    { code: 'CL-AT', name: 'Atacama', cities: [{ code: 'copiapo', name: 'Copiapó' }, { code: 'vallenar', name: 'Vallenar' }, { code: 'chanaral', name: 'Chañaral' }] },
    { code: 'CL-BI', name: 'Biobío', cities: [{ code: 'concepcion', name: 'Concepción' }, { code: 'talcahuano', name: 'Talcahuano' }, { code: 'los-angeles', name: 'Los Ángeles' }, { code: 'coronel', name: 'Coronel' }, { code: 'lota', name: 'Lota' }] },
    { code: 'CL-CO', name: 'Coquimbo', cities: [{ code: 'la-serena', name: 'La Serena' }, { code: 'coquimbo', name: 'Coquimbo' }, { code: 'ovalle', name: 'Ovalle' }, { code: 'illapel', name: 'Illapel' }] },
    { code: 'CL-LI', name: 'Libertador General Bernardo O\'Higgins', cities: [{ code: 'rancagua', name: 'Rancagua' }, { code: 'san-fernando', name: 'San Fernando' }, { code: 'rengo', name: 'Rengo' }, { code: 'san-vicente', name: 'San Vicente' }] },
    { code: 'CL-LL', name: 'Los Lagos', cities: [{ code: 'puerto-montt', name: 'Puerto Montt' }, { code: 'osorno', name: 'Osorno' }, { code: 'castro', name: 'Castro' }, { code: 'ancud', name: 'Ancud' }, { code: 'puerto-varas', name: 'Puerto Varas' }] },
    { code: 'CL-LR', name: 'Los Ríos', cities: [{ code: 'valdivia', name: 'Valdivia' }, { code: 'la-union', name: 'La Unión' }, { code: 'rio-bueno', name: 'Río Bueno' }] },
    { code: 'CL-MA', name: 'Magallanes', cities: [{ code: 'punta-arenas', name: 'Punta Arenas' }, { code: 'puerto-natales', name: 'Puerto Natales' }] },
    { code: 'CL-ML', name: 'Maule', cities: [{ code: 'talca', name: 'Talca' }, { code: 'curico', name: 'Curicó' }, { code: 'linares', name: 'Linares' }, { code: 'constitucion', name: 'Constitución' }] },
    { code: 'CL-NB', name: 'Ñuble', cities: [{ code: 'chillan-viejo', name: 'Chillán Viejo' }, { code: 'bulnes', name: 'Bulnes' }, { code: 'san-carlos', name: 'San Carlos' }] },
    { code: 'CL-RM', name: 'Región Metropolitana de Santiago', cities: [{ code: 'santiago', name: 'Santiago' }, { code: 'maipu', name: 'Maipú' }, { code: 'puente-alto', name: 'Puente Alto' }, { code: 'las-condes', name: 'Las Condes' }, { code: 'la-florida', name: 'La Florida' }, { code: 'quilicura', name: 'Quilicura' }] },
    { code: 'CL-TA', name: 'Tarapacá', cities: [{ code: 'iquique', name: 'Iquique' }, { code: 'pozo-almonte', name: 'Pozo Almonte' }, { code: 'pica', name: 'Pica' }] },
    { code: 'CL-VS', name: 'Valparaíso', cities: [{ code: 'valparaiso', name: 'Valparaíso' }, { code: 'vina-del-mar', name: 'Viña del Mar' }, { code: 'quilpue', name: 'Quilpué' }, { code: 'san-antonio', name: 'San Antonio' }, { code: 'quillota', name: 'Quillota' }] },
    ],
  },
};
