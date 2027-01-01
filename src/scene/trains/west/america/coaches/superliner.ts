import type { Lit } from '../../../../../data/trains/kinds';
import { type Assembly, box, pipe, rod, shade } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { type BogieStyle, type Car, M, type Outline, type SidePen, slabUp } from '../../../kit';
import { type Rib, buildShell } from '../../kit/shell';
import { knuckle } from '../knuckle';
import { END, OVERALL } from './lightweight';
import { STEEL } from './stainless';

/**
 * The double-deck coaches of the long-distance trains in the West: people walk through them upstairs, and get in downstairs between the trucks.
 * Lengths follow a photograph of four of them taken square on, heights the lounge 33014 seen from both ends and the sleeper 39039. At this scale they
 * would be 30.8 mm high; above the red line everything is lower by one part in 25, so that they pass wherever other trains do.
 * `e` is a distance from the end of the body where the lockers are.
 */

const BODY = OVERALL - 2 * END;
const AXLE = 8.1;
const HALF = 9.68;

/** Half a section from the foot of the shoulder up: that is ribbed, and between the two lies a flat sheet. */
const ROOF: Outline = [[HALF, 26.1], [9.6, 26.95], [9.25, 27.8], [8.5, 28.65], [7.2, 29.28], [5.2, 29.65], [2.7, 29.85], [0, 29.9]];
/** How far down the sides reach from one end to the middle: beside the steps, over a truck, and between the two trucks. */
const FOOT: Outline = [[0, 3.9], [5, 3.9], [8, 6.9], [33.7, 6.9], [34.6, 2.7]];
const RIBS: Rib[] = [...FOOT, ...FOOT.map(([e, h]) => [BODY - e, h] as const).reverse()].map(([e, low]): Rib => [[0, low, e], [HALF, low, e], ...ROOF.map(([a, h]) => [a, h, e] as const)]);

const [RED, CREAM, BLUE] = ['#bf433d', '#e3e0d6', '#32547f'];
const EDGE = 'rgba(38, 42, 46, 0.45)';
const DARK = '#3f4446';

type Span = readonly [from: number, to: number];
interface Deck {
  number: string;
  /** The middle of the door. */
  door: number;
  /** The windows downstairs, and how high they are. */
  low: readonly Span[];
  top?: number;
  /** A big door for the luggage. */
  hatch?: Span;
  /** Upstairs the glass goes on into the shoulder of the roof. */
  high?: true;
}

const [LOCKERS, LOUVRE, PITCH]: [Span[], Span, number] = [[[8.1, 14.5], [14.5, 21], [24.2, 28.6], [28.6, 33.1], [125, 129.1], [136.3, 140.6]], [140.8, 149.6], 12.75];

/** Bright ribs between two heights, each with its shadow below. */
function ribs(pen: SidePen, [from, to]: Span, y0: number, y1: number, count: number): void {
  const [x0, x1, step] = [BODY - to, BODY - from, (y1 - y0) / count];
  for (let i = 0; i < count; i++) {
    pen.fill(x0, x1, y0 + (i + 0.2) * step, y0 + (i + 0.42) * step, '#858a88');
    pen.fill(x0, x1, y0 + (i + 0.42) * step, y0 + (i + 0.8) * step, '#d8dad6');
  }
  pen.quiet(x0, x1, y0, y1);
}

/** The eleven windows of the upper deck, each of two panes, and over those of the lounge the curved ones in the roof. */
function upstairs(pen: SidePen, isHigh = false): void {
  const [half, y0, y1] = isHigh ? [5.25, 19.5, 25.55] : [5.1, 21.1, 25];
  for (let i = -5; i <= 5; i++) {
    const x = BODY / 2 + i * PITCH;
    pen.pane(x - half, x + half, y0, y1, 0.6);
    pen.fill(x - 0.11, x + 0.11, y0, y1, DARK);
    if (!isHigh) continue;
    pen.pane(x - half, x + half, 26.95, 29.4, 0.2);
    for (const post of [-1.75, 1.75]) pen.fill(x + post - 0.1, x + post + 0.1, 26.95, 29.4, DARK);
  }
}

function side(pen: SidePen, { number, door, low, top = 11.6, hatch, high }: Deck): void {
  const at = (e: number): number => BODY - e;
  const box = ([from, to]: Span, y0: number, y1: number): void => pen.seam(at(to), at(from), y0, y1, EDGE, 0.1);
  pen.fill(0, BODY, pen.low, pen.high, STEEL);
  // the shoulder and the sheet on top, with a joint before each window
  if (!high) for (const [y0, y1, count] of [[26.15, 27.75, 3], [27.85, 28.75, 2]]) ribs(pen, [0.3, BODY - 0.3], y0, y1, count);
  pen.line([[0.3, 26.1], [BODY - 0.3, 26.1]], 0.12, EDGE);
  for (let i = -5; i <= 6; i++) pen.line([[BODY / 2 + (i - 0.5) * PITCH, 29.3], [BODY / 2 + (i - 0.5) * PITCH, pen.high]], 0.08, 'rgba(38, 42, 46, 0.18)');

  // two red lines over a blue band
  pen.fill(0, BODY, 17.05, 18.25, CREAM);
  pen.fill(0, BODY, 15.75, 17.05, BLUE);
  for (const y of [17.22, 17.75]) pen.fill(0, BODY, y, y + 0.3, RED);
  pen.quiet(0, BODY, 16.9, 18.3);
  pen.line([[0, 20.3], [BODY, 20.3]], 0.1, EDGE);
  upstairs(pen, high);

  // ribs downstairs, wherever there is nothing else
  const taken = [...LOCKERS, LOUVRE, [door - 3.2, door + 3.2] as const, ...(hatch ? [hatch] : []), ...(high ? [[Math.min(...low.map(([e]) => e)) - 1.5, Math.max(...low.map(([, e]) => e)) + 1.5] as const] : [])];
  let from = 1;
  for (const [e0, e1] of [...taken].sort((a, b) => a[0] - b[0])) {
    if (e0 - from > 0.8) ribs(pen, [from, e0 - 0.3], 12.6, 15.55, 6);
    from = Math.max(from, e1 + 0.3);
  }
  ribs(pen, [from, BODY - 1], 12.6, 15.55, 6);
  ribs(pen, [33.8, door - 3.1], 2.85, 6.9, 8);
  ribs(pen, [door + 3.1, BODY - 33.8], 2.85, 6.9, 8);
  for (const span of LOCKERS) {
    box(span, 8, 15.5);
    pen.fill(at(span[0] + 1) - 0.12, at(span[0] + 1) + 0.12, 10, 12.4, DARK);
  }
  pen.louvre(at(LOUVRE[1]), at(LOUVRE[0]), 8.2, 15.2, 14, DARK, '#9da19f');
  pen.quiet(at(LOUVRE[1]) + 0.2, at(LOUVRE[0]) - 0.2, 8.4, 15);
  pen.stripe(0, BODY, 7.25, 7.62, RED);

  // steps, with rails above them, at either end
  for (const x of [1.4, BODY - 4.6]) {
    ribs(pen, [BODY - x - 4.6, BODY - x + 1.2], 3.95, 6.75, 6);
    pen.fill(x, x + 3.2, 4.05, 6.75, DARK);
    pen.fill(x, x + 3.2, 5.3, 5.5, '#a5a9a6');
    for (const y of [9.5, 12]) pen.line([[x - 0.6, y], [x + 2.8, y]], 0.14, '#676c6b');
  }

  // the door, which goes down almost to the platform
  const c = at(door);
  pen.fill(c - 3, c + 3, 2.9, 15.2, shade(STEEL, 0.96));
  pen.seam(c - 3, c + 3, 2.9, 15.2, EDGE, 0.14);
  pen.pane(c - 1.15, c + 1.15, 9.4, 14.1, 0.5);
  if (hatch) {
    const [x0, x1] = [at(hatch[1]), at(hatch[0])];
    pen.fill(x0, x1, 2.9, 15.4, shade(STEEL, 0.94));
    pen.seam(x0, x1, 2.9, 15.4, EDGE, 0.16);
    pen.fill(x0 + 0.8, x0 + 1.1, 7.5, 9.5, DARK);
  }
  for (const [e0, e1] of low) {
    pen.pane(at(e1), at(e0), 7.9, top, 0.45);
    if (e1 - e0 > 6) pen.fill(at((e0 + e1) / 2) - 0.1, at((e0 + e1) / 2) + 0.1, 7.9, top, DARK);
  }
  for (const x of [4.6, BODY - 4.6]) pen.text(number, x, 19.15, 1.35, BLUE, undefined, 'latin');
}

/** An end with the bellows of the upper deck, the coupler, and what is dark below. Only the last coach has lamps, at the end that nothing is coupled to. */
function ends(kit: Car, lit: Lit): void {
  const deep = END - 0.1;
  for (const way of [1, -1] as const) {
    const x = (out: number): number => way * (BODY / 2 + out);
    for (const s of [1, -1]) kit.add(M.black, box(deep, 13.4, 1, x(deep / 2), 21.8, s * 3.85));
    kit.add(M.black, box(deep, 1.1, 8.7, x(deep / 2), 28.95, 0), box(deep, 0.9, 8.7, x(deep / 2), 14.75, 0));
    kit.add(paint(DARK), box(0.24, 13, 6.7, x(0.1), 21.8, 0));
    kit.add(M.black, box(0.2, 2.9, 18.6, x(0.08), 5.5, 0), ...[1, -1].flatMap((s) => pipe([[x(0.1), 8.2, s * 5], [x(1.2), 7.4, s * 4.6], [x(1.6), 4.6, s * 4], [x(0.4), 3.9, s * 3.2]], 0.34)));
    knuckle(kit, x(END), way, 6.9);
  }
  if (lit) {
    for (const s of [1, -1]) {
      kit.add(paint(DARK), rod(0.62, 0.3, 'x', lit * (BODY / 2 + 0.1), 20.2, s * 7, 14));
      kit.lamp(lit > 0 ? 'tail' : 'rear-tail', 0.46, lit * (BODY / 2 + 0.14), 20.2, s * 7);
    }
  }
}

const deck = (plan: Deck) => (lit: Lit): Car =>
  buildShell({ length: BODY, ribs: RIBS, side: (pen) => side(pen, plan), floor: '#6b6f6d', end: '#a6aaa7', fit: (kit) => ends(kit, lit), px: 14 });

/** The kinds of them, by the names of their models. */
export const SUPERLINERS = {
  baggage: deck({ number: '31004', door: 67.5, low: [], hatch: [98.9, 108] }),
  sleeper: deck({ number: '32036', door: 89, low: [[40.2, 44.2], [48, 57.6], [60.8, 70.6], [112.7, 116.7]] }),
  lounge: deck({ number: '33014', door: 52.8, low: [[60.2, 70], [73.5, 83.2], [86, 95.7], [98.7, 108.4]], top: 13.95, high: true }),
  coach: deck({ number: '34001', door: 88.3, low: [[41.5, 45.3], [48.8, 58.3], [61, 70.5]] }),
};

const [COAT, SHADOW, COIL] = [paint('#77736b'), paint('#5a5751'), paint('#8a847a')];

/** Half of a truck with a straight beam on either side. Between the axles one fat coil spring stands in a cradle, with a damper before and behind it. */
function truck(kit: Assembly): void {
  kit.add(SHADOW, box(4, 1.7, 12.6, 0, 5, 0), box(20.6, 0.8, 1.2, 0, 5.3, 4.6), box(20.6, 0.8, 1.2, 0, 5.3, -4.6));
  for (const s of [1, -1]) {
    kit.add(COAT, slabUp([[-11.3, 3.6], [-10.4, 3.6], [-9.7, 4.9], [-3.4, 4.9], [-2.5, 4.3], [2.5, 4.3], [3.4, 4.9], [9.7, 4.9], [10.4, 3.6], [11.3, 3.6], [11, 5.7], [10.1, 6.3], [-10.1, 6.3], [-11, 5.7]], 0.7, s * 6.9));
    // the spring in its cradle, which hangs on two links, and a rod that takes the pull
    kit.add(SHADOW, rod(1, 2.4, 'y', 0, 3.2, s * 7.1, 10), box(6.2, 0.45, 2.2, 0, 1.85, s * 7.1), box(3, 0.7, 2.3, 0, 4.6, s * 7.2));
    for (const y of [2.35, 2.95, 3.55, 4.1]) kit.add(COIL, rod(1.3, 0.32, 'y', 0, y, s * 7.1, 14));
    kit.add(COAT, rod(0.26, 7.6, 'x', 4.8, 4.75, s * 7.9, 8), box(0.8, 0.9, 1.2, 8.3, 4.8, s * 7.6));
    for (const e of [1, -1]) {
      kit.add(COAT, box(0.4, 3.4, 0.6, e * 2.8, 3.3, s * 7.3), rod(0.34, 3, 'y', e * 4, 3.9, s * 7.4, 8), box(1, 0.4, 0.7, e * 3.6, 2.4, s * 7.3));
      // the box of a bearing under its guide, with an arm towards the middle, and a brake
      kit.add(COAT, box(2.5, 2.1, 1.2, e * AXLE, 3, s * 6.9), rod(0.85, 0.4, 'z', e * AXLE, 2.86, s * 7.6, 14), rod(0.55, 2.2, 'y', e * AXLE, 5, s * 7.4, 10));
      kit.add(SHADOW, box(4.4, 0.6, 0.6, e * (AXLE - 2.8), 2.9, s * 6.7), box(0.7, 2.6, 1.1, e * (AXLE - 3.5), 3.2, s * 5.2));
    }
  }
}

export const TRUCK_SUPERLINER: BogieStyle = { base: 2 * AXLE, wheel: 2.86, frame: 'none', own: truck };
