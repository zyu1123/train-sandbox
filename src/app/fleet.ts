import { CRAWLING, EASY, type Nose, leastOf } from '../core/bend';
import type { Other } from '../core/berth';
import type { Topology } from '../core/layout';
import { type Hold, holdOf } from '../core/traffic';
import { type Switches, type Temper, type TrainState, type Turning, consistLength, trackFor } from '../core/train';
import {
  PACE, type Unit, canCouple, doubled, joined, kmhToModelSpeed, lengthsOf, liveryOf, resizedLoad, streamlined, trainType, wagonOf,
} from '../data/trains';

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
}

/** A train on the table, as far as it changes only when somebody does something about it. */
export interface Train {
  /** Its number, from 1 on, which it keeps for as long as it is on the table. */
  id: number;
  spec: TrainSpec;
  /** Dial position, 0 to 1. */
  throttle: number;
  direction: 1 | -1;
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
}

/** Leave to go past a red signal, slowly and with an eye to the train ahead, and for how many millimetres that is. */
export interface Permit {
  signal: string;
  left: number;
}

/** The numbers go up to this. There is not track enough on the table for more. */
export const MOST_TRAINS = 6;

/**
 * The moving part of the trains on the table, by number. It is kept out of
 * the store, or everything that listens to that would be told of every frame;
 * there is always one here for every train that the store has.
 */
export const sim = new Map<number, Moving>();

export const standing = (at: TrainState): Moving => ({ at, v: 0, a: 0, claim: 0, cleared: [], permit: null, after: null, creeps: false, stood: null });

/** The highest speed of a train in km/h. Of two that are coupled, the slower one sets it. */
export const topSpeedOf = ({ type, behind }: Pick<TrainSpec, 'type' | 'behind'>): number =>
  Math.min(...[type, ...(behind ? [behind.type] : [])].map((id) => trainType(id).maxSpeedKmh));

/** The same in millimetres a second, and how the train gets there and back. */
export function powerOf(spec: Pick<TrainSpec, 'type' | 'behind'>): Temper & { top: number } {
  const { family, scale } = trainType(spec.type);
  const top = kmhToModelSpeed(topSpeedOf(spec), scale);
  const { start, stop, ease } = PACE[family];
  return { top, pull: top / start, brake: top / stop, ease };
}

/** Its vehicles, front first. */
export function unitsOf({ type: id, livery, cars, load, double, behind }: TrainSpec): Unit[] {
  const type = trainType(id);
  const units = double ? doubled(type, type.units(cars, load)) : type.units(cars, load);
  if (!behind) return units;
  const other = trainType(behind.type);
  return joined({ type, livery, units }, { type: other, livery: behind.livery, units: other.units(behind.cars) });
}

export const trainLength = (spec: TrainSpec): number => consistLength(unitsOf(spec), trainType(spec.type).gap);

const turning = new Map<string, Turning>();

/** The curves that a train gets round, slowly or at its own pace. */
export function turningOf(spec: TrainSpec): Turning {
  const { type: id, cars: count, load, double, behind } = spec;
  const key = [id, count, load?.join(), double, behind?.type, behind?.cars].join(':');
  let found = turning.get(key);
  if (!found) {
    const type = trainType(id);
    // the driving cars of the fast trains
    const noseOf = ({ model, turned, of }: Unit): Nose | undefined =>
      streamlined(of ? trainType(of.type) : type) && /^(cab|tail|gran)/.test(model) ? (turned ? 'trail' : 'lead') : undefined;
    const cars = unitsOf(spec).map((unit) => ({ ...unit, gap: unit.gap ?? type.gap, nose: noseOf(unit) }));
    turning.set(key, (found = { least: leastOf(cars, CRAWLING), easy: leastOf(cars, EASY) }));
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

export function normalSpec({ load, double, behind, ...rake }: TrainSpec): TrainSpec {
  const type = trainType(rake.type);
  const second = behind && normalRake(behind, true);
  const coupled = !!second && second.type === behind.type && canCouple(type, liveryOf(type, rake.livery).id, trainType(second.type), second.livery);
  const spec: TrainSpec = { ...normalRake(rake, coupled), ...(double && type.pairs && { double }), ...(coupled && { behind: second }) };
  if (!type.goods) return spec;
  const { goods } = type;
  // wagons that only a later version has are left out
  const known = load?.filter((model) => wagonOf(goods, model)).slice(0, type.cars.max - goods.engine.length);
  return known ? withLoad(spec, known) : { ...spec, load: resizedLoad(goods, [], spec.cars - goods.engine.length) };
}

/** A goods train with these wagons in place of its own. */
export const withLoad = (spec: TrainSpec, load: readonly string[]): TrainSpec => ({ ...spec, cars: trainType(spec.type).goods!.engine.length + load.length, load });

/** The same train with another number of vehicles. */
export function resized(spec: TrainSpec, cars: number): TrainSpec {
  const { goods } = trainType(spec.type);
  return goods ? withLoad(spec, resizedLoad(goods, spec.load ?? [], cars - goods.engine.length)) : { ...spec, cars };
}

/** The lengths that vehicles of a type can have together, from this one down to the shortest. */
const downFrom = ({ type, cars }: Rake): number[] => {
  const { min, step = 1 } = trainType(type).cars;
  return Array.from({ length: Math.floor((cars - min) / step) + 1 }, (_, i) => cars - i * step);
};

/** The same train in every length it can have, from its own down to the shortest. */
export const shorter = (spec: TrainSpec): TrainSpec[] => downFrom(spec).map((cars) => resized(spec, cars));

/** The same train with another one coupled to it, that one in every length from its own down. */
export const coupledTo = (spec: TrainSpec, behind: Rake): TrainSpec[] => downFrom(behind).map((cars) => normalSpec({ ...spec, behind: { ...behind, cars } }));

/** The lowest number that no train has, or null if there are as many as there may be. */
export const freeNumber = (trains: Train[]): number | null =>
  Array.from({ length: MOST_TRAINS }, (_, i) => i + 1).find((id) => !trains.some((t) => t.id === id)) ?? null;

/** The track that a train keeps to itself. */
export const holdFor = (topo: Topology, switches: Switches, id: number, { at, claim }: Moving): Hold => holdOf(topo, switches, id, at, claim);

/** The trains on the table but one, for those who have to keep out of their way. */
export function othersThan(id: number | undefined, { topo, switches, trains }: { topo: Topology; switches: Switches; trains: Train[] }): Other[] {
  return trains.flatMap(({ id: other, direction }) => {
    const moving = other === id ? undefined : sim.get(other);
    return moving ? [{ at: moving.at, direction, hold: holdFor(topo, switches, other, moving) }] : [];
  });
}
