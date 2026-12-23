// Pit Wall 2027 - static data: teams, drivers, power units, circuits, junior series.
// Ratings are my own estimates, tuned for gameplay. Not official numbers.

const YEAR0 = 2027;

// Power units: rating shared by every team that uses them
const PU0 = {
  MER: { n: 'Mercedes', r: 92, works: 'MER' },
  FER: { n: 'Ferrari', r: 88, works: 'FER' },
  RBF: { n: 'Red Bull Ford', r: 85, works: 'RBR' },
  HON: { n: 'Honda', r: 77, works: 'AST' },
  AUD: { n: 'Audi', r: 80, works: 'AUD' }
};

// aero, ch(assis), rel(iability), facility levels 1-5, rep, exp = board target, strat = strategy team quality
const TEAMS0 = [
  { id: 'MER', name: 'Mercedes', col: '#27F4D2', pu: 'MER', aero: 92, ch: 91, rel: 90, pit: 4, tun: 5, sim: 5, fac: 5, rep: 92, exp: 2, strat: 86 },
  { id: 'FER', name: 'Ferrari', col: '#E8002D', pu: 'FER', aero: 89, ch: 88, rel: 86, pit: 4, tun: 4, sim: 5, fac: 4, rep: 96, exp: 3, strat: 70 },
  { id: 'RBR', name: 'Red Bull', col: '#3671C6', pu: 'RBF', aero: 90, ch: 88, rel: 84, pit: 5, tun: 5, sim: 5, fac: 5, rep: 90, exp: 3, strat: 88 },
  { id: 'MCL', name: 'McLaren', col: '#FF8000', pu: 'MER', aero: 87, ch: 87, rel: 88, pit: 5, tun: 5, sim: 5, fac: 5, rep: 88, exp: 3, strat: 84 },
  { id: 'RB', name: 'Racing Bulls', col: '#6692FF', pu: 'RBF', aero: 82, ch: 81, rel: 84, pit: 3, tun: 3, sim: 4, fac: 3, rep: 58, exp: 6, strat: 76 },
  { id: 'ALP', name: 'Alpine', col: '#FF87BC', pu: 'MER', aero: 78, ch: 78, rel: 84, pit: 3, tun: 3, sim: 3, fac: 4, rep: 62, exp: 6, strat: 72 },
  { id: 'HAA', name: 'Haas', col: '#E6E6E6', pu: 'FER', aero: 78, ch: 77, rel: 83, pit: 3, tun: 2, sim: 2, fac: 2, rep: 48, exp: 8, strat: 75 },
  { id: 'AUD', name: 'Audi', col: '#9AA5B1', pu: 'AUD', aero: 78, ch: 77, rel: 80, pit: 3, tun: 4, sim: 4, fac: 4, rep: 66, exp: 8, strat: 72 },
  { id: 'WIL', name: 'Williams', col: '#64C4FF', pu: 'MER', aero: 75, ch: 76, rel: 82, pit: 4, tun: 3, sim: 3, fac: 3, rep: 60, exp: 8, strat: 79 },
  { id: 'AST', name: 'Aston Martin', col: '#229971', pu: 'HON', aero: 74, ch: 75, rel: 76, pit: 4, tun: 5, sim: 4, fac: 5, rep: 70, exp: 9, strat: 76 },
  { id: 'CAD', name: 'Cadillac', col: '#D4AF37', pu: 'FER', aero: 72, ch: 73, rel: 80, pit: 3, tun: 3, sim: 3, fac: 3, rep: 54, exp: 10, strat: 70 }
];

// id, name, nat, age(2027), pace, racecraft, tyre, wet, consistency, potential, team, salary $M, years left (incl. 2027)
const DRV0 = [
  ['ANT', 'Kimi Antonelli', 'ITA', 20, 92, 88, 86, 88, 86, 96, 'MER', 15, 2],
  ['RUS', 'George Russell', 'GBR', 29, 91, 88, 88, 88, 90, 91, 'MER', 30, 2],
  ['HAM', 'Lewis Hamilton', 'GBR', 42, 90, 92, 92, 94, 88, 90, 'FER', 50, 1],
  ['LEC', 'Charles Leclerc', 'MON', 29, 94, 89, 85, 87, 86, 94, 'FER', 35, 3],
  ['VER', 'Max Verstappen', 'NED', 29, 97, 97, 92, 97, 94, 97, 'RBR', 55, 4],
  ['HAD', 'Isack Hadjar', 'FRA', 22, 86, 84, 82, 80, 83, 91, 'RBR', 5, 1],
  ['NOR', 'Lando Norris', 'GBR', 27, 93, 88, 89, 88, 87, 94, 'MCL', 35, 4],
  ['PIA', 'Oscar Piastri', 'AUS', 26, 91, 89, 90, 84, 89, 93, 'MCL', 30, 3],
  ['LAW', 'Liam Lawson', 'NZL', 25, 82, 84, 80, 78, 80, 86, 'RB', 4, 1],
  ['LIN', 'Arvid Lindblad', 'GBR', 19, 80, 79, 77, 76, 76, 92, 'RB', 1.5, 2],
  ['GAS', 'Pierre Gasly', 'FRA', 31, 84, 85, 84, 84, 85, 85, 'ALP', 9, 2],
  ['COL', 'Franco Colapinto', 'ARG', 23, 79, 79, 77, 78, 75, 85, 'ALP', 2, 1],
  ['BEA', 'Oliver Bearman', 'GBR', 21, 83, 83, 80, 80, 80, 90, 'HAA', 3, 1],
  ['CAM', 'Rafael Camara', 'BRA', 22, 77, 75, 76, 74, 74, 88, 'HAA', 1, 2],
  ['HUL', 'Nico Hulkenberg', 'GER', 39, 82, 83, 85, 82, 88, 82, 'AUD', 6, 1],
  ['BOR', 'Gabriel Bortoleto', 'BRA', 22, 81, 80, 80, 79, 80, 89, 'AUD', 3, 2],
  ['SAI', 'Carlos Sainz', 'ESP', 32, 87, 87, 88, 86, 89, 87, 'WIL', 15, 2],
  ['ALB', 'Alex Albon', 'THA', 31, 84, 84, 85, 82, 86, 84, 'WIL', 10, 2],
  ['ALO', 'Fernando Alonso', 'ESP', 45, 88, 94, 91, 93, 92, 88, 'AST', 20, 1],
  ['STR', 'Lance Stroll', 'CAN', 28, 77, 78, 80, 80, 77, 78, 'AST', 10, 2],
  ['PER', 'Sergio Perez', 'MEX', 37, 83, 84, 88, 82, 80, 83, 'CAD', 10, 2],
  ['BOT', 'Valtteri Bottas', 'FIN', 37, 82, 80, 84, 81, 86, 82, 'CAD', 7, 1],
  // free agents and reserves
  ['OCO', 'Esteban Ocon', 'FRA', 30, 82, 84, 83, 80, 84, 83, null, 5, 0],
  ['TSU', 'Yuki Tsunoda', 'JPN', 26, 82, 80, 78, 80, 77, 84, null, 4, 0],
  ['DUN', 'Alex Dunne', 'IRL', 22, 80, 80, 77, 78, 78, 88, null, 1, 0],
  ['HER', 'Colton Herta', 'USA', 27, 79, 80, 77, 76, 77, 80, null, 2, 0],
  ['FOR', 'Leonardo Fornaroli', 'ITA', 22, 78, 78, 79, 76, 80, 85, null, .8, 0],
  ['DOO', 'Jack Doohan', 'AUS', 24, 76, 75, 76, 75, 73, 82, null, 1, 0],
  ['SCH', 'Mick Schumacher', 'GER', 28, 78, 78, 79, 78, 80, 79, null, 1.5, 0],
  ['DRU', 'Felipe Drugovich', 'BRA', 27, 77, 77, 79, 77, 79, 78, null, 1, 0],
  ['ARO', 'Paul Aron', 'EST', 23, 78, 77, 76, 76, 77, 84, null, 1, 0],
  ['BRO', 'Luke Browning', 'GBR', 25, 76, 76, 77, 75, 77, 82, null, .8, 0],
  ['CRA', 'Jak Crawford', 'USA', 22, 76, 76, 76, 75, 76, 83, null, .8, 0],
  ['MAR', 'Victor Martins', 'FRA', 25, 75, 76, 75, 74, 75, 80, null, .7, 0],
  ['POU', 'Theo Pourchaire', 'FRA', 23, 76, 75, 76, 75, 76, 81, null, .7, 0],
  ['MAL', 'Zane Maloney', 'BRB', 23, 76, 76, 75, 75, 75, 82, null, .7, 0],
  ['VRR', 'Nico Varrone', 'ARG', 27, 72, 72, 72, 72, 72, 74, null, .5, 0]
];

// ---------------- junior series ----------------
// 2027 F2 and F3 fields are projected from the final 2026 standings: the F2 champion and
// drivers who reached F1 move up, the top of F3 steps into the free F2 seats.
const F2_TEAMS = [
  ['CMP', 'Campos Racing', 1.6], ['ROD', 'Rodin Motorsport', 1.4], ['INV', 'Invicta Racing', 1.4], ['MPM', 'MP Motorsport', 1.1],
  ['DAM', 'DAMS Lucas Oil', .9], ['ART', 'ART Grand Prix', .9], ['TRI', 'Trident', .6], ['HIT', 'Hitech', .6],
  ['PRE', 'Prema Racing', .3], ['VAR', 'Van Amersfoort Racing', 0], ['AIX', 'AIX Racing', 0]
];
const F3_TEAMS = [
  ['CMP', 'Campos Racing', 1.6], ['TRI', 'Trident', 1.4], ['MPM', 'MP Motorsport', 1.1], ['ART', 'ART Grand Prix', 1.1],
  ['ROD', 'Rodin Motorsport', .9], ['VAR', 'Van Amersfoort Racing', .6], ['HIT', 'Hitech', .3], ['PRE', 'Prema Racing', .3],
  ['DAM', 'DAMS Lucas Oil', 0], ['AIX', 'AIX Racing', 0]
];
// id, name, nat, age(2027), pace, racecraft, tyre, wet, consistency, potential, series, junior team, 2026 result
const JR0 = [
  ['TSO', 'Nikola Tsolov', 'BUL', 20, 80, 78, 76, 77, 76, 91, 'F2', 'CMP', 'F2 runner-up 2026'],
  ['LEO', 'Noel Leon', 'MEX', 23, 78, 77, 76, 76, 76, 83, 'F2', 'CMP', 'F2 5th 2026'],
  ['STN', 'Martinius Stenshorne', 'NOR', 22, 77, 76, 76, 76, 76, 84, 'F2', 'ROD', 'F2 7th 2026'],
  ['SLA', 'Freddie Slater', 'GBR', 19, 77, 75, 74, 74, 74, 93, 'F2', 'ROD', 'F3 runner-up 2026'],
  ['DUR', 'Joshua Durksen', 'PAR', 24, 77, 77, 75, 76, 74, 80, 'F2', 'INV', 'F2 9th 2026'],
  ['UGO', 'Ugo Ugochukwu', 'USA', 20, 77, 76, 75, 75, 75, 92, 'F2', 'INV', 'F3 champion 2026'],
  ['MIN', 'Gabriele Mini', 'ITA', 22, 79, 78, 77, 77, 78, 86, 'F2', 'MPM', 'F2 4th 2026'],
  ['GOE', 'Oliver Goethe', 'GER', 23, 74, 73, 74, 73, 73, 79, 'F2', 'MPM', 'F2 15th 2026'],
  ['BEG', 'Dino Beganovic', 'SWE', 23, 78, 77, 77, 75, 78, 83, 'F2', 'DAM', 'F2 6th 2026'],
  ['BIL', 'Roman Bilinski', 'POL', 23, 73, 73, 73, 72, 73, 78, 'F2', 'DAM', 'F2 16th 2026'],
  ['MAI', 'Kush Maini', 'IND', 27, 76, 76, 77, 74, 77, 78, 'F2', 'ART', 'F2 10th 2026'],
  ['INT', 'Tasanapol Inthraphuvasak', 'THA', 21, 75, 74, 74, 73, 74, 82, 'F2', 'ART', 'F2 12th 2026'],
  ['HOE', 'Laurens van Hoepen', 'NED', 21, 76, 76, 75, 74, 75, 84, 'F2', 'TRI', 'F2 8th 2026'],
  ['BEN', 'John Bennett', 'GBR', 24, 73, 74, 73, 73, 74, 78, 'F2', 'TRI', 'F2 14th 2026'],
  ['MIY', 'Ritomo Miyata', 'JPN', 28, 76, 75, 77, 75, 77, 77, 'F2', 'HIT', 'F2 11th 2026'],
  ['KAT', 'Taito Kato', 'JPN', 20, 75, 73, 74, 73, 74, 86, 'F2', 'HIT', 'F3 4th 2026'],
  ['MOT', 'Sebastian Montoya', 'COL', 22, 73, 73, 72, 73, 72, 79, 'F2', 'PRE', 'F2 17th 2026'],
  ['BOY', 'Mari Boya', 'ESP', 22, 72, 72, 72, 71, 72, 77, 'F2', 'PRE', 'F2 20th 2026'],
  ['VIL', 'Rafael Villagomez', 'MEX', 26, 73, 73, 74, 72, 73, 76, 'F2', 'VAR', 'F2 13th 2026'],
  ['TAP', 'Tuukka Taponen', 'FIN', 21, 75, 75, 74, 74, 73, 87, 'F2', 'VAR', 'F3 3rd 2026'],
  ['FIT', 'Emerson Fittipaldi Jr.', 'BRA', 21, 72, 72, 72, 72, 71, 78, 'F2', 'AIX', 'F2 18th 2026'],
  ['SHI', 'Cian Shields', 'GBR', 22, 71, 71, 71, 71, 70, 76, 'F2', 'AIX', 'F2 22nd 2026'],

  ['NAE', 'Theophile Nael', 'FRA', 20, 73, 72, 72, 71, 72, 85, 'F3', 'CMP', 'F3 5th 2026'],
  ['RIV', 'Ernesto Rivera', 'MEX', 22, 72, 72, 71, 71, 72, 80, 'F3', 'CMP', 'F3 7th 2026'],
  ['HEU', 'Patrick Heuzenroeder', 'AUS', 19, 65, 64, 64, 64, 64, 79, 'F3', 'CMP', 'F3 32nd 2026'],
  ['STM', 'Noah Stromsted', 'DEN', 20, 71, 70, 71, 70, 70, 84, 'F3', 'TRI', 'F3 10th 2026'],
  ['DPA', 'Matteo De Palo', 'ITA', 21, 66, 66, 66, 66, 66, 78, 'F3', 'TRI', 'F3 24th 2026'],
  ['MAC', 'Niccolo Maccagnani', 'ITA', 19, 64, 64, 63, 63, 63, 79, 'F3', 'TRI', 'F3 34th 2026'],
  ['COG', 'Mattia Colnaghi', 'ARG', 20, 70, 70, 69, 70, 69, 84, 'F3', 'MPM', 'F3 13th 2026'],
  ['GIU', 'Alessandro Giusti', 'FRA', 21, 69, 69, 70, 68, 69, 80, 'F3', 'MPM', 'F3 15th 2026'],
  ['GAR', 'Jose Garfias', 'MEX', 19, 65, 65, 65, 65, 64, 80, 'F3', 'MPM', 'F3 29th 2026'],
  ['GLA', 'Maciej Gladysz', 'POL', 22, 70, 70, 70, 69, 70, 78, 'F3', 'ART', 'F3 12th 2026'],
  ['KLE', 'Kanato Le', 'JPN', 19, 68, 67, 68, 67, 67, 83, 'F3', 'ART', 'F3 20th 2026'],
  ['ESC', 'Ricardo Escotto', 'MEX', 20, 64, 64, 64, 64, 64, 76, 'F3', 'ART', 'F3 31st 2026'],
  ['CLE', 'Pedro Clerot', 'BRA', 20, 73, 72, 72, 72, 71, 86, 'F3', 'ROD', 'F3 6th 2026'],
  ['BAD', 'Brando Badoer', 'ITA', 21, 71, 71, 71, 70, 71, 81, 'F3', 'ROD', 'F3 8th 2026'],
  ['HOC', 'Christian Ho', 'SGP', 24, 66, 66, 67, 66, 67, 70, 'F3', 'ROD', 'F3 26th 2026'],
  ['YAM', 'Hiyu Yamakoshi', 'JPN', 21, 71, 71, 71, 71, 70, 81, 'F3', 'VAR', 'F3 9th 2026'],
  ['DPI', 'Bruno del Pino', 'ESP', 19, 70, 70, 70, 69, 69, 85, 'F3', 'VAR', 'F3 11th 2026'],
  ['DEL', 'Enzo Deligny', 'FRA', 20, 69, 69, 69, 68, 68, 82, 'F3', 'VAR', 'F3 16th 2026'],
  ['NAK', 'Jin Nakamura', 'JPN', 20, 70, 69, 70, 69, 69, 82, 'F3', 'HIT', 'F3 14th 2026'],
  ['MCG', 'Fionn McLaughlin', 'IRL', 21, 66, 65, 66, 65, 65, 79, 'F3', 'HIT', 'F3 27th 2026'],
  ['SHN', 'Michael Shin', 'KOR', 20, 64, 64, 64, 63, 64, 78, 'F3', 'HIT', 'F3 33rd 2026'],
  ['WHA', 'James Wharton', 'AUS', 20, 69, 69, 68, 68, 68, 84, 'F3', 'PRE', 'F3 17th 2026'],
  ['SHA', 'Louis Sharp', 'NZL', 20, 68, 68, 67, 67, 67, 82, 'F3', 'PRE', 'F3 21st 2026'],
  ['POW', 'Alex Powell', 'USA', 20, 67, 67, 66, 66, 66, 80, 'F3', 'PRE', 'F3 23rd 2026'],
  ['LAC', 'Nicola Lacorte', 'ITA', 20, 68, 68, 68, 67, 68, 80, 'F3', 'DAM', 'F3 19th 2026'],
  ['XIE', 'Gerrard Xie', 'CHN', 20, 67, 67, 67, 67, 67, 81, 'F3', 'DAM', 'F3 22nd 2026'],
  ['BHI', 'Nandhavud Bhirombhakdi', 'THA', 20, 65, 64, 65, 64, 64, 77, 'F3', 'DAM', 'F3 30th 2026'],
  ['DAV', 'Yevan David', 'LKA', 20, 68, 68, 68, 68, 67, 82, 'F3', 'AIX', 'F3 18th 2026'],
  ['BNV', 'Brad Benavides', 'USA', 20, 66, 66, 66, 65, 66, 77, 'F3', 'AIX', 'F3 25th 2026'],
  ['FBA', 'Fernando Barrichello', 'BRA', 21, 66, 65, 65, 66, 65, 77, 'F3', 'AIX', 'F3 28th 2026'],
  ['HAN', 'Salim Hanna', 'COL', 19, 63, 63, 63, 62, 62, 77, null, null, 'F3 35th 2026']
];
// F1 round indices that host junior rounds
const F2_CAL = [0, 1, 2, 5, 6, 7, 9, 10, 11, 12, 13, 15, 22, 23];
const F3_CAL = [0, 2, 6, 7, 9, 10, 11, 12, 13, 14];

// ---------------- circuits ----------------
// name, circuit, code, laps, base lap s, pit loss s, tyre wear, overtaking 0-1, power sensitivity 0-1,
// rain chance, incident factor, sprint, street, map id, hard compound (C#), track temp C
const TRACKS = [
  ['Bahrain', 'Sakhir', 'BHR', 57, 92, 23, 1.2, .7, .55, .03, 1, 1, 0, 'bh-2002', 1, 32],
  ['Saudi Arabia', 'Jeddah', 'KSA', 50, 90, 20, .9, .6, .65, .02, 1.5, 0, 1, 'sa-2021', 3, 30],
  ['Australia', 'Melbourne', 'AUS', 58, 80, 19, .9, .45, .5, .18, 1.3, 1, 0, 'au-1953', 3, 34],
  ['Japan', 'Suzuka', 'JPN', 53, 92, 22, 1.15, .35, .4, .28, 1, 1, 0, 'jp-1962', 1, 30],
  ['China', 'Shanghai', 'CHN', 56, 95, 23, 1.1, .6, .5, .18, 1, 0, 0, 'cn-2004', 2, 28],
  ['Miami', 'Miami', 'MIA', 57, 90, 20, 1, .5, .55, .2, 1.2, 0, 1, 'us-2022', 3, 45],
  ['Canada', 'Montreal', 'CAN', 70, 74, 19, .85, .6, .65, .28, 1.5, 1, 0, 'ca-1978', 3, 35],
  ['Monaco', 'Monte Carlo', 'MON', 78, 74, 20, .6, .06, .2, .15, 1.7, 1, 1, 'mc-1929', 3, 40],
  ['Portugal', 'Portimao', 'POR', 66, 82, 21, 1.1, .5, .5, .1, 1, 0, 0, 'pt-2008', 2, 38],
  ['Great Britain', 'Silverstone', 'GBR', 52, 89, 21, 1.2, .55, .4, .38, 1, 1, 0, 'gb-1948', 1, 32],
  ['Austria', 'Spielberg', 'AUT', 71, 67, 20, 1, .65, .6, .28, 1, 0, 0, 'at-1969', 3, 40],
  ['Belgium', 'Spa-Francorchamps', 'BEL', 44, 106, 18, 1.05, .7, .7, .48, 1.1, 0, 0, 'be-1925', 1, 25],
  ['Hungary', 'Budapest', 'HUN', 70, 79, 21, 1.05, .25, .3, .15, .9, 0, 0, 'hu-1986', 3, 48],
  ['Italy', 'Monza', 'ITA', 53, 82, 24, .9, .65, .85, .15, 1, 1, 0, 'it-1922', 3, 40],
  ['Spain', 'Madrid', 'ESP', 57, 88, 22, 1, .45, .5, .08, 1.3, 0, 1, 'es-2026', 2, 40],
  ['Azerbaijan', 'Baku', 'AZE', 51, 104, 20, .8, .7, .8, .04, 1.8, 0, 1, 'az-2016', 3, 38],
  ['Turkey', 'Istanbul', 'TUR', 58, 87, 21, 1.15, .6, .5, .2, 1, 0, 0, 'tr-2005', 1, 30],
  ['Singapore', 'Marina Bay', 'SGP', 62, 93, 28, .9, .2, .3, .3, 1.6, 0, 1, 'sg-2008', 3, 34],
  ['United States', 'Austin', 'USA', 56, 97, 20, 1.1, .55, .5, .1, 1, 0, 0, 'us-2012', 2, 38],
  ['Mexico', 'Mexico City', 'MEX', 71, 79, 22, .9, .5, .6, .1, 1, 0, 0, 'mx-1962', 2, 42],
  ['Brazil', 'Sao Paulo', 'BRA', 71, 72, 21, 1, .65, .55, .42, 1.3, 1, 0, 'br-1940', 2, 38],
  ['Las Vegas', 'Las Vegas', 'LVG', 50, 95, 21, .8, .65, .8, .02, 1.3, 0, 1, 'us-2023', 3, 18],
  ['Qatar', 'Lusail', 'QAT', 57, 84, 25, 1.3, .45, .45, .01, 1, 1, 0, 'qa-2004', 1, 30],
  ['Abu Dhabi', 'Yas Marina', 'ABU', 58, 87, 22, .9, .45, .55, .01, .9, 1, 0, 'ae-2009', 3, 32]
].map(mkTrack);
function mkTrack(a) {
  return { n: a[0], c: a[1], cc: a[2], laps: a[3], b: a[4], pl: a[5], wr: a[6], ov: a[7], pw: a[8], rn: a[9], sc: a[10], sp: a[11], st: a[12], map: a[13], ch: a[14], tt: a[15] };
}
const DATES = ['12-14 Mar', '19-21 Mar', '2-4 Apr', '9-11 Apr', '16-18 Apr', '30 Apr-2 May', '21-23 May', '4-6 Jun', '18-20 Jun', '2-4 Jul', '9-11 Jul', '23-25 Jul', '30 Jul-1 Aug', '3-5 Sep', '10-12 Sep', '24-26 Sep', '1-3 Oct', '8-10 Oct', '22-24 Oct', '29-31 Oct', '5-7 Nov', '18-20 Nov', '3-5 Dec', '10-12 Dec'];
const SUMMER = 12; // index of Hungary: market opens after it

// names for new junior generations
const FIRST = ['Luca', 'Mateo', 'Noah', 'Kai', 'Leo', 'Arjun', 'Hugo', 'Theo', 'Max', 'Oscar', 'Rafael', 'Yuto', 'Ethan', 'Diego', 'Felix', 'Aiden', 'Rohan', 'Pablo', 'Jonas', 'Elias', 'Tomas', 'Ivan', 'Sami', 'Nico', 'Matteo', 'Lorenzo', 'Joaquin', 'Ryo', 'Haruto', 'Callum', 'Finn', 'Lucas', 'Jaden', 'Andrea', 'Victor', 'Emil', 'Adrian', 'Kian', 'Santiago', 'Aarav'];
const LAST = ['Moreau', 'Silva', 'Kowalski', 'Tanaka', 'Reyes', 'Lindqvist', 'Fischer', 'Rossi', 'Mehta', 'Carter', 'Novak', 'Bianchi', 'Okafor', 'Haddad', 'Dubois', 'Larsen', 'Sato', 'Ortega', 'Kapoor', 'Walsh', 'Petrov', 'Costa', 'Brandt', 'Ferreira', 'Marchetti', 'Vasquez', 'Nakajima', 'Hughes', 'Bergstrom', 'Andersen', 'Lemaire', 'Romano', 'Iyer', 'Kim', 'Zhou', 'Mendes', 'Keller', 'Van Dijk', 'Nowak', 'Sorensen'];
const NATS = ['ITA', 'BRA', 'GBR', 'FRA', 'IND', 'JPN', 'ESP', 'GER', 'USA', 'NED', 'AUS', 'MEX', 'SWE', 'POL', 'CHN', 'ARG', 'NOR', 'DEN', 'BEL', 'NZL'];

// ---------------- people ----------------
// Staff roles. Ratings and ages are my estimates.
const ROLES = {
  TD: { n: 'Technical director', d: 'Runs the whole car programme. Multiplies every development project and shapes new-regulation concepts.' },
  AERO: { n: 'Head of aerodynamics', d: 'Aero development and wind tunnel correlation.' },
  ENG: { n: 'Head of engineering', d: 'Chassis, reliability, and how fast setups come together at the track.' },
  STRAT: { n: 'Head of strategy', d: 'Race strategy calls and how quickly the pit wall reacts.' },
  SPORT: { n: 'Sporting director', d: 'Pit crew, operations and staying out of trouble with the stewards.' }
};
// id, name, role, team (null = free), rating, age, nationality
const STAFF0 = [
  ['S01', 'James Allison', 'TD', 'MER', 92, 59, 'GBR'], ['S02', 'Jarrod Murphy', 'AERO', 'MER', 86, 48, 'GBR'], ['S03', 'Andrew Shovlin', 'ENG', 'MER', 85, 53, 'GBR'], ['S04', 'Ron Meadows', 'SPORT', 'MER', 88, 62, 'GBR'],
  ['S05', 'Loic Serra', 'TD', 'FER', 86, 53, 'FRA'], ['S06', 'Diego Tondi', 'AERO', 'FER', 82, 47, 'ITA'], ['S07', 'Matteo Togninalli', 'ENG', 'FER', 80, 45, 'ITA'], ['S08', 'Ravin Jain', 'STRAT', 'FER', 76, 34, 'GBR'], ['S09', 'Diego Ioverno', 'SPORT', 'FER', 82, 55, 'ITA'],
  ['S10', 'Pierre Wache', 'TD', 'RBR', 88, 51, 'FRA'], ['S11', 'Enrico Balbo', 'AERO', 'RBR', 84, 48, 'ITA'], ['S12', 'Gianpiero Lambiase', 'ENG', 'RBR', 87, 46, 'GBR'], ['S13', 'Hannah Schmitz', 'STRAT', 'RBR', 90, 40, 'GBR'], ['S14', 'Stephen Knowles', 'SPORT', 'RBR', 78, 45, 'GBR'],
  ['S15', 'Rob Marshall', 'TD', 'MCL', 89, 61, 'GBR'], ['S16', 'Peter Prodromou', 'AERO', 'MCL', 90, 61, 'GBR'], ['S17', 'Neil Houldey', 'ENG', 'MCL', 86, 50, 'GBR'], ['S18', 'Randeep Singh', 'STRAT', 'MCL', 84, 41, 'GBR'], ['S19', 'Will Courtenay', 'SPORT', 'MCL', 88, 48, 'GBR'],
  ['S20', 'Dan Fallows', 'TD', 'RB', 82, 52, 'GBR'], ['S21', 'Tim Goss', 'ENG', 'RB', 80, 63, 'GBR'], ['S22', 'Marco Perrone', 'SPORT', 'RB', 76, 46, 'ITA'],
  ['S23', 'David Sanchez', 'TD', 'ALP', 80, 50, 'FRA'], ['S24', 'David Wheater', 'AERO', 'ALP', 76, 51, 'GBR'], ['S25', 'Joe Burnell', 'ENG', 'ALP', 77, 50, 'GBR'],
  ['S26', 'Andrea De Zordo', 'TD', 'HAA', 77, 50, 'ITA'],
  ['S27', 'James Key', 'TD', 'AUD', 82, 54, 'GBR'],
  ['S28', 'Pat Fry', 'TD', 'WIL', 84, 63, 'GBR'], ['S29', 'Sven Smeets', 'SPORT', 'WIL', 80, 58, 'BEL'],
  ['S30', 'Enrico Cardile', 'TD', 'AST', 83, 51, 'ITA'], ['S31', 'Adrian Newey', 'AERO', 'AST', 99, 68, 'GBR'], ['S32', 'Bob Bell', 'ENG', 'AST', 82, 68, 'GBR'],
  ['S33', 'Nick Chester', 'TD', 'CAD', 79, 56, 'GBR'], ['S34', 'Eric Blandin', 'AERO', 'CAD', 80, 50, 'FRA'], ['S35', 'Tim Lean', 'ENG', 'CAD', 76, 48, 'GBR'],
  ['S36', 'Pat Symonds', 'TD', null, 84, 73, 'GBR'], ['S37', 'Marc Hynes', 'SPORT', null, 75, 46, 'GBR']
];
// team principals: id, name, team (null = free), rating, age, nationality
const TP0 = [
  ['T01', 'Toto Wolff', 'MER', 92, 55, 'AUT'], ['T02', 'Laurent Mekies', 'RBR', 84, 50, 'FRA'], ['T03', 'Andrea Stella', 'MCL', 90, 55, 'ITA'],
  ['T04', 'Alan Permane', 'RB', 78, 60, 'GBR'], ['T05', 'Flavio Briatore', 'ALP', 75, 77, 'ITA'], ['T06', 'Ayao Komatsu', 'HAA', 80, 51, 'JPN'],
  ['T07', 'Mattia Binotto', 'AUD', 79, 57, 'ITA'], ['T08', 'James Vowles', 'WIL', 83, 48, 'GBR'], ['T09', 'Jonathan Wheatley', 'AST', 80, 59, 'GBR'],
  ['T10', 'Marcin Budkowski', 'CAD', 76, 49, 'POL'],
  ['T11', 'Christian Horner', null, 88, 53, 'GBR'], ['T12', 'Andreas Seidl', null, 80, 51, 'GER'], ['T13', 'Guenther Steiner', null, 74, 61, 'ITA'],
  ['T14', 'Otmar Szafnauer', null, 74, 62, 'USA'], ['T15', 'Oliver Oakes', null, 70, 39, 'GBR'], ['T16', 'Graeme Lowdon', null, 68, 61, 'GBR'], ['T17', 'Mike Krack', null, 72, 54, 'LUX']
];
// development money the owners actually fund each season ($M, the cap allows 45)
const TEAM_BUDGET = { MER: 45, FER: 45, RBR: 45, MCL: 45, RB: 40, ALP: 41, HAA: 33, AUD: 44, WIL: 42, AST: 45, CAD: 40 };

// ---------------- engines ----------------
// 2030: new 2.1-litre turbo V8 rules. GM (Cadillac) arrives with them.
const PU_STRENGTH = { MER: 3, FER: 3, RBF: 2, HON: 3, AUD: 2, GM: 1 };
// Manufacturers outside F1 that a team can try to bring in for a future rules cycle (gameplay scenario, not real announcements)
const MFR_POOL = [
  { id: 'TOY', n: 'Toyota', str: 3, interest: .5 }, { id: 'HYU', n: 'Hyundai', str: 2, interest: .35 },
  { id: 'POR', n: 'Porsche', str: 3, interest: .3 }, { id: 'BMW', n: 'BMW', str: 2, interest: .25 },
  { id: 'COS', n: 'Cosworth', str: 1, interest: .6 }
];

// ---------------- calendar rotation ----------------
// Venues that can take a rotating slot. Same fields as TRACKS.
const POOL = [
  ['Barcelona-Catalunya', 'Barcelona', 'CAT', 66, 78, 22, 1.15, .35, .5, .1, 1, 0, 0, 'es-1991', 1, 40],
  ['Netherlands', 'Zandvoort', 'NED', 72, 72, 20, 1, .35, .45, .3, 1, 0, 0, 'nl-1948', 2, 30],
  ['Emilia-Romagna', 'Imola', 'IMO', 63, 77, 24, .95, .3, .5, .25, 1.2, 0, 0, 'it-1953', 2, 32],
  ['Germany', 'Hockenheim', 'GER', 67, 74, 21, 1, .6, .7, .25, 1, 0, 0, 'de-1932', 2, 40],
  ['Eifel', 'Nurburgring', 'EIF', 60, 90, 22, 1, .55, .55, .35, 1, 0, 0, 'de-1927', 2, 24],
  ['France', 'Paul Ricard', 'FRA', 53, 92, 23, 1.1, .55, .7, .05, 1, 0, 0, 'fr-1969', 2, 42],
  ['South Africa', 'Kyalami', 'RSA', 72, 78, 22, 1.05, .55, .6, .05, 1, 0, 0, 'za-1961', 2, 34],
  ['Argentina', 'Buenos Aires', 'ARG', 72, 82, 22, 1, .45, .5, .15, 1, 0, 0, 'ar-1952', 2, 36],
  ['Malaysia', 'Sepang', 'MAL', 56, 96, 22, 1.2, .6, .5, .5, 1, 0, 0, 'my-1999', 1, 48],
  ['Tuscany', 'Mugello', 'MUG', 59, 78, 23, 1.15, .3, .45, .1, 1.3, 0, 0, 'it-1914', 1, 40]
].map(mkTrack);
// rotating slots in the base calendar: index in TRACKS, venue, contract runs until
const ROT0 = { 8: { cc: 'POR', until: 2028 }, 11: { cc: 'BEL', until: 2027 }, 16: { cc: 'TUR', until: 2031 } };

// Real career totals up to the end of 2026: titles, starts, poles, wins, podiums, fastest laps, points
const CAREER0 = {
  ANT: [1, 47, 7, 10, 21, 12, 592], RUS: [0, 175, 13, 8, 33, 13, 1327], HAM: [7, 403, 105, 106, 209, 70, 5301.5], LEC: [0, 194, 27, 9, 56, 15, 1934],
  VER: [4, 256, 51, 76, 141, 39, 3785.5], HAD: [0, 43, 1, 0, 4, 0, 181], NOR: [1, 174, 20, 14, 51, 20, 1714], PIA: [0, 91, 6, 9, 31, 9, 999],
  LAW: [0, 58, 0, 0, 0, 1, 135], LIN: [0, 22, 0, 0, 0, 0, 38], GAS: [0, 200, 1, 1, 5, 3, 512], COL: [0, 49, 0, 0, 0, 0, 40],
  BEA: [0, 50, 0, 0, 0, 0, 72], CAM: [0, 4, 0, 0, 0, 0, 0], HUL: [0, 272, 1, 0, 1, 2, 636], BOR: [0, 46, 0, 0, 0, 0, 34],
  SAI: [0, 252, 6, 4, 29, 4, 1347.5], ALB: [0, 149, 0, 0, 2, 1, 318], ALO: [2, 448, 22, 32, 106, 26, 2400], STR: [0, 212, 1, 0, 3, 0, 325],
  PER: [0, 304, 3, 6, 39, 12, 1638], BOT: [0, 268, 20, 10, 67, 19, 1797], OCO: [0, 198, 0, 1, 4, 1, 490], TSU: [0, 114, 0, 0, 0, 1, 125],
  DOO: [0, 7, 0, 0, 0, 0, 0], SCH: [0, 43, 0, 0, 0, 0, 12]
};
// FIA super licence points by championship position
const SL_F2 = [40, 40, 40, 30, 20, 10, 8, 6, 4, 3], SL_F3 = [30, 25, 20, 15, 12, 9, 7, 5, 3, 2];
