import { GAP } from '../../core/own/made';
import { type OwnWords, type PartWords, type Role, editionOf } from '../../core/own/model';
import { hauling } from './goods';
import { type TrainType, type Unit, turnRound } from './kinds';

/** Trains that players have brought along: whatever they look like, each of them runs and sounds like one of ours. */

/** What the names of their models begin with. Whatever else is in such a train belongs to the one that it is like. */
const MODEL = 'own-';
export const ownModel = (role: Role): string => MODEL + role;
/** Which part of a train this is a model of, if it is one of its own. */
export const roleOf = (model: string): Role | null => (model.startsWith(MODEL) ? (model.slice(MODEL.length) as Role) : null);

const LONGEST = 16;

function unitOf(role: Role, { size: [length, width], ride, ends, trucks }: PartWords): Unit {
  const pivots = ride === 'found' ? trucks.map(({ at }) => length / 2 - at) : [ends * length, (1 - ends) * length];
  const between = pivots.slice(1, -1);
  return { model: ownModel(role), length, width, insets: [pivots[0], length - pivots[pivots.length - 1]], ...(between.length && { trucks: between }) };
}

export function ownType(words: OwnWords, like: TrainType): TrainType {
  const { id, name, about, train, parts } = words;
  const { scale, top, hauls } = train!;
  const [head, middle, tail] = (['head', 'middle', 'tail'] as const).map((role) => parts[role] && unitOf(role, parts[role]));
  const own = {
    id,
    name,
    about,
    like: like.id,
    family: like.family,
    since: like.since,
    maxSpeedKmh: top,
    scale: scale as TrainType['scale'],
    gap: GAP,
    // another name every time that it has been changed, so that nobody takes the one from before for it
    liveries: [{ id: editionOf(words), name: '原样', body: parts.head!.colour }],
  };
  if (hauls && like.goods) {
    const engine = middle ? [head!, middle] : [head!];
    const { min, max, usual, runs } = like.cars;
    const more = engine.length - like.goods.engine.length;
    return { ...own, cars: { min: Math.max(min + more, engine.length), max: max + more, usual: usual + more, ...(runs && { runs: runs.map((run) => ({ ...run, cars: run.cars + more })) }) }, ...hauling(engine, GAP, like.goods.wagons, like.goods.makeUps) };
  }
  return {
    ...own,
    cars: { min: 1, max: LONGEST, usual: middle ? 4 : tail ? 2 : 1 },
    units: (count) => (count < 2 ? [head!] : [head!, ...Array.from({ length: count - 2 }, () => middle ?? head!), tail ?? turnRound(head!)]),
  };
}
