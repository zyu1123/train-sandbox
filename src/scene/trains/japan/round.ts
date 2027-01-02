import { type Livery, isLong, plainModel } from '../../../data/trains';
import { box } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import { GLASS, MIDDLE, belly, clover, curve, door, prow, row, st, walled } from '../bullet';
import { type Car, M, type SidePen, type Station, aerial, buildStreamliner, diamond, oval, slab, slabUp, tapered } from '../kit';

/** The first Shinkansen trains, with a round nose like an aeroplane's: the 0 series, and the 200 series made for snow. */

const FULL = st(50, 24.7, 4.8, 10.56, 10, 3, 0.6);
const NOSE: Station[] = [
  st(0, 11.4, 9.2, 1.1, 10.3, 2, 0.4),
  st(0.7, 13.1, 7.7, 3.4, 10.2, 2, 1.1),
  st(2.4, 14.8, 6.4, 5.7, 10.1, 2.05, 1.7),
  st(6, 16.4, 5.5, 7.8, 10, 2.15, 1.6),
  st(12, 17.8, 4.9, 9.4, 10, 2.3, 1.1),
  st(19, 18.6, 4.8, 10.2, 10, 2.4),
  st(23, 19.3, 4.8, 10.4, 10, 2.3),
  st(28, 21.9, 4.8, 10.5, 10, 2),
  st(33, 23.8, 4.8, 10.56, 10, 2.1),
  st(40, 24.5, 4.8, 10.56, 10, 2.5),
  FULL,
];
const CAB = 157.2;
/** The two cars with an upper deck that the longest trains of the 200 series had. */
const DOUBLE = st(0, 28, 4.8, 10.56, 10, 3.4, 0.6);
const isDouble = (kind: string): boolean => kind.startsWith('deck');

/** What is on the side of a car, as distances from the end towards Tokyo, which is the rear one here. */
interface Side {
  number: number;
  /** Where its doors begin. Those cars that have washrooms have them behind the rear one. */
  doors: number[];
  /** Panes in a row: where the first begins, how many there are, how far it is from one to the next, and how wide they are. */
  panes: (readonly [from: number, count: number, pitch: number, wide: number])[];
  /** Whether the panes are as high up as in the dining car, where one sits on chairs. */
  high?: true;
}
const DOOR = 4.6;
const LAST = MIDDLE - 1.6 - DOOR;
/**
 * The cars of the 0 series, from photographs of preserved ones. A pane is for
 * two rows of seats, in the green cars too, where they stand further apart.
 */
const SIDES: Record<string, Side> = {
  plain: { number: 25, doors: [17.2, LAST], panes: [[25.5, 10, 11.75, 9]] },
  motor: { number: 26, doors: [1.6, LAST], panes: [[14.85, 11, 11.75, 9]] },
  green: { number: 15, doors: [LAST], panes: [[39.9, 1, 0, 4.4], [47.2, 7, 14.5, 11.6]] },
  'green-motor': { number: 16, doors: [1.6, LAST], panes: [[10.4, 8, 14.5, 11.6]] },
  // seats behind the first four panes; one gets in between them and the counter, which has panes of its own
  buffet: { number: 35, doors: [17.2, 72.9], panes: [[25.5, 4, 11.75, 9], [81.3, 1, 0, 3.2], [90.3, 4, 11.75, 9]] },
  // the only door is for what the kitchen needs
  diner: { number: 36, doors: [8.6], panes: [[27.3, 10, 11.43, 8.7]], high: true },
};

/** The panes of the cars with two decks. Upstairs each is for two rows of seats; below are compartments, or a cafeteria with a place to eat at either end. */
function decks(pen: SidePen, kind: string): void {
  const pane = (x: number, wide: number, y0: number, y1: number): void => pen.pane(x, x + wide, y0, y1, 0.8, '#c9ccc8', 0.22);
  for (let i = 0; i < 7; i++) pane(35.4 + i * 14.5, 8, 18.75, 22.6);
  for (const i of kind === 'deck' ? [0, 1, 4, 5] : [0, 1, 2, 3, 4, 5]) pane(53.6 + i * 12.4, 6.6, 6.2, 9.9);
}

/** Where the band begins on a driving car of the 200 series. */
const ROUNDED = curve([[42.6, 16.7], [40.4, 16.3], [38.4, 15], [37.2, 13.1], [36.9, 11.6], [37.4, 10.4]]);

/** `fine`: with a thin line under the band round the windows, as on the longest trains of the 200 series. */
function side(pen: SidePen, livery: Livery, kind: string, snow: boolean, fine: boolean): void {
  const cab = kind === 'cab' || kind === 'tail';
  const L = pen.width;
  const colour = livery.body;
  const seam = '#8d938f';
  const at = (d: number): number => L - d;
  pen.fill(0, L, pen.low, pen.high, snow ? '#f0ebda' : '#ece7d8');
  // the band round the windows starts in a curve ahead of the doors
  pen.fill(0, cab ? at(42.5) : L, 10.4, 16.7, colour);
  if (cab && snow) pen.poly([[at(42.6), 10.4], ...ROUNDED.map(([d, y]): [number, number] => [at(d), y])], colour);
  else if (cab) pen.round(at(47.5), at(39.5), 10.4, 16.7, 3.1, colour);
  if (fine) pen.fill(0, cab ? at(36.6) : L, 10.9, 11.45, '#f0ebda');
  if (isDouble(kind)) {
    for (const x of [1.6, LAST]) door(pen, x, x + DOOR, 6.9, 17.6, [13, 16.1], seam, 2.4);
    pen.text(`${kind === 'deck' ? 248 : 249}-${livery.number}`, LAST - 3.1, 6.9, 0.9, colour);
    if (kind === 'deck-green') for (const x of [8.4, LAST - 2.2]) clover(pen, x, 15, 1.6);
    return decks(pen, kind);
  }
  if (snow) pen.fill(0, cab ? at(48) : L, 21.2, pen.high, '#b9b8ae');
  pen.fill(0, cab ? at(snow ? 46 : 50) : L, 20.6, 21.2, colour);
  // louvres of the air conditioning along both shoulders of the roof
  if (!snow) for (let x = 6; x < (cab ? at(56) : L - 8); x += 9.6) pen.louvre(x, x + 6.2, 22.2, 23.5, 4, '#7d817c', '#c8c6ba');

  const [low, top, sill, head] = snow ? [6.9, 17.6, 13, 16.1] : [6.4, 18.1, 13.1, 16.75];
  /** A door, the number of the car on the side of it that is nearer to the middle, and that of its type below. */
  const entry = (x: number, type?: string): void => {
    door(pen, x, x + DOOR, low, top, [sill, head], seam, 2.4);
    const way = x < L / 2 ? 1 : -1;
    const beside = way > 0 ? x + DOOR + 1.7 : x - 1.7;
    pen.fill(beside - 0.5, beside + 0.5, 16.95, 17.95, colour);
    if (type) pen.text(`${type}-${livery.number}`, beside + way * 1.4, 6.9, 0.9, colour);
  };
  if (cab) {
    pen.poly([[at(22.4), 19], [at(22.4), 21.6], [at(29), 24.4], [at(31.4), 25], [at(31.4), 20.2], [at(28), 19.2]], '#2d3338');
    pen.poly([[at(23.8), 19.5], [at(30.4), 22.8], [at(30.4), 20.6], [at(27.4), 19.6]], '#66757b');
    pen.seenThrough([[at(22.4), 19], [at(22.4), 21.6], [at(29), 24.4], [at(31.4), 25], [at(31.4), 20.2], [at(28), 19.2]]);
    pen.poly([[at(31.9), 20.3], [at(31.9), 23.4], [at(34.4), 23.4], [at(34.8), 20.6]], '#3c4449');
    pen.poly([[at(35.3), 20.6], [at(35), 23.2], [at(36.8), 22.6], [at(37.8), 20.8]], '#3c4449');
    // the crew's door, between two rails
    pen.seam(at(44.9), at(41.3), low, top, seam, 0.18);
    pen.pane(at(44.1), at(42), sill, head, 0.6);
    for (const d of [41, 45.2]) pen.line([[at(d), 8.2], [at(d), 14.6]], 0.16, '#6f7672');
    if (snow) {
      entry(at(50.7) - DOOR, '221');
      // the net in front of the fan, the pane of the washroom, and nine rows of seats
      pen.seam(at(63.1), at(59.5), 11.75, 19.2, seam, 0.16);
      for (let d = 60; d < 63; d += 0.5) pen.line([[at(d), 12.2], [at(d), 18.8]], 0.1, '#6d8a78');
      row(pen, at(71.3), 1, 0, 4.3, 11.6, 15.5, 0.9);
      row(pen, at(75.5 + 8 * 6.125 + 4.3), 9, 6.125, 4.3, 11.6, 15.5, 0.9);
      pen.pane(at(69.8), at(68), 16.4, 17.5, 0.2);
      for (const [d0, d1, y0, y1] of [[46.8, 50, 5.3, 7.6], [60, 63.5, 7, 9.8]]) pen.seam(at(d1), at(d0), y0, y1, '#c3beae', 0.1);
      return entry(17.2);
    }
    entry(at(47.4) - DOOR, kind === 'tail' ? '22' : '21');
    for (let i = 0; i < 8; i++) pen.pane(at(58 + i * 11.75 + 9), at(58 + i * 11.75), 11.7, 15.7, 0.9, '#c9ccc8', 0.25);
    return;
  }
  if (snow) {
    entry(1.6, kind === 'motor' ? '226' : '225');
    entry(LAST);
    return row(pen, 17.8, 20, 6.125, 4.3, 11.6, 15.5, 0.9);
  }
  const { number, doors, panes, high } = SIDES[kind];
  doors.forEach((x, i) => entry(x, i ? undefined : `${number}`));
  for (const [from, count, pitch, wide] of panes) {
    for (let i = 0; i < count; i++) pen.pane(from + i * pitch, from + i * pitch + wide, high ? 12.6 : 11.7, high ? 16.35 : 15.7, 0.9, '#c9ccc8', 0.25);
  }
  if (kind.startsWith('green')) for (const x of doors) clover(pen, x < L / 2 ? 8.1 : L - 8.1, 14.6, 1.9);
  if (kind === 'diner') {
    // where the train goes, and beside it its name on red
    pen.fill(19.6, 23.4, 16.2, 17.8, '#3a4046');
    pen.fill(pen.far ? 22 : 19.7, pen.far ? 23.3 : 21, 16.3, 17.7, '#a8424a');
  }
  // what the kitchen needs is handed in through a hatch below the panes
  if (kind === 'buffet') pen.seam(140.4, 146.8, 5.8, 9.9, '#c3beae', 0.12);
}

function build(model: string, livery: Livery, snow: boolean): Car {
  const kind = plainModel(model);
  const cab = kind === 'cab' || kind === 'tail';
  const L = cab ? CAB : MIDDLE;
  return buildStreamliner({
    length: L,
    stations: cab ? NOSE : [isDouble(kind) ? DOUBLE : { ...FULL, d: 0 }],
    side: (pen) => side(pen, livery, kind, snow, isLong(model)),
    fit: (kit, hull) => {
      belly(kit, { colour: livery.body, length: L, half: 10.56, front: cab ? 24.4 : undefined });
      // what is on the roof of the others is under a cover at either end of these two, as high as their roof
      if (isDouble(kind)) return kit.add(paint('#dedac9'), ...[-52, 52].map((x) => box(30, 1, 13, x, DOUBLE.top - 0.2, 0)));
      if (snow) for (let x = -60; x < (cab ? 26 : 62); x += 20) kit.add(paint('#a9a89f'), box(15, 0.9, 12, x, 24.7, 0));
      // the rear one of the two driving cars has a pantograph too
      if (kind === 'motor' || kind === 'green-motor' || kind === 'tail') {
        if (snow) walled(kit, '#dedac9', -44, 24.7, [[-12, 23.4], [-10, 27], [10, 27], [12, 23.4]], 6.2, 6);
        else diamond(kit, -44, 24.4, 6.2);
        if (!cab) aerial(kit, 20, 24.6);
      }
      if (!cab) return;
      const x = L / 2;
      const plough = paint(livery.body);
      if (snow) {
        // a deep plough whose lip throws the snow forwards and to the sides
        kit.add(plough, tapered(prow(x + 1.8, 9, 10.4, 14), prow(x - 1.6, 8.4, 9.9, 14), 3.2, 6.1));
        kit.add(plough, tapered(prow(x - 0.6, 8, 8.9, 14), prow(x + 0.4, 8.4, 9.5, 14), 1.1, 3.2));
        kit.add(paint('#dedac9'), slabUp([[x - 39.4, 24.2], [x - 40, 27.4], [x - 38.6, 27.4], [x - 36.4, 24.2]], 0.3)); // aerial
      } else {
        // with a lip that juts out under the nose
        kit.add(plough, tapered(prow(x + 0.2, 8, 9.5, 13), prow(x - 2, 8.2, 9.9, 13), 1.2, 5.3), slab(prow(x - 0.3, 8.8, 9.9, 13), 5.2, 6.1));
        kit.add(M.light, box(4, 0.5, 0.9, x - 38, 25.4, 0), ...[-1.4, 1.4].map((d) => box(0.5, 1, 0.6, x - 38 + d, 24.8, 0)));
      }
      // the round cover over the coupler
      const ring = oval(0, 11, 5.1, snow ? 4.9 : 5.6, 72);
      if (snow) kit.add(paint('#e6dfc6'), hull.onFront(oval(0, 11, 5.1, 4.9, 40)));
      kit.add(paint('#8d938f', 'bare'), hull.seam([...ring, ring[0]]));
      for (const s of [-1, 1] as const) {
        // one big round glass on each flank, with the white and the red lamp behind it
        kit.add(M.bright, hull.onSide(oval(11.6, 10, 2), s));
        const lift = (shape: ReturnType<typeof hull.onSide>, by: number) => shape.translate(by, 0, s * by);
        kit.add(GLASS, lift(hull.onSide(oval(11.6, 10, 1.72), s), 0.04));
        kit.lens('head', lift(hull.onSide(oval(10.85, 10, 0.72), s), 0.08));
        kit.lens('tail', lift(hull.onSide(oval(12.35, 10, 0.72), s), 0.08), true);
      }
    },
  });
}

export const s0 = (kind: string, livery: Livery): Car => build(kind, livery, false);
export const s200 = (kind: string, livery: Livery): Car => build(kind, livery, true);
