import type * as THREE from 'three';
import type { Point } from '../china/engines';
import { slabUp } from '../kit';

/**
 * Words in raised metal, as they were fixed to the coaches of the Rheingold:
 * upright block letters, thick, and with their corners cut off. Each is made
 * of strokes along lines in a field one high, and so wide as is said here.
 */

/** A line through these points, and whether it ends where it began. */
type Stroke = { line: Point[]; round?: true };
interface Letter {
  wide: number;
  strokes: Stroke[];
}

/** How much of a corner is cut off. */
const C = 0.2;
const s = (...line: Point[]): Stroke => ({ line });
const ring = (...line: Point[]): Stroke => ({ line, round: true });
/** The bow of a letter, from its stem round to the stem again. */
const bow = (w: number, y0: number, y1: number, c = C): Stroke => s([0, y1], [w - c, y1], [w, y1 - c], [w, y0 + c], [w - c, y0], [0, y0]);

const letter = (wide: number, ...strokes: Stroke[]): Letter => ({ wide, strokes });
const W = 0.66;
const LETTERS: Readonly<Record<string, Letter>> = {
  A: letter(W, s([0, 0], [0, 1 - C], [C, 1], [W - C, 1], [W, 1 - C], [W, 0]), s([0, 0.42], [W, 0.42])),
  B: letter(W, s([0, 0], [0, 1]), bow(W, 0, 0.52, 0.16), bow(W - 0.03, 0.52, 1, 0.16)),
  C: letter(W, s([W, 1 - C * 1.05], [W - C, 1], [C, 1], [0, 1 - C], [0, C], [C, 0], [W - C, 0], [W, C * 1.05])),
  D: letter(W, ring([0, 0], [0, 1], [W - C, 1], [W, 1 - C], [W, C], [W - C, 0])),
  E: letter(0.54, s([0.54, 1], [0, 1], [0, 0], [0.54, 0]), s([0, 0.52], [0.46, 0.52])),
  G: letter(W, s([W, 1 - C * 1.1], [W - C, 1], [C, 1], [0, 1 - C], [0, C], [C, 0], [W - C, 0], [W, C], [W, 0.48], [0.36, 0.48])),
  H: letter(W, s([0, 0], [0, 1]), s([W, 0], [W, 1]), s([0, 0.5], [W, 0.5])),
  I: letter(0, s([0, 0], [0, 1])),
  L: letter(0.54, s([0, 1], [0, 0], [0.54, 0])),
  M: letter(0.8, s([0, 0], [0, 1]), s([0.8, 0], [0.8, 1]), s([0, 0.97], [0.4, 0.36], [0.8, 0.97])),
  N: letter(W, s([0, 0], [0, 1]), s([W, 0], [W, 1]), s([0, 0.95], [W, 0.05])),
  O: letter(W, ring([C, 0], [0, C], [0, 1 - C], [C, 1], [W - C, 1], [W, 1 - C], [W, C], [W - C, 0])),
  P: letter(W, s([0, 0], [0, 1]), bow(W, 0.45, 1)),
  R: letter(W, s([0, 0], [0, 1]), bow(W, 0.45, 1), s([0.28, 0.45], [W, 0])),
  S: letter(W, s([W, 1 - C * 1.1], [W - C, 1], [C, 1], [0, 1 - C], [0, 0.7], [C, 0.52], [W - C, 0.48], [W, 0.3], [W, C], [W - C, 0], [C, 0], [0, C * 1.1])),
  T: letter(W, s([0, 1], [W, 1]), s([W / 2, 0], [W / 2, 1])),
  U: letter(W, s([0, 1], [0, C], [C, 0], [W - C, 0], [W, C], [W, 1])),
  1: letter(0.2, s([0, 0.78], [0.2, 0.97], [0.2, 0])),
  2: letter(W, s([0, 1 - C], [C, 1], [W - C, 1], [W, 1 - C], [W, 0.62], [0, 0.03]), s([0, 0], [W, 0])),
};

/** An upright or level line goes on by half its thickness at either end, as far as the edge of one that it meets there. */
function capped(line: Point[], half: number): Point[] {
  const beyond = ([x, y]: Point, [u, v]: Point): Point => (Math.abs(x - u) < 1e-6 || Math.abs(y - v) < 1e-6 ? [x + Math.sign(x - u) * half, y + Math.sign(y - v) * half] : [x, y]);
  const last = line.length - 1;
  return line.map((point, i) => (i === 0 ? beyond(point, line[1]) : i === last ? beyond(point, line[last - 1]) : point));
}

/** The outline of a stroke `thick` across, pointed where it bends. */
function outlined({ line: bare, round }: Stroke, half: number): Point[][] {
  const line = round ? bare : capped(bare, half);
  const count = line.length;
  const way = (i: number): Point => {
    const [[x0, y0], [x1, y1]] = [line[i % count], line[(i + 1) % count]];
    const long = Math.hypot(x1 - x0, y1 - y0);
    return [(x1 - x0) / long, (y1 - y0) / long];
  };
  const edge = (side: 1 | -1): Point[] => line.map(([x, y], i) => {
    const before = i || round ? way((i + count - 1) % count) : way(0);
    const after = i < count - 1 || round ? way(i) : before;
    const across: Point = [-(before[1] + after[1]), before[0] + after[0]];
    const reach = (2 * half * side) / (across[0] ** 2 + across[1] ** 2);
    return [x + across[0] * reach, y + across[1] * reach];
  });
  const [left, right] = [edge(1), edge(-1)];
  // a closed one is cut into its sides, as an outline can have no hole in it
  if (round) return line.map((_, i) => [left[i], left[(i + 1) % count], right[(i + 1) % count], right[i]]);
  return [[...left, ...right.reverse()]];
}

const areaOf = (points: Point[]): number => points.reduce((sum, [x, y], i) => sum + x * points[(i + 1) % points.length][1] - points[(i + 1) % points.length][0] * y, 0);

/** How a word is set: how high its letters are, how thick their strokes, and how much room there is between two of them. */
export interface Setting {
  high: number;
  thick: number;
  apart: number;
  /** How far they stand out. */
  deep: number;
}

/** A word whose middle is at (x, y), on a wall that stands `out` from the middle of the coach, to be read from that side. */
export function word(text: string, [x, y]: Point, side: 1 | -1, out: number, { high, thick, apart, deep }: Setting): THREE.BufferGeometry[] {
  // the strokes lie within the height, and so their middles nearer to each other
  const size = high - thick;
  const wide = (sign: string): number => (sign === ' ' ? 0.3 : LETTERS[sign].wide) * size + thick;
  const long = [...text].reduce((sum, sign) => sum + wide(sign) + apart, -apart);
  let from = -long / 2;
  return [...text].flatMap((sign) => {
    const left = from + thick / 2;
    from += wide(sign) + apart;
    return (LETTERS[sign]?.strokes ?? []).flatMap((stroke) => {
      const line = stroke.line.map(([a, b]): Point => [x + side * (left + a * size), y + (b - 0.5) * size]);
      return outlined({ ...stroke, line }, thick / 2).map((points) => slabUp(areaOf(points) > 0 ? points : points.reverse(), deep / 2, side * (out + deep / 2)));
    });
  });
}
