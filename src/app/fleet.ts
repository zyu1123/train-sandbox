import { CRAWLING, EASY, type Nose, leastOf } from '../core/bend';
import type { Other } from '../core/berth';
import type { Topology } from '../core/layout';
import { type Hold, holdOf } from '../core/traffic';
import { type Switches, type Temper, type TrainState, type Turning, consistLength, trackFor } from '../core/train';
import { t } from '../lang';
import {
  type Extra, PACE, type TrainType, type Unit, type Words, canCouple, doubled, joined, kmhToModelSpeed, lengthsOf, liveryOf, normalWords, resizedLoad, streamlined, trainType, wagonOf,
} from '../data/trains';
import { type Row, countIn, enginesOf, knownRow, leaderOf, loadIn, resizedRow, rowFrom, unitsInRow } from '../data/trains/row';

/** Vehicles that belong together: what type they are, what they wear and how many of them there are. */
export interface Rake {
  type: string;
  livery: string;
  cars: number;
}

export interface TrainSpec extends Rake {
  /** The wagons of a goods train by the names of their models, front first. */
  load?: readonly string[];
  /** Two engines pull it. The second one is not counted among its vehicles. */
  double?: true;
  /** Another train that is coupled to its rear end and runs with it as one. */
  behind?: Rake;
  /** Of one that somebody has put together out of other trains: what it is made up of, block by block. Its type and its colours are those of the engine that leads, or of the first wagon if there is none. */
  row?: Row;
  /** What somebody has written on it in place of what its colours had. */
  words?: Words;
}

/** What a type of train is called. Whoever has brought one along says so themselves. */
export const nameOfType = ({ name, like }: TrainType): string => (like === undefined ? t(name) : name);

/** A train on the table, as far as it changes only when somebody does something about it. */
export interface Train {
  /** Its number, from 1 on, which it keeps for as long as it is on the table. That of wagons without an engine is above 100: see `isLoose`. */
  id: number;
  spec: TrainSpec;
  /** Dial position, 0 to 1. */
  throttle: number;
  direction: 1 | -1;
  /** What has been put out in its engine: the fire, or the lamp in the cab. */
  dark?: readonly Extra[];
}

/** The rest of it, which changes every frame: where it is, how fast it goes and how fast that changes. */
export interface Moving {
  at: TrainState;
  v: number;
  a: number;
  /** How much of the track ahead of it a moving train keeps for itself to stop on. Negative if it runs backwards, and it lies behind it. */
  claim: number;
  /** The signals ahead of it that have let it past already. */
  cleared: readonly string[];
  permit: Permit | null;
  /** The number of a train that it lets go first, because that one has been waiting. */
  after: number | null;
  /** Some of it is on a curve that it can only creep round. */
  creeps: boolean;
  /** The turntable that all of it has stood on, and which it may leave now without stopping there once more. */
  stood: string | null;
  /** How far it has come in all, less what it went backwards. Its wheels stand as that has left them. */
  come: number;
  /**
   * It has just been made out of others that stood on the table, and is to be seen there in place of them at once.
   * What is coupled to one of its vehicles from behind still has to come up so many millimetres, or to go back if that
   * is less than nothing.
   */
  fresh?: { behind: number; open: number };
}

/** Leave to go past a red signal, slowly and with an eye to the train ahead, and for how many millimetres that is. */
export interface Permit {
  signal: string;
  left: number;
}

/** The numbers go up to this: there is no room for more than two digits on a tag, and on most tables none for so many trains. */
export const MOST_TRAINS = 99;

/** Wagons that stand somewhere without an engine are trains as well, only that nobody can drive them. They go by the letters from A to Z, and their numbers begin after this one. */
const LETTERS = 100;
export const MOST_LOOSE = 26;
export const isLoose = (id: number): boolean => id > LETTERS;
/** What is written on the tag of a train. */
export const tagOf = (id: number): string => (isLoose(id) ? String.fromCharCode(64 + id - LETTERS) : String(id));
/** What a train goes by on a table with others on it. */
export const nameOfTrain = (id: number): string => (isLoose(id) ? t('{letter} 组车厢', { letter: tagOf(id) }) : t('{id} 号车', { id }));

/**
 * The moving part of the trains on the table, by number. It is kept out of
 * the store, or everything that listens to that would be told of every frame;
 * there is always one here for every train that the store has.
 */
export const sim = new Map<number, Moving>();

export const standing = (at: TrainState, come = 0): Moving => ({ at, v: 0, a: 0, claim: 0, cleared: [], permit: null, after: null, creeps: false, stood: null, come });

/** The types of whatever makes a train go. */
function enginesIn({ type, behind, row }: Pick<TrainSpec, 'type' | 'behind' | 'row'>): TrainType[] {
  const engines = row ? enginesOf(row) : [];
  return engines.length ? engines : [type, ...(behind ? [behind.type] : [])].map(trainType);
}

/** The highest speed of a train in km/h. Of two that are coupled, the slower one sets it. */
export const topSpeedOf = (spec: Pick<TrainSpec, 'type' | 'behind' | 'row'>): number => Math.min(...enginesIn(spec).map(({ maxSpeedKmh }) => maxSpeedKmh));

/** The same in millimetres a second, and how the train gets there and back. */
export function powerOf(spec: Pick<TrainSpec, 'type' | 'behind' | 'row'>): Temper & { top: number } {
  const { family, scale } = trainType(spec.type);
  const top = kmhToModelSpeed(topSpeedOf(spec), scale);
  const { start, stop, ease } = PACE[family];
  return { top, pull: top / start, brake: top / stop, ease };
}

/** Its vehicles, front first. */
export function unitsOf({ type: id, livery, cars, load, double, behind, row }: TrainSpec): Unit[] {
  const type = trainType(id);
  if (row) return unitsInRow(row, type, livery);
  const units = double ? doubled(type, type.units(cars, load)) : type.units(cars, load);
  if (!behind) return units;
  const other = trainType(behind.type);
  return joined({ type, livery, units }, { type: other, livery: behind.livery, units: other.units(behind.cars) });
}

export const trainLength = (spec: TrainSpec): number => consistLength(unitsOf(spec), trainType(spec.type).gap);

const turning = new Map<string, Turning & { elbow: number }>();

/** So much sticks out beside the body of a vehicle, and there is a little air between two that pass each other. */
const ELBOW = 1;

/** The curves that a train gets round, slowly or at its own pace, and how much room it takes up to either side. */
export function turningOf(spec: TrainSpec): Turning & { elbow: number } {
  const { type: id, livery, cars: count, load, double, behind, row } = spec;
  // one that somebody has brought along may be another one tomorrow, and wears something else then
  const key = row?.join() ?? [id, trainType(id).like && livery, count, load?.join(), double, behind?.type, behind?.cars].join(':');
  let found = turning.get(key);
  if (!found) {
    const type = trainType(id);
    // the driving cars of the fast trains
    const noseOf = ({ model, turned, of }: Unit): Nose | undefined =>
      streamlined(of ? trainType(of.type) : type) && /^(cab|tail|gran)/.test(model) ? (turned ? 'trail' : 'lead') : undefined;
    const cars = unitsOf(spec).map((unit) => ({ ...unit, gap: unit.gap ?? type.gap, nose: noseOf(unit) }));
    turning.set(key, (found = { least: leastOf(cars, CRAWLING), easy: leastOf(cars, EASY), elbow: Math.max(...cars.map(({ width }) => width)) / 2 + ELBOW }));
  }
  return found;
}

const tracks = new WeakMap<Topology, WeakMap<TrainSpec, Topology>>();

/** The track as it is for a certain train, which is asked for in every step. */
export function trackOf(topo: Topology, spec: TrainSpec): Topology {
  let known = tracks.get(topo);
  if (!known) tracks.set(topo, (known = new WeakMap()));
  let track = known.get(spec);
  if (!track) known.set(spec, (track = trackFor(topo, turningOf(spec))));
  return track;
}

/** What was asked for, or what comes nearest to it of what there is. */
function normalRake({ type: id, livery, cars }: Rake, coupled: boolean): Rake {
  const type = trainType(id);
  const worn = liveryOf(type, livery).id;
  const { min, max, usual, step } = lengthsOf(type, worn, coupled);
  // nothing was said about it, or nothing that could be
  const count = cars < min ? usual : Math.min(cars, max);
  return { type: type.id, livery: worn, cars: min + Math.floor((count - min) / step) * step };
}

export function normalSpec({ load, double, behind, row, words, ...rake }: TrainSpec): TrainSpec {
  const own = row && specFrom(knownRow(row));
  if (own) return words ? { ...own, words } : own;
  const type = trainType(rake.type);
  const second = behind && normalRake(behind, true);
  const coupled = !!second && second.type === behind.type && canCouple(type, liveryOf(type, rake.livery).id, trainType(second.type), second.livery);
  const written = normalWords(type, words);
  const spec: TrainSpec = { ...normalRake(rake, coupled), ...(written && { words: written }), ...(double && type.pairs && { double }), ...(coupled && { behind: second }) };
  if (!type.goods) return spec;
  const { goods } = type;
  // wagons that only a later version has are left out
  const known = load?.filter((model) => wagonOf(goods, model)).slice(0, type.cars.max - goods.engine.length);
  return known ? withLoad(spec, known) : { ...spec, load: resizedLoad(goods, [], spec.cars - goods.engine.length, spec.livery) };
}

/** A goods train with these wagons in place of its own. */
export const withLoad = (spec: TrainSpec, load: readonly string[]): TrainSpec => ({ ...spec, cars: trainType(spec.type).goods!.engine.length + load.length, load });

/** How many vehicles a train has in all. */
export const carsIn = ({ type, cars, double, behind }: TrainSpec): number => cars + ((double && trainType(type).pairs?.engine) || 0) + (behind?.cars ?? 0);

/** Is there an engine in it, or anything else that it could go by? */
export const canGo = ({ row }: TrainSpec): boolean => !row || !!leaderOf(row)?.pulls;

/** The same train with another number of vehicles. */
export function resized(spec: TrainSpec, cars: number): TrainSpec {
  if (spec.row) return specFrom(resizedRow(spec.row, cars)) ?? spec;
  const { goods } = trainType(spec.type);
  return goods ? withLoad(spec, resizedLoad(goods, spec.load ?? [], cars - goods.engine.length, spec.livery)) : { ...spec, cars };
}

const rows = new WeakMap<TrainSpec, Row>();

/** The blocks of a train that an engine pulls, front first: it can be taken apart between any two of them. */
export function rowOf(spec: TrainSpec): Row {
  const type = trainType(spec.type);
  const row = spec.row ?? rows.get(spec) ?? rowFrom(type, liveryOf(type, spec.livery).id, unitsOf(spec));
  rows.set(spec, row);
  return row;
}

/** The train that these blocks are: one of those that there are if it is like them, or else one of its own. Null if there is nothing to it. */
export function specFrom(row: Row): TrainSpec | null {
  const leader = leaderOf(row);
  if (!leader) return null;
  const { type, livery, pulls } = leader;
  const cars = unitsInRow(row, type, livery).length;
  const own = { type: type.id, livery, cars };
  const engines = pulls ? [false, ...(type.pairs ? [true] : [])] : [];
  for (const double of engines) {
    const like: TrainSpec = { ...own, ...(double && { double }), cars: double ? cars - type.pairs!.engine : cars, ...(type.goods && { load: loadIn(row) }) };
    const isOne = type.goods ? loadIn(row).length + type.goods.engine.length === like.cars : like.cars >= type.cars.min && like.cars <= type.cars.max;
    const blocks = isOne ? rowOf(like) : [];
    if (blocks.length === row.length && blocks.every((name, i) => name === row[i])) return like;
  }
  return { ...own, row };
}

/** The lengths that vehicles of a type can have together, from this one down to the shortest. */
const downFrom = ({ type, cars }: Rake): number[] => {
  const { min, step = 1 } = trainType(type).cars;
  return Array.from({ length: Math.floor((cars - min) / step) + 1 }, (_, i) => cars - i * step);
};

/** The same train in every length it can have, from its own down to the shortest. */
export function shorter(spec: TrainSpec): TrainSpec[] {
  if (!spec.row) return downFrom(spec).map((cars) => resized(spec, cars));
  const all = [spec];
  for (let row = spec.row; ; ) {
    const next = resizedRow(row, countIn(row) - 1);
    if (next.length === row.length) return all;
    all.push(specFrom(next)!);
    row = next;
  }
}

/** The same train with another one coupled to it, that one in every length from its own down. */
export const coupledTo = (spec: TrainSpec, behind: Rake): TrainSpec[] => downFrom(behind).map((cars) => normalSpec({ ...spec, behind: { ...behind, cars } }));

const lowest = (trains: readonly Train[], from: number, most: number): number | null =>
  Array.from({ length: most }, (_, i) => from + i).find((id) => !trains.some((t) => t.id === id)) ?? null;
/** The lowest number that no train has, or null if there are as many as there may be. */
export const freeNumber = (trains: readonly Train[]): number | null => lowest(trains, 1, MOST_TRAINS);
/** And the first letter that no wagons have. */
export const freeLetter = (trains: readonly Train[]): number | null => lowest(trains, LETTERS + 1, MOST_LOOSE);

/** The track that a train keeps to itself. */
export const holdFor = (topo: Topology, switches: Switches, { id, spec }: Pick<Train, 'id' | 'spec'>, { at, claim }: Moving): Hold => holdOf(trackOf(topo, spec), switches, id, at, claim);

/** The trains on the table but one, for those who have to keep out of their way. */
export function othersThan(id: number | undefined, { topo, switches, trains }: { topo: Topology; switches: Switches; trains: Train[] }): Other[] {
  return trains.flatMap((other) => {
    const moving = other.id === id ? undefined : sim.get(other.id);
    return moving ? [{ at: moving.at, direction: other.direction, hold: holdFor(topo, switches, other, moving) }] : [];
  });
}
