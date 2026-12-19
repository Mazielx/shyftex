/**
 * España — administrative divisions and principal cities.
 *
 * Subdivision codes and names: ISO 3166-2, as distributed in the world_countries
 * dataset (https://raw.githubusercontent.com/stefangabos/world_countries/master/data/subdivisions/subdivisions.json). Retrieved 2026-10-17.
 * Cities: curated list of real principal cities per subdivision (the capital plus
 *   the largest urban centres). This is NOT an exhaustive gazetteer — the picker
 *   labels the list accordingly. Each `code` is a slug derived from the city name,
 *   used as an app-local identifier; it is not an official code.
 * 17 comunidades autónomas más Ceuta y Melilla (ISO 3166-2:ES).
 */

import type { LocationDataset } from './types';

export const SPAIN: LocationDataset = {
  coverage: 'PRINCIPAL_CITIES',
  source: {
    name: 'ISO 3166-2 (subdivisions) + curated principal cities',
    url: 'https://raw.githubusercontent.com/stefangabos/world_countries/master/data/subdivisions/subdivisions.json',
    asOf: '2026-10-17',
    notes: 'Divisiones completas segun ISO 3166-2; solo ciudades principales por division.',
  },
  country: {
    code: 'ES',
    name: 'España',
    regions: [
    { code: 'ES-AN', name: 'Andalucía', cities: [{ code: 'sevilla', name: 'Sevilla' }, { code: 'malaga', name: 'Málaga' }, { code: 'cordoba', name: 'Córdoba' }, { code: 'granada', name: 'Granada' }, { code: 'algeciras', name: 'Algeciras' }, { code: 'cadiz', name: 'Cádiz' }, { code: 'jaen', name: 'Jaén' }, { code: 'huelva', name: 'Huelva' }] },
    { code: 'ES-AR', name: 'Aragón', cities: [{ code: 'zaragoza', name: 'Zaragoza' }, { code: 'huesca', name: 'Huesca' }, { code: 'teruel', name: 'Teruel' }, { code: 'calatayud', name: 'Calatayud' }] },
    { code: 'ES-AS', name: 'Asturias, Principado de', cities: [{ code: 'oviedo', name: 'Oviedo' }, { code: 'gijon', name: 'Gijón' }, { code: 'aviles', name: 'Avilés' }, { code: 'langreo', name: 'Langreo' }] },
    { code: 'ES-CB', name: 'Cantabria', cities: [{ code: 'santander', name: 'Santander' }, { code: 'torrelavega', name: 'Torrelavega' }, { code: 'castro-urdiales', name: 'Castro Urdiales' }] },
    { code: 'ES-CE', name: 'Ceuta', cities: [{ code: 'ceuta', name: 'Ceuta' }] },
    { code: 'ES-CL', name: 'Castilla y León', cities: [{ code: 'valladolid', name: 'Valladolid' }, { code: 'leon', name: 'León' }, { code: 'burgos', name: 'Burgos' }, { code: 'salamanca', name: 'Salamanca' }, { code: 'zamora', name: 'Zamora' }, { code: 'ponferrada', name: 'Ponferrada' }] },
    { code: 'ES-CM', name: 'Castilla-La Mancha', cities: [{ code: 'toledo', name: 'Toledo' }, { code: 'albacete', name: 'Albacete' }, { code: 'ciudad-real', name: 'Ciudad Real' }, { code: 'cuenca', name: 'Cuenca' }, { code: 'guadalajara', name: 'Guadalajara' }] },
    { code: 'ES-CN', name: 'Canarias', cities: [{ code: 'las-palmas-de-gran-canaria', name: 'Las Palmas de Gran Canaria' }, { code: 'santa-cruz-de-tenerife', name: 'Santa Cruz de Tenerife' }, { code: 'la-laguna', name: 'La Laguna' }, { code: 'arrecife', name: 'Arrecife' }] },
    { code: 'ES-CT', name: 'Catalunya', cities: [{ code: 'barcelona', name: 'Barcelona' }, { code: 'girona', name: 'Girona' }, { code: 'lleida', name: 'Lleida' }, { code: 'tarragona', name: 'Tarragona' }, { code: 'sabadell', name: 'Sabadell' }, { code: 'badalona', name: 'Badalona' }] },
    { code: 'ES-EX', name: 'Extremadura', cities: [{ code: 'badajoz', name: 'Badajoz' }, { code: 'caceres', name: 'Cáceres' }, { code: 'merida', name: 'Mérida' }, { code: 'plasencia', name: 'Plasencia' }] },
    { code: 'ES-GA', name: 'Galicia', cities: [{ code: 'santiago-de-compostela', name: 'Santiago de Compostela' }, { code: 'a-coruna', name: 'A Coruña' }, { code: 'vigo', name: 'Vigo' }, { code: 'ourense', name: 'Ourense' }, { code: 'lugo', name: 'Lugo' }, { code: 'pontevedra', name: 'Pontevedra' }] },
    { code: 'ES-IB', name: 'Illes Balears', cities: [{ code: 'palma', name: 'Palma' }, { code: 'manacor', name: 'Manacor' }, { code: 'eivissa', name: 'Eivissa' }, { code: 'inca', name: 'Inca' }] },
    { code: 'ES-MC', name: 'Murcia, Región de', cities: [{ code: 'murcia', name: 'Murcia' }, { code: 'cartagena', name: 'Cartagena' }, { code: 'lorca', name: 'Lorca' }, { code: 'molina-de-segura', name: 'Molina de Segura' }] },
    { code: 'ES-MD', name: 'Madrid, Comunidad de', cities: [{ code: 'madrid', name: 'Madrid' }, { code: 'alcala-de-henares', name: 'Alcalá de Henares' }, { code: 'mostoles', name: 'Móstoles' }, { code: 'getafe', name: 'Getafe' }, { code: 'leganes', name: 'Leganés' }] },
    { code: 'ES-ML', name: 'Melilla', cities: [{ code: 'melilla', name: 'Melilla' }] },
    { code: 'ES-NC', name: 'Navarra, Comunidad Foral de', cities: [{ code: 'pamplona', name: 'Pamplona' }, { code: 'tudela', name: 'Tudela' }, { code: 'estella', name: 'Estella' }] },
    { code: 'ES-PV', name: 'País Vasco', cities: [{ code: 'bilbao', name: 'Bilbao' }, { code: 'vitoria-gasteiz', name: 'Vitoria-Gasteiz' }, { code: 'san-sebastian', name: 'San Sebastián' }, { code: 'getxo', name: 'Getxo' }, { code: 'irun', name: 'Irún' }] },
    { code: 'ES-RI', name: 'La Rioja', cities: [{ code: 'logrono', name: 'Logroño' }, { code: 'calahorra', name: 'Calahorra' }, { code: 'haro', name: 'Haro' }] },
    { code: 'ES-VC', name: 'Valenciana, Comunidad', cities: [{ code: 'valencia', name: 'Valencia' }, { code: 'alicante', name: 'Alicante' }, { code: 'castellon-de-la-plana', name: 'Castellón de la Plana' }, { code: 'elche', name: 'Elche' }, { code: 'torrevieja', name: 'Torrevieja' }] },
    ],
  },
};
