/**
 * Colombia — administrative divisions and principal cities.
 *
 * Subdivision codes and names: ISO 3166-2, as distributed in the world_countries
 * dataset (https://raw.githubusercontent.com/stefangabos/world_countries/master/data/subdivisions/subdivisions.json). Retrieved 2026-10-17.
 * Cities: curated list of real principal cities per subdivision (the capital plus
 *   the largest urban centres). This is NOT an exhaustive gazetteer — the picker
 *   labels the list accordingly. Each `code` is a slug derived from the city name,
 *   used as an app-local identifier; it is not an official code.
 * 32 departamentos y el Distrito Capital de Bogotá (ISO 3166-2:CO).
 */

import type { LocationDataset } from './types';

export const COLOMBIA: LocationDataset = {
  coverage: 'PRINCIPAL_CITIES',
  source: {
    name: 'ISO 3166-2 (subdivisions) + curated principal cities',
    url: 'https://raw.githubusercontent.com/stefangabos/world_countries/master/data/subdivisions/subdivisions.json',
    asOf: '2026-10-17',
    notes: 'Divisiones completas segun ISO 3166-2; solo ciudades principales por division.',
  },
  country: {
    code: 'CO',
    name: 'Colombia',
    regions: [
    { code: 'CO-AMA', name: 'Amazonas', cities: [{ code: 'leticia', name: 'Leticia' }] },
    { code: 'CO-ANT', name: 'Antioquia', cities: [{ code: 'medellin', name: 'Medellín' }, { code: 'bello', name: 'Bello' }, { code: 'itagui', name: 'Itagüí' }, { code: 'envigado', name: 'Envigado' }, { code: 'apartado', name: 'Apartadó' }, { code: 'rionegro', name: 'Rionegro' }] },
    { code: 'CO-ARA', name: 'Arauca', cities: [{ code: 'arauca', name: 'Arauca' }] },
    { code: 'CO-ATL', name: 'Atlántico', cities: [{ code: 'barranquilla', name: 'Barranquilla' }, { code: 'soledad', name: 'Soledad' }] },
    { code: 'CO-BOL', name: 'Bolívar', cities: [{ code: 'cartagena-de-indias', name: 'Cartagena de Indias' }, { code: 'magangue', name: 'Magangué' }, { code: 'turbo', name: 'Turbo' }] },
    { code: 'CO-BOY', name: 'Boyacá', cities: [{ code: 'tunja', name: 'Tunja' }, { code: 'duitama', name: 'Duitama' }, { code: 'sogamoso', name: 'Sogamoso' }, { code: 'chiquinquira', name: 'Chiquinquirá' }] },
    { code: 'CO-CAL', name: 'Caldas', cities: [{ code: 'manizales', name: 'Manizales' }, { code: 'la-dorada', name: 'La Dorada' }, { code: 'chinchina', name: 'Chinchiná' }, { code: 'villamaria', name: 'Villamaría' }] },
    { code: 'CO-CAQ', name: 'Caquetá', cities: [{ code: 'florencia', name: 'Florencia' }] },
    { code: 'CO-CAS', name: 'Casanare', cities: [{ code: 'yopal', name: 'Yopal' }] },
    { code: 'CO-CAU', name: 'Cauca', cities: [{ code: 'cali', name: 'Cali' }, { code: 'palmira', name: 'Palmira' }, { code: 'popayan', name: 'Popayán' }, { code: 'buenaventura', name: 'Buenaventura' }] },
    { code: 'CO-CES', name: 'Cesar', cities: [{ code: 'valledupar', name: 'Valledupar' }, { code: 'aguachica', name: 'Aguachica' }] },
    { code: 'CO-CHO', name: 'Chocó', cities: [{ code: 'quibdo', name: 'Quibdó' }] },
    { code: 'CO-COR', name: 'Córdoba', cities: [{ code: 'monteria', name: 'Montería' }] },
    { code: 'CO-CUN', name: 'Cundinamarca', cities: [{ code: 'soacha', name: 'Soacha' }, { code: 'zipaquira', name: 'Zipaquirá' }, { code: 'facatativa', name: 'Facatativá' }, { code: 'chia', name: 'Chía' }, { code: 'girardot', name: 'Girardot' }] },
    { code: 'CO-DC', name: 'Distrito Capital de Bogotá', cities: [{ code: 'bogota', name: 'Bogotá' }] },
    { code: 'CO-GUA', name: 'Guainía', cities: [{ code: 'inirida', name: 'Inírida' }] },
    { code: 'CO-GUV', name: 'Guaviare', cities: [{ code: 'san-jose-del-guaviare', name: 'San José del Guaviare' }] },
    { code: 'CO-HUI', name: 'Huila', cities: [{ code: 'neiva', name: 'Neiva' }, { code: 'pitalito', name: 'Pitalito' }, { code: 'garzon', name: 'Garzón' }] },
    { code: 'CO-LAG', name: 'La Guajira', cities: [{ code: 'riohacha', name: 'Riohacha' }, { code: 'maicao', name: 'Maicao' }] },
    { code: 'CO-MAG', name: 'Magdalena', cities: [{ code: 'santa-marta', name: 'Santa Marta' }, { code: 'cienaga', name: 'Ciénaga' }] },
    { code: 'CO-MET', name: 'Meta', cities: [{ code: 'villavicencio', name: 'Villavicencio' }, { code: 'acacias', name: 'Acacías' }] },
    { code: 'CO-NAR', name: 'Nariño', cities: [{ code: 'pasto', name: 'Pasto' }, { code: 'tumaco', name: 'Tumaco' }] },
    { code: 'CO-NSA', name: 'Norte de Santander', cities: [{ code: 'cucuta', name: 'Cúcuta' }] },
    { code: 'CO-PUT', name: 'Putumayo', cities: [{ code: 'mocoa', name: 'Mocoa' }] },
    { code: 'CO-QUI', name: 'Quindío', cities: [{ code: 'armenia', name: 'Armenia' }, { code: 'calarca', name: 'Calarcá' }, { code: 'montenegro', name: 'Montenegro' }] },
    { code: 'CO-RIS', name: 'Risaralda', cities: [{ code: 'pereira', name: 'Pereira' }, { code: 'dosquebradas', name: 'Dosquebradas' }, { code: 'santa-rosa-de-cabal', name: 'Santa Rosa de Cabal' }] },
    { code: 'CO-SAN', name: 'Santander', cities: [{ code: 'bucaramanga', name: 'Bucaramanga' }, { code: 'floridablanca', name: 'Floridablanca' }, { code: 'barrancabermeja', name: 'Barrancabermeja' }, { code: 'giron', name: 'Girón' }] },
    { code: 'CO-SAP', name: 'San Andrés, Providencia y Santa Catalina', cities: [{ code: 'san-andres', name: 'San Andrés' }, { code: 'providencia', name: 'Providencia' }] },
    { code: 'CO-SUC', name: 'Sucre', cities: [{ code: 'sincelejo', name: 'Sincelejo' }] },
    { code: 'CO-TOL', name: 'Tolima', cities: [{ code: 'ibague', name: 'Ibagué' }, { code: 'espinal', name: 'Espinal' }] },
    { code: 'CO-VAC', name: 'Valle del Cauca', cities: [{ code: 'tulua', name: 'Tuluá' }, { code: 'buga', name: 'Buga' }, { code: 'cartago', name: 'Cartago' }, { code: 'yumbo', name: 'Yumbo' }, { code: 'candelaria', name: 'Candelaria' }] },
    { code: 'CO-VAU', name: 'Vaupés', cities: [{ code: 'mitu', name: 'Mitú' }] },
    { code: 'CO-VID', name: 'Vichada', cities: [{ code: 'puerto-carreno', name: 'Puerto Carreño' }] },
    ],
  },
};
