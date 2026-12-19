/**
 * Argentina — administrative divisions and principal cities.
 *
 * Subdivision codes and names: ISO 3166-2, as distributed in the world_countries
 * dataset (https://raw.githubusercontent.com/stefangabos/world_countries/master/data/subdivisions/subdivisions.json). Retrieved 2026-10-17.
 * Cities: curated list of real principal cities per subdivision (the capital plus
 *   the largest urban centres). This is NOT an exhaustive gazetteer — the picker
 *   labels the list accordingly. Each `code` is a slug derived from the city name,
 *   used as an app-local identifier; it is not an official code.
 * 23 provincias y la Ciudad Autónoma de Buenos Aires (ISO 3166-2:AR).
 */

import type { LocationDataset } from './types';

export const ARGENTINA: LocationDataset = {
  coverage: 'PRINCIPAL_CITIES',
  source: {
    name: 'ISO 3166-2 (subdivisions) + curated principal cities',
    url: 'https://raw.githubusercontent.com/stefangabos/world_countries/master/data/subdivisions/subdivisions.json',
    asOf: '2026-10-17',
    notes: 'Divisiones completas segun ISO 3166-2; solo ciudades principales por division.',
  },
  country: {
    code: 'AR',
    name: 'Argentina',
    regions: [
    { code: 'AR-A', name: 'Salta', cities: [{ code: 'salta', name: 'Salta' }, { code: 'san-ramon-de-la-nueva-oran', name: 'San Ramón de la Nueva Orán' }, { code: 'tartagal', name: 'Tartagal' }] },
    { code: 'AR-B', name: 'Buenos Aires', cities: [{ code: 'la-plata', name: 'La Plata' }, { code: 'mar-del-plata', name: 'Mar del Plata' }, { code: 'bahia-blanca', name: 'Bahía Blanca' }, { code: 'tandil', name: 'Tandil' }, { code: 'olavarria', name: 'Olavarría' }, { code: 'san-nicolas', name: 'San Nicolás' }] },
    { code: 'AR-C', name: 'Ciudad Autónoma de Buenos Aires', cities: [{ code: 'buenos-aires', name: 'Buenos Aires' }] },
    { code: 'AR-D', name: 'San Luis', cities: [{ code: 'san-luis', name: 'San Luis' }, { code: 'villa-mercedes', name: 'Villa Mercedes' }] },
    { code: 'AR-E', name: 'Entre Ríos', cities: [{ code: 'parana', name: 'Paraná' }, { code: 'concordia', name: 'Concordia' }, { code: 'gualeguaychu', name: 'Gualeguaychú' }] },
    { code: 'AR-F', name: 'La Rioja', cities: [{ code: 'la-rioja', name: 'La Rioja' }, { code: 'chilecito', name: 'Chilecito' }] },
    { code: 'AR-G', name: 'Santiago del Estero', cities: [{ code: 'santiago-del-estero', name: 'Santiago del Estero' }, { code: 'la-banda', name: 'La Banda' }] },
    { code: 'AR-H', name: 'Chaco', cities: [{ code: 'resistencia', name: 'Resistencia' }, { code: 'presidencia-roque-saenz-pena', name: 'Presidencia Roque Sáenz Peña' }, { code: 'villa-angela', name: 'Villa Ángela' }] },
    { code: 'AR-J', name: 'San Juan', cities: [{ code: 'san-juan', name: 'San Juan' }, { code: 'rawson', name: 'Rawson' }] },
    { code: 'AR-K', name: 'Catamarca', cities: [{ code: 'san-fernando-del-valle-de-catamarca', name: 'San Fernando del Valle de Catamarca' }, { code: 'belen', name: 'Belén' }] },
    { code: 'AR-L', name: 'La Pampa', cities: [{ code: 'santa-rosa', name: 'Santa Rosa' }, { code: 'general-pico', name: 'General Pico' }] },
    { code: 'AR-M', name: 'Mendoza', cities: [{ code: 'mendoza', name: 'Mendoza' }, { code: 'san-rafael', name: 'San Rafael' }, { code: 'godoy-cruz', name: 'Godoy Cruz' }, { code: 'maipu', name: 'Maipú' }] },
    { code: 'AR-N', name: 'Misiones', cities: [{ code: 'posadas', name: 'Posadas' }, { code: 'obera', name: 'Oberá' }] },
    { code: 'AR-P', name: 'Formosa', cities: [{ code: 'formosa', name: 'Formosa' }, { code: 'clorinda', name: 'Clorinda' }] },
    { code: 'AR-Q', name: 'Neuquén', cities: [{ code: 'neuquen', name: 'Neuquén' }, { code: 'san-martin-de-los-andes', name: 'San Martín de los Andes' }, { code: 'cutral-co', name: 'Cutral Có' }, { code: 'zapala', name: 'Zapala' }] },
    { code: 'AR-R', name: 'Río Negro', cities: [{ code: 'viedma', name: 'Viedma' }, { code: 'san-carlos-de-bariloche', name: 'San Carlos de Bariloche' }, { code: 'general-roca', name: 'General Roca' }] },
    { code: 'AR-S', name: 'Santa Fe', cities: [{ code: 'rosario', name: 'Rosario' }, { code: 'santa-fe', name: 'Santa Fe' }, { code: 'rafaela', name: 'Rafaela' }, { code: 'venado-tuerto', name: 'Venado Tuerto' }] },
    { code: 'AR-T', name: 'Tucumán', cities: [{ code: 'san-miguel-de-tucuman', name: 'San Miguel de Tucumán' }, { code: 'concepcion', name: 'Concepción' }, { code: 'yerba-buena', name: 'Yerba Buena' }] },
    { code: 'AR-U', name: 'Chubut', cities: [{ code: 'comodoro-rivadavia', name: 'Comodoro Rivadavia' }, { code: 'trelew', name: 'Trelew' }, { code: 'puerto-madryn', name: 'Puerto Madryn' }, { code: 'esquel', name: 'Esquel' }] },
    { code: 'AR-V', name: 'Tierra del Fuego', cities: [{ code: 'ushuaia', name: 'Ushuaia' }, { code: 'rio-grande', name: 'Río Grande' }] },
    { code: 'AR-W', name: 'Corrientes', cities: [{ code: 'corrientes', name: 'Corrientes' }, { code: 'goya', name: 'Goya' }, { code: 'paso-de-los-libres', name: 'Paso de los Libres' }] },
    { code: 'AR-X', name: 'Córdoba', cities: [{ code: 'cordoba', name: 'Córdoba' }, { code: 'villa-maria', name: 'Villa María' }, { code: 'rio-cuarto', name: 'Río Cuarto' }, { code: 'san-francisco', name: 'San Francisco' }, { code: 'villa-carlos-paz', name: 'Villa Carlos Paz' }] },
    { code: 'AR-Y', name: 'Jujuy', cities: [{ code: 'san-salvador-de-jujuy', name: 'San Salvador de Jujuy' }, { code: 'palpala', name: 'Palpalá' }] },
    { code: 'AR-Z', name: 'Santa Cruz', cities: [{ code: 'rio-gallegos', name: 'Río Gallegos' }, { code: 'caleta-olivia', name: 'Caleta Olivia' }, { code: 'el-calafate', name: 'El Calafate' }, { code: 'pico-truncado', name: 'Pico Truncado' }] },
    ],
  },
};
