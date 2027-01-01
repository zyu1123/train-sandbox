import * as THREE from 'three';
import type { Lit } from '../../../../../data/trains/kinds';
import { bar, box, shade } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { onSide, papered } from '../../../china/modern';
import { type Car, FacePen, Half, type Outline, SidePen, mirrored, prism } from '../../../kit';
import { AMBER, INK, IRON, UNDER, coupled, dates, lever, lines, stirrup } from './parts';

/**
 * The centre-beam car 861924. A girder as high as the wagon stands along the
 * middle of its floor, and planks are stacked against it from both sides, in
 * packs that are wrapped up and tied down with ropes.
 */
const LENGTH = 146.4;
const PIVOT = 57.15;
const END = 71.15;
/** The sill, how far out it is, and the top and the outer face of the load. */
const SILL = [4.9, 7.3] as const;
const OUT = 9.62;
const TOP = 28;
const FACE = 9.32;
/** The bulkheads: where they begin and end, and half their width. */
const WALL = [68.65, 70.9, 8.1] as const;
/** Where one pack ends and the next begins: two of 12 feet and three of 16. */
const PACKS = [-68.55, -45.7, -22.85, 7.6, 38.1, 68.55];
const LAYERS = 10;
const ROPES = Array.from({ length: 19 }, (_, i) => -66.15 + 7.35 * i);

const YELLOW = '#d8aa58';
const COAT = paint(YELLOW);
const THIN = paint(shade(YELLOW, 0.88), 'bare');
const WRAP = '#e5e6e1';

/** The load on one side with the sill below it. */
function side(pen: SidePen): void {
  const mid = pen.width / 2;
  const step = (TOP - SILL[1]) / LAYERS;
  pen.fill(0, pen.width, SILL[1], pen.high, WRAP);
  for (let i = 0; i < LAYERS; i++) {
    const y = SILL[1] + i * step;
    // the ends of the strips of wood between two layers, and the shade under the wraps
    pen.fill(0, pen.width, y, y + 0.24, '#a98f6c');
    pen.fill(0, pen.width, y + 0.24, y + 0.5, 'rgba(92, 102, 112, 0.22)');
    // the print on the wraps, too small to be read
    for (let x = 1.1 + (i % 3) * 0.9; x < pen.width; x += 3.9) pen.stripe(x, x + 1.7, y + 1.08, y + 1.5, '#8aa3bd');
    // creases
    for (let k = 0; k < 24; k++) {
      const x = ((k * 5.93 + i * 3.71) % 142) + 0.4;
      pen.line([[x, y + 0.9], [x + 0.5, y + 1.9]], 0.05, 'rgba(110, 118, 124, 0.28)');
    }
  }
  for (const x of PACKS.slice(1, -1)) pen.fill(mid + x - 0.12, mid + x + 0.12, SILL[1], TOP, '#8d8a80');
  sill(pen, mid);
  for (const x of ROPES) pen.line([[mid + x, SILL[0] + 1.2], [mid + x, TOP]], 0.13, '#5b5e60');
}

function sill(pen: SidePen, mid: number): void {
  pen.fill(0, pen.width, SILL[0], SILL[1], YELLOW);
  pen.fill(0, pen.width, SILL[1] - 0.14, SILL[1], shade(YELLOW, 0.6));
  pen.fill(mid - 56.3, mid - 36.7, SILL[0], SILL[1], '#3d4042');
  pen.text('861924', mid - 47.8, 6.05, 2, '#e6e2d6', 5.7, 'latin');
  for (const x of [-69.6, -30.5, -8, 14, 36, 58]) pen.stripe(mid + x - 1.4, mid + x + 1.4, 5.5, 6.5, AMBER);
  lines(pen, mid - 25.6, 6.6, 0.62, ['LD LMT 221100', 'LT WT 64900']);
  lines(pen, mid - 62.4, 6.5, 0.5, ['JACK HERE']);
  dates(pen, mid - 19.6, 5.3, 1.5);
}

/** The top of the load on one side, with the ropes across it. */
function top(pen: SidePen): void {
  pen.fill(0, pen.width, 0, pen.high, WRAP);
  for (const x of PACKS.slice(1, -1)) pen.fill(pen.width / 2 + x - 0.12, pen.width / 2 + x + 0.12, 0, pen.high, '#8d8a80');
  for (const x of ROPES) pen.line([[pen.width / 2 + x, 0], [pen.width / 2 + x, pen.high]], 0.13, '#5b5e60');
}

function half(): Half {
  const part = new Half(LENGTH);
  const [low, high] = SILL;
  const pen = new SidePen(2 * END, low, TOP, false, 14);
  side(pen);
  const paper = onSide(2 * END, low, TOP, 1);
  part.add(COAT, box(2 * END, high - low, 0.55, 0, (low + high) / 2, OUT - 0.3));
  part.paste(pen.canvas, papered(new THREE.PlaneGeometry(2 * END, high - low).translate(0, (low + high) / 2, OUT), paper));
  const [from, to] = [PACKS[0], PACKS[PACKS.length - 1]];
  part.add(paint(WRAP), box(to - from, TOP - high, FACE - 0.8, 0, (TOP + high) / 2, (FACE + 0.8) / 2 - 0.05));
  part.paste(pen.canvas, papered(new THREE.PlaneGeometry(to - from, TOP - high).translate(0, (TOP + high) / 2, FACE), paper));
  const lid = new SidePen(to - from, 0, FACE - 0.8, false, 8);
  top(lid);
  part.paste(lid.canvas, new THREE.PlaneGeometry(to - from, FACE - 0.8).rotateX(-Math.PI / 2).translate(0, TOP + 0.05, (FACE + 0.8) / 2 - 0.05));
  // what the ropes are wound up on
  for (const x of ROPES) part.add(IRON, box(1.1, 0.8, 0.75, x, 5.75, OUT + 0.3));
  for (const s of [-1, 1]) part.add(THIN, ...stirrup(s * 67.6, s * 70.8, 5.2, 3.2, 9.4));
  part.add(THIN, bar([71.1, 7.2, 4.4], [71.1, 28, 4.4], 0.3), ...[8.7, 10.9, 13.5, 16.5, 19.2, 21.9, 25.2].map((y) => bar([71.1, y, 7.9], [71.1, y, 4.3], 0.22)));
  part.add(THIN, bar([71.1, 7.2, -4.5], [71.1, 13.6, -4.5], 0.3), ...[10.8, 13.5].map((y) => bar([71.1, y, -4.4], [71.1, y, -7.9], 0.22)));
  lever(part, 71, 76.5, 6.2, 8.8);
  return part;
}

/** The wall at one end: posts at the corners and in the middle, a sheet behind them with ribs across, and a cap that sheds the rain. */
function bulkhead(kit: Car, s: number): void {
  const [near, far, half] = WALL;
  const at = (x0: number, x1: number): [number, number] => [x1 - x0, (s * (x0 + x1)) / 2];
  const slabOf = (x0: number, x1: number, y0: number, y1: number, wide: number, z = 0): THREE.BufferGeometry => {
    const [long, x] = at(x0, x1);
    return box(long, y1 - y0, wide, x, (y0 + y1) / 2, z);
  };
  const cap: Outline = [[half + 0.05, 27.4], [half + 0.05, 28.5], [1, 29.5], [0, 29.5]];
  kit.add(COAT, ...[-1, 1].map((z) => slabOf(near, far, 6.9, 27.5, 1.5, z * (half - 0.75))), slabOf(near + 0.1, far - 0.2, 6.9, 27.6, 1.8));
  kit.add(COAT, prism(mirrored(cap), Math.min(s * near, s * far), Math.max(s * near, s * far)));
  kit.add(paint(shade(YELLOW, 0.84)), slabOf(near + 0.05, near + 0.5, 7.1, 27.65, 14));
  kit.add(paint(shade(YELLOW, 0.94)), ...[8.8, 12.8, 16.9, 20.8, 24.9].map((y) => slabOf(near + 0.4, far - 0.7, y - 0.75, y + 0.75, 13.6)));
}

export function beam(lit: Lit): Car {
  const kit = half().whole();
  for (const s of [-1, 1]) {
    bulkhead(kit, s);
    kit.add(COAT, box(1.3, 2.3, 18.4, s * 70.5, 6.1, 0));
    kit.add(UNDER, box(27, 1.9, 3.2, s * 60.4, 5.95, 0), box(2.4, 1.6, 18, s * PIVOT, 6.1, 0), box(3, 1.4, 3, s * PIVOT, 4.7, 0));
  }
  // the number again on both ends
  for (const s of [-1, 1]) {
    kit.sign(3.6, 1.1, (pen: FacePen) => {
      pen.fill(-2, 2, 0, 1.2, shade(YELLOW, 0.94));
      pen.text('861924', 0, 0.55, 1.1, INK, 3.4, 'narrow');
    }, (board) => board.translate(70.22, 24.9, -4.6).rotateY(s > 0 ? 0 : Math.PI));
  }
  kit.add(paint(shade(YELLOW, 0.8)), box(137.2, 1.4, 1.5, 0, 28.2, 0));
  kit.add(UNDER, box(137, 0.5, 18.2, 0, 7, 0), box(96, 3.2, 3.2, 0, 5.2, 0), ...[-40, -20, 0, 20, 40].map((x) => box(0.9, 1.6, 18.2, x, 6, 0)));
  coupled(kit, 76.5, 5.8, lit);
  return kit;
}
