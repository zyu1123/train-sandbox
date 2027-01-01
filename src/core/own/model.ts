import { tidyName } from '../save';
import { DRAFT, OWN } from '../scenery/own';

/**
 * A train or a thing that somebody has brought along, as it is kept in a file:
 * what they have said about it, and what has been made of it. All of it is in
 * model millimetres already, and stands on the rails or on the ground.
 */

/** The parts of a train that there can be a model of each. A thing that stands beside the track has only the one part. */
export const ROLES = ['head', 'middle', 'tail', 'thing'] as const;
export type Role = (typeof ROLES)[number];

/** A lamp at the end of a vehicle: where it is, and its radius. */
export type Lamp = readonly [x: number, y: number, z: number, r: number];
export interface Lamps {
  front: Lamp[];
  rear: Lamp[];
}

/** What a vehicle runs on: trucks that have been found in its own model, two of ours, or whatever there is under it, which stays where it is in a curve. */
export type Ride = 'found' | 'ours' | 'whole';

/** A solid as it is drawn, in as few numbers as will do (see scene/drawing/corners.ts). The fourth number of the paint says what a corner is made of. */
export interface KeptSolid {
  position: Float32Array<ArrayBuffer>;
  facing: Int8Array<ArrayBuffer>;
  paint: Uint8Array<ArrayBuffer>;
  spot: Int16Array<ArrayBuffer> | null;
  order: Uint16Array<ArrayBuffer> | Uint32Array<ArrayBuffer>;
  /** The ways in which it can be drawn, the finest first: where in the order each of them is, and how many millimetres a pixel may take in for it. */
  levels: { speck: number; start: number; count: number }[];
}

/** The sheet with all that is drawn on a part: a small copy as it goes to the graphics card, and all of it as a picture in a file. */
export interface KeptSheet {
  width: number;
  height: number;
  /** How many of its pixels there are to a millimetre. */
  density: number;
  /** A fourth as wide and as high, four bytes to a pixel, the lowest row first. */
  small: Uint8Array<ArrayBuffer>;
  whole: Uint8Array<ArrayBuffer>;
}

/** What there is to know about a part without what it looks like. */
export interface PartWords {
  /** From one end to the other, from side to side, and from the ground or the rails to the top. */
  size: [long: number, wide: number, high: number];
  /** The colour that stands for it. */
  colour: string;
  lamps: Lamps;
  ride: Ride;
  /** How far from either end the trucks are that are not its own, as a part of its length. */
  ends: number;
  /** Its own trucks, the front one first: how far each is ahead of the middle, and how far its axles are ahead of that. */
  trucks: { at: number; axles: number[]; wheel: number }[];
}

export interface OwnPart extends PartWords {
  body: KeptSolid;
  trucks: { at: number; axles: number[]; wheel: number; frame: KeptSolid | null; pair: KeptSolid | null }[];
  sheet: KeptSheet | null;
}

/** What there is to know about a model before anybody looks at it. */
export interface OwnWords {
  id: string;
  what: 'train' | 'thing';
  name: string;
  about: string;
  /** When it was made or changed the last time, in milliseconds since 1970. */
  time: number;
  /** Of a train: the id of the one of ours that it runs and sounds like, its scale, its highest speed in km/h, and whether it pulls the wagons of that one. */
  train?: { like: string; scale: number; top: number; hauls: boolean };
  /** Of a thing: it may stand wherever somebody puts it, on the track as well. */
  free?: boolean;
  parts: Partial<Record<Role, PartWords>>;
}

export interface OwnModel extends OwnWords {
  parts: Partial<Record<Role, OwnPart>>;
}

/** What tells how one is now from how it was before somebody changed it. */
export const editionOf = ({ time }: Pick<OwnWords, 'time'>): string => `v${time.toString(36)}`;

export const newOwnId = (): string => OWN + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/** The longest that somebody can write about it. */
export const LONGEST_ABOUT = 160;

// ---------------------------------------------------------------------------
// A file may come from anybody, so nothing in it is taken for granted

/** Nothing on the table is as large as this, and nothing has as many corners. */
const [FAR, CORNERS] = [4000, 600_000];

type Raw = Record<string, unknown>;
const isRaw = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNum = (v: unknown, least = -FAR, most = FAR): v is number => typeof v === 'number' && v >= least && v <= most;
const isCount = (v: unknown, most: number): v is number => Number.isInteger(v) && isNum(v, 0, most);
const all = <T>(v: unknown, most: number, read: (one: unknown) => T | null): T[] | null => {
  if (!Array.isArray(v) || v.length > most) return null;
  const list = v.map(read);
  return list.every((one) => one !== null) ? (list as T[]) : null;
};

function readSolid(v: unknown): KeptSolid | null {
  if (!isRaw(v)) return null;
  const { position, facing, paint, spot, order } = v;
  if (!(position instanceof Float32Array) || !(facing instanceof Int8Array) || !(paint instanceof Uint8Array)) return null;
  if (!(spot === null || spot instanceof Int16Array) || !(order instanceof Uint16Array || order instanceof Uint32Array)) return null;
  const corners = position.length / 3;
  if (!Number.isInteger(corners) || corners > CORNERS || facing.length !== 4 * corners || paint.length !== 4 * corners || (spot && spot.length !== 2 * corners)) return null;
  if (order.length > 12 * CORNERS || order.some((corner) => corner >= corners) || position.some((at) => !isNum(at))) return null;
  const levels = all(v.levels, 12, (one) =>
    isRaw(one) && isNum(one.speck, 0) && isCount(one.start, order.length) && isCount(one.count, order.length - one.start) && one.start % 3 === 0 && one.count % 3 === 0
      ? { speck: one.speck, start: one.start, count: one.count }
      : null,
  );
  return levels?.length ? ({ position, facing, paint, spot, order, levels } as KeptSolid) : null;
}

function readSheet(v: unknown): KeptSheet | null {
  if (!isRaw(v)) return null;
  const { width, height, density, small, whole } = v;
  if (!isCount(width, 8192) || !isCount(height, 8192) || !width || !height || width % 4 || height % 4 || !isNum(density, 0.001)) return null;
  if (!(small instanceof Uint8Array) || !(whole instanceof Uint8Array) || small.length !== (width * height) / 4) return null;
  return { width, height, density, small, whole } as KeptSheet;
}

const readLamps = (v: unknown): Lamp[] => all(v, 12, (one) => (Array.isArray(one) && one.length === 4 && one.every((part) => isNum(part)) ? (one as unknown as Lamp) : null)) ?? [];

/** `isWhole` if the lists of numbers are there as well, and not only the words. */
function readPart(v: unknown, isWhole: boolean): PartWords | OwnPart | null {
  if (!isRaw(v)) return null;
  const { size, colour, lamps, ride, ends, sheet } = v;
  const sides = all(size, 3, (one) => (isNum(one, 0.1) ? one : null));
  const body = isWhole ? readSolid(v.body) : null;
  if (sides?.length !== 3 || (isWhole && !body)) return null;
  const trucks = all(v.trucks, 8, (one) => {
    if (!isRaw(one)) return null;
    const axles = all(one.axles, 12, (x) => (isNum(x) ? x : null));
    const [frame, pair] = isWhole ? [readSolid(one.frame), readSolid(one.pair)] : [null, null];
    if (!axles?.length || !isNum(one.at) || !isNum(one.wheel, 0.5, 40) || (isWhole && one.frame && !frame) || (isWhole && one.pair && !pair)) return null;
    return { at: one.at, axles, wheel: one.wheel, ...(isWhole && { frame, pair }) };
  });
  if (!trucks) return null;
  const pictures = isWhole && sheet ? readSheet(sheet) : null;
  if (isWhole && sheet && !pictures) return null;
  return {
    size: sides as PartWords['size'],
    colour: typeof colour === 'string' && /^#[0-9a-f]{6}$/i.test(colour) ? colour : '#8d8778',
    lamps: isRaw(lamps) ? { front: readLamps(lamps.front), rear: readLamps(lamps.rear) } : { front: [], rear: [] },
    ride: ride === 'found' && trucks.length > 1 ? 'found' : ride === 'ours' ? 'ours' : 'whole',
    ends: isNum(ends, 0.05, 0.45) ? ends : 0.17,
    trucks,
    ...(body && { body, sheet: pictures }),
  } as PartWords | OwnPart;
}

function readModel(v: unknown, isWhole: boolean): OwnWords | OwnModel | null {
  if (!isRaw(v) || !isRaw(v.parts) || v.version !== VERSION) return null;
  const { id, what, name, about, time, train, free } = v;
  if (typeof id !== 'string' || !/^own-[a-z0-9]{6,30}$/.test(id) || id === DRAFT || (what !== 'train' && what !== 'thing')) return null;
  const parts: Partial<Record<Role, PartWords>> = {};
  for (const role of what === 'train' ? (['head', 'middle', 'tail'] as const) : (['thing'] as const)) {
    if (v.parts[role] === undefined) continue;
    const part = readPart(v.parts[role], isWhole);
    if (!part) return null;
    parts[role] = part;
  }
  if (!parts[what === 'train' ? 'head' : 'thing']) return null;
  const own = isRaw(train) ? train : {};
  return {
    id,
    what,
    name: (typeof name === 'string' && tidyName(name)) || '自带模型',
    about: typeof about === 'string' ? about.replace(/\p{C}+/gu, ' ').slice(0, LONGEST_ABOUT) : '',
    time: isNum(time, 0, 1e15) ? time : 0,
    ...(what === 'train' && { train: { like: typeof own.like === 'string' ? own.like : '', scale: isNum(own.scale, 20, 400) ? own.scale : 160, top: isNum(own.top, 5, 600) ? own.top : 100, hauls: own.hauls === true } }),
    ...(free === true && { free }),
    parts,
  };
}

const VERSION = 1;
/** What is written into its file. */
export const written = (model: OwnModel): object => ({ app: 'train-sandbox', version: VERSION, ...model });
/** All of a model as it has been read from its file, or null if there is anything wrong with it. */
export const modelFrom = (v: unknown): OwnModel | null => readModel(v, true) as OwnModel | null;
/** The same if only the words have been read. */
export const wordsFrom = (v: unknown): OwnWords | null => readModel(v, false);
