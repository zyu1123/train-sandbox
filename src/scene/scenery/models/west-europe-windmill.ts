import { type Paint, paint } from '../../drawing/ink';
import { CAST_IRON, GILT, GRAVEL, GREEN, LAWN, OAK, PAINTED, type Point, TRIM, arched, casement, sign, turned } from '../kit/europe';
import { P, bicycle, bush } from '../kit/parts';
import { FOLK, figure } from '../kit/people';
import { type Kinds, Site, type Spot } from '../kit/site';
import { cat } from './country-station';

/**
 * A mill of the Dutch kind that grinds corn: eight sides, brick up to the gallery and thatch above it, and a cap that is turned into the
 * wind by the pole behind it. Everything is given as somebody sees it who stands before the door.
 */

const BRICKS = paint('#a95f45', 'bricks');
const THATCH = paint('#9f8a64', 'ribs', 0.8);
const EAVES = paint('#8a7452', 'planks');
const STOCK = paint('#8e3f31');
const LATH = paint('#7d5b42');
const CANVAS = paint('#ecdcb8', 'plain', 0.7);
const SACK = paint('#d9c49a', 'plain', 0.7);
const COARSE = paint('#857c6c');

/** Where the gallery lies, and the shaft that carries the sails. */
const GALLERY = 31;
const HUB = 80.5;
/** The body from the ground to the cap: how far its corners stand from the middle at each height. */
const BASE: readonly Point[] = [[16, 0.5], [14.4, GALLERY]];
const BODY: readonly Point[] = [[14.6, 32.6], [12.7, 40], [11, 50], [9.8, 61], [9.2, 71]];

/** Draws on one of the eight sides, counted from the front to the right, at the height v, and leans back with the wall there. */
function onSide(b: Site, wall: readonly Point[], side: number, v: number, make: () => void): void {
  const k = Math.max(1, wall.findIndex(([, high]) => high > v));
  const [[r0, v0], [r1, v1]] = [wall[k - 1], wall[k]];
  const flat = Math.cos(Math.PI / 8);
  const w = (r0 + ((r1 - r0) * (v - v0)) / (v1 - v0)) * flat;
  b.at(0, 0, 0, () => b.at(0, v, w, make, 0, Math.atan2((r0 - r1) * flat, v1 - v0)), (side * Math.PI) / 4);
}

/** The gallery from which the miller reaches the sails: a floor on struts, and a rail round it. */
function gallery(b: Site): void {
  turned(b, EAVES, 8, [[13.4, GALLERY], [21.8, GALLERY], [21.8, GALLERY + 0.9], [13.4, GALLERY + 0.9]]);
  const at = (corner: number, r: number, v: number): Spot => {
    const a = ((corner + 0.5) * Math.PI) / 4;
    return [r * Math.sin(a), v, r * Math.cos(a)];
  };
  const between = (corner: number, r: number, v: number): Spot => {
    const [from, to] = [at(corner, r, v), at(corner + 1, r, v)];
    return [(from[0] + to[0]) / 2, v, (from[2] + to[2]) / 2];
  };
  for (let i = 0; i < 8; i++) {
    b.rod(OAK, at(i, 14.4, 20), at(i, 20.6, GALLERY + 0.1), 0.5, { sides: 4 });
    b.rod(PAINTED, at(i, 21.2, GALLERY + 0.6), at(i, 21.2, GALLERY + 7), 0.36, { sides: 4 }).rod(PAINTED, between(i, 21.2, GALLERY + 0.6), between(i, 21.2, GALLERY + 6.6), 0.28, { sides: 4 });
    for (const [v, r] of [[6.6, 0.3], [3.6, 0.22]]) b.rod(PAINTED, at(i, 21.2, GALLERY + v), at(i + 1, 21.2, GALLERY + v), r, { sides: 4, open: true });
  }
}

/** The cap: thatch in the shape of a boat turned over, higher in front, where the shaft comes out between painted boards. */
function cap(b: Site): void {
  const foot = 72;
  turned(b, PAINTED, 8, [[9, 70.4], [9.9, 70.4], [9.9, foot + 0.6], [9, foot + 0.6]]);
  // each ring: how far to the front, half its width, its height
  const rings: [number, number, number][] = [[10.4, 7.4, 11.8], [10.8, 8.8, 13.8], [4, 10.4, 14.4], [-3, 10.4, 13], [-8.6, 8.4, 10], [-11.4, 4.6, 6], [-11.6, 0.4, 1]];
  const n = 12;
  const edge = (i: number, [, half, high]: readonly number[]): Point => {
    const c = Math.cos((i / n) * Math.PI);
    return [-c * half, foot + high * (1 - Math.abs(c) ** 1.7)];
  };
  b.skin(THATCH, rings.length - 1, n, (i, k) => [...edge(i, rings[k]), rings[k][0]]);
  b.block(EAVES, -8.6, 8.6, foot - 0.2, foot + 0.4, -8.4, 10.2, false);
  b.prism(GREEN, Array.from({ length: n + 1 }, (_, i) => edge(n - i, [0, 7.6, 12])), 9, 10.2, false);
  for (const u of [-4.4, 4.4]) b.rect(PAINTED, u - 0.3, u + 0.3, foot + 0.6, foot + 7.4, 10.3);
  b.block(PAINTED, -7.2, 7.2, foot + 0.2, foot + 0.8, 10.2, 10.6, false);
  b.board(sign('mill-year', 10, 3, (pen) => {
    pen.ground('#f0e8d6').frame(0.4, 9.6, 0.35, 2.65, 0.25, '#4f7358');
    pen.text('ANNO 1782', 5, 1.5, 1.6, '#a8443a', { type: 'roman', max: 8 });
  }), PAINTED, 0, foot - 3.2, 9.9, 0.6);
}

/** One of the sails, which goes out from the shaft at this angle: a stock, a board before it, and laths behind it that carry the canvas. */
function sail(b: Site, angle: number, set: boolean): void {
  const [c, s] = [Math.cos(angle), Math.sin(angle)];
  /** So far out along the stock, and so far ahead of it in the way that it turns. */
  const at = (out: number, ahead: number): Point => [c * out - s * ahead, s * out + c * ahead];
  const lath = (coat: Paint, o0: number, o1: number, a0: number, a1: number, w0: number, w1: number): void => void b.prism(coat, [at(o0, a0), at(o1, a0), at(o1, a1), at(o0, a1)], w0, w1, false);
  b.prism(STOCK, [at(0, -0.8), at(38, -0.5), at(38, 0.5), at(0, 0.8)], -0.6, 0.6);
  lath(PAINTED, 38, 41, -0.5, 0.5, -0.45, 0.45);
  lath(PAINTED, 9, 38.6, 0.6, 2.2, -0.3, 0);
  for (const a of [-2.4, -4.2, -6]) lath(LATH, 9, 39, a - 0.16, a + 0.16, -0.3, 0);
  b.afar(1, () => {
    for (let i = 0; i < 13; i++) lath(LATH, 9.2 + i * 2.45, 9.55 + i * 2.45, -6.3, -0.4, -0.12, 0.2);
  }, () => {
    for (let i = 0; i < 6; i++) lath(LATH, 9.2 + i * 5, 9.9 + i * 5, -6.3, -0.4, -0.12, 0.2);
  });
  if (set) b.prism(CANVAS, [at(11.4, -6.1), at(33.4, -6.1), at(38.4, -3.6), at(38.4, -0.7), at(11.4, -0.7)], 0.02, 0.32);
  else b.rod(CANVAS, [...at(10.6, -1.2), 0.5], [...at(37.6, -1), 0.5], 0.62, { to: 0.4, sides: 6 });
}

/** The pole at the back with its beams and struts, and the wheel by which one man turns the whole cap. */
function tail(b: Site): void {
  const [high, low] = [79.4, 36.4];
  const end: Spot = [0, low - 2, -19.4];
  b.rod(OAK, [0, high + 1, -7], end, 0.95, { to: 0.7, sides: 5 });
  for (const [half, w, thick, to] of [[14.6, 3.4, 0.75, 0.08], [10.8, -5.6, 0.6, 0.34]]) {
    b.block(OAK, -half, half, high - thick, high + thick, w - thick, w + thick);
    for (const s of [-1, 1]) {
      b.block(PAINTED, s > 0 ? half : -half - 0.8, s > 0 ? half + 0.8 : -half, high - thick * 0.9, high + thick * 0.9, w - thick * 0.9, w + thick * 0.9, false);
      const foot = (k: number): number => low + (high - low) * to + (k ? -3.6 : 0);
      b.rod(OAK, [s * (half - 0.8), high, w], [s * 0.7, foot(0), end[2] + 12.6 * to], 0.5, { to: 0.42, sides: 4 });
    }
  }
  b.at(...end, () => {
    b.rod(OAK, [-1.6, 2, 0], [1.6, 2, 0], 0.7, { sides: 6 });
    for (let i = 0; i < 3; i++) b.rod(PAINTED, [2, 2 - 2.8 * Math.cos(i * 1.05), -2.8 * Math.sin(i * 1.05)], [2, 2 + 2.8 * Math.cos(i * 1.05), 2.8 * Math.sin(i * 1.05)], 0.22, { sides: 4 });
  });
}

/** What the mill stands in: grass, tulips in rows, and corn that comes and flour that goes. */
function ground(b: Site): void {
  b.rod(LAWN, [0, 0, 0], [0, 0.5, 0], 24, { sides: 36 });
  b.block(GRAVEL, -3.2, 3.2, 0.3, 0.7, 13, 23.6, false).block(TRIM, -4, 4, 0.5, 1.2, 14, 16.4, false);
  for (const [u0, u1, w, colour] of [[4.6, 13.4, 19.2, '#cf3d34'], [4.6, 12, 21, '#e2b83a'], [-13.4, -4.6, 19.2, '#e08a92'], [-12, -4.6, 21, '#8d5b8e']] as const) {
    b.block(P.leaves, u0, u1, 0.5, 2, w - 0.45, w + 0.45, false);
    const count = Math.round((u1 - u0) / 1.5);
    for (let i = 0; i < count; i++) b.ball(paint(colour, 'bare'), u0 + 0.75 + (i * (u1 - u0 - 1.5)) / (count - 1), 2.7, w, 0.62, 0.85, 0.62, { round: 5, rows: 3 });
  }
  // a stone that has done its work
  onSide(b, BASE, -1, 0.6, () => b.at(0, 0, 1.6, () => {
    b.at(0, 4, 0, () => b.rod(P.concrete, [0, 0, -0.7], [0, 0, 0.7], 4, { sides: 16 }).disc(P.dark, 0, 0, 0.8, 0.8, 8), 0, 0);
    for (let i = 0; i < 6; i++) {
      const [c, s] = [Math.cos(i * 1.047), Math.sin(i * 1.047)];
      b.shape(COARSE, [[c * 1.2 - s * 0.14, 4 + s * 1.2 + c * 0.14], [c * 1.2 + s * 0.14, 4 + s * 1.2 - c * 0.14], [c * 3.6 + s * 0.14, 4 + s * 3.6 - c * 0.14], [c * 3.6 - s * 0.14, 4 + s * 3.6 + c * 0.14]], 0.78);
    }
  }, 0, 0.16));
  // the cart, and the sacks on it
  b.at(17.2, 0.5, 11.4, () => {
    b.block(OAK, -4.2, 4.2, 2.6, 3.2, -2.1, 2.1, false).block(OAK, -4.4, -4, 3.2, 5.2, -2.1, 2.1, false);
    for (const w of [-2.5, 2.5]) b.rod(P.timber, [-1, 2, w - 0.25], [-1, 2, w + 0.25], 2, { sides: 10 });
    for (const w of [-1.6, 1.6]) b.rod(OAK, [4, 2.9, w], [8, 1, w], 0.3, { sides: 4 });
    for (const [u, v, w, turn] of [[-2.2, 4.1, -0.9, 0.2], [0.6, 4.1, 0.8, -0.3], [-0.8, 5.5, 0, 1.2]]) sack(b, u, v, w, turn);
  }, 0.95);
  for (const [u, w, turn] of [[5.6, 15.8, 0.3], [7.4, 15.2, 0.9]]) b.at(u, 2.2, w, () => b.ball(SACK, 0, 0, 0, 1.3, 1.9, 1.1, { round: 7, rows: 4, rough: 0.05 }).ball(SACK, 0, 1.9, 0, 0.6, 0.6, 0.5, { round: 5, rows: 3 }), turn);
  // clogs, which nobody wears indoors
  for (const u of [-3.3, -2.3]) b.ball(paint('#e2b83a', 'bare'), u, 1.5, 16, 0.42, 0.4, 0.95, { round: 6, rows: 3 });
  figure(b, 8.6, 17.2, { top: '#efe6d2', bottom: '#d8cdb4', hair: 'grey', hat: { kind: 'cap', colour: '#efe6d2' }, holds: 'bag', held: '#d9c49a' }, -0.6, 0.5);
  figure(b, 1.2, 21.4, { ...FOLK.girl, hair: 'brown', hat: { kind: 'brim', colour: '#efe6d2' } }, 2.7, 0.7);
  b.at(-16.4, 0.1, -8.6, () => bicycle(b, 0, 0, '#3f4a48', 0), -1.2);
  for (const [u, w, r] of [[17, -10.6, 3.2], [13.2, -15.8, 2.6], [-20, 6, 2.4]]) bush(b, u, 0.8, w, r);
}

/** A full sack lying down. */
function sack(b: Site, u: number, v: number, w: number, turn: number): void {
  b.at(u, v, w, () => b.ball(SACK, 0, 0, 0, 2.1, 0.85, 1.3, { round: 7, rows: 4, rough: 0.05 }), turn);
}

function windmill(): Site {
  const b = new Site();
  b.facing(Math.PI);
  ground(b);
  turned(b, BRICKS, 8, BASE);
  turned(b, paint('#6a5a50'), 8, [[16.2, 0.5], [16.3, 3], [15.6, 3]]);
  gallery(b);
  turned(b, THATCH, 8, [[13.6, 32.2], ...BODY]);
  cap(b);
  tail(b);

  // a door in two halves, so that the hens stay out and the talk comes in
  onSide(b, BASE, 0, 1.2, () => {
    b.shape(PAINTED, arched(0, 3.6, 0, 10, 2.6), 0.5).shape(GREEN, arched(0, 2.8, 0, 9.8, 2), 0.62);
    b.rect(PAINTED, -2.8, 2.8, 5.9, 6.3, 0.72);
    for (const [v, h] of [[0.6, 4.8], [6.8, 3.4]]) for (const s of [0, 1]) b.shape(PAINTED, s ? [[-2.2, v + h], [0, v + h / 2], [2.2, v + h]] : [[-2.2, v], [2.2, v], [0, v + h / 2]], 0.74);
  });
  for (const side of [1, 2, 3, 4, 5, 6, 7]) for (const v of side === 7 ? [19] : [7, 19]) onSide(b, BASE, side, v, () => casement(b, 0, 0, 3.4, 5.8, { arch: 1.7, panes: [2, 3], round: TRIM, band: 0.7, w: 0.05 }));
  for (const side of [1, 7]) onSide(b, BODY, side, 54, () => b.block(EAVES, -2, 2, -0.5, 4.8, -1, 0.5, false).at(0, 0, 0.5, () => casement(b, 0, 0, 2.8, 4, { panes: [2, 2], sill: null })));
  for (const side of [2, 4, 6]) onSide(b, BODY, side, 42, () => b.block(EAVES, -2.2, 2.2, -0.5, 5.4, -1, 0.5, false).at(0, 0, 0.5, () => casement(b, 0, 0, 3.2, 4.6, { panes: [2, 2], sill: null })));
  for (const side of [2, 6]) b.at(0, GALLERY + 0.9, 0, () => b.block(EAVES, -3, 3, 0, 9.6, 8, 14, false).rect(PAINTED, -2.6, 2.6, 0, 9.2, 14.1).rect(GREEN, -2, 2, 0, 8.6, 14.2).rect(PAINTED, -1.6, 1.6, 4.4, 4.8, 14.3), ((side - 1) * Math.PI) / 4);

  // the name of the mill, where the whole village can read it
  b.board(sign('mill-name', 15, 3.4, (pen) => {
    pen.ground('#46684f').frame(0.35, 14.65, 0.35, 3.05, 0.22, '#e3c06a');
    pen.text('DE GOEDE GOBLIN', 7.5, 1.7, 2, '#efd28a', { type: 'roman', max: 13.2 });
  }), PAINTED, 0, GALLERY + 2.6, 19.9, 0.7);
  figure(b, 12.4, 12.8, FOLK.hiker, 0.8, GALLERY + 0.9);
  cat(b, -12.2, GALLERY + 0.9, 12.6, 0.5);

  b.rod(CAST_IRON, [0, HUB - 1.4, 4], [0, HUB, 14], 1.5, { sides: 8 });
  b.at(0, HUB, 14.4, () => {
    b.rod(STOCK, [0, 0, -1.3], [0, 0, 1.3], 1.9, { sides: 8 }).disc(GILT, 0, 0, 0.9, 1.42, 8);
    for (let i = 0; i < 4; i++) sail(b, ((i + 0.5) * Math.PI) / 2, i % 2 === 0);
  }, 0, 0.14);
  b.facing(0);
  return b;
}

export const EUROPE_WINDMILL: Kinds = { 'windmill-west': { '': windmill } };
