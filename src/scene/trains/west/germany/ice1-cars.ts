import { box } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { st } from '../../bullet';
import { type Car, M, type SidePen, type Station, buildStreamliner, loft, oval } from '../../kit';
import { BANDS, FINE, GREY, HOLLOW, INK, JOINT, fairing, glass, grating, light, rubber } from './ice1-shell';

/**
 * The coaches of an ICE 1: first class (801), second class (802), the service car (803) and the restaurant car (804).
 * They have one shell, and the restaurant car has a raised roof on it. Everything is measured from the middle of the gap
 * before a coach, which is 165 mm long from there to the middle of the gap behind it.
 */

const PITCH = 165;
/** How much of that is the gap, at either end. */
const GAP = 1.7;
const L = PITCH - 2 * GAP;
const FULL = st(0, 24, 4.62, 9.44, 11.25, 4.8, 0.66);
const x = (d: number): number => PITCH - GAP - d;
/** The same from the middle of the coach. */
const at = (d: number): number => PITCH / 2 - d;

type Span = readonly [from: number, to: number];

/** Windows on one grid, each `half` to either side of its middle. */
const grid = (first: number, pitch: number, count: number, half: number): Span[] => Array.from({ length: count }, (_, i) => [first + i * pitch - half, first + i * pitch + half]);

interface Look {
  /** The long panes of dark glass, and the windows behind them. */
  glass: Span[];
  lights: Span[];
  /** Where the class is shown, and where small signs are. */
  figures?: readonly [text: string, ...places: number[]];
  signs?: number[];
  /** Middles of the doors, and half their width. */
  doors: (readonly [middle: number, half: number])[];
  /** An opening in the skirt, and the gratings in the fairing under it. */
  opening: number;
  gratings: Span[];
}

const ENDS = [14.3, 150.7] as const;
const DOORS = [[7.95, 3.4], [157.05, 3.4]] as const;

const FIRST: Look = {
  glass: [ENDS],
  lights: [[14.4, 18], [18.4, 21.2], [21.6, 24.4], ...grid(31.95, 14.22, 9, 5)],
  figures: ['1', 26, 139],
  signs: [124.9],
  doors: [...DOORS],
  opening: 115,
  gratings: [[58.5, 63.8], [65.2, 70.5]],
};
const SECOND: Look = {
  glass: [ENDS],
  lights: [[14.4, 17.6], [18, 20.7], [21.1, 24.2], [24.6, 27], ...grid(34.9, 12.3, 10, 4.75)],
  figures: ['2', 28.5, 139.4],
  signs: [89.9],
  doors: [...DOORS],
  opening: 112.5,
  gratings: [[54.3, 59.8], [61.7, 66.8]],
};
/** Four windows beside the tables of the restaurant, and three in the bistro. */
const DINER: Look = { glass: [[13.9, 57.4], [119.6, 151.6]], lights: [...grid(17.9, 11.78, 4, 4.05), ...grid(123.7, 11.9, 3, 4.1)], doors: [[64.7, 3.4]], opening: 52.5, gratings: grid(63.9, 6, 5, 2.4) };
/** On the left a corridor leads past the kitchen, and has windows as well. */
const CORRIDOR: Look = { ...DINER, glass: [DINER.glass[0], [72, 151.6]], lights: [...DINER.lights.slice(0, 4), ...grid(76.1, 11.9, 7, 4.1)], gratings: [[59.2, 63.2], [64.2, 68.2]] };

function door(pen: SidePen, c: number, half: number, [foot, top]: Span = [5.95, 21.45]): void {
  const [x0, x1] = [x(c + half), x(c - half)];
  pen.line([[x0, foot], [x0, top], [x1, top], [x1, foot]], 0.12, JOINT);
  pen.fill(x0 - 0.1, x1 + 0.1, foot - 0.16, foot + 0.12, '#565a5c');
  pen.fill(x0 - 0.1, x1 + 0.1, top, top + 0.24, '#7d7f7c');
  pen.poly(oval(x(c), 15.2, 1.98, 3.32, 32), '#4b5154');
  pen.glazed(oval(x(c), 15.2, 1.78, 3.12, 32), '#4b5154', 0.1);
}

/** The grey, the bands, the skirt with its joints, the windows and the doors of one side. */
function side(pen: SidePen, { glass: long, lights, figures, signs = [], doors, opening }: Look): void {
  pen.fill(0, L, pen.low, pen.high, GREY);
  for (const [y0, y1, colour] of BANDS) pen.fill(0, L, y0, y1, colour);
  pen.line([[1.4, 5.95], [L - 1.4, 5.95]], 0.12, JOINT);
  for (let d = 21.5; d < 150; d += 9.8) pen.line([[x(d), 5.95], [x(d), pen.low]], 0.09, FINE);
  pen.fill(x(opening + 2), x(opening - 2), pen.low, 5.9, HOLLOW);
  for (const [d0, d1] of long) glass(pen, x(d1), x(d0));
  for (const [d0, d1] of lights) light(pen, x(d1), x(d0));
  for (const [c, half] of doors) door(pen, c, half, doors.length > 1 ? undefined : [6.9, 21.3]);
  if (figures) {
    const [text, ...places] = figures;
    for (const d of places) {
      pen.text(text, x(d), 16.25, 2.1, '#dedcd2', 1.6, 'latin');
      pen.quiet(x(d) - 1, x(d) + 1, 15.2, 17.2);
    }
  }
  for (const d of signs) for (const y of [16.2, 15.4]) pen.stripe(x(d) - 0.65, x(d) + 0.65, y - 0.14, y + 0.14, '#d2d2c9');
  // small letters that nobody can read from the platform
  for (const [d, wide] of [[82, 3.4], [30, 2.2], [136, 2.2]]) pen.stripe(x(d) - wide / 2, x(d) + wide / 2, 6.75, 6.95, FINE);
}

/** Lines on the roof over the entrance: how far to either side a hatch reaches, and where it ends. */
function hatch(kit: Car, end: 1 | -1): void {
  const line = paint(FINE, 'bare');
  const crown = (a: number): number => 11.25 + 12.75 * (1 - (Math.abs(a) / 9.44) ** 4.8) ** (1 / 4.8) + 0.06;
  // each has a ridge, so that it does not break into dots when it is seen from the side
  const strip = (ds: number[], across: number[], ridge: (row: number, column: number) => boolean) => {
    const rows = ds.map((d) => end * at(d)).sort((p, q) => p - q);
    return loft(rows.map((px, r) => across.map((a, c): [number, number, number] => [px, crown(a) + (ridge(r, c) ? 0.02 : 0), a])));
  };
  for (const s of [1, -1]) kit.add(line, strip([3, 26], [s * 4.2 + 0.07, s * 4.2, s * 4.2 - 0.07], (_, c) => c === 1));
  kit.add(line, strip([25.93, 26, 26.07], [7.6, 6.6, 5.2, 3.5, 1.7, 0, -1.7, -3.5, -5.2, -6.6, -7.6], (r) => r === 1));
}

/** A shell with everything that is under its floor. */
function shell(stations: Station[], sideOf: (pen: SidePen) => void, looks: readonly [right: Look, left: Look], more?: (kit: Car) => void): Car {
  return buildStreamliner({
    length: L,
    stations,
    wells: true,
    endWall: '#4a4d4f',
    side: sideOf,
    fit: (kit) => {
      rubber(kit, FULL, L / 2, 0.3);
      rubber(kit, FULL, -L / 2, 0.6);
      for (const [d0, d1] of [[GAP, 11.5], [35.7, PITCH - 35.7], [PITCH - 11.5, PITCH - GAP]]) fairing(kit, at(d1), at(d0));
      for (const [i, s] of [[0, 1], [1, -1]] as const) for (const [d0, d1] of looks[i].gratings) grating(kit, at(d1), at(d0), s);
      // what is dark over the bogies, which one would otherwise look through
      for (const end of [1, -1]) kit.add(M.black, box(24.4, 2.5, 5, end * at(23.6), 3.5, 0));
      more?.(kit);
    },
  });
}

const plain = (look: Look, hatchAt: 1 | -1, more?: (pen: SidePen) => void): Car =>
  shell([FULL], (pen) => {
    side(pen, look);
    more?.(pen);
  }, [look, look], (kit) => hatch(kit, hatchAt));

// ---------------------------------------------------------------------------
// The restaurant car

/** Its roof rises from both ends, more gently from the front one, to where it is 450 mm higher than all the others. */
const high = (d: number, part = 1): Station => ({ ...FULL, d: d - GAP, top: 24 + 2.84 * part, e: 4.8 - 1.34 * part });
const RAISED: Station[] = [high(GAP, 0), high(14.2, 0.94), high(15, 1), high(16, 1), high(152.7, 1), high(153.7, 1), high(154.5, 0.92), high(PITCH - GAP, 0)];

/** Skylights in the slopes of the roof, over the tables and over the bistro. */
const SKYLIGHTS = [...grid(18.15, 11.78, 4, 4.85), ...grid(124.3, 11.8, 3, 4.95)];

function dinerSide(pen: SidePen): void {
  side(pen, pen.far ? CORRIDOR : DINER);
  for (const [d0, d1] of SKYLIGHTS) pen.pane(x(d1), x(d0), 23.5, 25.25, 0.15, '#4b5154', 0.14);
  pen.line([[x(107.3), 25.45], [x(60.2), 25.45]], 0.1, FINE);
  for (const d of [60.2, 75.5, 90.7, 107.3]) pen.line([[x(d), 25.45], [x(d), pen.high]], 0.13, JOINT);
  pen.seam(x(107), x(99.4), 23.2, 25.2, FINE, 0.12);
}

/** One coach of a set, by the name of its model. */
export function coach(kind: string): Car {
  switch (kind) {
    case 'first':
      return plain(FIRST, 1);
    case 'service':
      // the staff's part of it is next to the restaurant, with a grating over the windows
      return plain(SECOND, -1, (pen) => {
        pen.fill(x(18.2), x(12.8), 21.6, 22.7, '#8e918f');
        for (let i = 1; i < 6; i++) pen.fill(x(18.1), x(12.9), 21.6 + i * 0.18, 21.66 + i * 0.18, INK);
        pen.quiet(x(18.2), x(12.8), 21.65, 22.65);
      });
    case 'diner':
      return shell(RAISED, dinerSide, [DINER, CORRIDOR]);
    default:
      return plain(SECOND, -1);
  }
}
