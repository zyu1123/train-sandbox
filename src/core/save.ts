import { BOARD, type Board, LEAST, MOST, depthOf, widthOf } from './board';
import { type PlacedPiece, type SceneryItem, isSignal } from './layout';
import { getDef, isPieceId } from './pieces';
import { contentsOf } from './resize';
import type { WaySpot } from './roads/course';
import { getSceneryDef, isSceneryKind } from './scenery';
import type { Terrain } from './terrain/field';
import { readTerrain, writeTerrain } from './terrain/save';
import type { Seg } from './train';

/**
 * Version 1 had track only. Version 2 added scenery, version 3 more than one
 * train, version 4 tables of other sizes, version 5 signals, version 6
 * mountains and rivers, version 7 the track of a second maker, parts made to
 * measure, turntables, and platforms of any size, and version 8 trains that
 * somebody has taken apart and coupled together in another way.
 */
const SAVE_VERSION = 8;
/** A table with nothing of that on it is written down in such a way that the versions before can read it as well. */
const [WITH_PARTS, WITH_TERRAIN, BEFORE] = [7, 6, 5];

/** Vehicles that belong together. An empty type means that the save is from when there was only one. */
interface SavedRake {
  type: string;
  livery: string;
  cars: number;
}

/** What a train is made of. */
interface SavedSpec extends SavedRake {
  /** The wagons of a goods train, front first. A save from before they could be chosen says only how many there are. */
  load?: readonly string[];
  /** It has a second engine. */
  double?: true;
  /** What is coupled to its rear end. */
  behind?: SavedRake;
  /** All of it block by block, if it is none of the trains that there are. */
  row?: readonly string[];
  /** What somebody has written on it: its number, and the like. */
  words?: Record<string, string>;
}

/** A train on the track: its number, where it stood and which way it was to go. */
interface SavedTrain {
  id: number;
  route: Seg[];
  front: number;
  direction: 1 | -1;
  spec: SavedSpec;
  /** What has been put out in its engine. */
  dark?: string[];
}

export interface SaveData {
  board: Board;
  pieces: PlacedPiece[];
  scenery: SceneryItem[];
  /** What has been made of the ground, if anything has. */
  terrain?: Terrain;
  switches: Record<string, number>;
  /** The signals that somebody keeps at red. */
  held: string[];
  trains: SavedTrain[];
  /** The number of the train that was being driven. */
  chosen: number | null;
  /** The train in the box. */
  boxed: SavedSpec;
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isInt = (v: unknown): v is number => Number.isInteger(v);
const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function readPose(v: unknown): PlacedPiece['pose'] | null {
  if (!isObj(v) || !isNum(v.x) || !isNum(v.y) || !isNum(v.z) || !isNum(v.h)) return null;
  return { x: v.x, y: v.y, z: v.z, h: v.h };
}

/** No table has ever been moved further than this from where it was, an edge at a time. */
const FAR = 100_000;

/** A table of a size that there can be, or the usual one. */
function readBoard(v: unknown): Board {
  if (!isObj(v) || !isNum(v.west) || !isNum(v.east) || !isNum(v.south) || !isNum(v.north)) return BOARD;
  const board = { west: v.west, east: v.east, south: v.south, north: v.north };
  if (Object.values(board).some((edge) => Math.abs(edge) > FAR)) return BOARD;
  return [widthOf(board), depthOf(board)].every((size) => size >= LEAST && size <= MOST) ? board : BOARD;
}

function readPiece(v: unknown): PlacedPiece | null {
  if (!isObj(v) || typeof v.id !== 'string' || typeof v.def !== 'string' || !isPieceId(v.def)) return null;
  const pose = readPose(v.pose);
  return pose && { id: v.id, def: v.def, pose };
}

/** A road has no more spots than this. */
const MOST_SPOTS = 500;

function readWay(v: unknown): WaySpot[] | null {
  if (!Array.isArray(v) || v.length < 2 || v.length > MOST_SPOTS) return null;
  const way = v.flatMap((spot): WaySpot[] => (isObj(spot) && isNum(spot.x) && isNum(spot.y) ? [{ x: spot.x, y: spot.y, ...(isNum(spot.h) && { h: spot.h }) }] : []));
  return way.length === v.length ? way : null;
}

function readScenery(v: unknown): SceneryItem | null {
  if (!isObj(v) || typeof v.id !== 'string' || typeof v.kind !== 'string' || !isSceneryKind(v.kind)) return null;
  const pose = readPose(v.pose);
  const variant = isNum(v.variant) ? Math.min(Math.max(v.variant, 0), 1) : 0.5;
  // a road that somebody has drawn is nothing without its spots
  const way = getSceneryDef(v.kind).drawn ? readWay(v.way) : undefined;
  return way === null ? null : pose && { id: v.id, kind: v.kind, pose, variant, ...(way && { way }) };
}

function readRoute(v: unknown): Seg[] | null {
  if (!Array.isArray(v) || v.length === 0) return null;
  const route: Seg[] = [];
  for (const seg of v) {
    if (!isObj(seg) || typeof seg.piece !== 'string' || !isInt(seg.path)) return null;
    if (seg.dir !== 1 && seg.dir !== -1) return null;
    route.push({ piece: seg.piece, path: seg.path, dir: seg.dir });
  }
  return route;
}

/** No train has more wagons than this, nor more blocks. */
const LONGEST_LOAD = 200;

const readRake = ({ type, livery, cars }: Record<string, unknown>): SavedRake => ({
  type: typeof type === 'string' ? type : '',
  livery: typeof livery === 'string' ? livery : '',
  cars: isInt(cars) ? cars : 0,
});

const readNames = (v: unknown[]): string[] => v.slice(0, LONGEST_LOAD).filter((name) => typeof name === 'string');

function readSpec(v: unknown): SavedSpec {
  const spec = isObj(v) ? v : {};
  const { load, double, behind, row, words } = spec;
  const written = isObj(words) ? Object.entries(words).filter((one): one is [string, string] => typeof one[1] === 'string') : [];
  return {
    ...readRake(spec),
    ...(Array.isArray(load) && { load: readNames(load) }),
    ...(double === true && { double }),
    ...(isObj(behind) && { behind: readRake(behind) }),
    ...(Array.isArray(row) && { row: readNames(row) }),
    ...(written.length && { words: Object.fromEntries(written) }),
  };
}

function readTrain(v: unknown): SavedTrain | null {
  if (!isObj(v) || !isInt(v.id) || v.id < 1 || !isNum(v.front)) return null;
  const route = readRoute(v.route);
  const dark = Array.isArray(v.dark) ? v.dark.filter((one) => typeof one === 'string') : [];
  return route && { id: v.id, route, front: v.front, direction: v.direction === -1 ? -1 : 1, spec: readSpec(v.spec), ...(dark.length && { dark }) };
}

/** Text as an object with a version, or null if it is something else. */
function readObject(text: string): (Record<string, unknown> & { version: number }) | null {
  let raw: unknown;
  try {
    // some editors put a mark in front
    raw = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    return null;
  }
  return isObj(raw) && isInt(raw.version) && raw.version >= 1 ? { ...raw, version: raw.version } : null;
}

/**
 * Read a saved layout. The track must be intact or nothing is loaded; the
 * smaller things (the size of the table, its ground, scenery, switch positions, the trains) are dropped or fall
 * back to defaults if they are damaged, because the track is what took the
 * effort to build.
 */
export function parseSave(text: string): SaveData | null {
  const raw = readObject(text);
  return raw && readData(raw);
}

function readData(raw: Record<string, unknown> & { version: number }): SaveData | null {
  if (raw.version > SAVE_VERSION || !Array.isArray(raw.pieces)) return null;

  const pieces: PlacedPiece[] = [];
  const ids = new Set<string>();
  for (const item of raw.pieces) {
    const piece = readPiece(item);
    if (!piece || ids.has(piece.id)) return null;
    ids.add(piece.id);
    pieces.push(piece);
  }

  const scenery: SceneryItem[] = [];
  if (Array.isArray(raw.scenery)) {
    for (const entry of raw.scenery) {
      const item = readScenery(entry);
      if (!item || ids.has(item.id)) continue;
      ids.add(item.id);
      scenery.push(item);
    }
  }

  const switches: Record<string, number> = {};
  if (isObj(raw.switches)) {
    for (const [id, state] of Object.entries(raw.switches)) {
      if (pieces.some((p) => p.id === id) && isInt(state) && state >= 0) switches[id] = state;
    }
  }

  const held = scenery.filter((item) => isSignal(item) && Array.isArray(raw.held) && raw.held.includes(item.id)).map(({ id }) => id);

  // the first two versions had one train, and what it was made of was written down apart from where it stood
  const single = raw.version < 3;
  const entries = single ? [isObj(raw.train) && { ...raw.train, id: 1, spec: raw.trainSpec }] : raw.trains;
  const trains: SavedTrain[] = [];
  for (const entry of Array.isArray(entries) ? entries : []) {
    const train = readTrain(entry);
    if (train && !trains.some(({ id }) => id === train.id)) trains.push(train);
  }
  const board = readBoard(raw.board);
  const terrain = readTerrain(raw.terrain, board);
  return {
    board,
    pieces,
    scenery,
    ...(terrain && { terrain }),
    switches,
    held,
    trains,
    chosen: (trains.find(({ id }) => id === raw.chosen) ?? trains[0])?.id ?? null,
    boxed: readSpec(single ? raw.trainSpec : raw.boxed),
  };
}

/** Is there a part in it that the versions before do not know? */
const hasNewTrack = ({ def }: PlacedPiece): boolean => {
  const { system, bed, made, stretch, places } = getDef(def);
  return system === 'k' || bed === 'wide' || !!made || !!stretch || !!places;
};
/** Of the platforms it has these two only. */
const isNewPlatform = ({ kind }: SceneryItem): boolean => /^(platform|island)/.test(kind) && !/^platform(-roof)?(-cn)?$/.test(kind);

/** All of it as text can hold it, with the number of the version that can read it. */
function plain({ terrain, ...data }: SaveData, about: object = {}): object {
  const isNew = data.pieces.some(hasNewTrack) || data.scenery.some(isNewPlatform);
  const version = data.trains.some(({ spec }) => spec.row) ? SAVE_VERSION : isNew ? WITH_PARTS : terrain ? WITH_TERRAIN : BEFORE;
  return { version, ...about, ...data, ...(terrain && { terrain: writeTerrain(terrain) }) };
}

export const serializeSave = (data: SaveData): string => JSON.stringify(plain(data));

/** A layout with a name to it: as it is put away, and as it is sent to somebody. */
export interface LayoutFile {
  /** What it is known by to the application that keeps it. One that is sent to somebody has none. */
  id?: string;
  name: string;
  /** When it was put away, in milliseconds since 1970. */
  time: number;
  /** Nobody has put it away: it was about to be lost. */
  spare?: boolean;
  data: SaveData;
}

/** The most letters in a name. */
export const LONGEST_NAME = 40;

/** A name as it can be shown on one line: nothing in it but what can be read. */
export const tidyName = (name: string): string =>
  name
    .replace(/[\p{C}\s]+/gu, ' ')
    .trim()
    .slice(0, LONGEST_NAME)
    .replace(/[\uD800-\uDBFF]$/, '') // the first half of a picture that has been cut in two
    .trim();

/** One system or another does not allow these in the name of a file, */
const FORBIDDEN = /[\\/:*?"<>|]+/g;
/** nor this at one end of it. */
const LOOSE = /^\.+|[. ]+$/g;
/** And with these Windows means something else, whatever comes after the dot. */
const RESERVED = /^(con|prn|aux|nul|com\d|lpt\d)(?=\.|$)/i;

/** What a file is called that goes by this name. */
export const fileNameOf = (name: string): string => name.replace(FORBIDDEN, '_').replace(LOOSE, '_').replace(RESERVED, '$1_') || '_';

/** Why there is no layout to be had from a file: a later version of the application has written it, or it is damaged, or something else altogether. */
export type Unreadable = 'newer' | 'broken';

/** What an id looks like. No layout that comes with the application has one like that. */
const ID = /^(k[a-z\d]{6,30}|file:.{1,200})$/;

/** Nothing is ever laid higher than this. */
const HIGHEST = 1000;

/**
 * Read a file that comes from anywhere. What lies further apart than on the
 * largest table, or up in the clouds, was not built here.
 */
export function parseFile(text: string): LayoutFile | Unreadable {
  const raw = readObject(text);
  if (!raw) return 'broken';
  if (raw.version > SAVE_VERSION) return 'newer';
  const data = readData(raw);
  if (!data) return 'broken';
  const taken = contentsOf(data);
  // the edges of the table are for whole millimetres, and what lies there goes over them a little
  if (taken && Math.max(widthOf(taken), depthOf(taken)) > MOST + 10) return 'broken';
  if ([...data.pieces, ...data.scenery].some(({ pose }) => Math.abs(pose.z) > HIGHEST)) return 'broken';
  return {
    ...(typeof raw.id === 'string' && ID.test(raw.id) && { id: raw.id }),
    name: typeof raw.name === 'string' ? tidyName(raw.name) : '',
    time: isNum(raw.time) ? raw.time : 0,
    ...(raw.spare === true && { spare: true }),
    data,
  };
}

/** `app` is for whoever finds the file and wonders what it is. */
export const serializeFile = ({ data, ...about }: LayoutFile): string => JSON.stringify({ app: 'train-sandbox', ...plain(data, about) });

/** A layout that this version cannot read, with a name and a time on it for a later one that can. What is no layout at all stays as it is. */
export function labelled(text: string, about: Pick<LayoutFile, 'name' | 'time'>): string {
  const raw = readObject(text);
  return raw ? JSON.stringify({ ...raw, ...about }) : text;
}
