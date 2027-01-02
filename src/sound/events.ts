import { type Train, type TrainSpec, sim, unitsOf } from '../app/fleet';
import { type State, carryingNow } from '../app/store';
import { type Layout, type PlacedPiece, type SceneryItem, isBare, midOf } from '../core/layout';
import { compose, pose } from '../core/math';
import { getDef, isSteel } from '../core/pieces';
import { type Sort, sortOf } from '../core/scenery';
import { TILE, type Terrain, columnOf, rowOf } from '../core/terrain/field';
import { consistLength, poseOnRoute } from '../core/train';
import { trainType } from '../data/trains';
import type { Spot } from './hearing';
import type { SoundName } from './recipes';

/**
 * What there is to hear when something has been done to the table. It is read
 * off the store, from what is different after a change, so nothing that makes
 * a change has to know that there are sounds.
 */
interface Event {
  name: SoundName;
  /** Where it is, if it is on the table. */
  spot?: Spot;
  gain?: number;
}

/** How loud these are, beside those that are of the usual loudness. Small things are soft, and what comes often is softer. */
export const LOUD: Partial<Record<SoundName, number>> = {
  press: 0.3, stamp: 0.5, earth: 0.3, notch: 0.16, turn: 0.22, pick: 0.3, found: 0.1, lever: 0.34, page: 0.3, open: 0.26, close: 0.26, brush: 0.3, lift: 0.4, unlay: 0.42, relay: 0.34, points: 0.5, refuse: 0.4,
};
export const USUAL = 0.55;
/** What goes on for as long as a hand is at it is heard no more often than after so many seconds. */
export const APART: Partial<Record<SoundName, number>> = { earth: 0.3 };

/** With more things than this put down or taken away at a time it is a whole table. */
const MANY = 6;
/** The dial has a notch for every twentieth of its way. */
const NOTCHES = 20;

/** What is in one list and not in the other. */
const without = <T extends { id: string }>(list: readonly T[], other: readonly T[]): T[] => {
  if (list === other) return [];
  const ids = new Set(other.map(({ id }) => id));
  return list.filter(({ id }) => !ids.has(id));
};

function laid({ def }: PlacedPiece): SoundName {
  const { frame, kind } = getDef(def);
  if (isSteel({ frame })) return 'laySteel';
  return frame || kind === 'double' ? 'layBig' : 'lay';
}

const PLANTS: readonly Sort[] = ['tree', 'conifer', 'shrub'];
const FLAT: readonly Sort[] = ['field', 'road', 'water'];
const stood = ({ kind }: SceneryItem): SoundName => (PLANTS.includes(sortOf(kind)) ? 'plant' : FLAT.includes(sortOf(kind)) ? 'spread' : 'stand');

/** Where somebody has worked on the ground: one of the parts of it that are not as they were. Null if there is none. */
function worked(now: Terrain = new Map(), before: Terrain = new Map()): Spot | null {
  if (now === before) return null;
  const key = [...now.keys()].find((one) => now.get(one) !== before.get(one)) ?? [...before.keys()].find((one) => !now.has(one));
  return key === undefined ? null : { x: (columnOf(key) + 0.5) * TILE, y: (rowOf(key) + 0.5) * TILE, z: 0 };
}

function building(now: Layout, before: Layout): Event[] {
  const [laidDown, takenUp] = [without(now.pieces, before.pieces), without(before.pieces, now.pieces)];
  const [stoodUp, takenAway] = [without(now.scenery, before.scenery), without(before.scenery, now.scenery)];
  if (laidDown.length + takenUp.length + stoodUp.length + takenAway.length > MANY) {
    return [{ name: isBare(now) ? 'sweep' : 'setUp' }];
  }
  const spot = worked(now.terrain, before.terrain);
  // a road that is drawn goes on being the same one
  const longer = now.scenery === before.scenery ? undefined : now.scenery.find((item) => item.way && before.scenery.some((old) => old.id === item.id && old.way !== item.way));
  return [
    ...(spot ? [{ name: 'earth', spot } as const] : []),
    ...takenUp.map((piece): Event => ({ name: 'unlay', spot: midOf(piece) })),
    ...takenAway.map((item): Event => ({ name: 'lift', spot: item.pose })),
    ...laidDown.map((piece): Event => ({ name: laid(piece), spot: midOf(piece) })),
    ...stoodUp.map((item): Event => ({ name: stood(item), spot: item.pose })),
    ...(longer ? [{ name: stood(longer), spot: compose(longer.pose, pose(longer.way!.at(-1)!.x, longer.way!.at(-1)!.y)) } as const] : []),
  ];
}

/** Where a train is, more or less. */
function placeOf(s: State, id: number): Spot | undefined {
  const at = sim.get(id)?.at;
  return at && poseOnRoute(s.topo, at.route, at.front - at.length / 2);
}

/** What a train is made up of, whatever it wears. */
const makeup = ({ cars, load, double, behind }: TrainSpec): string => [cars, load?.join(), double, behind?.type, behind?.cars].join(':');

/** Where something has been coupled, or taken apart: at the rear of the first of the trains that have come of it, or between two vehicles of the only one. Null if nothing has. */
function jointIn({ trains, topo }: State, before: State): Spot | null {
  const made = trains.find((train) => !before.trains.includes(train) && sim.get(train.id)?.fresh);
  if (!made) return null;
  const { at, fresh } = sim.get(made.id)!;
  const ahead = unitsOf(made.spec).slice(0, fresh!.behind || undefined);
  return poseOnRoute(topo, at.route, at.front - consistLength(ahead, trainType(made.spec.type).gap));
}

function handling(s: State, before: State): Event[] {
  const joint = jointIn(s, before);
  if (joint) return [{ name: 'couple', spot: joint }];
  const events: Event[] = [];
  const was = new Map(before.trains.map((t): [number, Train] => [t.id, t]));
  const moved = before.placingTrain && !s.placingTrain ? s.chosen : null;
  let stopped = false;
  for (const train of s.trains) {
    const old = was.get(train.id);
    was.delete(train.id);
    if (old === train) continue;
    const spot = placeOf(s, train.id);
    const { spec, throttle, direction } = train;
    if (!old || spec.type !== old.spec.type || train.id === moved) events.push({ name: 'rerail', spot });
    else if (makeup(spec) !== makeup(old.spec)) events.push({ name: 'couple', spot });
    else if (spec.livery !== old.spec.livery || spec.behind?.livery !== old.spec.behind?.livery) events.push({ name: 'brush', spot });
    // what is lit or put out in it has the click of its own switch
    else if (train.dark !== old.dark) continue;
    else if (direction !== old.direction) events.push({ name: 'lever' });
    else if (throttle !== old.throttle) {
      // one that has come to the end of the track, which it says, stops without anybody's hand on the dial
      if (s.toast !== before.toast) continue;
      if (!throttle) stopped = true;
      else if (Math.round(throttle * NOTCHES) !== Math.round(old.throttle * NOTCHES)) events.push({ name: 'notch' });
    } else events.push({ name: 'rerail', spot }); // nothing about it is new: it was lifted and put down again
  }
  if (stopped) events.push({ name: 'lever' });
  if (was.size) events.push({ name: 'unrail' });
  return events;
}

/** What has been picked up off the table is put down, there or where it was. If there was no room for it, that is heard already. */
function putDown({ layout, tool, toast }: State, before: State): Event[] {
  const { tool: old, aloft } = before;
  if (old.type !== 'lift' || tool.type === 'lift' || !aloft || (toast !== before.toast && !toast?.fine)) return [];
  const { pieces, items } = layout === before.layout ? old.part : aloft;
  const [first] = [...pieces, ...items];
  // it may have been thrown away
  if (![...layout.pieces, ...layout.scenery].some(({ id }) => id === first.id)) return [];
  const spot = pieces.length ? midOf(pieces[0]) : items[0].pose;
  return [{ name: old.picked.length > MANY ? 'layBig' : pieces.length ? laid(pieces[0]) : stood(items[0]), spot }];
}

/** What is held in the hand, and how. */
function holding({ tool, ghost, aloft }: State, before: State): Event[] {
  const { tool: old } = before;
  if (tool !== old && tool.type !== 'select') {
    if (tool.type === 'place') return [{ name: old.type === 'place' && old.def === tool.def ? 'turn' : 'pick' }];
    if (tool.type === 'terrain' || tool.type === 'all') return [{ name: 'pick' }];
    if (tool.type === 'area') return old.type === 'select' ? [{ name: 'pick' }] : [];
    if (tool.type === 'lift') return [old.type === 'lift' ? { name: 'turn' } : { name: tool.part.pieces.length ? 'unlay' : 'lift', spot: tool.grip }];
    if (old.type !== 'scenery' || old.kind !== tool.kind || old.looks !== tool.looks) return [{ name: 'pick' }];
    if (tool.begun && !old.begun) return [{ name: 'press' }];
    // what comes to hand after one has been put down may look different, which nobody hears
    return tool.rot !== old.rot || tool.turn !== old.turn ? [{ name: 'turn' }] : [];
  }
  const isFound = (ghost?.snapped && !ghost.chained && before.ghost && !before.ghost.snapped) || (aloft?.snapped && before.aloft && !before.aloft.snapped);
  return isFound ? [{ name: 'found', gain: 0.35 }] : [];
}

/** All that is to be heard of a change, `before` being how things were. */
export function eventsOf(s: State, before: State): Event[] {
  const events: Event[] = [];
  const add = (...more: Event[]): number => events.push(...more);

  // all of it has been moved, and is set down: nothing about it is new but where it is
  const isDown = !!carryingNow(before) && !carryingNow(s) && s.past.at(-1)?.layout === before.carrying?.before;
  if (isDown) add({ name: 'layBig' });
  else if (s.layout !== before.layout) add(...building(s.layout, before.layout));
  // a whole table comes with its trains on it, and with its points as they lie
  const whole = events.some(({ name }) => name === 'setUp' || name === 'sweep');
  if (!whole) {
    if (s.switches !== before.switches && s.layout === before.layout) {
      for (const [id, state] of Object.entries(s.switches)) {
        const piece = s.topo.pieces.get(id);
        if (piece && state !== (before.switches[id] ?? 0)) add({ name: 'points', spot: midOf(piece) });
      }
    }
    if (s.held !== before.held && s.layout === before.layout) {
      const set = s.topo.signals.filter(({ id }) => s.held.includes(id) !== before.held.includes(id));
      add(...set.map(({ pose }): Event => ({ name: 'relay', spot: pose })));
    }
    if (s.trains !== before.trains) add(...handling(s, before));
    if (s.toast && !s.toast.fine && s.toast !== before.toast && s.layout === before.layout && s.trains === before.trains && s.waiting === before.waiting) add({ name: 'refuse' });
    add(...putDown(s, before));
    if (s.mode !== before.mode || s.admiring !== before.admiring) add({ name: 'page' });
    else if (s.drawer !== before.drawer) add({ name: s.drawer ? 'open' : 'close' });
  }

  // one that has been put away gets a stamp, and one that has been thrown away is swept off
  if (s.kept !== before.kept && !whole) add({ name: s.kept.length < before.kept.length ? 'lift' : 'stamp' });
  add(...holding(s, before));
  if (s.placingTrain && !before.placingTrain) add({ name: 'pick' });
  return events;
}
