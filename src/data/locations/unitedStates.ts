/**
 * Estados Unidos — administrative divisions and principal cities.
 *
 * Subdivision codes and names: ISO 3166-2, as distributed in the world_countries
 * dataset (https://raw.githubusercontent.com/stefangabos/world_countries/master/data/subdivisions/subdivisions.json). Retrieved 2026-10-17.
 * Cities: curated list of real principal cities per subdivision (the capital plus
 *   the largest urban centres). This is NOT an exhaustive gazetteer — the picker
 *   labels the list accordingly. Each `code` is a slug derived from the city name,
 *   used as an app-local identifier; it is not an official code.
 * 50 estados más el Distrito de Columbia (ISO 3166-2:US). Se excluyen los territorios no incorporados.
 */

import type { LocationDataset } from './types';

export const UNITED_STATES: LocationDataset = {
  coverage: 'PRINCIPAL_CITIES',
  source: {
    name: 'ISO 3166-2 (subdivisions) + curated principal cities',
    url: 'https://raw.githubusercontent.com/stefangabos/world_countries/master/data/subdivisions/subdivisions.json',
    asOf: '2026-10-17',
    notes: 'Divisiones completas segun ISO 3166-2; solo ciudades principales por division.',
  },
  country: {
    code: 'US',
    name: 'Estados Unidos',
    regions: [
    { code: 'US-AL', name: 'Alabama', cities: [{ code: 'birmingham', name: 'Birmingham' }, { code: 'montgomery', name: 'Montgomery' }, { code: 'huntsville', name: 'Huntsville' }, { code: 'mobile', name: 'Mobile' }] },
    { code: 'US-AK', name: 'Alaska', cities: [{ code: 'anchorage', name: 'Anchorage' }, { code: 'fairbanks', name: 'Fairbanks' }, { code: 'juneau', name: 'Juneau' }, { code: 'sitka', name: 'Sitka' }, { code: 'ketchikan', name: 'Ketchikan' }] },
    { code: 'US-AZ', name: 'Arizona', cities: [{ code: 'phoenix', name: 'Phoenix' }, { code: 'tucson', name: 'Tucson' }, { code: 'mesa', name: 'Mesa' }, { code: 'scottsdale', name: 'Scottsdale' }, { code: 'tempe', name: 'Tempe' }] },
    { code: 'US-AR', name: 'Arkansas', cities: [{ code: 'little-rock', name: 'Little Rock' }, { code: 'fort-smith', name: 'Fort Smith' }, { code: 'fayetteville', name: 'Fayetteville' }, { code: 'springdale', name: 'Springdale' }] },
    { code: 'US-CA', name: 'California', cities: [{ code: 'los-angeles', name: 'Los Angeles' }, { code: 'san-diego', name: 'San Diego' }, { code: 'san-jose', name: 'San Jose' }, { code: 'san-francisco', name: 'San Francisco' }, { code: 'fresno', name: 'Fresno' }, { code: 'sacramento', name: 'Sacramento' }, { code: 'long-beach', name: 'Long Beach' }, { code: 'oakland', name: 'Oakland' }, { code: 'bakersfield', name: 'Bakersfield' }] },
    { code: 'US-CO', name: 'Colorado', cities: [{ code: 'denver', name: 'Denver' }, { code: 'colorado-springs', name: 'Colorado Springs' }, { code: 'aurora', name: 'Aurora' }, { code: 'fort-collins', name: 'Fort Collins' }, { code: 'boulder', name: 'Boulder' }] },
    { code: 'US-CT', name: 'Connecticut', cities: [{ code: 'bridgeport', name: 'Bridgeport' }, { code: 'new-haven', name: 'New Haven' }, { code: 'stamford', name: 'Stamford' }, { code: 'hartford', name: 'Hartford' }, { code: 'waterbury', name: 'Waterbury' }] },
    { code: 'US-DC', name: 'District of Columbia', cities: [{ code: 'washington', name: 'Washington' }] },
    { code: 'US-DE', name: 'Delaware', cities: [{ code: 'wilmington', name: 'Wilmington' }, { code: 'dover', name: 'Dover' }, { code: 'newark', name: 'Newark' }] },
    { code: 'US-FL', name: 'Florida', cities: [{ code: 'jacksonville', name: 'Jacksonville' }, { code: 'miami', name: 'Miami' }, { code: 'tampa', name: 'Tampa' }, { code: 'orlando', name: 'Orlando' }, { code: 'st-petersburg', name: 'St. Petersburg' }, { code: 'hialeah', name: 'Hialeah' }, { code: 'cape-coral', name: 'Cape Coral' }, { code: 'fort-lauderdale', name: 'Fort Lauderdale' }] },
    { code: 'US-GA', name: 'Georgia', cities: [{ code: 'atlanta', name: 'Atlanta' }, { code: 'augusta', name: 'Augusta' }, { code: 'columbus', name: 'Columbus' }, { code: 'savannah', name: 'Savannah' }, { code: 'athens', name: 'Athens' }] },
    { code: 'US-HI', name: 'Hawaii', cities: [{ code: 'honolulu', name: 'Honolulu' }, { code: 'hilo', name: 'Hilo' }, { code: 'kailua', name: 'Kailua' }, { code: 'kahului', name: 'Kahului' }] },
    { code: 'US-IA', name: 'Iowa', cities: [{ code: 'des-moines', name: 'Des Moines' }, { code: 'cedar-rapids', name: 'Cedar Rapids' }, { code: 'davenport', name: 'Davenport' }, { code: 'sioux-city', name: 'Sioux City' }] },
    { code: 'US-ID', name: 'Idaho', cities: [{ code: 'boise', name: 'Boise' }, { code: 'meridian', name: 'Meridian' }, { code: 'nampa', name: 'Nampa' }, { code: 'idaho-falls', name: 'Idaho Falls' }] },
    { code: 'US-IL', name: 'Illinois', cities: [{ code: 'chicago', name: 'Chicago' }, { code: 'aurora', name: 'Aurora' }, { code: 'joliet', name: 'Joliet' }, { code: 'naperville', name: 'Naperville' }, { code: 'rockford', name: 'Rockford' }, { code: 'springfield', name: 'Springfield' }] },
    { code: 'US-IN', name: 'Indiana', cities: [{ code: 'indianapolis', name: 'Indianapolis' }, { code: 'fort-wayne', name: 'Fort Wayne' }, { code: 'evansville', name: 'Evansville' }, { code: 'south-bend', name: 'South Bend' }, { code: 'bloomington', name: 'Bloomington' }] },
    { code: 'US-KS', name: 'Kansas', cities: [{ code: 'wichita', name: 'Wichita' }, { code: 'overland-park', name: 'Overland Park' }, { code: 'kansas-city', name: 'Kansas City' }, { code: 'topeka', name: 'Topeka' }, { code: 'olathe', name: 'Olathe' }] },
    { code: 'US-KY', name: 'Kentucky', cities: [{ code: 'louisville', name: 'Louisville' }, { code: 'lexington', name: 'Lexington' }, { code: 'bowling-green', name: 'Bowling Green' }, { code: 'owensboro', name: 'Owensboro' }] },
    { code: 'US-LA', name: 'Louisiana', cities: [{ code: 'new-orleans', name: 'New Orleans' }, { code: 'baton-rouge', name: 'Baton Rouge' }, { code: 'shreveport', name: 'Shreveport' }, { code: 'lafayette', name: 'Lafayette' }, { code: 'lake-charles', name: 'Lake Charles' }] },
    { code: 'US-MA', name: 'Massachusetts', cities: [{ code: 'boston', name: 'Boston' }, { code: 'worcester', name: 'Worcester' }, { code: 'springfield', name: 'Springfield' }, { code: 'cambridge', name: 'Cambridge' }, { code: 'lowell', name: 'Lowell' }] },
    { code: 'US-MD', name: 'Maryland', cities: [{ code: 'baltimore', name: 'Baltimore' }, { code: 'columbia', name: 'Columbia' }, { code: 'silver-spring', name: 'Silver Spring' }, { code: 'annapolis', name: 'Annapolis' }, { code: 'rockville', name: 'Rockville' }] },
    { code: 'US-ME', name: 'Maine', cities: [{ code: 'portland', name: 'Portland' }, { code: 'lewiston', name: 'Lewiston' }, { code: 'bangor', name: 'Bangor' }, { code: 'augusta', name: 'Augusta' }] },
    { code: 'US-MI', name: 'Michigan', cities: [{ code: 'detroit', name: 'Detroit' }, { code: 'grand-rapids', name: 'Grand Rapids' }, { code: 'warren', name: 'Warren' }, { code: 'ann-arbor', name: 'Ann Arbor' }, { code: 'lansing', name: 'Lansing' }, { code: 'flint', name: 'Flint' }] },
    { code: 'US-MN', name: 'Minnesota', cities: [{ code: 'minneapolis', name: 'Minneapolis' }, { code: 'saint-paul', name: 'Saint Paul' }, { code: 'rochester', name: 'Rochester' }, { code: 'duluth', name: 'Duluth' }, { code: 'bloomington', name: 'Bloomington' }] },
    { code: 'US-MO', name: 'Missouri', cities: [{ code: 'kansas-city', name: 'Kansas City' }, { code: 'st-louis', name: 'St. Louis' }, { code: 'springfield', name: 'Springfield' }, { code: 'columbia', name: 'Columbia' }, { code: 'independence', name: 'Independence' }] },
    { code: 'US-MS', name: 'Mississippi', cities: [{ code: 'jackson', name: 'Jackson' }, { code: 'gulfport', name: 'Gulfport' }, { code: 'biloxi', name: 'Biloxi' }, { code: 'hattiesburg', name: 'Hattiesburg' }, { code: 'southaven', name: 'Southaven' }] },
    { code: 'US-MT', name: 'Montana', cities: [{ code: 'billings', name: 'Billings' }, { code: 'missoula', name: 'Missoula' }, { code: 'great-falls', name: 'Great Falls' }, { code: 'bozeman', name: 'Bozeman' }, { code: 'helena', name: 'Helena' }] },
    { code: 'US-NC', name: 'North Carolina', cities: [{ code: 'charlotte', name: 'Charlotte' }, { code: 'raleigh', name: 'Raleigh' }, { code: 'greensboro', name: 'Greensboro' }, { code: 'durham', name: 'Durham' }, { code: 'winston-salem', name: 'Winston-Salem' }, { code: 'asheville', name: 'Asheville' }] },
    { code: 'US-ND', name: 'North Dakota', cities: [{ code: 'fargo', name: 'Fargo' }, { code: 'bismarck', name: 'Bismarck' }, { code: 'grand-forks', name: 'Grand Forks' }, { code: 'minot', name: 'Minot' }] },
    { code: 'US-NE', name: 'Nebraska', cities: [{ code: 'omaha', name: 'Omaha' }, { code: 'lincoln', name: 'Lincoln' }, { code: 'bellevue', name: 'Bellevue' }, { code: 'grand-island', name: 'Grand Island' }] },
    { code: 'US-NH', name: 'New Hampshire', cities: [{ code: 'manchester', name: 'Manchester' }, { code: 'nashua', name: 'Nashua' }, { code: 'concord', name: 'Concord' }, { code: 'dover', name: 'Dover' }] },
    { code: 'US-NJ', name: 'New Jersey', cities: [{ code: 'newark', name: 'Newark' }, { code: 'jersey-city', name: 'Jersey City' }, { code: 'paterson', name: 'Paterson' }, { code: 'elizabeth', name: 'Elizabeth' }, { code: 'edison', name: 'Edison' }, { code: 'trenton', name: 'Trenton' }] },
    { code: 'US-NM', name: 'New Mexico', cities: [{ code: 'albuquerque', name: 'Albuquerque' }, { code: 'las-cruces', name: 'Las Cruces' }, { code: 'rio-rancho', name: 'Rio Rancho' }, { code: 'santa-fe', name: 'Santa Fe' }] },
    { code: 'US-NV', name: 'Nevada', cities: [{ code: 'las-vegas', name: 'Las Vegas' }, { code: 'henderson', name: 'Henderson' }, { code: 'reno', name: 'Reno' }, { code: 'north-las-vegas', name: 'North Las Vegas' }, { code: 'carson-city', name: 'Carson City' }] },
    { code: 'US-NY', name: 'New York', cities: [{ code: 'new-york', name: 'New York' }, { code: 'buffalo', name: 'Buffalo' }, { code: 'rochester', name: 'Rochester' }, { code: 'yonkers', name: 'Yonkers' }, { code: 'syracuse', name: 'Syracuse' }, { code: 'albany', name: 'Albany' }] },
    { code: 'US-OH', name: 'Ohio', cities: [{ code: 'columbus', name: 'Columbus' }, { code: 'cleveland', name: 'Cleveland' }, { code: 'cincinnati', name: 'Cincinnati' }, { code: 'toledo', name: 'Toledo' }, { code: 'dayton', name: 'Dayton' }, { code: 'akron', name: 'Akron' }] },
    { code: 'US-OK', name: 'Oklahoma', cities: [{ code: 'oklahoma-city', name: 'Oklahoma City' }, { code: 'tulsa', name: 'Tulsa' }, { code: 'norman', name: 'Norman' }, { code: 'broken-arrow', name: 'Broken Arrow' }, { code: 'edmond', name: 'Edmond' }] },
    { code: 'US-OR', name: 'Oregon', cities: [{ code: 'portland', name: 'Portland' }, { code: 'salem', name: 'Salem' }, { code: 'eugene', name: 'Eugene' }, { code: 'gresham', name: 'Gresham' }, { code: 'hillsboro', name: 'Hillsboro' }, { code: 'beaverton', name: 'Beaverton' }] },
    { code: 'US-PA', name: 'Pennsylvania', cities: [{ code: 'philadelphia', name: 'Philadelphia' }, { code: 'pittsburgh', name: 'Pittsburgh' }, { code: 'allentown', name: 'Allentown' }, { code: 'erie', name: 'Erie' }, { code: 'reading', name: 'Reading' }, { code: 'bethlehem', name: 'Bethlehem' }] },
    { code: 'US-RI', name: 'Rhode Island', cities: [{ code: 'providence', name: 'Providence' }, { code: 'warwick', name: 'Warwick' }, { code: 'cranston', name: 'Cranston' }, { code: 'pawtucket', name: 'Pawtucket' }] },
    { code: 'US-SC', name: 'South Carolina', cities: [{ code: 'charleston', name: 'Charleston' }, { code: 'columbia', name: 'Columbia' }, { code: 'north-charleston', name: 'North Charleston' }, { code: 'mount-pleasant', name: 'Mount Pleasant' }, { code: 'greenville', name: 'Greenville' }] },
    { code: 'US-SD', name: 'South Dakota', cities: [{ code: 'sioux-falls', name: 'Sioux Falls' }, { code: 'rapid-city', name: 'Rapid City' }, { code: 'aberdeen', name: 'Aberdeen' }] },
    { code: 'US-TN', name: 'Tennessee', cities: [{ code: 'nashville', name: 'Nashville' }, { code: 'memphis', name: 'Memphis' }, { code: 'knoxville', name: 'Knoxville' }, { code: 'chattanooga', name: 'Chattanooga' }, { code: 'clarksville', name: 'Clarksville' }] },
    { code: 'US-TX', name: 'Texas', cities: [{ code: 'houston', name: 'Houston' }, { code: 'san-antonio', name: 'San Antonio' }, { code: 'dallas', name: 'Dallas' }, { code: 'austin', name: 'Austin' }, { code: 'fort-worth', name: 'Fort Worth' }, { code: 'el-paso', name: 'El Paso' }, { code: 'mcallen', name: 'McAllen' }, { code: 'laredo', name: 'Laredo' }] },
    { code: 'US-UT', name: 'Utah', cities: [{ code: 'salt-lake-city', name: 'Salt Lake City' }, { code: 'west-valley-city', name: 'West Valley City' }, { code: 'provo', name: 'Provo' }, { code: 'west-jordan', name: 'West Jordan' }, { code: 'ogden', name: 'Ogden' }] },
    { code: 'US-VA', name: 'Virginia', cities: [{ code: 'virginia-beach', name: 'Virginia Beach' }, { code: 'norfolk', name: 'Norfolk' }, { code: 'arlington', name: 'Arlington' }, { code: 'richmond', name: 'Richmond' }, { code: 'newport-news', name: 'Newport News' }, { code: 'alexandria', name: 'Alexandria' }, { code: 'charlottesville', name: 'Charlottesville' }] },
    { code: 'US-VT', name: 'Vermont', cities: [{ code: 'burlington', name: 'Burlington' }, { code: 'rutland', name: 'Rutland' }, { code: 'south-burlington', name: 'South Burlington' }, { code: 'montpelier', name: 'Montpelier' }, { code: 'st-albans', name: 'St. Albans' }] },
    { code: 'US-WA', name: 'Washington', cities: [{ code: 'seattle', name: 'Seattle' }, { code: 'spokane', name: 'Spokane' }, { code: 'tacoma', name: 'Tacoma' }, { code: 'vancouver', name: 'Vancouver' }, { code: 'bellevue', name: 'Bellevue' }, { code: 'kent', name: 'Kent' }, { code: 'everett', name: 'Everett' }] },
    { code: 'US-WI', name: 'Wisconsin', cities: [{ code: 'milwaukee', name: 'Milwaukee' }, { code: 'madison', name: 'Madison' }, { code: 'green-bay', name: 'Green Bay' }, { code: 'kenosha', name: 'Kenosha' }, { code: 'racine', name: 'Racine' }, { code: 'appleton', name: 'Appleton' }] },
    { code: 'US-WV', name: 'West Virginia', cities: [{ code: 'charleston', name: 'Charleston' }, { code: 'huntington', name: 'Huntington' }, { code: 'morgantown', name: 'Morgantown' }, { code: 'parkersburg', name: 'Parkersburg' }, { code: 'wheeling', name: 'Wheeling' }] },
    { code: 'US-WY', name: 'Wyoming', cities: [{ code: 'cheyenne', name: 'Cheyenne' }, { code: 'casper', name: 'Casper' }, { code: 'laramie', name: 'Laramie' }, { code: 'gillette', name: 'Gillette' }, { code: 'rock-springs', name: 'Rock Springs' }, { code: 'sheridan', name: 'Sheridan' }, { code: 'green-river', name: 'Green River' }, { code: 'evanston', name: 'Evanston' }, { code: 'riverton', name: 'Riverton' }, { code: 'lander', name: 'Lander' }, { code: 'cody', name: 'Cody' }, { code: 'douglas', name: 'Douglas' }] },
    ],
  },
};
