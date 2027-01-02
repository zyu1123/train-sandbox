import { type Livery, type TrainType, isOpen, plainModel, streamlined, trainType } from '../../../data/trains';
import type { Room } from '../cabs';
import { cabReach } from '../driving';
import { type Car, type Outline, type Panes, type Rooms, lampsOfRoom, withRooms } from '../kit';
import { type Express, type Look, fitOut, lampsAlong, seatsAlong } from './express';
import { type Layout, board, furnish, lampsIn, placesIn } from './insides';

/**
 * What there is behind the windows of the trains of China that go by themselves.
 * Nobody has to say where those are: the pen that draws a side notes down every
 * pane (`panes` in kit/pen.ts), and everything in here goes by them. Rows of
 * seats stand where there are wide windows one after the other, and a wall
 * between them and the doors. The colours are those of photographs.
 *
 * Distances are from the front of a car.
 */

interface Style extends Look {
  /** What is ahead of the door behind the cab, if there are windows: a few wide seats, or the red ones with a view over the line. */
  ahead?: 'wide' | 'first';
  /** The cars of the first class. */
  finer?: RegExp;
  /** Where the bar is in the car that has one. */
  bar?: { kind: RegExp; span: readonly [from: number, to: number]; counter: 'front' | 'rear' };
}

const WOOD = '#a07a52';
const STYLES: Record<string, Style> = {
  crh2a: { cloth: '#343258', first: '#8c2f33', finer: /^green/, bar: { kind: /^(feed|buffet)/, span: [101, 124.5], counter: 'rear' } },
  crh380a: { cloth: '#4b4542', first: '#a3232b', shell: '#55585a', ahead: 'first' },
  crh380b: { cloth: '#35507c', first: '#a3232b', wall: WOOD, ahead: 'first', finer: /^cab/, bar: { kind: /^buffet/, span: [118, 146], counter: 'rear' } },
  crh5a: { cloth: '#2f55a8', shell: '#4a5059', bar: { kind: /^bar/, span: [37, 62], counter: 'front' } },
  cr200j: { cloth: '#2a3868', first: '#8c2f33', wall: WOOD, finer: /^cab/, bar: { kind: /^bar/, span: [125, 156], counter: 'rear' } },
  cr200jc: { cloth: '#2b3a6b', first: '#8c2f33', wall: WOOD, finer: /^cab/, bar: { kind: /^bar/, span: [12, 39], counter: 'front' } },
  cr300af: { cloth: '#26409a', first: '#8f6f4f', wall: WOOD, finer: /^cab/ },
  cr300bf: { cloth: '#2f4580', first: '#8f6f4f', wall: WOOD, finer: /^cab/ },
  cr400bf: { cloth: '#a5805f', first: '#8d6f55', shell: '#a59c8c', wall: WOOD, ahead: 'wide' },
  cr400afz: { cloth: '#8d7a66', first: '#85725f', ahead: 'wide', finer: /^cab/ },
  cr400bfz: { cloth: '#9a6650', first: '#85604c', wall: WOOD, ahead: 'wide', finer: /^cab/, bar: { kind: /^bar/, span: [23.5, 50], counter: 'front' } },
};
STYLES.cr400afz.bar = { kind: /^bar/, span: [21, 48], counter: 'front' };

/** The coaches with beds, and what is in them: see insides.ts. */
const BEDS: Record<string, 'sleeper' | 'soft'> = { couchette: 'sleeper', sleeper: 'soft' };
const bedsIn = (id: string, kind: string): 'sleeper' | 'soft' | undefined => (id === 'cr200jc' ? BEDS[kind] : undefined);

type Span = readonly [from: number, to: number];
const spanOf = (line: Outline, k: 0 | 1 = 0): Span => [Math.min(...line.map((p) => p[k])), Math.max(...line.map((p) => p[k]))];
const isWide = (line: Outline): boolean => {
  const [[d0, d1], [y0, y1]] = [spanOf(line), spanOf(line, 1)];
  return d1 - d0 > 4.2 && y0 < 13.9 && y1 - y0 > 2;
};
/** The glass in a door is high and narrow, and round at its ends. */
const isDoor = (line: Outline): boolean => spanOf(line, 1)[1] > 16.5 && spanOf(line)[1] - spanOf(line)[0] < 3.4 && !isWide(line);

/** So far apart rows of the second class stand, and those of the first. */
const [SECOND, FIRST] = [6.15, 7.3];
/** Windows that are further from each other than this do not belong to the same room. */
const APART = 15;

/** Where everything is in a car with these panes. */
function planOf(id: string, kind: string, long: number, panes: Panes, hull: Parameters<Rooms>[2]): Express {
  const style = STYLES[id];
  const cab = /^(cab|tail)/.test(kind);
  // behind the cab, and no further ahead than where there is room under the roof
  let from = 0.8;
  if (cab) for (from = long / 2 - cabReach(id, long)[0] + 1.6; from < 60 && hull.crown(from, 0).y < 22.2; ) from += 0.5;
  const inside: Span = [from, long - (id.startsWith('cr200') ? 2.6 : 0.8)];
  const within = (side: 1 | -1): Outline[] => panes[side].filter((line) => spanOf(line)[0] > inside[0] + 0.4 && spanOf(line)[1] < inside[1] - 0.4);
  const [right, left] = [within(1), within(-1)];
  const doors = right.filter(isDoor).map((line) => spanOf(line));
  const bar = style.bar?.kind.test(kind) ? style.bar : undefined;
  const free = ([d0, d1]: Span): boolean => !bar || d1 < bar.span[0] || d0 > bar.span[1];
  // windows one after the other, without a door between them
  const groups: [number, number][] = [];
  for (const [d0, d1] of [...right, ...left].filter(isWide).map((line) => spanOf(line)).filter(free).sort((a, b) => a[0] - b[0])) {
    const last = groups[groups.length - 1];
    const between = last && (d0 - last[1] > APART || doors.some(([a]) => a > last[1] - 0.5 && a < d0) || (bar && bar.span[0] > last[1] - 0.5 && bar.span[0] < d0));
    if (last && !between) last[1] = Math.max(last[1], d1);
    else groups.push([d0, d1]);
  }
  const walls: number[] = [];
  const rows: { from: number; count: number; pitch: number; first?: true }[] = [];
  const lounge: number[] = [];
  let loungeTo: number | undefined;
  groups.filter(([a, b]) => b - a > 11).forEach(([a, b], i) => {
    const [d0, d1] = [Math.max(a - 2.8, inside[0]), Math.min(b + 2.8, inside[1])];
    const isAhead = cab && !i && d0 < 60 && d1 < 86 && !!style.ahead;
    if (d0 > inside[0] + 1) walls.push(d0);
    if (d1 < inside[1] - 1) walls.push(d1);
    if (isAhead && style.ahead === 'wide') {
      const count = Math.max(1, Math.floor((d1 - d0 - 2) / 10));
      for (let k = 0; k < count; k++) lounge.push(d0 + 1 + ((k + 0.5) * (d1 - d0 - 2)) / count);
      loungeTo = d1;
      return;
    }
    const first = isAhead || !!style.finer?.test(kind);
    const pitch = first ? FIRST : SECOND;
    const count = Math.floor((d1 - d0 - 7.2) / pitch) + 1;
    rows.push({ from: d0 + 4.6, count, pitch: count > 1 ? Math.min(pitch * 1.12, (d1 - d0 - 7.2) / (count - 1)) : pitch, ...(first && { first }) });
  });
  if (bar) walls.push(...bar.span.filter((d) => d > inside[0] + 1 && d < inside[1] - 1 && !walls.some((other) => Math.abs(other - d) < 2)));
  return { long, windows: right, left, rows, inside, walls: walls.sort((a, b) => a - b), look: style, ...(bar && { bar }), ...(lounge.length && { lounge, loungeTo }) };
}

/** And in one with beds. */
function bedsOf(what: 'sleeper' | 'soft', long: number, panes: Panes): Layout {
  const spans = panes[1].map((line) => ({ across: spanOf(line), high: spanOf(line, 1), door: isDoor(line) && spanOf(line, 1)[1] > 18.2 }));
  const turned = ([d0, d1]: Span): Span => [long / 2 - d1, long / 2 - d0];
  const bays = [...new Set(spans.filter(({ across: [a, b] }) => b - a > 5).map(({ across: [a, b] }) => Math.round(((a + b) / 2) * 100) / 100))].sort((a, b) => a - b);
  // one that can be opened is two panes, with a bar between them
  const holes = spans.filter(({ door }) => !door).map(({ across, high }) => ({ across, high })).reduce<{ across: Span; high: Span }[]>((all, one) => {
    const same = all.find(({ across }) => Math.abs(across[0] - one.across[0]) < 0.1);
    if (!same) return [...all, one];
    same.high = [Math.min(same.high[0], one.high[0]), Math.max(same.high[1], one.high[1])];
    return all;
  }, []);
  return {
    what, long, old: false, bays: bays.map((d) => long / 2 - d), pitch: (bays[bays.length - 1] - bays[0]) / (bays.length - 1),
    holes: [...holes.map(({ across, high }) => ({ across: turned(across), high })), ...spans.filter(({ door }) => door).map(({ across, high }) => ({ across: turned(across), high }))],
    halls: spans.filter(({ door }) => door).map(({ across: [a, b] }) => turned([(a + b) / 2 - 3.2, (a + b) / 2 + 3.2])),
  };
}

const nameOf = (id: string, kind: string): string => `china-${id}-${bedsIn(id, kind) ? kind : /^(cab|tail)/.test(kind) ? 'cab' : 'mid'}`;

/** What is made behind the windows of a car of this kind. */
const roomsOf = (id: string, model: string): Rooms => (long, panes, hull) => {
  const kind = plainModel(model);
  if (kind.startsWith('engine')) return null;
  const name = nameOf(id, kind);
  const glass = streamlined(trainType(id)) ? 'tint' : 'glass';
  const lens = (kit: Car, holes: Panes, on: typeof hull): void => {
    for (const s of [1, -1] as const) for (const line of holes[s]) kit.lens(glass, on.onSide(line, s).translate(0, 0, -0.2 * s));
  };
  const what = bedsIn(id, kind);
  if (what) {
    const layout = bedsOf(what, long, panes);
    return { holes: panes, fit: (kit, on) => {
      lens(kit, panes, on);
      kit.room(name, (room) => furnish(room, layout)).folk((room) => board(room, layout), name);
    } };
  }
  const plan = planOf(id, kind, long, panes, hull);
  const holes: Panes = { [1]: plan.windows, [-1]: plan.left! };
  return { holes, fit: (kit, on) => {
    lens(kit, holes, on);
    fitOut(kit, on, plan, name);
  } };
};

/** What is behind the windows of these is only drawn. */
const DRAWN = '-drawn';
type Build = (kind: string, livery: Livery) => Car;
const builds = new Map<string, Build>();

/** A train whose cars have something in them, unless they are only to be drawn. */
export function furnished(id: string, build: Build): Build {
  builds.set(id, build);
  return (model, livery) => (model.endsWith(DRAWN) ? build(model.slice(0, -DRAWN.length), livery) : withRooms(roomsOf(id, model), () => build(model, livery)));
}
/** What looks like a car and takes less work, and which of them have the same drawings. */
export const drawnToo = (id: string, alike: Readonly<Record<string, string>> = {}) => ({
  alike: { ...alike, ...Object.fromEntries((trainType(id).saloons ?? []).map((kind) => [kind + DRAWN, alike[kind] ?? kind])) },
  drawn: (kind: string): string | null => (isOpen(kind) || kind.startsWith('engine') || kind.endsWith(DRAWN) ? null : kind + DRAWN),
});

// The lamps are the same in all cars of a train, but for those with a cab.
for (const id of Object.keys(STYLES)) {
  const units = [trainType(id).cars.usual, trainType(id).cars.max].flatMap((count) => trainType(id).units(count));
  for (const { model, length } of units) {
    if (model.startsWith('engine')) continue;
    const name = nameOf(id, plainModel(model));
    const isCab = name.endsWith('-cab');
    lampsOfRoom(name, bedsIn(id, plainModel(model))
      ? lampsIn({ what: 'sleeper', long: length, old: false, bays: Array.from({ length: 10 }, (_, i) => 52 - i * 11.5), pitch: 11.5, holes: [], halls: [] })
      : lampsAlong({ long: length, inside: [isCab ? 52 : 1, length - 1], windows: [], rows: [], walls: [] }), { hue: '#ffe9c4', each: 0.9, bright: 1.6 });
  }
}

const seats = new Map<string, Room | null>();
/** Where one can sit in such a car. It is found out by having its sides drawn, which is done only for whoever gets on. */
export function seatsInFast({ id, liveries }: TrainType, model: string): Room | null {
  const build = builds.get(id);
  if (!build) return null;
  const kind = plainModel(model);
  const key = `${id}:${kind}`;
  if (!seats.has(key)) {
    let room: Room | null = null;
    withRooms((long, panes, hull) => {
      const what = bedsIn(id, kind);
      room = what ? placesIn(bedsOf(what, long, panes)) : seatsAlong(planOf(id, kind, long, panes, hull));
      return null;
    }, () => build(model, liveries[0]));
    seats.set(key, room);
  }
  return seats.get(key)!;
}
