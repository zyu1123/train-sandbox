import type * as THREE from 'three';
import type { Lit } from '../../../../../data/trains/kinds';
import { bar, box, shade } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { onSide, papered, wallOf } from '../../../china/modern';
import { type Car, Half, type Outline, SidePen, loft, prism, slabUp } from '../../../kit';
import { AMBER, INK, UNDER, brakeWheel, coupled, dates, lever, lines, stirrup, staple } from './parts';

/** The gondola 32382 for coal, of aluminium: between its trucks the floor hangs down in two tubs. It is emptied by being turned over as a whole. */
const LENGTH = 94.5;
const PIVOT = 38.57;
/** Half the length over the end sills, and that of the sheets. */
const END = 45.65;
const SHEET = 44.35;
/** How far out the sheets, the posts and the rails are. */
const SKIN = 9.6;
const OUT = 10.14;
/** The top rail and the lower edge of the sheets, which rises in the bays at the ends. */
const RAIL = [23.65, 24.45] as const;
const LOW = 7.6;
const SIDE: Outline = [[-SHEET, 23.7], [-SHEET, 12.95], [-38.6, 11.2], [-38.6, LOW], [38.6, LOW], [38.6, 11.2], [SHEET, 12.95], [SHEET, 23.7]];
/** Eight bays of one width in the middle, and two wider ones at either side of them. */
const POSTS = [0, 6.16, 12.32, 18.48, 24.64, 31.1, 37.55].flatMap((x) => (x ? [-x, x] : [x]));
/** The section of the tubs as (z, y), with the sill between them. */
const TUB: Outline = [[1.6, 6], [1.6, 2.7], [2.6, 1.95], [7, 1.95], [8.4, 2.5], [9.1, 3.7], [9.3, 5.2], [9.3, 7.7], [-9.3, 7.7], [-9.3, 5.2], [-9.1, 3.7], [-8.4, 2.5], [-7, 1.95], [-2.6, 1.95], [-1.6, 2.7], [-1.6, 6]];

const ALLOY = '#b1aca1';
const POST = paint('#c4bfb4');
const TOP = paint('#c9c5bb');
const FRAME = paint('#4c4d4d');
const THIN = paint('#4c4d4d', 'bare');

function side(pen: SidePen): void {
  const mid = pen.width / 2;
  pen.fill(0, pen.width, pen.low, pen.high, ALLOY);
  pen.modelling(0.12);
  // rust runs down from the posts, which are riveted on
  for (const x of POSTS) {
    pen.fill(mid + x - 1.1, mid + x + 1.1, LOW, 23.7, 'rgba(120, 88, 62, 0.13)');
    for (let y = 8.9; y < 23.4; y += 1.15) for (const s of [-1, 1]) pen.disc(mid + x + s * 0.85, y, 0.09, 'rgba(60, 56, 50, 0.55)');
  }
  pen.fill(mid - 43.1, mid - 38.9, 17, 22.8, '#d0713f');
  for (const x of [-35.6, -15.8, -3.4, 15.2, 35.4]) pen.stripe(mid + x - 1.35, mid + x + 1.35, Math.abs(x) > 30 ? 9.6 : 9.05, Math.abs(x) > 30 ? 10.8 : 9.75, AMBER);
  // the number stands to both sides of a post
  pen.text('32', mid - 26.75, 15.4, 2.3, INK, 2.4, 'latin');
  pen.text('382', mid - 22.05, 15.4, 2.3, INK, 3.6, 'latin');
  lines(pen, mid - 27.4, 10.4, 0.9, ['LD LMT', 'LT WT']);
  lines(pen, mid - 22.6, 10.4, 0.9, ['245000', '41000']);
  lines(pen, mid + 21.5, 12.2, 0.7, ['EX W 10-8  H 12-10', 'CU FT 4520']);
  dates(pen, mid + 20.3, 8.8);
  lines(pen, mid + 28, 22.4, 0.42, ['SUBJECT TO LEASE OR SECURITY', 'INTEREST FILED WITH THE', 'TRANSPORTATION BOARD']);
  lines(pen, mid + 40.6, 12.8, 0.6, ['40% E/L']);
  lines(pen, mid - 9.2, 9.4, 0.42, ['CENTER SILL IS', 'GRADE 70 STEEL']);
}

/** How the coal lies: loaded while the train went on, in one long heap. */
function load(): THREE.BufferGeometry {
  const [along, across] = [30, 8];
  const wave = (n: number): number => Math.sin(n * 12.9898) * 0.5 + Math.sin(n * 78.233) * 0.5;
  return loft(Array.from({ length: along + 1 }, (_, i) => {
    const x = (2 * i / along - 1) * 44.6;
    const heap = Math.min(1, Math.max(0, (x + 27) / 13), Math.max(0, (42 - x) / 12)) ** 0.75;
    return Array.from({ length: across + 1 }, (__, j): [number, number, number] => {
      const v = 1 - (2 * j) / across;
      const inner = i % along && j % across;
      return [x, 23.72 + 4 * heap * (1 - Math.abs(v) ** 2.4) + (inner ? 0.34 * wave(i * 17 + j) : 0), v * 9.4];
    });
  }), 0.5);
}

function half(): Half {
  const part = new Half(LENGTH);
  const pen = new SidePen(2 * SHEET, LOW, 23.7, false, 16);
  side(pen);
  part.paste(pen.canvas, papered(wallOf(SIDE, SKIN, 1), onSide(2 * SHEET, LOW, 23.7, 1)));
  for (const x of POSTS) part.add(POST, box(1.12, 16, OUT - SKIN + 0.05, x, 15.75, (OUT + SKIN) / 2 - 0.02));
  part.add(TOP, box(2 * END, RAIL[1] - RAIL[0], 0.9, 0, (RAIL[0] + RAIL[1]) / 2, OUT - 0.41), box(77.4, 0.75, 0.7, 0, LOW + 0.33, OUT - 0.32));
  for (const s of [-1, 1]) {
    part.add(FRAME, box(20.6, 1.3, 0.9, s * 35.3, 6.9, 8.6));
    part.add(FRAME, bar([s * 41.6, 7.4, 8.8], [s * 41.6, 12, 8.8], 0.5), bar([s * 38.9, 7.5, 8.8], [s * 44.4, 12.6, 8.8], 0.4));
    part.add(THIN, ...stirrup(s * 41.2, s * 44.6, 6.6, 3.6, 8.8));
  }
  for (const y of [23, 20.9, 18.7, 16.5, 14.3]) part.add(THIN, ...staple(41.2, 44, y, SKIN, 10.05));
  for (const y of [16.5, 14.2]) part.add(THIN, ...staple(-44, -41.2, y, SKIN, 10.05));
  // the corners of the end to the right, and the ladder on it
  part.add(POST, box(1.5, 17, 1.2, 45, 15.1, 9.25), box(1.5, 17, 1.2, 45, 15.1, -9.25));
  part.add(THIN, box(0.4, 16.6, 0.3, 45.4, 15.4, 5.6), ...[9.4, 11.8, 14.2, 16.6, 18.9, 21.2, 23].map((y) => bar([45.4, y, 5.5], [45.4, y, 8.8], 0.22)));
  lever(part, 45.4, 50.55, 6.6, 8.6);
  return part;
}

export function coal(lit: Lit): Car {
  const kit = half().whole();
  const alloy = paint(shade(ALLOY, 0.94));
  kit.add(alloy, prism(TUB, -26, 26));
  kit.add(paint('#4a4c4d', 'stones'), load());
  for (const s of [-1, 1]) {
    // the end leans over a slope that the coal slides down on
    kit.add(alloy, box(0.3, 10.9, 18.6, s * 44.5, 18.3, 0), ...[15.2, 18.3, 21.4].map((y) => box(0.7, 0.8, 18, s * 44.95, y, 0)));
    kit.add(alloy, slabUp([[44.6, 13.1], [27, 7.9], [27, 7.5], [44.6, 12.7]].map(([x, y]): [number, number] => [s * x, y]), 9.45));
    kit.add(TOP, box(0.9, RAIL[1] - RAIL[0] - 0.02, 18.6, s * (END - 0.45), (RAIL[0] + RAIL[1]) / 2, 0));
    kit.add(FRAME, box(1.1, 1.7, 18.6, s * 45.1, 6.75, 0), box(24, 2.4, 3.1, s * 36.1, 6.3, 0), box(2.6, 1.5, 17, s * PIVOT, 6.8, 0));
    kit.add(UNDER, box(3, 1.4, 3, s * PIVOT, 4.9, 0));
  }
  brakeWheel(kit, -47.2, 13, -5, 7.2, FRAME);
  kit.add(FRAME, box(2.4, 0.3, 3.4, -46.7, 7.3, -5));
  coupled(kit, 50.55, 6.6, lit);
  return kit;
}
