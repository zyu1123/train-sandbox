import * as THREE from 'three';
import type { Lit } from '../../../../../data/trains/kinds';
import { type Assembly, box, pipe, rod, shade } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { type Car, type FacePen, type SidePen, buildCar } from '../../../kit';
import type { Point } from '../../kit/papered';
import { knuckle } from '../knuckle';
import { bellows, boxes } from './lightweight';

/**
 * Riveted steel coaches, as the railway of the GG1 built them by the hundred from 1907 on: 80 feet long, brownish red, with either a raised deck along
 * the middle of the roof or a round roof that later took its place. Sizes and windows are those of its own drawings, and the lines of gold those of such
 * a car in the museum at Dennison; the boards above the windows had the name of the railway on them. d is a distance from the face of the bellows in front.
 */

const TUSCAN = '#6c2a29';
const GOLD = '#d8ac47';
const SEAM = 'rgba(28, 10, 10, 0.55)';
const [LIGHT, FRAME, HOLLOW] = [shade(TUSCAN, 1.22), shade(TUSCAN, 0.6), '#2b2725'];
const [TOP, PANE] = ['#474a48', '#666b67'];
const [ROOF, RAIL, IRON] = [paint(TOP), paint(shade(TUSCAN, 0.8)), paint('#454441')];

/** Where a body ends behind the face of its bellows, half its width, and the edge of the roof. */
const END = 2.9;
const HALF = 9.4;
const EAVES = 21.3;

type Along = (d: number) => number;

interface Heavy {
  /** From bellows to bellows. */
  overall: number;
  bottom?: number;
  /** How high its round roof is. Otherwise there is a deck on it, with so many windows on either side. */
  crown?: number;
  panes?: number;
  number: number;
  /** Where the seams of its sides are, and its doors with stairs below them, from end to end of each. */
  posts: readonly number[];
  doors: readonly Point[];
  side(pen: SidePen, at: Along): void;
  fit?(kit: Car, at: Along): void;
  /** Nothing is coupled to this end of it, and so it has lamps there. */
  lit: Lit;
}

function heavy({ overall, bottom = 6.9, crown, panes, number, posts, doors, side, fit, lit }: Heavy): Car {
  const length = overall - 2 * END;
  const at: Along = (d) => overall / 2 - d;
  return buildCar({
    length,
    shape: { half: HALF, bottom, gutter: EAVES, rise: (crown ?? 23.1) - EAVES, flat: 2.5 },
    roof: ROOF,
    end: endWall,
    ...(crown && { face: endWall, front: { brow: 22, over: 4.6 }, bothEnds: true }),
    gangways: { front: false, rear: false },
    side(pen) {
      const along: Along = (d) => length + END - d;
      plates(pen, posts.map(along));
      for (const [d0, d1] of doors) door(pen, along(d1), along(d0));
      side(pen, along);
      for (const d of [28.4, overall - 28.4]) {
        pen.text(`${number}`, along(d), 8.9, 1.2, GOLD, undefined, 'slab');
        pen.quiet(along(d) - 2.2, along(d) + 2.2, 8.1, 9.7);
      }
    },
    fit(kit) {
      if (panes) kit.include(deck(overall, panes), new THREE.Matrix4());
      for (const way of [1, -1] as const) {
        bellows(kit, overall / 2 - END, way);
        knuckle(kit, way * (overall / 2), way, bottom);
        // a step at the corners that have no stairs
        const from = way > 0 ? 0 : overall;
        if (!doors.some(([d0, d1]) => Math.abs((d0 + d1) / 2 - from) < 12)) step(kit, at(from + way * 5.7), bottom);
      }
      for (const [d0, d1] of doors) stairs(kit, at(d1), at(d0));
      kit.add(IRON, box(overall - 72, 2.4, 5, 0, bottom - 1.1, 0));
      if (lit) markers(kit, length / 2, lit);
      fit?.(kit, at);
    },
  });
}

/** The sides: plates between seams, a board below the roof, and a rail under the windows with two lines of gold below it. */
function plates(pen: SidePen, posts: readonly number[]): void {
  const { width, low, high } = pen;
  pen.fill(0, width, low, high, TUSCAN);
  for (const x of posts) for (const [y0, y1] of [[low, 11.5], [12.4, 19.2]]) pen.line([[x, y0], [x, y1]], 0.08, SEAM);
  pen.line([[0, 19.2], [width, 19.2]], 0.1, SEAM);
  pen.fill(0, width, 11.55, 12.35, LIGHT);
  pen.line([[0, 11.5], [width, 11.5]], 0.12, SEAM);
  for (const h of [18.4, 10.9, 10.4]) pen.stripe(0, width, h, h + 0.2, GOLD);
}

/** The door of a vestibule: two panes of glass, and below it the well with the stairs. */
function door(pen: SidePen, x0: number, x1: number): void {
  const middle = (x0 + x1) / 2;
  pen.fill(x0, x1, pen.low, 21, shade(TUSCAN, 0.86));
  pen.fill(x0 + 0.2, x1 - 0.2, pen.low, 9, HOLLOW);
  pen.seam(x0, x1, pen.low, 21, SEAM, 0.12);
  pen.pane(x0 + 0.7, middle - 0.15, 15.1, 20, 0.2, FRAME, 0.12);
  pen.pane(middle + 0.15, x1 - 0.7, 15.1, 20, 0.2, FRAME, 0.12);
}

/** An end: the wall under a flat arch with the way to the next coach, and above it the roof, where that comes down in a curve. */
function endWall(pen: FacePen): void {
  const w = pen.width / 2;
  pen.fill(-w, w, pen.low, pen.high, TOP);
  const arch = Array.from({ length: 17 }, (_, i): Point => [w * (i / 8 - 1), EAVES + 1.65 * (1 - (i / 8 - 1) ** 2)]);
  pen.poly([[-w, pen.low], ...arch, [w, pen.low]], TUSCAN);
  pen.line(arch, 0.14, SEAM);
  pen.fill(-w, w, 11.55, 12.35, LIGHT);
  pen.fill(-2.9, 2.9, 7.2, 20.6, HOLLOW);
  pen.fill(-1.9, 1.9, 7.3, 19.8, shade(TUSCAN, 0.86));
  pen.pane(-1.1, 1.1, 14.2, 18.6, 0.3, FRAME);
  for (const s of [-1, 1]) for (const z of [3.5, 8.6]) pen.line([[s * z, pen.low], [s * z, 21.4]], 0.12, SEAM);
}

/** The raised middle of a roof with its windows, which comes down in a curve at either end. */
function deck(overall: number, panes: number): Car {
  const length = overall - 2 * (END + 0.1);
  const plain = (pen: FacePen): void => pen.fill(-pen.width / 2, pen.width / 2, pen.low, pen.high, TOP);
  const each = (length - 19.6) / panes;
  return buildCar({
    length,
    shape: { half: 7.22, bottom: 22, gutter: 24.75, rise: 2, flat: 2.2 },
    roof: ROOF,
    face: plain,
    end: plain,
    front: { brow: 22, over: 5 },
    bothEnds: true,
    gangways: { front: false, rear: false },
    px: 8,
    side(pen) {
      pen.fill(0, length, pen.low, pen.high, TOP);
      for (let i = 0; i < panes; i++) pen.fill(9.8 + i * each + 0.35, 9.8 + (i + 1) * each - 0.35, 23.3, 24.45, PANE);
    },
    fit(kit) {
      for (const s of [1, -1]) kit.add(ROOF, box(length - 10, 0.25, 0.5, 0, 24.8, s * 7.25));
    },
  });
}

/** The stairs under the door of a vestibule, between two cheeks, with a rail on either side of the door. */
function stairs(kit: Assembly, x0: number, x1: number): void {
  for (const s of [1, -1]) {
    for (const x of [x0 + 0.15, x1 - 0.15]) kit.add(IRON, box(0.3, 4.2, 2.3, x, 4.9, s * 8.1));
    for (const [h, a] of [[2.95, 8.15], [4.4, 7.9], [5.85, 7.65]]) kit.add(IRON, box(x1 - x0 - 0.3, 0.25, 1.9, (x0 + x1) / 2, h, s * a));
    for (const x of [x0 - 0.45, x1 + 0.45]) kit.add(RAIL, ...pipe([[x, 8.2, s * 9.35], [x, 8.2, s * 9.7], [x, 14.4, s * 9.7], [x, 14.4, s * 9.35]], 0.15));
  }
}

function step(kit: Assembly, x: number, floor: number): void {
  for (const s of [1, -1]) {
    for (const e of [1, -1]) kit.add(IRON, box(0.24, floor - 2.8, 0.24, x + e * 1.2, (floor + 2.9) / 2, s * 9.1));
    for (const h of [3, 4.7]) kit.add(IRON, box(2.6, 0.2, 0.7, x, h, s * 9));
  }
}

/** Two lamps hung on the corners of the last coach, red to the rear. */
function markers(kit: Car, x: number, lit: 1 | -1): void {
  for (const s of [1, -1]) {
    kit.add(IRON, rod(0.6, 1.3, 'y', lit * (x + 0.8), 18.5, s * 8, 10), rod(0.42, 0.5, 'y', lit * (x + 0.8), 19.35, s * 8, 10, 0.2), box(0.7, 0.3, 0.3, lit * (x + 0.2), 18.2, s * 8));
    kit.lamp(lit > 0 ? 'tail' : 'rear-tail', 0.4, lit * (x + 1.3), 18.5, s * 8);
  }
}

/** Windows of one size by their middles. */
function windows(pen: SidePen, at: Along, middles: readonly number[], half: number, [y0, y1]: Point): void {
  for (const d of middles) pen.pane(at(d) - half, at(d) + half, y0, y1, 0.2, FRAME, 0.22);
}

const row = (count: number, first: number, each: number): number[] => Array.from({ length: count }, (_, i) => first + i * each);
const pairs = (count: number, first: number, each: number, apart: number): number[] => row(count, first, each).flatMap((d) => [d - apart, d + apart]);

// ---------------------------------------------------------------------------

/** 88 seats behind twenty windows in pairs and one at either end, under a deck with ventilators. */
export const coach = (lit: Lit): Car =>
  heavy({
    overall: 153,
    panes: 12,
    number: 1651,
    posts: [19.1, 20.8, ...row(9, 31.2, 11.27).flatMap((d) => [d - 0.7, d + 0.7]), 132.2, 133.9],
    doors: [[4.1, 10.1], [142.9, 148.9]],
    side: (pen, at) => windows(pen, at, [14.6, ...pairs(10, 25.6, 11.27, 2.52), 138.4], 1.65, [13.2, 16.9]),
    fit(kit, at) {
      for (const d of row(10, 25.8, 11.27)) kit.add(IRON, rod(0.4, 0.8, 'y', at(d), 27.1, 0, 8, 0.7));
      boxes(kit, IRON, at, 6.9, [[68.6, 84.4, 3.6, 0]]);
      kit.add(IRON, rod(1.25, 3.6, 'x', at(111.2), 5.9, 4.6, 10), rod(1.1, 4.4, 'x', at(48), 6, -4.8, 10));
    },
    lit,
  });

/** The same rebuilt with a round roof when its air began to be cooled: it kept one of its vestibules, and has a large ventilator over it. */
export const roundCoach = (lit: Lit): Car =>
  heavy({
    overall: 153,
    crown: 25.1,
    number: 3347,
    posts: [18.5, 20, ...row(9, 30.95, 11.32).flatMap((d) => [d - 0.7, d + 0.7]), 131.9, 133.6],
    doors: [[3.9, 9.4]],
    side: (pen, at) => windows(pen, at, [...pairs(10, 25.16, 11.32, 2.49), 135.5, 143.3], 1.92, [13.5, 17.55]),
    fit(kit, at) {
      kit.add(IRON, rod(1.9, 0.7, 'y', at(9.3), 25.2, 0, 18), rod(1.65, 0.25, 'y', at(9.3), 25.65, 0, 18));
      boxes(kit, IRON, at, 6.9, [[46, 60, 3.2, 1], [50, 64, 3.4, -1], [84, 101, 3.2, 1], [92, 103, 3.4, -1]]);
    },
    lit,
  });

/** Tables for 36 behind wide windows, and a kitchen with a door of its own. */
export const diner = (lit: Lit): Car =>
  heavy({
    overall: 156.8,
    panes: 24,
    number: 7937,
    posts: [20.2, 28.3, 29.8, 38, 41.8, 49.8, 53.9, 62.1, 67.3, 75.7, 79.8, 88.2, 92.3, 100.4, 104.4, 112.5, 116.6, 124.8, 128.8, 137, 144.3, 148.9],
    doors: [],
    side(pen, at) {
      windows(pen, at, [24.25, 33.85, 45.9, 58.1, 71.6, 84.2, 96.4, 108.5, 120.75, 133], 3, [13.2, 16.8]);
      windows(pen, at, [146.6], 1.35, [13.2, 16.8]);
      const [x0, x1] = [at(15.1), at(10.5)];
      pen.fill(x0 - 0.9, x1 + 0.9, pen.low, 20.7, TUSCAN);
      pen.seam(x0, x1, 7.8, 20.6, SEAM, 0.16);
      pen.pane(x0 + 0.95, x1 - 0.95, 15.5, 19.7, 0.1, FRAME, 0.14);
      pen.seam(x0 + 0.95, x1 - 0.95, 9.5, 13.9, SEAM, 0.12);
    },
    fit(kit, at) {
      boxes(kit, IRON, at, 6.9, [[50, 68.2, 2.9, 1], [50, 68.2, 2.9, -1], [88.4, 106.4, 2.9, 1], [88.4, 106.4, 2.9, -1]]);
      for (const [d, a] of [[17, -2.4], [21, 2.4], [26, -2.4], [31, 2.4]]) kit.add(IRON, rod(0.6, 0.9, 'y', at(d), 26.7, a, 10), rod(0.95, 0.3, 'y', at(d), 27.2, a, 10, 0.6));
    },
    lit,
  });

/** For trunks and parcels, 60 feet long, with two wide doors on either side and no windows but those in them. */
export const baggage = (lit: Lit): Car =>
  heavy({
    overall: 121.17,
    bottom: 6.1,
    crown: 26.75,
    number: 9150,
    posts: [11, 12.1, 19, 20.2, 27.2, 28.3, 54.5, 55.7, 65.5, 66.7, 92.8, 93.9, 101, 102.2, 109, 110.2],
    doors: [],
    side(pen, at) {
      for (const d of [41.3, 79.8]) {
        const c = at(d);
        pen.fill(c - 5.75, c + 5.75, pen.low, 19.1, shade(TUSCAN, 0.9));
        pen.seam(c - 5.75, c + 5.75, 7.8, 19.1, SEAM, 0.16);
        for (const s of [-1, 1]) {
          pen.seam(c + s * 3.2 - 0.9, c + s * 3.2 + 0.9, 9.5, 18.3, SEAM, 0.12);
          pen.pane(c + s * 1.35 - 0.8, c + s * 1.35 + 0.8, 15.5, 18.3, 0.1, FRAME, 0.12);
          pen.seam(c + s * 1.35 - 0.8, c + s * 1.35 + 0.8, 9.5, 14.6, SEAM, 0.12);
        }
        pen.line([[c, 7.8], [c, 19.1]], 0.12, SEAM);
      }
    },
    fit(kit, at) {
      for (const d of [45.5, 75.6]) step(kit, at(d), 6.1);
      boxes(kit, IRON, at, 6.1, [[52, 69, 3.2, 0]]);
    },
    lit,
  });
