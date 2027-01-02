import * as THREE from 'three';
import type { Livery } from '../../../data/trains';
import { bar, box, rod, shade } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import {
  type BogieStyle,
  Car,
  type FacePen,
  M,
  type Shape,
  type SidePen,
  buildCar,
  coupler,
  crown,
  hung,
  loft,
  plainEnd,
  roofAt,
  slab,
  tank,
} from '../kit';
import { TSUBAME_TAIL, hang } from './signs';

/** The coaches that locomotives pull. */

/** Under those from before the war. */
export const TR23: BogieStyle = { base: 16.3, wheel: 2.87, frame: 'cast' };

// ---------------------------------------------------------------------------
// Coaches of steel with battens above and below a row of sash windows, a
// deck at one end or both and a deep arched roof, as they were built from the
// thirties to the fifties.

const S35: Shape = { half: 9.33, bottom: 6.2, gutter: 20.4, rise: 4, flat: 2.1 };

/** Distances along the sides are from the end that leads. */
interface OldCoach {
  name(livery: Livery): string;
  /** How far along the name is painted, and the board that says where the train goes. */
  at: number;
  board: number;
  /** The doors of the decks, from and to. */
  doors: [d0: number, d1: number][];
  /** Where the first of the passengers' windows begins, how many there are, how wide, and from one to the next. */
  windows: [from: number, count: number, each: number, pitch: number];
  /** Narrower ones, for the guard and the washrooms. */
  small: [d0: number, d1: number][];
  /** Lower and upper edge of the windows, and the lower edges of the battens. */
  glass: [number, number];
  battens: [number, number];
  ventilators: number;
  /** Truss rods under the floor, which the later ones could do without. */
  rods?: boolean;
}

/** The name of a coach that has so many of its kind in front of it: its number is as much higher. */
export const further = (name: string, nth = 0): string => name.replace(/\d+$/, (number) => String(Number(number) + nth));

const OLD: Record<string, OldCoach> = {
  // after オハ35 1109
  oha35: {
    name: ({ number }) => `オハ35 ${number}`,
    at: 41.6,
    board: 65,
    doors: [[1.6, 6.4], [123.6, 128.4]],
    windows: [15.6, 10, 7.2, 10.4],
    small: [[118.4, 120.8]],
    glass: [13, 18],
    battens: [12.4, 18.3],
    ventilators: 8,
    rods: true,
  },
  // スハ45 13, built for the north with double windows
  suha45: {
    name: () => 'スハ45 13',
    at: 80,
    board: 80,
    doors: [[0.7, 5.9], [124.2, 129.4]],
    windows: [8.7, 11, 6.4, 9.67],
    small: [[115.9, 120.5]],
    glass: [12.7, 17.2],
    battens: [11.8, 17.5],
    ventilators: 9,
  },
  // スハ44: one row of seats after another, all facing the way the train goes, and only one deck
  suha44: {
    name: () => 'スハ44 12',
    at: 76,
    board: 76,
    doors: [[124.2, 129.2]],
    windows: [5.4, 20, 4.45, 5.57],
    small: [[118.2, 122.5]],
    glass: [12.7, 17.2],
    battens: [11.8, 17.5],
    ventilators: 9,
  },
};
// スハフ44 101 was a スハ45 whose first bay had been made into the guard's room
OLD.suhafu44 = { ...OLD.suha45, name: () => 'スハフ44 101' };

function sideOld(pen: SidePen, livery: Livery, coach: OldCoach): void {
  const L = pen.width;
  const at = (d: number): number => L - d;
  const { body } = livery;
  const [dark, frame] = [shade(body, 0.5), shade(body, 0.72)];
  const [low, high] = coach.glass;
  pen.fill(0, L, 6.2, 20.4, body);
  pen.modelling(0.12);
  pen.fill(0, L, 19.8, 20.4, shade(body, 0.7));
  const [from, to] = [coach.doors[0][0] < 60 ? coach.doors[0][1] + 1 : 0, coach.doors[coach.doors.length - 1][0] - 1];
  for (const y of coach.battens) pen.fill(at(to), at(from), y, y + 0.5, shade(body, 0.78));
  for (const [d0, d1] of coach.doors) {
    const [x0, x1] = [at(d1), at(d0)];
    pen.fill(x0, x1, 6.2, 18.7, dark);
    pen.seam(x0, x1, 6.2, 18.7, shade(body, 0.35), 0.18);
    pen.pane(x0 + 1.3, x1 - 1.3, 13.4, 17.6, 0.2, shade(body, 0.8), 0.15);
    for (const e of [x0 - 0.5, x1 + 0.5]) pen.fill(e - 0.1, e + 0.1, 8.4, 16.6, '#c9c2ae');
  }
  const [first, count, each, pitch] = coach.windows;
  for (let i = 0; i < count; i++) pen.sashes(at(first + i * pitch + each), 1, each, low, high, frame);
  for (const [d0, d1] of coach.small) pen.pane(at(d1), at(d0), low + 0.5, high - 0.3, 0.2, frame, 0.2);
  const board = at(coach.board);
  pen.fill(board - 2, board + 2, coach.battens[0] - 1.2, coach.battens[0] - 0.4, '#efe9d8');
  pen.text(further(coach.name(livery), livery.nth), at(coach.at), 8.8, 0.9, '#e9e0c8');
}

/** The end that nothing is coupled to: the way through to the next coach is shut. */
function lastEnd(pen: FacePen, body: string): void {
  plainEnd(pen, body);
  pen.round(-3.2, 3.2, 7, 20.3, 1.4, '#9b9d98');
  pen.round(-2.5, 2.5, 7.5, 19.6, 0.9, shade(body, 0.6));
  pen.pane(-1.5, 1.5, 13.4, 18.2, 0.2, shade(body, 0.4), 0.2);
}

export function oldCoach(which: string, livery: Livery, tail: boolean): Car {
  const L = 130;
  const top = crown(S35);
  const coach = OLD[which];
  return buildCar({
    length: L,
    shape: S35,
    roof: paint('#8a867e'),
    side: (pen) => sideOld(pen, livery, coach),
    end: (pen) => plainEnd(pen, livery.body),
    face: tail ? (pen) => lastEnd(pen, livery.body) : undefined,
    gangways: { front: !tail, rear: true },
    fit: (kit) => {
      const every = 114 / coach.ventilators;
      for (let i = 0; i < coach.ventilators; i++) {
        const x = (i - (coach.ventilators - 1) / 2) * every;
        kit.add(M.dark, box(4.6, 1.1, 3.2, x, top + 0.3, 0), box(5.2, 0.3, 3.8, x, top + 0.95, 0));
      }
      kit.add(M.dark, box(112, 0.9, 1, 0, 5.8, 6.6), box(112, 0.9, 1, 0, 5.8, -6.6), hung(-6, 12, 5, 4.4, 4, 6.6), tank(12, 13, -5, 1.4), hung(10, 7, 5, 4, 3.6, 6.6));
      if (coach.rods) for (const z of [-7, 7]) kit.add(M.steel, bar([-34, 5.6, z], [-12, 3.2, z], 0.35), bar([-12, 3.2, z], [12, 3.2, z], 0.35), bar([12, 3.2, z], [34, 5.6, z], 0.35));
      coupler(kit, -L / 2, -1, 5);
      coupler(kit, L / 2, 1, 5);
      if (tail) for (const z of [-6.8, 6.8]) kit.lamp('tail', 0.65, L / 2 + 0.3, 9.4, z);
    },
  });
}

// ---------------------------------------------------------------------------
// マイテ49 2, the observation car at the end of the つばめ. Its deck faces
// forwards here, as the car is turned round to run at the end of the train.

const DECK = { wall: 54, corner: 60, end: 63.6, floor: 8 };
const DECK_LENGTH = 128;

/** How far out the rounded end of the deck reaches, z off the centre line. */
const rim = (z: number): number => DECK.end - (DECK.end - DECK.corner) * Math.min(Math.abs(z) / S35.half, 1) ** 4;

/** Distances along the side of the saloon are from the deck. */
function side49(pen: SidePen, { body }: Livery): void {
  const L = pen.width;
  const at = (d: number): number => L - d;
  const frame = shade(body, 0.72);
  pen.fill(0, L, pen.low, pen.high, body);
  pen.modelling(0.12);
  pen.fill(0, L, 19.8, 20.4, shade(body, 0.7));
  pen.fill(at(114), at(0.6), 17.2, 17.75, shade(body, 0.78));
  pen.fill(at(114), at(0.6), 11.7, 12.35, shade(body, 0.78));
  pen.stripe(at(114), at(0.6), 10.7, 11.7, '#ece3c8'); // the white band of the first class
  for (const d of [2.8, 11.4, 20.6, 29.1]) pen.pane(at(d + 7.4), at(d), 13, 16.9, 0.1, frame, 0.3);
  for (const d of [41.4, 46.6, 53.8, 60.1, 66.4, 72.7, 79, 85.4]) pen.pane(at(d + 4.2), at(d), 13, 16.9, 0.1, frame, 0.3);
  pen.fill(at(99), at(94.9), 13, 16.9, '#dfe3dd');
  pen.pane(at(106.3), at(102.8), 13, 16.9, 0.1, frame, 0.3);
  pen.fill(0, 3.9, pen.low, 18.7, shade(body, 0.5));
  pen.pane(1, 3.1, 13.4, 17.6, 0.2, shade(body, 0.8), 0.15);
  pen.fill(at(65.4), at(60), 10.6, 11.8, '#2a3f63');
  pen.text('大阪行', at(62.7), 11.2, 0.95, '#f2efe2');
  pen.text('マイテ49 2', at(60.6), 8.8, 0.95, '#e9e0c8');
}

export function maite49(livery: Livery): Car {
  const kit = new Car();
  const [L, saloon] = [DECK_LENGTH, DECK.wall + DECK_LENGTH / 2];
  const { body } = livery;
  const roof = paint('#8a867e');
  const wood = paint(shade(body, 0.62), 'bare');
  const top = crown(S35);
  kit.include(
    buildCar({
      length: saloon,
      shape: S35,
      roof,
      side: (pen) => side49(pen, livery),
      end: (pen) => plainEnd(pen, body),
      face: (pen) => {
        pen.fill(-9.4, 9.4, pen.low, pen.high, shade(body, 0.8));
        for (const [a0, a1] of [[-8.4, -6.6], [-6.2, -3.1], [-1.8, 1.8], [3.1, 6.2], [6.6, 8.4]]) pen.pane(a0, a1, 11.4, 18.4, 0.15, shade(body, 0.5), 0.3);
        pen.seam(-2.3, 2.3, 8, 18.9, shade(body, 0.4), 0.2);
      },
      fit: (car) => {
        for (const x of [47, 29, 9.4, -1.5, -14.5, -27, -49]) car.add(M.dark, box(4.8, 1.1, 3.2, x, top + 0.3, 0), box(5.4, 0.3, 3.8, x, top + 0.95, 0));
        car.add(M.dark, box(104, 0.9, 1, -5, 5.8, 6.6), box(104, 0.9, 1, -5, 5.8, -6.6), tank(0, 9, 6.4, 1.5), hung(-20, 13, 6, 4, 4.4, 6.6), hung(-10, 5, 6.2, 3, 4, 6.6), hung(-14, 9, -6, 4, 4.4, 6.6));
      },
    }),
    new THREE.Matrix4().makeTranslation(DECK.wall - saloon / 2, 0, 0),
  );
  coupler(kit, -L / 2, -1, 5.6);

  // the roof runs on over the deck, falling a little, and ends in a board
  const zs = Array.from({ length: 25 }, (_, i) => S35.half * Math.cos((Math.PI * i) / 24));
  const arch = (z: number, rise: number): number => S35.gutter + ((roofAt(S35, z) - S35.gutter) / S35.rise) * rise;
  const row = (u: number): [number, number, number][] => zs.map((z) => [DECK.wall + (rim(z) + 0.4 - DECK.wall) * u, arch(z, S35.rise - 1.4 * u * u), z]);
  kit.add(roof, loft(Array.from({ length: 7 }, (_, i) => row(i / 6))));
  const board = paint(body);
  kit.add(board, loft([row(1), zs.map((z) => [rim(z) + 0.4, S35.gutter - 0.6, z])]));
  zs.slice(1).forEach((z, i) => {
    const [x0, x1] = [rim(zs[i]) + 0.45, rim(z) + 0.45];
    kit.add(wood, bar([x0, arch(zs[i], S35.rise - 1.5) - 0.2, zs[i]], [x1, arch(z, S35.rise - 1.5) - 0.2, z], 0.4));
  });
  for (const z of [-9.2, 9.2]) kit.add(board, box(DECK.corner - DECK.wall, 0.8, 0.4, (DECK.wall + DECK.corner) / 2, S35.gutter - 0.2, z));

  // ceiling, floor, the beam under it, and the steps at either side
  const rounding = [-9.2, -8.7, -8, -7, -5.5, -3, 0, 3, 5.5, 7, 8, 8.7, 9.2];
  const plan = (half: number, back: number): [number, number][] => [
    [DECK.wall, half],
    ...[...rounding].reverse().map((z): [number, number] => [rim(z) - back, (z / 9.2) * half]),
    [DECK.wall, -half],
  ];
  kit.add(paint('#d8cfb8'), slab(plan(9.2, 0), 19.75, 19.95));
  kit.add(board, slab(plan(9.2, 0), 7.2, DECK.floor));
  kit.add(M.dark, slab(plan(7.8, 1), 5, 7.2), box(5.4, 1.9, 17.8, DECK.wall + 3.2, 6.3, 0), box(3.2, 1.6, 1.8, DECK.end + 0.2, 5.7, 0));

  // the railing, on posts of which two at each side go up to the roof
  const line = [[DECK.wall + 0.3, 8.9], ...[8.9, 8.5, 7.8, 6.8, 5, 2.5, 0].map((z) => [rim(z) - 0.2, z])];
  const round = [...line, ...line.slice(0, -1).reverse().map(([x, z]) => [x, -z])];
  for (const [y, thick] of [[16, 0.4], [15, 0.17], [14, 0.34], [13, 0.17], [12, 0.17], [11, 0.17], [10, 0.17], [9, 0.17]]) {
    round.slice(1).forEach(([x, z], i) => kit.add(wood, bar([round[i][0], y, round[i][1]], [x, y, z], thick)));
  }
  const post = (z: number, high: number, x = rim(z) - 0.2): void => void kit.add(wood, box(0.4, high - DECK.floor, 0.4, x, (high + DECK.floor) / 2, z));
  for (const s of [-1, 1]) {
    for (const z of [2.6, 5.4]) post(s * z, 16);
    post(s * 8.2, 19.8);
    post(s * 8.9, 19.8, DECK.wall + 0.4);
    post(s * 8.9, 16, DECK.wall + 3);
    // tail lamps, each in the middle of a red disc
    const [x, z] = [rim(6.8), s * 6.8];
    kit.add(paint('#c2362f'), rod(0.98, 0.25, 'x', x, 10.7, z, 24));
    kit.lamp('tail', 0.42, x + 0.25, 10.7, z);
  }
  hang(kit, TSUBAME_TAIL, DECK.end, 11.6, 2.75, 0.5);
  return kit;
}
