'use strict';
/*
 * Static data and shared state. Loaded first; everything else reads from here.
 *
 *  - Tables: CULTURES (the four sides), UT (unit types), TECHS (the research tree), LAYOUT
 *    (terrain presets), TNAME / HOME (what each culture calls its terrain and homeland).
 *  - State: G is the whole game in one JSON-serializable object (it is also the save file).
 *    sel / moves / atks describe the current selection. `pick` holds the setup-screen choices.
 *  - Helpers: idx(x, y) turns board coordinates into an index into G.tiles; cheb() is the
 *    distance used for both movement and range (king moves, diagonals count as 1).
 *
 * Nothing in this file draws anything or touches the DOM at load time, so it runs under Node
 * for the tests. See docs/ARCHITECTURE.md for the shape of G.
 */
const PLAIN = 0,
  GROVE = 1,
  RIDGE = 2,
  WATER = 3;
const TNAME = {
  helion: ['Sunplate flats', 'Parasol orchard', 'Mesa', 'Molten channel'],
  verdant: ['Moss beds', 'Sporewood', 'Root mound', 'Algal lagoon'],
  choir: ['Black glass', 'Pylon field', 'Monolith stack', 'Mercury pool'],
  tide: ['Tidal flats', 'Coral garden', 'Sea stack', 'Lagoon']
};
const HOME = {
  helion: ['Sunfields', 'gold mesas, solar orchards and molten channels'],
  verdant: ['Overgrowth', 'moss beds, giant mushrooms and glowing lagoons'],
  choir: ['Black Lattice', 'obsidian glass, pylon fields and mercury pools'],
  tide: ['Reef', 'tidal flats, coral gardens and turquoise lagoons']
};
const CULTURES = [
  {
    key: 'helion',
    name: 'Helion Concord',
    color: '#f2b441',
    tech: 'excavation',
    trait: 'Dividend',
    traitText: 'Your capital yields +1 flux every turn.',
    blurb: 'Solar-sail merchant priests who tithe every sunrise.'
  },
  {
    key: 'verdant',
    name: 'Verdant Lattice',
    color: '#5fe0a0',
    tech: 'hydroponics',
    trait: 'Regrowth',
    traitText: 'Units inside your borders mend 2 HP each turn, even after fighting.',
    blurb: 'Gene-gardeners who grow their armor instead of forging it.'
  },
  {
    key: 'choir',
    name: 'Null Choir',
    color: '#e85ad0',
    tech: 'ballistics',
    trait: 'Fabricators',
    traitText: 'Units cost 1 flux less (never below 1).',
    blurb: 'A machine collective that votes in a single voice.'
  },
  {
    key: 'tide',
    name: 'Tidewrights',
    color: '#4fb4ff',
    tech: 'thrusters',
    trait: 'Tideborn',
    traitText: 'Your units cross liquid from turn one and see one tile farther.',
    blurb: 'Drift-city navigators raised on drowned worlds.'
  }
];
const UT = {
  trooper: { name: 'Trooper', cost: 2, hp: 10, atk: 2, def: 2, mov: 1, rng: 1, tech: null },
  skimmer: { name: 'Skimmer', cost: 3, hp: 10, atk: 2, def: 1, mov: 2, rng: 1, tech: 'thrusters' },
  railgunner: {
    name: 'Railgunner',
    cost: 3,
    hp: 8,
    atk: 2,
    def: 1,
    mov: 1,
    rng: 2,
    tech: 'ballistics'
  },
  bulwark: { name: 'Bulwark', cost: 3, hp: 14, atk: 1, def: 4, mov: 1, rng: 1, tech: 'shielding' },
  mech: { name: 'Mech', cost: 6, hp: 16, atk: 4, def: 3, mov: 1, rng: 1, tech: 'mechworks' },
  cannon: { name: 'Arc Cannon', cost: 7, hp: 8, atk: 4, def: 0, mov: 1, rng: 3, tech: 'siege' },
  /* mends every friendly unit beside it at the end of its side's turn: see finishTurn() */
  medic: { name: 'Medic', cost: 4, hp: 8, atk: 1, def: 1, mov: 1, rng: 1, tech: 'nanomed' }
};
const MEDIC_HEAL = 3;
/*
 * How the rivals play. `fog`: they know only what they have explored, like you. `smart`: they
 * pull wounded units back, fire ranged units first and finish what they start. `flux`: added
 * to (or taken from) each rival's income every turn.
 */
const DIFF = {
  easy: { name: 'Recruit', fog: true, smart: false, flux: -1 },
  normal: { name: 'Commander', fog: true, smart: true, flux: 0 },
  hard: { name: 'Warlord', fog: false, smart: true, flux: 1 }
};
const BRANCHES = ['Growth', 'Mobility', 'Firepower', 'Industry'];
const TECHS = {
  hydroponics: {
    name: 'Hydroponics',
    tier: 1,
    br: 0,
    desc: 'Harvest algae beds: 2 flux, +1 population'
  },
  grove: {
    name: 'Grove Synthesis',
    tier: 2,
    br: 0,
    req: 'hydroponics',
    desc: 'Harvest glow groves: 3 flux, +1 population'
  },
  nanomed: {
    name: 'Nanomedics',
    tier: 3,
    br: 0,
    req: 'grove',
    desc: 'Train Medics. Resting units mend twice as fast'
  },
  thrusters: { name: 'Thrusters', tier: 1, br: 1, desc: 'Train Skimmers: fast, move 2' },
  hover: {
    name: 'Hover Drives',
    tier: 2,
    br: 1,
    req: 'thrusters',
    desc: 'All units cross flooded basins'
  },
  recon: {
    name: 'Recon Satellites',
    tier: 3,
    br: 1,
    req: 'hover',
    desc: 'Units see one tile farther'
  },
  ballistics: { name: 'Ballistics', tier: 1, br: 2, desc: 'Train Railgunners: range 2' },
  shielding: {
    name: 'Shielding',
    tier: 2,
    br: 2,
    req: 'ballistics',
    desc: 'Train Bulwarks: defense 4'
  },
  siege: {
    name: 'Siege Optics',
    tier: 3,
    br: 2,
    req: 'shielding',
    desc: 'Train Arc Cannons: range 3, attack 4'
  },
  excavation: {
    name: 'Excavation',
    tier: 1,
    br: 3,
    desc: 'Harvest ore seams: 4 flux, +2 population'
  },
  grav: { name: 'Grav Rigs', tier: 2, br: 3, req: 'excavation', desc: 'All units climb ridges' },
  mechworks: {
    name: 'Mechworks',
    tier: 3,
    br: 3,
    req: 'grav',
    desc: 'Train Mechs: attack 4, 16 HP'
  }
};
const CITY_NAMES = [
  'Vanta',
  'Orrery',
  'Kelvin',
  'Sable',
  'Perihel',
  'Cinder',
  'Halcyon',
  'Meridian',
  'Quill',
  'Tessel',
  'Lumen',
  'Drift',
  'Axiom',
  'Fathom',
  'Zenith',
  'Ember',
  'Nacre',
  'Solace',
  'Parallax',
  'Brine',
  'Gantry',
  'Umbra'
];
const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1]
];
const SAVE_KEY = 'shardfall-save-v1';
const $ = s => document.querySelector(s);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const shuffle = (a, rnd = Math.random) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = (rnd() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
/*
 * Seeded dice. Map generation draws from these instead of Math.random, so a board can be
 * handed to someone else as a short code (see boardCode() in world.js). Everything that
 * happens after the map exists (the rivals' choices, mostly) stays unseeded.
 */
const hashSeed = s => {
  let h = 2166136261;
  for (const ch of String(s)) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};
const seeded = a => () => {
  a = (a + 0x6d2b79f5) >>> 0;
  let t = a;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/* no I, O, 0 or 1: a seed should survive being read aloud */
const SEED_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newSeed = () =>
  Array.from({ length: 6 }, () => SEED_CHARS[(Math.random() * SEED_CHARS.length) | 0]).join('');

let G = null,
  sel = null,
  moves = null,
  atks = null,
  busy = false,
  fx = [];
const pos = new Map();
let pick = {
  culture: 'helion',
  size: 11,
  rivals: 2,
  layout: 'balanced',
  atmo: 'random',
  diff: 'normal',
  humans: 1, // more than one is hot-seat: players take turns on the same device
  seed: '' // blank rolls a fresh one
};
const LAYOUT = {
  balanced: [-1.1, 1.3, 0.24],
  islands: [-0.35, 1.6, 0.2],
  highlands: [-1.7, 0.55, 0.18],
  wilds: [-1.4, 1.5, 0.5]
};

const idx = (x, y) => y * G.N + x;
const inb = (x, y) => x >= 0 && y >= 0 && x < G.N && y < G.N;
const cheb = (a, b, c, d) => Math.max(Math.abs(a - c), Math.abs(b - d));
const cult = i => CULTURES.find(c => c.key === G.factions[i].key);
const unitAt = (x, y) => G.units.find(u => u.x === x && u.y === y);
const cityAt = (x, y) => {
  const c = G.tiles[idx(x, y)].c;
  return c >= 0 ? G.cities[c] : null;
};
const tileFaction = t => (t.o >= 0 ? G.cities[t.o].owner : -1);
const nCities = i => G.cities.filter(c => c.owner === i).length;
/*
 * Who is at the controls. In a solo game that is always side 0. In hot-seat it is whichever
 * human's turn it is, and everything the screen shows (fog, flux, dispatches) is theirs.
 */
const me = () => G.me || 0;
const isHuman = i => i >= 0 && !!G.factions[i].human;
const diffOf = () => DIFF[G.diff] || DIFF.normal;
/* Dispatches are kept per human player. `to` is one side; leave it out to tell every human. */
const log = (m, to) => {
  for (const f of G.factions) {
    if (!f.human || (to !== undefined && f.i !== to)) continue;
    f.log.unshift(m);
    f.log.length = Math.min(f.log.length, 7);
    f.news = (f.news || 0) + 1;
  }
};
/*
 * A sound cue for the presentation layer. Like everything on `fx`, it is a request, not a
 * call: nothing here knows whether there are speakers. `who` and the tile let the listener
 * decide whether the player at the controls should hear it.
 */
const cue = (name, who, x, y) => fx.push({ kind: 'cue', name, who, x, y, t: performance.now() });
