import { facePolygon } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { along } from '../../bullet';
import { mirror, slice } from '../../china/crh';
import { type Car, type SidePen, type Station, loft, prism } from '../../kit';

/**
 * What the power cars and the coaches of an ICE 1 have in common, at 1:160: the light grey with a red band and a
 * violet one that the first of them were delivered in, the fairing under the floor, and the ring of rubber between two
 * cars. The heights are those that ten photographs of the power car agree on.
 */

export const GREY = '#dddcd5';
export const RED = '#aa3441';
export const VIOLET = '#a3848f';
export const INK = '#3b4043';
/** A joint between two panels, and a finer one. */
export const JOINT = '#777a79';
export const FINE = '#adaca5';
export const HOLLOW = '#2e3234';
/** What the glass of a whole row of windows is set in, and how dark that glass is. */
const BAND = '#3a4144';
const TINT = 'rgba(40, 45, 48, 0.42)';

/** From the lower edge up: the violet band, the red one, and the wall over them, which leans in from there and so looks a little darker. */
export const BANDS = [[7.46, 8.25, VIOLET], [8.25, 10.3, RED], [10.3, 11.1, '#d0cfc8']] as const;

/** The windows that lie behind one long pane of dark glass, from a rear end of it to a front one. */
export const [SILL, LINTEL] = [12.6, 17.75];
export const glass = (pen: SidePen, x0: number, x1: number): void => pen.fill(x0, x1, SILL, LINTEL, BAND);
/** One of those windows. */
export function light(pen: SidePen, x0: number, x1: number): void {
  pen.pane(x0, x1, SILL + 0.12, LINTEL - 0.12, 0.15, BAND, 0);
  pen.fill(x0, x1, SILL + 0.12, LINTEL - 0.12, TINT);
}

/** Half the outline of the fairing that hides the gear under the floor, from the middle out and up into the body, as (z, y). */
const FAIRING: [number, number][] = [[0, 1.75], [4.6, 1.8], [6, 2], [6.95, 2.3], [7.7, 2.7], [8.25, 3.2], [8.57, 3.8], [8.67, 4.4], [8.67, 5.1]];
const fair = paint('#93928c');
const dark = paint('#4c5052', 'bare');

/** A piece of it from x0 to x1. */
export function fairing(kit: Car, x0: number, x1: number): void {
  const round = [...mirror(FAIRING.slice(1)), ...FAIRING];
  kit.add(fair, loft([x0, x1].map((x) => round.map(([z, y]): [number, number, number] => [x, y, z]))));
  kit.add(fair, facePolygon(round.map(([z, y]) => [-z, y] as const).reverse(), x1), facePolygon(round, -x0).rotateY(Math.PI));
}

/** A grating in the fairing on one side of the car. */
export function grating(kit: Car, x0: number, x1: number, side: 1 | -1, [low, high]: readonly [number, number] = [2.2, 4.35]): void {
  const out = (y: number): number => along(FAIRING.map(([z, h]) => [h, z] as const), y) + 0.07;
  const heights = [low, ...FAIRING.map(([, y]) => y).filter((y) => y > low + 0.05 && y < high - 0.05), high];
  const row = (x: number) => heights.map((y): [number, number, number] => [x, y, side * out(y)]);
  kit.add(dark, loft([x0, x1].map((x) => (side > 0 ? row(x) : row(x).reverse()))));
}

const RUBBER = paint('#3a3d3f');
const FOLDS = paint('#7f7b73');

/** Half the gap to the next car, at the end `end` of a body: a ring of black rubber as wide as that is all round, so thick, and the folds a good way inside of it. */
export function rubber(kit: Car, section: Station, end: number, thick: number): void {
  const wall = slice(section, section.bottom + 0.6, section.top).filter((_, i, all) => !(i % 2) || i === all.length - 1);
  const right = [...FAIRING.slice(0, -1), ...wall];
  const middle = (section.top + FAIRING[0][1]) / 2;
  const hoop = (inset: number, from: number, to: number) => {
    const [across, up] = [1 - inset / section.half, 1 - inset / (section.top - middle)];
    const drawn = right.map(([z, y]): [number, number] => [z * across, middle + (y - middle) * up]);
    const [x0, x1] = [from, to].map((out) => end + Math.sign(end) * out).sort((a, b) => a - b);
    return prism([...drawn, ...mirror(drawn.slice(1, -1))], x0, x1);
  };
  kit.add(RUBBER, hoop(0.07, -0.05, thick)).add(FOLDS, hoop(1.8, thick - 0.05, 1.7));
}
