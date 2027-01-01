import * as THREE from 'three';
import { bar, box, pipe, rod } from '../../../../drawing/build';
import { type Paint, paint } from '../../../../drawing/ink';
import { hose } from '../../../china/gear';
import { type Car, type Outline, loft, mirrored, prism, slab, slabUp } from '../../../kit';
import { knuckle } from '../knuckle';
import { DUSK, EDGE, FLOOR, FOLD, GOLD, type Look, PORCH, type Spot, WHITE, facet, nose } from './sd70-shape';

/** What is bolted on to the ends of an SD70ACe: lamps, number boards, rungs, steps, platforms, the plough and the hoses. */

const BLACK = paint('#3b3f42', 'bare');
const IRON = paint('#5d5a56');
const RUBBER = paint('#45474a');
/** Where the couplers of two engines meet, and the plane of the sheet behind them. */
const FACE = 70.72;
const SHEET = 66.85;

/** A leaf of sheet metal that can be seen from both sides. */
function leaf(...corners: Spot[]): THREE.BufferGeometry[] {
  const front = facet(...corners);
  const [nx, ny, nz] = front.attributes.normal.array;
  return [front, facet(...corners.map(([x, y, z]): Spot => [x - nx * 0.1, y - ny * 0.1, z - nz * 0.1]).reverse())];
}

/** A handle: a bar that stands off from two points of what it is bolted to. */
export const handle = (a: Spot, b: Spot, off: Spot, thick = 0.15): THREE.BufferGeometry[] => {
  const out = ([x, y, z]: Spot): Spot => [x + off[0], y + off[1], z + off[2]];
  return pipe([a, out(a), out(b), b], thick);
};

/** The number boards over the windows, with the headlights between them on some. */
function boards(kit: Car, p: Look, number: string): void {
  const [y0, y1] = [27.9, 29.63];
  const [tip, side] = [57.65, 56.35];
  kit.add(paint(p.low ? p.cab : '#6f7577'), slab([[55.6, 4.87], [side, 4.87], [tip, 1.5], [tip, -1.5], [side, -4.87], [55.6, -4.87]], y0, y1));
  const turn = Math.atan2(tip - side, 3.37);
  for (const s of [1, -1]) {
    kit.sign(3.06, 1.24, (pen) => {
      pen.round(-1.53, 1.53, 0, 1.24, 0.42, '#25292c');
      pen.text(number, 0, 0.6, 0.98, '#ddd3aa', 2.4, 'latin');
    }, (board) => board.rotateY(-s * turn).translate((tip + side) / 2 + 0.05, (y0 + y1) / 2, s * 3.18));
  }
  // over the windows on one, in the nose on the other
  const lamps: [y: number, z: number][] = p.low ? [[21.8, 0], [20.35, 0]] : [[28.93, 0.7], [28.93, -0.7]];
  const x = p.low ? nose(0) : tip + 0.2;
  if (!p.low) kit.add(paint('#50555a'), box(0.3, 1.45, 2.75, tip + 0.08, 28.8, 0));
  for (const [y, z] of lamps) {
    kit.add(BLACK, rod(0.62, 0.3, 'x', x + 0.12, y, z, 18));
    kit.lamp('head', 0.5, x + 0.2, y, z);
  }
}

/** Visors and ledges at the side windows, and what stands on the slopes beside the nose. */
function cabGear(kit: Car, p: Look): void {
  const [visor, grip, cap] = [paint(p.low ? '#d56a45' : '#b9beba'), p.low ? BLACK : EDGE, paint(p.low ? '#3f464a' : '#6d7272')];
  const [x0, x1, x2, x3, y] = p.low ? [41.4, 52.4, 53.7, 40.4, 26.3] : [46, 51.6, 53.4, 42.4, 26.05];
  for (const s of [1, -1] as const) {
    const corners: Spot[] = [[x0, y, s * 10.38], [x1, y, s * 10.38], [x2, 27.42, s * 9.72], [x3, 27.42, s * 9.72]];
    kit.add(visor, ...leaf(...(s > 0 ? corners : corners.reverse())));
    kit.add(paint(p.body), box(12.6, 0.26, 0.4, 46.95, 21.42, s * 9.84));
    kit.add(paint('#c6cac7', 'bare'), box(5.9, 0.16, 0.35, 47.45, 22.5, s * 9.85));
    kit.add(grip, ...handle([53.9, 22.6, s * 7.45], [56.95, 22.6, s * 7.45], [0, 0.72, 0]));
    if (p.low) kit.add(grip, ...handle([60.95, 21.5, s * 8.45], [62.45, 21.6, s * 6.05], [0, 0.6, 0]));
    // the box for sand is filled through these
    kit.add(cap, rod(0.4, 1.8, 'y', 61.9, 22.1, s * 7.1, 12), rod(0.56, 0.22, 'y', 61.9, 23.08, s * 7.1, 14));
  }
}

/** The rungs, handles and the latch on the plates of the nose. */
function rungs(kit: Car, p: Look): void {
  const coat = paint(p.low ? p.body : '#e6b84e', 'bare');
  const at = (z: number, y: number): Spot => [nose(z) - 0.02, y, z];
  for (const y of [21.58, 19.27, 16.82, 14.36]) kit.add(coat, ...handle(at(-1.6, y), at(-4.6, y), [0.5, 0, -0.1]));
  for (const s of [1, -1]) kit.add(coat, ...handle(at(s * 5.65, 17.75), at(s * 8.55, 17.75), [0.45, 0, s * 0.16]));
  kit.add(IRON, box(0.3, 0.22, 0.8, nose(0) + 0.1, 22.8, -1.3));
}

/** The platform before the coupler, with its railing, and the steps on either side of it. It is the same at both ends but for the lamps. */
export function platform(kit: Car, p: Look, isFront: boolean): void {
  const [grey, sill, post] = [paint(p.low ? '#3f4448' : '#7d8283'), paint(p.sill), paint(p.porch, 'bare')];
  // it begins where the edge of the frame ends
  const from: Outline = isFront ? [[9.5, 60.6], [9.5, FOLD], [9.62, FOLD], [9.62, 61.6], [6.3, 63.1]] : [[9.5, 60.6], [9.5, 62.4], [6.3, 63]];
  const plan: Outline = mirrored([...from, [6.3, 66.8], [5.43, PORCH]]).map(([z, x]) => [x, z]);
  kit.add(sill, slab(plan, 10.62, 11.46)).add(grey, slab(plan, 11.46, FLOOR + 0.03));
  kit.add(paint(GOLD), box(0.12, 0.7, 10.7, PORCH + 0.03, 10.99, 0));

  // two posts on either side, the rail over them and down beside the steps, and the chain across the way to the next engine
  const [outer, inner] = [67.85, 68.8];
  for (const s of [1, -1]) {
    kit.add(post, box(0.36, 5.85, 0.36, outer, 14.45, s * 5.1), box(0.36, 5.85, 0.36, inner, 14.45, s * 2.45), bar([inner, 17.4, s * 2.3], [outer, 17.4, s * 5.2], 0.28));
    kit.add(WHITE, ...pipe([[outer, 17.4, s * 5.15], [67.7, 17.1, s * 5.75], [66.95, 12.4, s * 9.5], [66.75, 11.6, s * 9.72], [66.72, 6.6, s * 9.72], [66.7, 6, s * 8.9]], 0.24));
    if (isFront) kit.add(WHITE, ...pipe([[nose(6) - 0.1, 16.7, s * 6], [62.9, 16.3, s * 6.3], [62.5, 12.5, s * 9.5], [62.35, 11.7, s * 9.74], [62.2, 5.5, s * 9.74], [62.2, 5.4, s * 9.3]], 0.24));
    steps(kit, grey, s);
    // a plate from the corner of the platform down to the sheet
    kit.add(grey, slabUp([[66.7, 7.8], [68.95, 10.7], [66.7, 10.7]], 0.2, s * 5.6));
  }
  kit.add(EDGE, ...pipe([[inner, 16.9, 2.45], [inner, 16.1, 1.3], [inner, 15.8, 0], [inner, 16.1, -1.3], [inner, 16.9, -2.45]], 0.11));

  // the sheet at the end of the frame, on some engines down to the rails, and the draft gear in it
  const low: Outline = !isFront && p.low ? [[6.9, 0.8], [8.9, 2.4]] : [[8.9, 2.4]];
  kit.add(grey, prism(mirrored([...low, [8.9, 9.3], [8.6, 9.5], [7.1, 9.5], [6.4, 10.65]]), SHEET - 0.3, SHEET));
  kit.add(DUSK, box(4.6, 7.6, 13.6, 64.3, 6.8, 0));
  kit.add(IRON, box(2, 3.3, 4, SHEET + 0.9, 5.4, 0));
  knuckle(kit, FACE, 1, 8.6);
  couplings(kit, p, isFront);
}

/** Handles for the shunter, the lever that opens the coupler, the hoses of the brakes and the cable between two engines. */
function couplings(kit: Car, p: Look, isFront: boolean): void {
  const lever = paint('#8a8b88', 'bare');
  for (const s of [1, -1]) {
    kit.add(WHITE, ...pipe([[SHEET - 0.05, 7.8, s * 7.6], [67.95, 9.2, s * 7.5], [67.95, 9.2, s * 6.6], [SHEET - 0.05, 7.95, s * 6.4]], 0.2));
    kit.add(lever, ...pipe([[SHEET, 7.75, s * 6.3], [67.05, 7.7, s * 2.1], [68.1, 7.2, s * 1.5], [68.1, 7.15, 0]], 0.12));
    for (const z of [4.2, 4.85, 5.5]) {
      kit.add(RUBBER, ...pipe(isFront
        ? [[SHEET, 6.3, s * z], [68.6, 6.15, s * z], [69.6, 5.3, s * z], [69.85, 3.4, s * z], [69.8, 1.5, s * (z + 0.1)]]
        : [[SHEET, 6.3, s * z], [67.7, 6, s * z], [68, 4.4, s * z], [68.2, 1.8, s * (z + 0.1)]], 0.16));
    }
    kit.add(IRON, box(0.3, 0.6, 1.9, SHEET + 0.1, 6.35, s * 4.85));
  }
  if (p.low) kit.add(paint('#6b6d6d'), ...hose([SHEET, 9.7, 3.2], [68.2, 6.2, 0.6], [67.8, 8.5, -1.6], 0.28), ...hose([67.8, 8.5, -1.6], [68, 6.9, -3.4], [SHEET, 9.2, -3.8], 0.28));
  else kit.add(paint('#b5564c'), ...hose([SHEET, 9.6, 4.4], [68.3, 5, 1.4], [67.6, 9.3, -2.2], 0.28), ...hose([67.6, 9.3, -2.2], [68.4, 4.6, -4.4], [SHEET, 9.5, -4.6], 0.28));
}

/** Four steps, each further out than the one above it, and the panel behind them. */
function steps(kit: Car, grey: Paint, s: number): void {
  [9.22, 7.02, 4.82, 2.58].forEach((y, i) => {
    const out = 8.05 + i * 0.52;
    kit.add(DUSK, box(3.6, 0.2, out - 6.7, 64.85, y, (s * (out + 6.7)) / 2));
    kit.add(EDGE, box(3.7, 0.22, 0.24, 64.85, y + 0.04, s * out));
  });
  kit.add(grey, box(1.9, 5.2, 0.95, 61.95, 8, s * 9.12), box(0.9, 3.2, 0.95, 62.45, 3.95, s * 9.12));
}

/** One half of the plough, from its upper edge down, each row from the outside to the middle. It is hollow like that of a farmer, and between the halves there is room for the coupler. */
const WING: Spot[][] = [
  [[68.3, 6.1, 9.3], [68.9, 5.6, 6.5], [69.5, 5.1, 3.6]],
  [[67.35, 4.9, 9.5], [67.95, 4.5, 6.5], [68.5, 4.1, 3.6]],
  [[67.2, 3.6, 9.5], [67.8, 3.2, 6.5], [68.35, 2.75, 3.6]],
  [[67.9, 2.3, 9.2], [68.5, 1.9, 6.9], [68.8, 1.7, 3.6]],
  [[69.2, 0.85, 7.5], [69.4, 0.8, 6], [69.5, 0.8, 3.6]],
];

function plough(kit: Car, p: Look): void {
  const coat = paint(p.low ? '#4b5053' : '#6a6c6c');
  const sheet = (rows: Spot[][]): THREE.BufferGeometry[] => [loft(rows), loft(rows.map((row) => row.map(([x, y, z]): Spot => [x - 0.25, y, z]).reverse()))];
  const flip = (row: Spot[]): Spot[] => row.map(([x, y, z]): Spot => [x, y, -z]).reverse();
  kit.add(coat, ...sheet(WING), ...sheet(WING.map(flip)), ...sheet(WING.slice(2).map((row) => [row[2], flip(row)[0]])));
  for (const s of [1, -1]) {
    kit.add(DUSK, box(1.9, 1.2, 0.4, 67.2, 4.4, s * 7), box(2, 1.2, 0.4, 67.5, 2.4, s * 3.9));
    kit.add(WHITE, ...pipe([[68.35, 6, s * 9.1], [68.3, 6.65, s * 9], [68.9, 6.2, s * 6.1], [68.95, 5.5, s * 6]], 0.16));
  }
}

/** The lamps low down on the platform, which light up the ditches beside the line. */
function ditchLights(kit: Car, p: Look): void {
  for (const s of [1, -1]) {
    kit.add(paint(p.box), box(0.6, 2.5, 1.9, 68.05, 12.8, s * 4.95));
    kit.add(BLACK, rod(0.76, 0.5, 'x', 68.5, 13, s * 4.95, 18));
    kit.lamp('head', 0.58, 68.72, 13, s * 4.95);
  }
}

/** Everything at the front. */
export function front(kit: Car, p: Look, number: string): void {
  boards(kit, p, number);
  cabGear(kit, p);
  rungs(kit, p);
  platform(kit, p, true);
  ditchLights(kit, p);
  plough(kit, p);
  for (const s of [1, -1]) kit.lens('tail', rod(0.24, 0.2, 'x', 68.08, 16.6, s * 5.1, 12), true);
}
