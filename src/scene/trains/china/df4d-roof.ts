import * as THREE from 'three';
import { bar, box, rod, shade } from '../../drawing/build';
import { type Paint, paint } from '../../drawing/ink';
import { Car, M, SidePen, loft, prism } from '../kit';
import { DECK, HALF, JOINT, type Look, SHELL, SLOPE, TURNED, WIDE, deckAt, hoodOf } from './df4d-shape';
import { RISE, slope, vent } from './df4d-paint';
import { loop, pipe } from './gear';
import { cooler, whole } from './qishuyan';
import { type Point, type Spot } from './shell';

/** The roof of a DF4D: hoods over the cabs, two straight slopes, and the deck that is lifted off to get at the engine. */

/** Half the length of the roof between the hoods. */
const END = HALF - JOINT;
/** Between which places the fans are, and where the two turbochargers breathe out. */
const FANS = [-44.4, -22.9];
const EXHAUSTS = [-11.8, 12.15];

/** A drawing that lies on one of the slopes, from the height y0 to y1, `off` it. */
function board(long: number, x: number, y0: number, y1: number, s: number, off = 0): THREE.BufferGeometry {
  const [[a0, h0], [a1, h1]] = SLOPE;
  const at = (y: number): number => a0 + ((a1 - a0) * (y - h0)) / (h1 - h0);
  const steep = Math.atan2(at(y0) - at(y1), y1 - y0);
  const sheet = new THREE.PlaneGeometry(long, Math.hypot(y1 - y0, at(y1) - at(y0))).rotateX(-steep);
  if (s < 0) sheet.rotateY(Math.PI);
  return sheet.translate(x, (y0 + y1) / 2 + off * Math.sin(steep), s * ((at(y0) + at(y1)) / 2 + off * Math.cos(steep)));
}

/** A handle on the deck that stands along the engine. */
const handle = (x: number, z: number, y = deckAt(z)): THREE.BufferGeometry[] =>
  [bar([x - 1.6, y + 0.5, z], [x + 1.6, y + 0.5, z], 0.15), ...[-1.6, 1.6].map((at) => bar([x + at, y - 0.05, z], [x + at, y + 0.55, z], 0.15))];

/** The turbochargers' chimneys: plain boxes on the first engines, tapering ones on the fast one, and pairs of flues that lean apart on the later ones. */
function exhausts(kit: Car, p: Look): void {
  const [iron, hole] = [paint('#4e4a47'), paint('#2f2c2a', 'bare')];
  for (const x of EXHAUSTS) {
    if (p.isNew) {
      const at = x - 0.95;
      kit.add(iron, prism(whole([[1.35, 28.3], [1.42, 29.28], [1, 29.95], [0.55, 29.95], [0, 29.25]]), at - 1.75, at + 1.75));
      kit.add(hole, ...[0.78, -0.78].map((z) => box(3.1, 0.06, 0.32, at, 29.95, z))).add(iron, box(4.6, 0.3, 4.4, at, 28.6, 0));
      continue;
    }
    const [foot, top] = p.isFast ? [1.35, 1.1] : [1.05, 1.05];
    kit.add(iron, box(foot * 2, 0.9, foot * 2, x, 28.85, 0), box(top * 2, 0.7, top * 2, x, 29.62, 0)).add(hole, box(top * 2 - 0.3, 0.06, top * 2 - 0.3, x, 29.97, 0));
    if (p.isFast) kit.add(iron, box(5, 0.3, 4.4, x, 28.6, 0));
  }
  if (p.isNew) kit.add(iron, box(7.9, 1.3, 1.3, -1.55, 28.95, 1.5));
}

/** What stands on the deck: ribs over its joints, handles, and flat ones along its edges. */
function deck(kit: Car, coat: Paint): void {
  const [aft, fore] = FANS;
  kit.add(coat, prism(whole(DECK), fore, END - 0.05), prism(whole(DECK), 0.05 - END, aft));
  const edge: Point[] = [...DECK.slice(0, 4), [6.4, 28.14], [6.4, 27]];
  kit.add(coat, prism(edge, aft, fore), prism(edge.map(([z, y]): Point => [-z, y]).reverse(), aft, fore));
  const rib = whole(DECK.map(([z, y], i): Point => [z + (i < 3 ? 0.05 : 0), y + (i ? 0.11 : 0)]));
  kit.add(coat, ...[45.4, 33.8, 22, 10.5, -10.4, fore + 0.12, aft - 0.12].map((x) => prism(rib, x - 0.15, x + 0.15)));
  for (const s of [1, -1]) {
    kit.add(M.steel, ...[41, 28.5, 18.6, 1.5, -4.8].flatMap((x) => handle(s > 0 ? x : x + 1.6, s * 2.1)));
    kit.add(coat, ...[41.2, 33.2, 27.2, 19, 11, 2.4, -4.3, -13.1].map((x) => box(4.4, 0.24, 0.34, x, 28.02, s * 7.1)));
  }
}

/** The hatch behind the horns, with wire mesh along its sides, and over it the frame that keeps ropes off, which only cab I has. */
function hatches(kit: Car, p: Look): void {
  const dull = paint(shade(p.roof, 0.86));
  const half = p.isFast ? 5.2 : 4.4;
  const [foot, brim]: Point[] = p.isFast ? [[7, 27.2], [5.3, 28.1]] : [[4.6, 27.6], [4.5, 28.2]];
  for (const e of [1, -1]) {
    const [x0, x1] = [Math.min(e * 52.6, e * 56.7), Math.max(e * 52.6, e * 56.7)];
    kit.add(M.grille, prism(whole([[foot[0], foot[1]], [brim[0], brim[1]], [0, brim[1] + 0.1]]), x0 + 0.15, x1 - 0.15));
    kit.add(dull, prism(whole([[half + 0.2, brim[1] - 0.02], [half + 0.2, brim[1] + 0.1], [half - 0.6, brim[1] + 0.22], [0, brim[1] + 0.3]]), x0, x1));
    for (const s of [1, -1]) {
      kit.add(dull, ...[x0 + 0.1, x1 - 0.1].map((x) => bar([x, foot[1] - 0.1, s * (foot[0] - 0.05)], [x, brim[1], s * brim[0]], 0.24)));
      kit.add(M.steel, loop((x0 + x1) / 2, brim[1] + 0.2, s * 1.9, 0.45));
    }
  }
  // aerials on the shoulders of cab I, one on the right and two on the left
  for (const [x, z] of [[56.1, 7], [56.4, -6.9], [54.9, -7.2]]) kit.add(M.grille, box(0.9, 0.9, 0.7, x, 27.25, z), rod(0.26, 1.25, 'y', x, 28.3, z, 8, 0.12));
  // the coaming round the hatch behind them
  const line = (x: number) => prism(whole([[6.8, 27.95], [6.8, 28.36], [4.6, 28.66], [2.6, 28.8], [0, 28.86]]), x - 0.14, x + 0.14);
  kit.add(M.steel, line(51.2), line(46.2), ...[6.66, -6.66].map((z) => box(5, 0.4, 0.28, 48.7, 28.16, z)));
  if (p.isNew) kit.add(M.steel, bar([48.5, 28.5, 0], [48.5, 29.8, 0], 0.18), ...pipe(0.14, [38, 28.5, 0], [48.5, 29.8, 0], [54, 29.7, 0], [57.6, 28.5, 0]));
}

export function roof(kit: Car, p: Look, number: number): void {
  const coat = paint(p.roof);
  const sooty = paint(shade(p.roof, 0.5));
  const hood = SHELL.hood(hoodOf(p.hood), () => JOINT);
  kit.add(coat, hood, hood.clone().applyMatrix4(TURNED));
  const gutter: Point[] = [[WIDE - 0.05, 22.55], [9.98, 22.55], [9.98, 22.9], SLOPE[0]];
  kit.add(coat, ...[gutter, gutter.map(([z, y]): Point => [-z, y]).reverse()].map((line) => loft([-END, END].map((x) => line.map(([z, y]): Spot => [x, y, z])), 0.4)));
  for (const s of [1, -1]) {
    const pen = new SidePen(END * 2, 0, RISE, s < 0, 16);
    slope(pen, p, number);
    kit.paste(pen.canvas, board(END * 2, 0, SLOPE[0][1], SLOPE[1][1], s));
    for (const e of [1, -1]) kit.paste(vent(p.roof), board(2.6, e * 54.65, 25.75, 26.65, s, 0.04));
    // a small cap over the ladder
    const [[a0, h0], [a1, h1]] = SLOPE;
    const at = (y: number): number => s * (a0 + ((a1 - a0) * (y - h0)) / (h1 - h0) + 0.1);
    kit.add(sooty, bar([s * 6.2, 26.68, at(26.68)], [s * 10.1, 26.68, at(26.68)], 0.26));
  }
  deck(kit, sooty);
  hatches(kit, p);
  exhausts(kit, p);
  // the two fans lie a little deeper than those of a DF11, whose shutters they have
  const fans = new Car();
  for (const x of [-28.3, -38.95]) cooler(fans, sooty, x, paint(shade(p.roof, p.isNew ? 1.02 : 0.74)), p.isNew ? 0.5 : 0.22);
  kit.include(fans, new THREE.Matrix4().makeTranslation(0, -0.35, 0));
  if (p.isFast) return;
  // a frame of angle iron stands on the right beside them
  const [z0, z1, y] = [0.15, 2.4, 29.7];
  kit.add(M.steel, ...[z0, z1].map((z) => box(22.4, 0.28, 0.24, -36, y, z)), ...[-47.1, -40, -32.6, -24.9].flatMap((x) => [box(0.24, 0.24, z1 - z0, x, y, (z0 + z1) / 2), ...[z0, z1].map((z) => box(0.24, 1.4, 0.24, x, 28.95, z))]));
}

/** Where the engine breathes out. */
export const stacksD = (): Spot[] => EXHAUSTS.map((x) => [x, 30, 0]);
