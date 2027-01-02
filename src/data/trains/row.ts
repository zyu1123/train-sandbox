import { TRAINS, type TrainType, type Unit, halfway, isEngine, isHauled, lastOne, liveryOf, trainType, turnedAbout, unlit } from '.';
import { type Wagon, asLast } from './goods';
import { formerly } from './japan/coaches';

/**
 * Trains that somebody has taken apart on the table, and coupled together
 * again in their own way. What nobody can part is a block: an engine with its
 * tender or its other half, two coaches that share a bogie, or else a single
 * vehicle. Such a train is a row of blocks, which is written down as their
 * names, front first.
 *
 * The name of a block says whose it is and what it is made up of, as in
 * `d51:brown/engine+tender`; the colours are left out for goods wagons and for
 * the coaches that look the same behind every engine, as in `ef210/yo`. The
 * second of two engines that pull a train has a `+` behind its colours. A `<`
 * in front says that a block stands the other way round than in the trains
 * that its type runs in by itself.
 */
export type Row = readonly string[];

interface Block {
  /** Its vehicles as they stand in a train of their own. */
  units: readonly Unit[];
  /** The gap that it would leave to its own like in front of it and behind it. Any two blocks meet half way between that. */
  leaves: readonly [front: number, rear: number];
  /** What it is as the last of a train, if there is a model of it with its lamps on. */
  last: ((unit: Unit) => Unit) | null;
}

/** The blocks that trains of a type are made up of by their names, and the gap between any two of them that follow each other there. */
interface Kinds {
  blocks: Map<string, Block>;
  next: Map<string, number>;
}

/** Does a vehicle belong to the same block as the one ahead of it? */
const isPart = ({ model, mate }: Unit, ahead: Unit): boolean =>
  ahead.insets[1] < 0 || (isEngine(model) && isEngine(ahead.model) && !model.startsWith('second') && !!mate === !!ahead.mate);

/** The vehicles of a train block by block. */
export function blocksOf(units: readonly Unit[]): Unit[][] {
  const blocks: Unit[][] = [];
  units.forEach((unit, i) => (i && isPart(unit, units[i - 1]) ? blocks[blocks.length - 1].push(unit) : blocks.push([unit])));
  return blocks;
}

const labelOf = (block: readonly Unit[]): string => block.map(({ model }) => unlit(model)).join('+');
const pairOf = (ahead: string, behind: string): string => `${ahead} ${behind}`;

const known = new WeakMap<TrainType, Kinds>();

function kindsOf(type: TrainType): Kinds {
  const found = known.get(type);
  if (found) return found;
  const { goods, gap, cars: { min, max, step = 1 }, ends, lamps = false, pairs } = type;
  const [blocks, next] = [new Map<string, Block>(), new Map<string, number>()];
  const note = (train: readonly Unit[][], last: number): void => {
    let behind = last;
    for (let i = train.length - 1; i >= 0; i--) {
      const [units, label] = [train[i], labelOf(train[i])];
      const pulls = isEngine(units[0].model);
      const space = i + 1 < train.length ? (units[units.length - 1].gap ?? gap) : last;
      if (i + 1 < train.length) next.set(pairOf(label, labelOf(train[i + 1])), space);
      // what one leaves follows from what there is between it and the next one, and what that one leaves
      const own = 2 * space - behind;
      if (!blocks.has(label)) blocks.set(label, { units: units.map((unit) => ({ ...unit, model: unlit(unit.model) })), leaves: (pulls && ends) || [own, own], last: lamps && !pulls ? lastOne : null });
      behind = own;
    }
  };
  if (goods) {
    note(blocksOf(goods.engine), goods.gap);
    for (const wagon of goods.wagons) {
      const { models, shape: { gap: own, ...shape }, closes, lamps } = wagon;
      for (const model of models) blocks.set(model, { units: [{ model, ...shape, ...(closes && { turned: true }) }], leaves: [own, own], last: lamps || goods.coaches ? asLast(wagon) : null });
    }
  } else {
    // the longest train has most of them, each with another one behind it
    for (let count = max; count >= min; count -= step) note(blocksOf(type.units(count)), gap);
  }
  if (pairs) {
    const engine = labelOf(type.units(min, []).slice(0, pairs.engine));
    next.set(pairOf(engine, engine), pairs.gap);
  }
  const kinds = { blocks, next };
  known.set(type, kinds);
  return kinds;
}

/** Wagons are the same behind every engine that can have them, and the first type of these stands for all. */
const SHARED = new Map<readonly Wagon[], TrainType>();
for (const type of TRAINS) if (type.goods && !SHARED.has(type.goods.wagons)) SHARED.set(type.goods.wagons, type);

/** A block of a row, found by its name. */
interface Found extends Block {
  type: TrainType;
  /** Its colours. What is shared has none. */
  livery: string;
  label: string;
  mate: boolean;
  turned: boolean;
}

const FORM = /^(<?)([^:/]+)(?::([^/+]*)(\+?))?\/(.+)$/;
const labelIn = (name: string): string => name.slice(name.indexOf('/') + 1);

function find(name: string): Found | null {
  const [, turned, id = '', livery = '', mate, label] = FORM.exec(name) ?? [];
  const type = trainType(id);
  // another one stands in for a type that is not there
  const block = type.id === id && isHauled(type) ? (kindsOf(type).blocks.get(label) ?? kindsOf(type).blocks.get(formerly(id, livery, label))) : undefined;
  return block ? { ...block, type, livery, label: labelOf(block.units), mate: !!mate, turned: !!turned } : null;
}

const pulls = ({ units }: Block): boolean => isEngine(units[0].model);

/** The name of a block that stands as it does in its own train. */
function nameOf(type: TrainType, livery: string, block: readonly Unit[]): string {
  const shared = !isEngine(block[0].model) && type.goods && SHARED.get(type.goods.wagons);
  return shared ? `${shared.id}/${labelOf(block)}` : `${type.id}:${livery}${block[0].mate ? '+' : ''}/${labelOf(block)}`;
}

/** A train of a type as a row of blocks. */
export const rowFrom = (type: TrainType, livery: string, units: readonly Unit[]): string[] => blocksOf(units).map((block) => nameOf(type, livery, block));

/** A block the other way round. */
export const turnedBlock = (name: string): string => (name.startsWith('<') ? name.slice(1) : `<${name}`);
/** The same blocks with the last one in front, and each of them the other way round. */
export const turnedRow = (row: Row): string[] => row.map(turnedBlock).reverse();

/** What there is of a row, under the names that it has now: a later version may have more wagons, and what a player has brought along may have been changed or thrown away. */
export const knownRow = (row: Row): string[] =>
  row.flatMap((name) => {
    const found = find(name);
    if (!found) return [];
    const { type, livery, mate, turned, units } = found;
    return [(turned ? '<' : '') + nameOf(type, liveryOf(type, livery).id, mate ? units.map((unit) => ({ ...unit, mate })) : units)];
  });

function gapBetween(ahead: Found, behind: Found): number {
  const isAlike = ahead.type === behind.type;
  const turned = ahead.turned && behind.turned;
  if (isAlike && ahead.turned === behind.turned) {
    const gap = kindsOf(ahead.type).next.get(turned ? pairOf(behind.label, ahead.label) : pairOf(ahead.label, behind.label));
    if (gap !== undefined) return gap;
  }
  // two engines without a tender are the same at either end
  const { pairs } = ahead.type;
  if (isAlike && pairs && ahead.label === behind.label && pulls(ahead) && !ahead.label.endsWith('tender')) return pairs.gap;
  return halfway(ahead.leaves[ahead.turned ? 0 : 1], behind.leaves[behind.turned ? 1 : 0]);
}

/** The gap between two blocks that are coupled, by their names. */
export function gapIn(ahead: string, behind: string): number {
  const [one, other] = [find(ahead), find(behind)];
  return one && other ? gapBetween(one, other) : 0;
}

/** Who leads a row: the first engine that stands forwards, or the first one at all. Without any it is the first of its wagons. */
export interface Leader {
  type: TrainType;
  livery: string;
  /** Whether it is an engine, and whether it stands forwards. */
  pulls: boolean;
  ahead: boolean;
}

export function leaderOf(row: Row): Leader | null {
  const found = row.flatMap((name) => find(name) ?? []);
  const engines = found.filter(pulls);
  const first = engines.find(({ turned }) => !turned) ?? engines[0] ?? found[0];
  return first ? { type: first.type, livery: liveryOf(first.type, first.livery).id, pulls: !!engines.length, ahead: !first.turned } : null;
}

/** The types of all the engines of a row. */
export const enginesOf = (row: Row): TrainType[] => [...new Set(row.flatMap((name) => find(name) ?? []).filter(pulls).map(({ type }) => type))];

/** The vehicles of a row, front first. Those that are not of the type and the colours of its leader say whose they are. */
export function unitsInRow(row: Row, type: TrainType, livery: string): Unit[] {
  const found = row.flatMap((name) => find(name) ?? []);
  const units = found.flatMap((block, i) => {
    const isOwn = pulls(block) || !block.type.goods ? block.type === type && block.livery === livery : block.type.goods.wagons === type.goods?.wagons;
    const gap = i + 1 < found.length ? gapBetween(block, found[i + 1]) : undefined;
    const own = block.turned ? turnedAbout(block.units) : block.units;
    // coaches of a kind are numbered one after the other
    const nth = block.type.goods?.coaches && !pulls(block) ? found.slice(0, i).filter(({ type: other, label }) => label === block.label && other === block.type).length : 0;
    return own.map((unit, k): Unit => ({
      ...unit,
      ...(nth && { nth }),
      gap: k + 1 < own.length ? (unit.gap ?? block.type.gap) : gap,
      ...(block.mate && { mate: true }),
      ...(!isOwn && { of: { type: block.type.id, livery: block.livery } }),
    }));
  });
  // nobody lights the lamps of wagons that are only left standing somewhere
  const last = found.some(pulls) && found[found.length - 1].last;
  if (last) units.push(last(units.pop()!));
  return units;
}

/** The wagons or coaches of a row by the names of their models, front first. */
export const loadIn = (row: Row): string[] => row.flatMap((name) => find(name) ?? []).filter((block) => !pulls(block)).map(({ label }) => label);

/** How many vehicles each block of a row is. */
export const sizesOf = (row: Row): number[] => row.map((name) => find(name)?.units.length ?? 0);
/** And how many all of them are. */
export const countIn = (row: Row): number => sizesOf(row).reduce((sum, size) => sum + size, 0);

/** Which blocks of a row are engines. */
export const enginesAt = (row: Row): boolean[] => row.map((name) => isEngine(labelIn(name)));

/** Nobody has use for a longer one. */
export const LONGEST_ROW = 160;

/** A row with about so many vehicles: without its last wagons, or with more like the last of them. The engines stay, and so does one wagon if there is no engine. */
export function resizedRow(row: Row, cars: number): string[] {
  const next = [...row];
  let count = countIn(row);
  for (;;) {
    const last = enginesAt(next).lastIndexOf(false);
    if (last < 0 || count === cars) return next;
    const [size] = sizesOf([next[last]]);
    if (count < cars ? count + size > cars : next.length === 1) return next;
    if (count < cars) next.splice(last, 0, next[last]);
    else next.splice(last, 1);
    count += count < cars ? size : -size;
  }
}

/** How few vehicles a row can have that way, how many, and how many of them come or go at a time. */
export function lengthsIn(row: Row): { min: number; max: number; step: number } {
  const [sizes, engines] = [sizesOf(row), enginesAt(row)];
  const last = engines.lastIndexOf(false);
  if (last < 0) return { min: countIn(row), max: countIn(row), step: 1 };
  return { min: sizes.reduce((sum, size, i) => sum + (engines[i] ? size : 0), 0) || sizes[0], max: LONGEST_ROW, step: sizes[last] };
}

/** The ids of the types that the vehicles of a row are of, whether there are any such types or not. */
export const typesIn = (row: Row): string[] => [...new Set(row.flatMap((name) => FORM.exec(name)?.[2] ?? []))];

/** A row in which whatever is of a type and wore some of its colours wears others. */
export const repainted = (row: Row, type: string, before: string, now: string): string[] =>
  row.map((name) => {
    const [, turned, id, livery, mate, label] = FORM.exec(name) ?? [];
    return id === type && livery === before ? `${turned}${id}:${now}${mate}/${label}` : name;
  });

/** The wagon that a block is. Nothing if it is an engine, or a coach of a train that always has the same ones. */
export function wagonIn(name: string): Wagon | undefined {
  const found = find(name);
  return found?.type.goods?.wagons.find(({ models }) => models.includes(found.label));
}
