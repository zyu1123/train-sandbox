import { type Pose, pose } from '../math';
import { isOwn, ownDefOf } from './own';
import { PLATFORMS, PLATFORM_GAP, madeToMeasure, plainKind } from './platforms';
import { BALES, BEANS, FANS, FRUIT_TREES, HERD, JETTY, PARKED, VINTAGE } from './standing';

/** Everything that can stand on the table besides track: how much ground it takes, how high it is, and where it belongs. */

/** Part of the ground, `w` along the item's own x and `d` along its y, with its middle at (x, y). */
export interface Patch {
  x: number;
  y: number;
  w: number;
  d: number;
}

/** The ground an item covers, centred on its origin. `w` runs along the item's own x, `d` along its y. */
export type Footprint = { shape: 'circle'; r: number } | { shape: 'rect'; w: number; d: number };

/** What a thing is to somebody who draws a plan of the table, listens to it, or puts something down on it. */
export type Sort =
  | 'road' | 'water' | 'field'
  | 'tree' | 'conifer' | 'shrub' | 'fence'
  | 'platform' | 'post' | 'goods'
  | 'house' | 'shop' | 'tower' | 'hall' | 'works'
  | 'vehicle' | 'boat' | 'person' | 'hill';

/** What a road is covered with that is drawn from spot to spot. */
export type Surface = 'asphalt' | 'dirt' | 'path';

/** Ends of the same sort run on into each other. */
export type LinkSort = 'road' | 'field' | 'water' | 'fence';

export interface SceneryDef {
  id: string;
  sort: Sort;
  footprint: Footprint;
  /** How high it reaches above the ground it stands on. */
  height: number;
  /**
   * It touches the ground only here, and what is no higher than `under` may go
   * between: a train through a shed, a road through a gate.
   */
  feet?: { under: number; on: readonly Patch[] };
  /**
   * The item belongs beside the track: its origin stands `offset` from the
   * centre line and its front (+y) faces the rails. `step` snaps it along the
   * track so that neighbours line up end to end; 0 leaves it where the cursor is.
   * With `hangs` it may hang on the side of a line up in the air as well. What
   * is for `plain` track only has no place beside points or on a bridge.
   */
  trackside?: { offset: number; straightOnly: boolean; step: number; hangs?: boolean; plain?: boolean };
  /**
   * The track runs through it from front to back, so far to the right of its
   * middle. With `level` the rails lie in it like those in a road, and can lie
   * nowhere else.
   */
  through?: { at: readonly number[]; level?: boolean };
  /**
   * Ends that run on into the ends of others of the same sort, the way one
   * length of road continues the next. In the item's own frame, facing outwards.
   */
  links?: { sort: LinkSort; ends: Pose[] };
  /** Others of the same sort may overlap it: trees grow into each other. */
  crowds?: boolean;
  /** How near the centre line of a track it may come. TRACK_CLEARANCE unless given. */
  clearance?: number;
  /** Whoever comes along there needs so much room above the ground. */
  passes?: number;
  /** It is open ground: the piers of a line in the air may stand in it, but not on these parts, where there is something already. */
  open?: readonly Patch[];
  /** What it may stand on. */
  on?: readonly Sort[];
  /** How high above the ground those stand that stand on it. */
  top?: number;
  /** Which side of the road it keeps to, looking the way it goes. */
  drives?: 'left' | 'right';
  /** A gate for a road to run through: held over one, it stands across that. */
  spans?: boolean;
  /** A platform that trains call at on both sides. */
  island?: boolean;
  /** One that goes at either end of a row of others. */
  last?: boolean;
  /** One that may stand beside a line on a viaduct as well, and how high that line lies if it does. */
  rises?: boolean;
  level?: number;
  /** It is a road that is drawn from spot to spot, with its edges so far to either side of its middle. */
  drawn?: number;
  surface?: Surface;
  /** It is in nobody's way, and nobody is in its: a player has said so of something of their own. */
  free?: true;
}

/**
 * How near the centre line of a track things may stand. The widest cars, those
 * of the Shinkansen, reach 10.6 mm to either side, and on a curve of 280 mm the
 * corners of the longest swing out to 17.2 mm.
 */
export const TRACK_CLEARANCE = 17.4;

/** Half way between two sidings of a ladder of points, which are 36.2 mm apart, and near enough to it between two tracks that are laid 37 mm apart. There is just room for one. */
const BETWEEN_TRACKS = 18.1;
/** What takes up no more room than its post does. */
const MAST = { sort: 'post', footprint: { shape: 'circle', r: 1.2 }, clearance: 16.8 } as const;
const beside = (step: number, plain = false): SceneryDef['trackside'] => ({ offset: BETWEEN_TRACKS, straightOnly: false, step, hangs: true, ...(plain && { plain }) });

/** Lengths of road are as long as a platform; they are 34 mm wide, a lane each way. */
export const ROAD_WIDTH = 34;
/** From the middle of a road to the middle of a lane. */
export const LANE = 7.4;
/** A road that turns a corner turns it round a spot so far from its middle. */
export const ROAD_BEND = 33;
const ROAD_TOP = 0.6;
/** How thick those are that are drawn from spot to spot. Where two of them meet the one goes on under the other. */
export const THICK: Readonly<Record<Surface, number>> = { asphalt: ROAD_TOP, dirt: 0.45, path: 0.3 };
/** A river is so wide, and turns a corner round a spot so far from its middle. */
export const RIVER_WIDTH = 60;
export const RIVER_BEND = 60;

const FIELD = { w: 140, d: 100 };

/** Two tracks side by side lie so far to either side of the middle between them. */
const PAIR = 18.5;

type Side = 'right' | 'back' | 'left' | 'front';
/** Outward-facing ends in the middle of the sides of a rectangle. `back` is where its +y points: the front of whatever has one. */
const ends = (w: number, d: number, ...on: Side[]): Pose[] =>
  on.map((side) => (side === 'right' ? pose(w / 2, 0, 0) : side === 'back' ? pose(0, d / 2, Math.PI / 2) : side === 'left' ? pose(-w / 2, 0, Math.PI) : pose(0, -d / 2, -Math.PI / 2)));
const ALL = ['right', 'back', 'left', 'front'] as const;
const ALONG = ['right', 'left'] as const;

/** The ends of something that turns a quarter to the right, seen from its left end: round a corner of the square it lies in. */
const bent = (size: number, radius: number): Pose[] => [pose(-size / 2, radius - size / 2, Math.PI), pose(radius - size / 2, -size / 2, -Math.PI / 2)];

const rect = (w: number, d: number): Footprint => ({ shape: 'rect', w, d });
const round = (r: number): Footprint => ({ shape: 'circle', r });

/** Under a line there has to be room for a lorry on a road with a lane each way, for a van on a narrow one, and for people on a path and in the fields. */
const [LORRY, VAN, WALKER, AT_WORK] = [24, 20, 15, 10];
const road = (id: string, w: number, d: number, links: Pose[], height = 1): SceneryDef => ({ id, sort: 'road', footprint: rect(w, d), height, passes: LORRY, links: { sort: 'road', ends: links }, top: ROAD_TOP });
/** One that is drawn from spot to spot. Its footprint is that of a short length of it. */
const drawn = (id: string, half: number, surface: Surface, passes: number): SceneryDef => ({ id, sort: 'road', footprint: rect(120, 2 * half), height: 1, passes, top: THICK[surface], drawn: half, surface });
const river = (id: string, w: number, d: number, links: Pose[]): SceneryDef => ({ id, sort: 'water', footprint: rect(w, d), height: 4, open: [], links: { sort: 'water', ends: links }, top: 0.4 });
const field = (id: string, w: number, d: number, height: number, open?: readonly Patch[]): SceneryDef => ({ id, sort: 'field', footprint: rect(w, d), height, passes: AT_WORK, links: { sort: 'field', ends: ends(w, d, ...ALL) }, top: 0.6, ...(open && { open }) });
/** Trees and what grows like them: the ground that the trunk stands on, and how far from the track the crown keeps it. */
const tree = (id: string, r: number, clearance: number, height: number, sort: Sort = 'tree'): SceneryDef => ({ id, sort, footprint: round(r), height, crowds: true, clearance });
const fence = (id: string, w: number, d: number, height: number): SceneryDef => ({ id, sort: 'fence', footprint: rect(w, d), height, links: { sort: 'fence', ends: ends(w, d, ...ALONG) } });
const plot = (id: string, sort: Sort, w: number, d: number, height: number): SceneryDef => ({ id, sort, footprint: rect(w, d), height });
const post = (id: string, r: number, height: number): SceneryDef => ({ id, sort: 'post', footprint: round(r), height, on: ['road'] });
/** So long and so wide, with its front to the front. */
const vehicle = (id: string, long: number, wide: number, height: number): SceneryDef => ({ id, sort: 'vehicle', footprint: rect(wide, long), height, on: ['road', 'field'], drives: 'left' });
const ANYWHERE = ['platform', 'road', 'field'] as const;
const small = (id: string, w: number, d: number, height: number): SceneryDef => ({ id, sort: 'post', footprint: rect(w, d), height, on: ANYWHERE });

/** Two feet, each `w` by `d`, so far to the right and to the left of the middle. */
const legs = (under: number, x: number, w: number, d: number): SceneryDef['feet'] => ({ under, on: [{ x, y: 0, w, d }, { x: -x, y: 0, w, d }] });

/** What there is in Japan, and what looks the same wherever it is. */
const JAPAN: readonly SceneryDef[] = [
  // stations, and what belongs to one
  ...PLATFORMS,
  plot('station', 'hall', 104, 58, 37),
  plot('station-wood', 'hall', 72, 46, 32),
  { ...plot('footbridge', 'hall', 156, 66, 69), feet: legs(45, 69, 18, 66), through: { at: [-PAIR, PAIR] } },
  plot('cycle-shed', 'hall', 64, 20, 18),
  { ...plot('bus-stop', 'hall', 40, 13, 20), on: ['road'] },

  // along the line
  { id: 'crossing', sort: 'road', footprint: rect(140, ROAD_WIDTH), height: 28, passes: LORRY, links: { sort: 'road', ends: ends(140, ROAD_WIDTH, ...ALONG) }, through: { at: [0], level: true }, top: ROAD_TOP },
  { id: 'crossing-2', sort: 'road', footprint: rect(140, ROAD_WIDTH), height: 28, passes: LORRY, links: { sort: 'road', ends: ends(140, ROAD_WIDTH, ...ALONG) }, through: { at: [-PAIR, PAIR], level: true }, top: ROAD_TOP },
  { id: 'pole', ...MAST, height: 51, trackside: beside(0) },
  // of three lamps and of four: see signals.ts
  { id: 'signal', ...MAST, height: 41, trackside: beside(35, true) },
  { id: 'signal-home', ...MAST, height: 44, trackside: beside(35, true) },
  { id: 'line-sign', ...MAST, height: 14, trackside: beside(0) },
  plot('signal-box', 'works', 46, 30, 60),
  { id: 'water-tower', sort: 'works', footprint: round(13), height: 62 },
  { ...plot('engine-shed', 'works', 50, 190, 64), feet: legs(46, 21.5, 7, 190), through: { at: [0] } },
  plot('coal-stage', 'works', 60, 34, 66),
  { ...plot('goods-shed', 'works', 140, 44, 46), trackside: { offset: PLATFORM_GAP + 22, straightOnly: true, step: 0 }, clearance: PLATFORM_GAP - 0.2 },
  plot('substation', 'works', 84, 56, 48),
  plot('containers', 'goods', 53, 36, 34),
  { ...plot('gantry', 'works', 150, 60, 80), feet: legs(58, 68, 12, 60), through: { at: [-40] } },
  plot('track-hut', 'works', 28, 22, 24),

  // roads, and what stands along them
  road('road', 140, ROAD_WIDTH, ends(140, ROAD_WIDTH, ...ALONG)),
  road('road-short', 70, ROAD_WIDTH, ends(70, ROAD_WIDTH, ...ALONG)),
  road('road-walk', 70, ROAD_WIDTH, ends(70, ROAD_WIDTH, ...ALONG)),
  road('road-bend', 50, 50, bent(50, ROAD_BEND)),
  road('road-tee', ROAD_WIDTH, ROAD_WIDTH, ends(ROAD_WIDTH, ROAD_WIDTH, 'right', 'left', 'front')),
  road('road-cross', ROAD_WIDTH, ROAD_WIDTH, ends(ROAD_WIDTH, ROAD_WIDTH, ...ALL)),
  { ...road('road-bridge', 140, ROAD_WIDTH, ends(140, ROAD_WIDTH, ...ALONG), 17), feet: legs(5, 54, 32, ROAD_WIDTH) },
  { ...road('car-park', 110, 70, ends(110, 70, 'front'), 27), open: PARKED },
  { ...plot('overpass', 'hall', 108, 62, 44), feet: legs(33, 47, 14, 62), on: ['road'] },
  post('street-lamp', 1, 46),
  post('traffic-light', 1, 39),
  post('power-pole', 1.3, 71),
  { ...plot('billboard', 'post', 46, 8, 44) },
  vehicle('car', 30, 12, 11),
  vehicle('taxi', 30, 12, 13),
  vehicle('van', 30, 12, 15),
  vehicle('kei-truck', 23, 11, 13),
  vehicle('bus', 72, 18, 22),
  vehicle('truck', 57, 17, 24),
  vehicle('trailer', 104, 18, 24),
  vehicle('fire-engine', 54, 17, 19),
  vehicle('tractor', 24, 12, 16),
  vehicle('digger', 52, 24, 35),
  vehicle('army-tank', 55, 20, 16),
  vehicle('army-carrier', 46, 19, 15),
  vehicle('army-truck', 48, 17, 19),
  vehicle('army-jeep', 26, 12, 13),
  vehicle('howitzer', 38, 15, 11),

  // houses, shops and towers, and all that a town has one of
  plot('house', 'house', 52, 42, 66),
  plot('building', 'shop', 58, 46, 82),
  plot('conbini', 'shop', 84, 58, 30),
  plot('gas-station', 'shop', 96, 64, 43),
  plot('tower', 'tower', 70, 62, 201),
  plot('tv-tower', 'tower', 56, 56, 300),
  plot('school', 'hall', 150, 62, 85),
  plot('hospital', 'hall', 112, 60, 101),
  plot('fire-station', 'hall', 84, 54, 96),
  plot('police-box', 'hall', 30, 26, 28),
  plot('post-office', 'hall', 64, 46, 50),
  plot('park', 'hall', 110, 80, 37),
  plot('fountain', 'hall', 44, 44, 18),
  plot('shrine', 'hall', 72, 66, 53),
  { ...plot('torii', 'hall', 56, 10, 50), feet: legs(34, 21, 7, 10), spans: true, on: ['road'] },
  plot('temple', 'hall', 100, 84, 62),
  plot('five-storey-pagoda', 'tower', 56, 56, 159),

  // works
  plot('factory', 'works', 120, 84, 45),
  { id: 'chimney', sort: 'works', footprint: round(11), height: 223 },
  plot('warehouse', 'works', 120, 50, 56),
  { id: 'oil-tank', sort: 'works', footprint: round(31), height: 41 },
  { id: 'gas-holder', sort: 'works', footprint: round(27), height: 65 },
  plot('silos', 'works', 86, 40, 134),
  plot('timber-yard', 'works', 100, 60, 27),
  plot('building-site', 'works', 84, 74, 180),
  { id: 'wind-turbine', sort: 'works', footprint: round(9), height: 319 },
  plot('pylon', 'works', 40, 40, 235),

  // the country
  field('field', FIELD.w, FIELD.d, 2.5, []),
  field('vegetables', 70, 50, 13, BEANS),
  field('flowers', FIELD.w, FIELD.d, 15, []),
  field('tea', FIELD.w, FIELD.d, 45, FANS),
  field('orchard', FIELD.w, FIELD.d, 27, FRUIT_TREES),
  field('greenhouse', 100, 70, 22),
  plot('thatched-house', 'house', 76, 62, 64),
  plot('storehouse', 'house', 40, 34, 38),
  plot('barn', 'house', 96, 54, 47),
  plot('water-mill', 'house', 60, 48, 40),
  { ...plot('rice-rack', 'fence', 56, 8, 14), on: ['field'], links: { sort: 'fence', ends: ends(56, 8, ...ALONG) } },
  { id: 'scarecrow', sort: 'post', footprint: round(1.5), height: 14, on: ['field'] },

  // hills and water
  river('river', 140, RIVER_WIDTH, ends(140, RIVER_WIDTH, ...ALONG)),
  river('river-short', 70, RIVER_WIDTH, ends(70, RIVER_WIDTH, ...ALONG)),
  river('river-bend', 90, 90, bent(90, RIVER_BEND)),
  { id: 'pond', sort: 'water', footprint: rect(110, 80), height: 11, open: JETTY, top: 0.4 },
  { id: 'hill', sort: 'hill', footprint: rect(170, 130), height: 73 },
  { id: 'rocks', sort: 'hill', footprint: round(13), height: 16, crowds: true, on: ['water'] },
  plot('camp', 'field', 90, 64, 24),
  { id: 'lighthouse', sort: 'tower', footprint: round(19), height: 124 },
  { id: 'fishing-boat', sort: 'boat', footprint: rect(20, 62), height: 34, on: ['water'] },
  { id: 'rowing-boat', sort: 'boat', footprint: rect(10, 28), height: 13, on: ['water'] },

  // what grows: the crown of a tree is much wider than the ground it stands on, and must clear a train too
  tree('tree', 5, 28, 58),
  tree('conifer', 4, 22, 66, 'conifer'),
  tree('cherry', 5, 28, 46),
  tree('ginkgo', 4, 24, 66),
  tree('maple', 5, 27, 42),
  tree('pine', 5, 27, 50, 'conifer'),
  tree('poplar', 4, 22, 80),
  tree('willow', 5, 27, 49),
  tree('bamboo', 11, 27, 63),
  tree('bush', 4, 18, 9, 'shrub'),
  fence('hedge', 50, 6, 9),
  { id: 'flower-bed', sort: 'shrub', footprint: rect(44, 12), height: 5 },
  { ...tree('reeds', 8, 19, 21, 'shrub'), on: ['water'] },
  fence('wooden-fence', 50, 3, 8),
  fence('wall', 50, 4, 12),

  // small things, most of them for a platform as well
  { id: 'person', sort: 'person', footprint: round(1.6), height: 14, on: ANYWHERE },
  { id: 'people', sort: 'person', footprint: round(8), height: 14, on: ANYWHERE },
  small('bench', 14, 5, 7),
  small('post-box', 4, 4, 11),
  small('vending-machine', 16, 6, 13),
  small('phone-box', 7, 7, 17),
  small('bicycles', 24, 10, 8),
  { id: 'statue', sort: 'hall', footprint: round(8), height: 34 },
];

/** The parts of the world that a table can be in. The names of all that stands in China, or in Europe and America, end so. */
const ENDINGS = { japan: '', china: '-cn', west: '-west' } as const;
export type Region = keyof typeof ENDINGS;
export const REGIONS = Object.keys(ENDINGS) as Region[];
/** Where something is at home, or as it is there. What is the same everywhere has a name like that of the things of Japan. */
export const regionOf = (kind: string): Region => (kind.endsWith(ENDINGS.china) ? 'china' : kind.endsWith(ENDINGS.west) ? 'west' : 'japan');

/** What there is only in China. */
const CHINA: readonly SceneryDef[] = [
  plot('station-cn', 'hall', 164, 66, 82),
  plot('halt-cn', 'hall', 72, 46, 32),
  plot('house-cn', 'house', 52, 42, 61),
  plot('row-house-cn', 'house', 84, 40, 33),
  plot('courtyard-cn', 'house', 116, 112, 38),
  plot('flats-cn', 'tower', 132, 46, 122),
  plot('building-cn', 'shop', 58, 46, 68),
  plot('shops-cn', 'shop', 100, 44, 52),
  plot('news-stand-cn', 'shop', 24, 16, 19),
  { id: 'stone-lion-cn', sort: 'hall', footprint: round(6.5), height: 21, on: ['road'] },
  { ...plot('archway-cn', 'hall', 96, 14, 64), feet: { under: 34, on: [22, 42, -22, -42].map((x) => ({ x, y: 0, w: 7, d: 14 })) }, spans: true, on: ['road'] },
  { id: 'pavilion-cn', sort: 'hall', footprint: round(20), height: 40 },
  { id: 'pagoda-cn', sort: 'tower', footprint: round(27), height: 170 },
  { ...plot('gate-tower-cn', 'tower', 150, 76, 112), feet: legs(34, 47, 56, 76), spans: true },
  { id: 'water-tower-cn', sort: 'works', footprint: round(15), height: 152 },
];

/** What there is only in Europe or America. */
const WEST: readonly SceneryDef[] = [
  plot('station-west', 'hall', 164, 66, 71),
  plot('house-west', 'house', 52, 42, 64),
  plot('building-west', 'shop', 58, 46, 68),
  plot('flats-west', 'tower', 100, 46, 95),
  plot('church-west', 'tower', 100, 54, 149),
  plot('town-hall-west', 'tower', 96, 60, 129),
  { ...plot('gate-west', 'tower', 64, 40, 121), feet: legs(28, 25.5, 13, 40) },
  plot('castle-west', 'tower', 160, 120, 156),
  { id: 'windmill-west', sort: 'works', footprint: round(24), height: 113 },
  plot('market-west', 'hall', 96, 60, 26),
  field('vineyard-west', FIELD.w, FIELD.d, 31, VINTAGE),
  field('pasture-west', FIELD.w, FIELD.d, 35, HERD),
  field('wheat-west', FIELD.w, FIELD.d, 14.4, BALES),
  vehicle('combine-west', 61, 40, 26),
  // America, along the line and out in the desert
  plot('depot-west', 'hall', 96, 48, 43),
  plot('main-street-west', 'shop', 104, 46, 62),
  plot('diner-west', 'shop', 100, 48, 40),
  plot('motel-west', 'hall', 130, 74, 57),
  plot('farmhouse-west', 'house', 78, 62, 57),
  plot('red-barn-west', 'house', 100, 62, 75),
  { id: 'wind-pump-west', sort: 'works', footprint: round(10), height: 66 },
  { ...plot('grain-elevator-west', 'works', 110, 52, 128), trackside: { offset: PLATFORM_GAP + 26, straightOnly: true, step: 0 }, clearance: PLATFORM_GAP - 0.2 },
  { id: 'water-tower-west', sort: 'works', footprint: round(21), height: 180 },
  { ...plot('water-tank-west', 'works', 30, 30, 61), trackside: { offset: TRACK_CLEARANCE + 15.6, straightOnly: false, step: 0 } },
  { ...plot('coaling-tower-west', 'works', 64, 64, 152), feet: legs(46, 25.3, 13.4, 64), through: { at: [0] } },
  plot('brownstone-west', 'house', 84, 46, 85),
  plot('skyscraper-west', 'tower', 84, 74, 330),
  { id: 'mesa-west', sort: 'hill', footprint: rect(170, 130), height: 108 },
  tree('cactus-west', 6, 18, 38),
  plot('oil-pump-west', 'works', 46, 18, 38),
  { ...vehicle('school-bus-west', 66, 17, 21), drives: 'right' },
  { ...vehicle('pickup-west', 34, 13, 12), drives: 'right' },
  plot('camper-west', 'hall', 44, 17, 17),
];

/** What there is all over the world, alike but for what is written on it, its colours, and the side of the road that it drives on. */
const EVERYWHERE = [
  ...PLATFORMS.map(({ id }) => id), 'footbridge', 'cycle-shed', 'bus-stop',
  'crossing', 'crossing-2', 'line-sign', 'signal-box', 'engine-shed', 'goods-shed', 'substation', 'containers', 'gantry', 'track-hut',
  'road-bridge', 'car-park', 'overpass', 'traffic-light', 'power-pole', 'billboard',
  'car', 'taxi', 'van', 'kei-truck', 'bus', 'truck', 'trailer', 'fire-engine', 'tractor', 'digger', 'army-tank', 'army-carrier', 'army-truck', 'army-jeep', 'howitzer',
  'conbini', 'gas-station', 'tower', 'tv-tower', 'school', 'hospital', 'fire-station', 'police-box', 'post-office', 'park', 'statue',
  'factory', 'chimney', 'warehouse', 'oil-tank', 'gas-holder', 'silos', 'timber-yard', 'building-site', 'pylon',
  'scarecrow', 'fishing-boat', 'person', 'people', 'post-box', 'vending-machine', 'phone-box',
];
const asIn = (region: Region) => (def: SceneryDef): SceneryDef => ({ ...def, id: def.id + ENDINGS[region], ...(def.drives && { drives: 'right' }) });
const COMMON = JAPAN.filter(({ id }) => EVERYWHERE.includes(id));

/** Roads that go wherever somebody draws them: one with a lane each way, a narrow one, one that carts have made, and one for people on foot. */
const DRAWN: readonly SceneryDef[] = [drawn('road-own', ROAD_WIDTH / 2, 'asphalt', LORRY), drawn('lane-own', 10, 'asphalt', VAN), drawn('dirt-own', 8.5, 'dirt', VAN), drawn('path-own', 4, 'path', WALKER)];

export const SCENERY: readonly SceneryDef[] = [...JAPAN, ...DRAWN, ...CHINA, ...WEST, ...COMMON.map(asIn('china')), ...COMMON.map(asIn('west'))];

/** By their names: all of the above, and those of the platforms made to measure that somebody has asked for. */
const BY_ID = new Map(SCENERY.map((d) => [d.id, d]));

function defOf(kind: string): SceneryDef | undefined {
  if (isOwn(kind)) return ownDefOf(kind);
  const known = BY_ID.get(kind);
  if (known) return known;
  const made = madeToMeasure(kind, (plain) => BY_ID.get(plain));
  if (made) BY_ID.set(kind, made);
  return made ?? undefined;
}

export const isSceneryKind = (kind: string): boolean => !!defOf(kind);

export function getSceneryDef(kind: string): SceneryDef {
  const def = defOf(kind);
  if (!def) throw new Error(`unknown scenery "${kind}"`);
  return def;
}

/**
 * What takes the place of a thing of Japan in another part of the world: its like there, or the thing itself if that is the same everywhere.
 * The water tower that fills the engines has nothing but the name in common with the one that stands in a Chinese town.
 */
export const kindIn = (region: Region, kind: string): string => (kind !== 'water-tower' && isSceneryKind(kind + ENDINGS[region]) ? kind + ENDINGS[region] : kind);
/** What stands in Japan where this does elsewhere. */
export const japaneseOf = (kind: string): string => kind.slice(0, kind.length - ENDINGS[regionOf(kind)].length);
/** Is it the same thing all over the world, but for what each part of it makes of it? */
export const isEverywhere = (kind: string): boolean => EVERYWHERE.includes(japaneseOf(plainKind(kind)));

export const sortOf = (kind: string): Sort => getSceneryDef(kind).sort;

/** Does a thing belong beside a track or round one? Then it is as high as that, whatever the ground does. */
export const isBound = ({ trackside, through }: SceneryDef): boolean => !!trackside || !!through;

/** Do the piers of a line in the air make room for it: for a road, and in the open for what stands about there? */
export const makeRoom = (kind: string): boolean => sortOf(kind) === 'road' || !!getSceneryDef(kind).open;

/** These lie on the ground, and do not stand on it. */
export const isFlat = (kind: string): boolean => ['road', 'water', 'field'].includes(sortOf(kind)) && getSceneryDef(kind).height < 5;
