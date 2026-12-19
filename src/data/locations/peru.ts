/**
 * Perú — administrative divisions and principal cities.
 *
 * Subdivision codes and names: ISO 3166-2, as distributed in the world_countries
 * dataset (https://raw.githubusercontent.com/stefangabos/world_countries/master/data/subdivisions/subdivisions.json). Retrieved 2026-10-17.
 * Cities: curated list of real principal cities per subdivision (the capital plus
 *   the largest urban centres). This is NOT an exhaustive gazetteer — the picker
 *   labels the list accordingly. Each `code` is a slug derived from the city name,
 *   used as an app-local identifier; it is not an official code.
 * 25 regiones más la Municipalidad Metropolitana de Lima (ISO 3166-2:PE).
 */

import type { LocationDataset } from './types';

export const PERU: LocationDataset = {
  coverage: 'PRINCIPAL_CITIES',
  source: {
    name: 'ISO 3166-2 (subdivisions) + curated principal cities',
    url: 'https://raw.githubusercontent.com/stefangabos/world_countries/master/data/subdivisions/subdivisions.json',
    asOf: '2026-10-17',
    notes: 'Divisiones completas segun ISO 3166-2; solo ciudades principales por division.',
  },
  country: {
    code: 'PE',
    name: 'Perú',
    regions: [
    { code: 'PE-AMA', name: 'Amazonas', cities: [{ code: 'chachapoyas', name: 'Chachapoyas' }, { code: 'bongara', name: 'Bongará' }] },
    { code: 'PE-ANC', name: 'Ancash', cities: [{ code: 'huaraz', name: 'Huaraz' }, { code: 'chimbote', name: 'Chimbote' }, { code: 'casma', name: 'Casma' }] },
    { code: 'PE-APU', name: 'Apurímac', cities: [{ code: 'abancay', name: 'Abancay' }, { code: 'andahuaylas', name: 'Andahuaylas' }] },
    { code: 'PE-ARE', name: 'Arequipa', cities: [{ code: 'arequipa', name: 'Arequipa' }, { code: 'mollendo', name: 'Mollendo' }, { code: 'camana', name: 'Camaná' }, { code: 'chivay', name: 'Chivay' }] },
    { code: 'PE-AYA', name: 'Ayacucho', cities: [{ code: 'ayacucho', name: 'Ayacucho' }, { code: 'huanta', name: 'Huanta' }] },
    { code: 'PE-CAJ', name: 'Cajamarca', cities: [{ code: 'cajamarca', name: 'Cajamarca' }, { code: 'jaen', name: 'Jaén' }, { code: 'chota', name: 'Chota' }, { code: 'cutervo', name: 'Cutervo' }] },
    { code: 'PE-CAL', name: 'El Callao', cities: [{ code: 'callao', name: 'Callao' }, { code: 'bellavista', name: 'Bellavista' }] },
    { code: 'PE-CUS', name: 'Cusco', cities: [{ code: 'cusco', name: 'Cusco' }, { code: 'urubamba', name: 'Urubamba' }, { code: 'quillabamba', name: 'Quillabamba' }, { code: 'calca', name: 'Calca' }] },
    { code: 'PE-HUC', name: 'Huánuco', cities: [{ code: 'huanuco', name: 'Huánuco' }, { code: 'tingo-maria', name: 'Tingo María' }, { code: 'la-union', name: 'La Unión' }] },
    { code: 'PE-HUV', name: 'Huancavelica', cities: [{ code: 'huancavelica', name: 'Huancavelica' }, { code: 'pampanga', name: 'Pampanga' }] },
    { code: 'PE-ICA', name: 'Ica', cities: [{ code: 'ica', name: 'Ica' }, { code: 'chincha-alta', name: 'Chincha Alta' }, { code: 'pisco', name: 'Pisco' }, { code: 'nazca', name: 'Nazca' }] },
    { code: 'PE-JUN', name: 'Junín', cities: [{ code: 'huancayo', name: 'Huancayo' }, { code: 'la-oroya', name: 'La Oroya' }, { code: 'tarma', name: 'Tarma' }, { code: 'jauja', name: 'Jauja' }, { code: 'chanchamayo', name: 'Chanchamayo' }] },
    { code: 'PE-LAL', name: 'La Libertad', cities: [{ code: 'trujillo', name: 'Trujillo' }, { code: 'chepen', name: 'Chepén' }, { code: 'pacasmayo', name: 'Pacasmayo' }] },
    { code: 'PE-LAM', name: 'Lambayeque', cities: [{ code: 'chiclayo', name: 'Chiclayo' }, { code: 'lambayeque', name: 'Lambayeque' }, { code: 'ferrenafe', name: 'Ferreñafe' }] },
    { code: 'PE-LIM', name: 'Lima', cities: [{ code: 'huacho', name: 'Huacho' }, { code: 'barranca', name: 'Barranca' }, { code: 'canete', name: 'Cañete' }] },
    { code: 'PE-LMA', name: 'Municipalidad Metropolitana de Lima', cities: [{ code: 'lima', name: 'Lima' }, { code: 'miraflores', name: 'Miraflores' }, { code: 'san-isidro', name: 'San Isidro' }, { code: 'barranco', name: 'Barranco' }, { code: 'surco', name: 'Surco' }] },
    { code: 'PE-LOR', name: 'Loreto', cities: [{ code: 'iquitos', name: 'Iquitos' }, { code: 'yurimaguas', name: 'Yurimaguas' }, { code: 'nauta', name: 'Nauta' }] },
    { code: 'PE-MDD', name: 'Madre de Dios', cities: [{ code: 'puerto-maldonado', name: 'Puerto Maldonado' }] },
    { code: 'PE-MOQ', name: 'Moquegua', cities: [{ code: 'moquegua', name: 'Moquegua' }, { code: 'ilo', name: 'Ilo' }] },
    { code: 'PE-PAS', name: 'Pasco', cities: [{ code: 'cerro-de-pasco', name: 'Cerro de Pasco' }, { code: 'huayllay', name: 'Huayllay' }] },
    { code: 'PE-PIU', name: 'Piura', cities: [{ code: 'piura', name: 'Piura' }, { code: 'sullana', name: 'Sullana' }, { code: 'talara', name: 'Talara' }, { code: 'paita', name: 'Paita' }] },
    { code: 'PE-PUN', name: 'Puno', cities: [{ code: 'puno', name: 'Puno' }, { code: 'juliaca', name: 'Juliaca' }, { code: 'ilave', name: 'Ilave' }] },
    { code: 'PE-SAM', name: 'San Martín', cities: [{ code: 'moyobamba', name: 'Moyobamba' }, { code: 'tarapoto', name: 'Tarapoto' }, { code: 'juanjui', name: 'Juanjuí' }] },
    { code: 'PE-TAC', name: 'Tacna', cities: [{ code: 'tacna', name: 'Tacna' }, { code: 'tarata', name: 'Tarata' }] },
    { code: 'PE-TUM', name: 'Tumbes', cities: [{ code: 'tumbes', name: 'Tumbes' }, { code: 'zarumilla', name: 'Zarumilla' }] },
    { code: 'PE-UCA', name: 'Ucayali', cities: [{ code: 'pucallpa', name: 'Pucallpa' }, { code: 'atalaya', name: 'Atalaya' }] },
    ],
  },
};
