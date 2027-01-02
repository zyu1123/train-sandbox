import type { Livery } from '../../../data/trains';
import { box, rod, shade } from '../../drawing/build';
import { paint } from '../../drawing/ink';
import {
  type Car,
  type FacePen,
  GASKET,
  M,
  SASH,
  type Shape,
  type SidePen,
  aerial,
  buildCar,
  coupler,
  crown,
  diamond,
  doorway,
  hung,
  oval,
  plainEnd,
  prism,
  roofAt,
  rounded,
  tank,
} from '../kit';

/**
 * Wakayama Electric Railway 2270 series, "Tama Densha", set 2275F: the motor
 * car MoHa 2275 with its two pantographs, and the trailer KuHa 2705. The old
 * Nankai 22000 series pair is painted white and covered with Tama, the calico
 * station master of Kishi. Her paw prints march past the doors, cat ears
 * stand over each cab and the cooler there wears her station-master's cap.
 */

const TAMA_L = 118.17;
const S2270: Shape = { half: 9.07, bottom: 6.3, gutter: 22.2, rise: 4.2, flat: 2.5, tuck: 0.3, waist: 10.5 };
const DOOR_AT = 15.8;
const DOOR_HALF = 4.33;
/** KuHa 2705 trails MoHa 2275: four hundred and thirty above the motor car's number. */
const TRAILER = 430;

type Brush = SidePen | FacePen;

const INK = '#3a342d';
const ORANGE = '#ee8a2f';
const BLACK = '#3f3b36';
const PINK = '#f2b4a4';
const CREAM = '#fbf8f0';
const CAP = '#25262b';
const CAP_TOP = '#32353d';
const CAP_GOLD = '#c9a24a';

/** Points on an oval in the little frame of a cat, `s` times the size of the drawing; a tilt raises its nose. */
function penAt(pen: Brush, x: number, y: number, s: number, flip: 1 | -1, tilt = 0) {
  const angle = tilt * flip;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const at = (u: number, v: number): [number, number] => {
    const [a, b] = [u * s * flip, v * s];
    return [x + a * cos - b * sin, y + a * sin + b * cos];
  };
  const ovalAt = (cx: number, cy: number, rx: number, ry: number): [number, number][] => oval(0, 0, rx, ry, 22).map(([u, v]): [number, number] => at(cx + u, cy + v));
  const stroke = (points: [number, number][], under: number, over: number, color: string): void => {
    pen.line(points, under * s, INK);
    pen.line(points, over * s, color);
  };
  return { at, ovalAt, stroke };
}

type Frame = ReturnType<typeof penAt>;
type Eyes = 'side' | 'front' | 'closed';

/** Tama's calico head: ears, patches, face and whiskers, in the frame of a cat. */
function catHead(pen: Brush, { at, ovalAt }: Frame, hx: number, hy: number, s: number, patch: string, eyes: Eyes): void {
  pen.poly([at(hx - 0.98, hy + 0.48), at(hx - 0.66, hy + 1.44), at(hx - 0.1, hy + 0.8)], INK);
  pen.poly([at(hx - 0.82, hy + 0.56), at(hx - 0.62, hy + 1.18), at(hx - 0.26, hy + 0.76)], PINK);
  pen.poly([at(hx + 0.1, hy + 0.8), at(hx + 0.66, hy + 1.44), at(hx + 0.98, hy + 0.48)], INK);
  pen.poly([at(hx + 0.26, hy + 0.76), at(hx + 0.62, hy + 1.18), at(hx + 0.82, hy + 0.56)], PINK);
  const head = ovalAt(hx, hy, 1.02, 0.94);
  pen.poly(head, CREAM);
  pen.poly(ovalAt(hx - 0.22, hy + 0.34, 0.48, 0.34), patch);
  pen.poly(ovalAt(hx + 0.55, hy + 0.3, 0.35, 0.3), BLACK);
  pen.line([...head, head[0]], 0.24 * s, INK);
  if (eyes === 'side') {
    for (const [u, v] of [[0.22, 0.12], [0.62, 0.14]] as const) {
      const [ex, ey] = at(hx + u, hy + v);
      pen.disc(ex, ey, 0.12 * s, INK);
    }
    const [nx, ny] = at(hx + 0.75, hy - 0.16);
    pen.disc(nx, ny, 0.1 * s, PINK);
    pen.line([at(hx + 0.74, hy - 0.26), at(hx + 0.62, hy - 0.4)], 0.1 * s, INK);
    pen.line([at(hx + 0.78, hy - 0.26), at(hx + 0.88, hy - 0.4)], 0.1 * s, INK);
    for (const b of [0.28, 0, -0.28]) pen.line([at(hx + 0.6, hy + b), at(hx + 1.5, hy + b + 0.18)], 0.09 * s, INK);
    return;
  }
  // looking out of the picture: bright eyes, or shut
  for (const u of [-0.32, 0.35]) {
    if (eyes === 'closed') pen.line([at(hx + u - 0.11, hy + 0.16), at(hx + u, hy + 0.04), at(hx + u + 0.11, hy + 0.16)], 0.11 * s, INK);
    else {
      const [ex, ey] = at(hx + u, hy + 0.08);
      pen.disc(ex, ey, 0.12 * s, INK);
    }
  }
  const [nx, ny] = at(hx + 0.02, hy - 0.18);
  pen.disc(nx, ny, 0.1 * s, PINK);
  pen.line([at(hx, hy - 0.3), at(hx - 0.12, hy - 0.45)], 0.1 * s, INK);
  pen.line([at(hx + 0.05, hy - 0.3), at(hx + 0.16, hy - 0.45)], 0.1 * s, INK);
  for (const [a, b, c, d] of [[-0.6, 0.1, -1.6, 0.35], [-0.6, -0.05, -1.58, -0.25], [0.68, 0.1, 1.68, 0.35], [0.68, -0.05, 1.66, -0.25]] as const) {
    pen.line([at(hx + a, hy + b), at(hx + c, hy + d)], 0.09 * s, INK);
  }
}

/** A cat running, walking or leaping along the side; a tilt raises its nose. */
function catMoving(pen: Brush, x: number, y: number, s: number, flip: 1 | -1, walking: boolean, patch = ORANGE, tilt = 0): void {
  const frame = penAt(pen, x, y, s, flip, tilt);
  const { at, ovalAt, stroke } = frame;
  const tail: [number, number][] = walking ? [at(-2.35, 0.35), at(-3.1, 1.2), at(-2.95, 2.25)] : [at(-2.45, 0.35), at(-3.6, 1.1), at(-3.95, 2.3)];
  stroke(tail, 0.62, 0.34, CREAM);
  const legs: readonly (readonly [number, number, number, number])[] = walking
    ? [[1.2, -0.4, 1.25, -1.8], [0.7, -0.45, 0.65, -1.9], [-1.35, -0.4, -1.5, -1.75], [-0.95, -0.45, -1.05, -1.9]]
    : [[1.4, -0.45, 2.65, -1.6], [1.05, -0.5, 1.8, -1.9], [-1.55, -0.4, -2.9, -1.4], [-1.2, -0.5, -2.25, -1.85]];
  for (const [a, b, c, d] of legs) stroke([at(a, b), at(c, d)], 0.62, 0.34, CREAM);
  const body = ovalAt(0, 0, 2.7, 1.05);
  pen.poly(body, CREAM);
  pen.line([...body, body[0]], 0.26 * s, INK);
  pen.poly(ovalAt(-0.95, 0.32, 1.08, 0.58), patch);
  pen.poly(ovalAt(0.85, 0.28, 0.84, 0.48), BLACK);
  pen.line([...body, body[0]], 0.26 * s, INK);
  const [hx, hy] = walking ? [2.3, 0.7] : [2.45, 0.55];
  catHead(pen, frame, hx, hy, s, patch, 'side');
}

/** A cat bowing down in a stretch, its tail held high. */
function catStretching(pen: Brush, x: number, y: number, s: number, flip: 1 | -1, patch = ORANGE): void {
  const frame = penAt(pen, x, y, s, flip);
  const { at, ovalAt, stroke } = frame;
  stroke([at(-2.35, 0.35), at(-3.05, 1.35), at(-2.75, 2.45)], 0.6, 0.32, patch);
  for (const [a, b, c, d] of [[-1.5, -0.35, -1.55, -1.75], [-1.0, -0.4, -0.95, -1.9], [1.2, -0.35, 3.15, -1.35], [0.85, -0.4, 2.55, -1.7]] as const) {
    stroke([at(a, b), at(c, d)], 0.62, 0.34, CREAM);
  }
  const body = ovalAt(0, 0, 2.6, 0.98);
  pen.poly(body, CREAM);
  pen.line([...body, body[0]], 0.26 * s, INK);
  pen.poly(ovalAt(-0.95, 0.32, 1.08, 0.56), patch);
  pen.poly(ovalAt(0.85, 0.28, 0.8, 0.45), BLACK);
  pen.line([...body, body[0]], 0.26 * s, INK);
  catHead(pen, frame, 2.45, -0.15, s, patch, 'side');
}

/** A cat lying on its back, paws in the air, playing. */
function catPlaying(pen: Brush, x: number, y: number, s: number, flip: 1 | -1, patch = ORANGE): void {
  const frame = penAt(pen, x, y, s, flip);
  const { at, ovalAt, stroke } = frame;
  stroke([at(-2.2, 0.1), at(-3.0, 0.6), at(-3.2, 1.6)], 0.58, 0.32, patch);
  for (const [a, b, c, d] of [[1.2, 0.5, 1.55, 1.55], [0.65, 0.55, 0.75, 1.7], [-1.3, 0.45, -1.7, 1.4], [-0.75, 0.5, -0.9, 1.6]] as const) {
    stroke([at(a, b), at(c, d)], 0.58, 0.32, CREAM);
    const [px, py] = at(c, d);
    const paw = oval(px, py, 0.26 * s, 0.26 * s, 14);
    pen.poly(paw, CREAM);
    pen.line([...paw, paw[0]], 0.16 * s, INK);
  }
  const body = ovalAt(0, 0, 2.35, 1);
  pen.poly(body, CREAM);
  pen.line([...body, body[0]], 0.26 * s, INK);
  pen.poly(ovalAt(-0.5, -0.3, 1.05, 0.54), patch);
  pen.poly(ovalAt(0.9, -0.22, 0.82, 0.48), BLACK);
  pen.line([...body, body[0]], 0.26 * s, INK);
  catHead(pen, frame, 2.0, 0.12, s, patch, 'side');
}

/** A cat sitting up, its tail curled round its flank. */
function catSitting(pen: Brush, x: number, y: number, s: number, flip: 1 | -1, patch = ORANGE): void {
  const frame = penAt(pen, x, y, s, flip);
  const { at, ovalAt, stroke } = frame;
  stroke([at(-1.1, -1.45), at(-1.65, -0.4), at(-1.5, 0.8), at(-1.85, 1.55)], 0.58, 0.32, BLACK);
  const body = ovalAt(0, 0, 1.35, 1.9);
  pen.poly(body, CREAM);
  pen.line([...body, body[0]], 0.26 * s, INK);
  pen.poly(ovalAt(-0.48, 0.18, 0.78, 1.3), patch);
  pen.poly(ovalAt(0.35, -0.95, 0.78, 0.7), BLACK);
  pen.line([...body, body[0]], 0.26 * s, INK);
  for (const u of [0.12, 0.85]) {
    const paw = ovalAt(u, -1.72, 0.3, 0.5);
    pen.poly(paw, CREAM);
    pen.line([...paw, paw[0]], 0.2 * s, INK);
  }
  catHead(pen, frame, 0.35, 2.2, s, patch, 'front');
}

/** A cat asleep, curled up with its tail across its paws. */
function catSleeping(pen: Brush, x: number, y: number, s: number, flip: 1 | -1, patch = ORANGE): void {
  const frame = penAt(pen, x, y, s, flip);
  const { at, ovalAt, stroke } = frame;
  const body = ovalAt(0, 0, 2.45, 1.12);
  pen.poly(body, CREAM);
  pen.line([...body, body[0]], 0.26 * s, INK);
  pen.poly(ovalAt(-0.6, 0.3, 1.25, 0.62), patch);
  pen.poly(ovalAt(0.95, -0.35, 0.9, 0.52), BLACK);
  pen.line([...body, body[0]], 0.26 * s, INK);
  catHead(pen, frame, 1.8, 0.15, s, patch, 'closed');
  stroke([at(-2.25, -0.25), at(-1.55, -0.92), at(0.4, -1.02), at(1.15, -0.72)], 0.58, 0.32, patch);
}

/** One black paw print. */
function paw(pen: Brush, x: number, y: number, s: number): void {
  pen.poly(oval(x, y, 0.62 * s, 0.5 * s, 18), INK);
  for (const [u, v] of [[-0.68, 0.56], [-0.24, 0.88], [0.24, 0.88], [0.68, 0.56]] as const) {
    pen.disc(x + u * s, y + v * s, 0.23 * s, INK);
  }
}

/** The brass headmark on the gangway door: a calico Tama, ears and all, on a round plate. */
function badge(pen: FacePen, x: number, y: number, s: number): void {
  pen.disc(x, y, 1.95 * s, '#7a5f27');
  pen.disc(x, y, 1.8 * s, '#c9a04a');
  pen.disc(x, y, 1.62 * s, '#b98d39');
  for (const v of [1.7, -1.7]) pen.disc(x, y + v * s, 0.075 * s, '#6f5520');
  const at = (u: number, v: number): [number, number] => [x + u * s, y + v * s];
  const ovalAt = (cx: number, cy: number, rx: number, ry: number): [number, number][] => oval(x + cx * s, y + cy * s, rx * s, ry * s, 22);
  // ears, with the pink inside
  pen.poly([at(-0.86, 0.18), at(-0.62, 1.06), at(-0.08, 0.5)], INK);
  pen.poly([at(-0.72, 0.26), at(-0.58, 0.84), at(-0.24, 0.48)], PINK);
  pen.poly([at(0.08, 0.5), at(0.62, 1.06), at(0.86, 0.18)], INK);
  pen.poly([at(0.24, 0.48), at(0.58, 0.84), at(0.72, 0.26)], PINK);
  // the head, with its orange and black patches
  const head = ovalAt(0, -0.05, 0.82, 0.74);
  pen.poly(head, CREAM);
  pen.poly(ovalAt(-0.28, 0.26, 0.38, 0.27), ORANGE);
  pen.poly(ovalAt(0.36, 0.24, 0.32, 0.23), BLACK);
  pen.line([...head, head[0]], 0.18 * s, INK);
  // eyes, nose, mouth and whiskers
  for (const u of [-0.28, 0.28]) {
    pen.disc(x + u * s, y + 0.02 * s, 0.11 * s, INK);
    pen.disc(x + (u - 0.03) * s, y + 0.055 * s, 0.035 * s, CREAM);
  }
  pen.disc(x, y - 0.18 * s, 0.085 * s, PINK);
  pen.line([at(0, -0.26), at(-0.12, -0.38)], 0.09 * s, INK);
  pen.line([at(0.03, -0.26), at(0.15, -0.38)], 0.09 * s, INK);
  for (const [a, b, c, d] of [[-0.56, -0.02, -1.28, 0.16], [-0.56, -0.16, -1.28, -0.26], [0.56, -0.02, 1.28, 0.16], [0.56, -0.16, 1.28, -0.26]] as const) {
    pen.line([at(a, b), at(c, d)], 0.08 * s, INK);
  }
}

function sideTama(pen: SidePen, livery: Livery, label: string): void {
  const L = pen.width;
  const body = livery.body;
  const seam = shade(body, 0.68);
  const [low, high] = [pen.low, pen.high];
  pen.fill(0, L, low, high, body);
  pen.modelling(0.1);
  // skirt, cant rail and the seams along them, in a deeper cream
  pen.fill(0, L, low, low + 0.65, '#dbd6c9');
  pen.fill(0, L, low + 0.65, low + 0.78, seam);
  pen.fill(0, L, high - 0.58, high - 0.5, seam);
  pen.fill(0, L, high - 0.5, high, '#d7d2c5');

  const doors = [DOOR_AT, L - DOOR_AT];
  for (const c of doors) {
    pen.fill(c - DOOR_HALF, c + DOOR_HALF, 7.25, 20.5, 'rgba(60, 48, 36, 0.03)');
    doorway(pen, c, { half: DOOR_HALF, y: [7.25, 20.5], glass: [0.8, 0.85, 13.05, 19.35], r: 0.35, frame: '#c2c4be', seam });
    pen.fill(c - DOOR_HALF, c + DOOR_HALF, 6.95, 7.25, SASH);
  }

  // six windows between the doors, and the cab window at the outer end
  const from = DOOR_AT + DOOR_HALF + 2.9;
  const to = L - from;
  const win = 9;
  const step = (to - from - win) / 5;
  const windows = Array.from({ length: 6 }, (_, i) => from + i * step);
  for (const a of windows) pen.pane(a, a + win, 13.05, 19.35, 0.55, '#c2c4be', 0.24);
  pen.pane(L - 9.4, L - 3.8, 13.4, 19.1, 0.5, '#c2c4be', 0.24);

  // the destination blind and the one-man sign above the cab window
  pen.round(L - 10.3, L - 2.7, 20.65, 21.95, 0.25, '#1c1f21');
  pen.text('TAMA DENSHI', L - 6.5, 21.22, 0.72, '#f0eee4', 7.4);
  pen.round(L - 10, L - 3, 19.35, 20.45, 0.2, '#151819');
  pen.text('ワンマン', L - 6.5, 19.82, 0.66, '#67dd86', 6.6);
  pen.backlit(L - 10.2, L - 2.8, 20.7, 21.9);
  pen.backlit(L - 9.9, L - 3.1, 19.4, 20.4);

  // TAMA DENSHI, written down the pillar beside the door
  const letters = 'TAMA DENSHI';
  const pillar = L - DOOR_AT + DOOR_HALF + 1.05;
  for (let i = 0; i < letters.length; i++) {
    if (letters[i] === ' ') continue;
    pen.text(letters[i], pillar, 19.8 - i * 1.15, 0.86, INK);
  }

  // paw prints marching past the doors, and over their heads
  for (const x of [DOOR_AT + DOOR_HALF + 1.35, DOOR_AT - DOOR_HALF - 1.35, L - DOOR_AT - DOOR_HALF - 1.35]) {
    for (let i = 0; i < 6; i++) paw(pen, x, 10.6 + i * 1.45, 0.36);
  }
  for (const c of doors) {
    for (const [dx, y, s] of [[-2.5, 21, 0.38], [0, 21.15, 0.42], [2.5, 21, 0.38]] as const) paw(pen, c + dx, y, s);
  }

  // Tama and her friends all along the side, asleep, stretching, running and playing
  catSitting(pen, 6.1, 11.2, 1, 1);
  catStretching(pen, 28.8, 9.75, 0.7, 1);
  catMoving(pen, 38.2, 9.9, 0.9, 1, false);
  catMoving(pen, 48.3, 9.9, 0.72, 1, false, BLACK, 0.2);
  catSleeping(pen, 58, 9.45, 0.85, 1);
  catPlaying(pen, 67.6, 9.5, 0.66, 1);
  catMoving(pen, 77.8, 9.9, 0.9, -1, true);
  catStretching(pen, 88.1, 9.75, 0.68, -1, BLACK);
  catSitting(pen, L - 6.4, 9.6, 0.62, -1, BLACK);
  // and one on each door
  catMoving(pen, DOOR_AT, 9.45, 0.62, 1, false);
  catSleeping(pen, L - DOOR_AT, 9.45, 0.62, 1, ORANGE);
  // the little ones over the windows, running and leaping along the top
  windows.forEach((a, i) => {
    const c = a + win / 2;
    const flip: 1 | -1 = i % 2 ? -1 : 1;
    const patch = i % 3 === 1 ? BLACK : ORANGE;
    if (i === 1 || i === 4) catMoving(pen, c, 20.9, 0.42, flip, false, patch, 0.2);
    else catMoving(pen, c, 20.95, 0.42, flip, i % 3 === 0, patch);
  });
  pen.text(label, L - 6.4, 7.55, 0.7, '#756e61', 9.6);
}

function faceTama(pen: FacePen, livery: Livery): void {
  const w = S2270.half;
  const body = livery.body;
  const [low, top] = [pen.low, pen.high];
  pen.fill(-w, w, low, top, body);
  pen.modelling(0.1);
  pen.fill(-w, w, low, low + 0.65, '#dbd6c9');
  pen.fill(-w, w, S2270.gutter, top, shade(body, 0.96));

  // the two windscreens either side of the gangway door
  for (const s of [-1, 1] as const) {
    const [a, b] = s < 0 ? [-8.2, -2.6] : [2.6, 8.2];
    pen.round(a - 0.3, b + 0.3, 13.15, 19.9, 0.8, '#c2c4be');
    pen.pane(a, b, 13.45, 19.6, 0.55, GASKET, 0);
    // whiskers in the corners
    for (let i = 0; i < 3; i++) pen.line([[s * 7.1, 11.6 + i * 0.55], [s * 8.95, 11.95 + i * 0.55]], 0.13, INK);
  }
  // the gangway door in the middle, its window and the brass badge
  pen.seam(-2.2, 2.2, 7.25, 20.4, shade(body, 0.72), 0.16);
  pen.pane(-1.4, 1.4, 14.5, 18.9, 0.32, '#bfc1bb', 0.2);
  pen.fill(1.35, 1.75, 11.2, 12.4, '#c9cbc6');
  badge(pen, 0, 11.3, 1);

  // destination blind and the green one-man sign
  pen.round(-4.5, 3, 20.6, 22.15, 0.3, '#222628');
  pen.text(livery.blind ?? '', -0.75, 21.36, 1.12, '#f1f2ea', 6.8);
  pen.round(3.6, 8.6, 20.65, 21.95, 0.25, '#16191a');
  pen.text('ワンマン', 6.1, 21.3, 0.85, '#6be08a', 4.5);
  pen.backlit(-4.4, 2.9, 20.7, 22.05);
  pen.backlit(3.7, 8.5, 20.75, 21.85);

  // surrounds of the lamps, which stand out a little from the face
  for (const s of [-1, 1] as const) {
    pen.disc(s * 6.9, 9.25, 1, '#c4c6c0');
    pen.disc(s * 6.9, 9.25, 0.84, '#2a2d2b');
    pen.disc(s * 5.35, 9.25, 0.56, '#c4c6c0');
    pen.disc(s * 5.35, 9.25, 0.42, '#a83a31');
  }
}

export function tama(kind: string, livery: Livery): Car {
  const L = TAMA_L;
  const x = L / 2;
  const top = crown(S2270);
  const number = livery.number ?? 2275;
  const label = kind === 'rear' ? `クハ${number + TRAILER}` : `モハ${number}`;
  const white = paint(livery.body);
  const pink = paint(PINK);
  return buildCar({
    length: L,
    shape: S2270,
    roof: paint('#c7c3b8'),
    side: (pen) => sideTama(pen, livery, label),
    face: (pen) => faceTama(pen, livery),
    front: { knee: 13.6, lean: 0.7, bow: 1.1, flat: 3.6, brow: 23.6, over: 1.5 },
    end: (pen) => plainEnd(pen, livery.body),
    fit: (kit, nose) => {
      // the air-conditioning unit at the inner end of the car
      const mid = -27;
      kit.add(M.light, box(19.4, 1.5, 10.4, mid, top + 0.65, 0), box(17.6, 0.5, 8.4, mid, top + 1.55, 0));
      for (const z of [-5.26, 5.26]) for (let i = 0; i < 5; i++) kit.add(M.grille, box(1.7, 0.65, 0.12, mid - 6.8 + i * 3.4, top + 0.95, z));

      // the cooler over the cab, dressed as Tama's station-master cap
      const hat = 24;
      const cap = paint(CAP);
      const gold = paint(CAP_GOLD);
      kit.add(cap, prism(rounded(-5.2, 5.2, top - 0.8, top + 2.4, 0.9), hat - 8.2, hat + 8.2));
      kit.add(paint(CAP_TOP), prism(rounded(-4.3, 4.3, top + 2.3, top + 2.78, 0.22), hat - 6.8, hat + 6.8));
      kit.add(gold, box(16.8, 0.44, 10.7, hat, top + 0.22, 0));
      kit.add(cap, box(4.6, 0.32, 10.6, hat + 10.2, top + 0.32, 0));
      kit.add(gold, rod(0.55, 0.16, 'x', hat + 8.28, top + 1.35, 0, 14));
      kit.add(paint('#f4efe2'), rod(0.3, 0.1, 'x', hat + 8.4, top + 1.35, 0, 12));

      // the motor car carries two pantographs; the trailer only a whip aerial
      if (kind === 'cab') {
        diamond(kit, -44, top, 7.2, 6.4);
        diamond(kit, 44, top, 7.2, 6.4);
      } else aerial(kit, 39, top, 3);

      // what hangs under the floor
      kit.add(M.dark, box(L - 8, 0.8, 5, 0, 7.5, 0));
      for (const s of [-1, 1] as const) {
        const z = s * 5.2;
        kit.add(M.dark, hung(-30, 9, z, 4.4, 4.4, 7.5), hung(-12, 13, z, 4.4, 4.8, 7.5), hung(10, 9, z, 4.4, 4.2, 7.5), hung(30, 12, z, 4.4, 4.8, 7.5));
      }
      kit.add(M.dark, tank(-34, 9, 4.5, 1.25, 4.6, 7.3), tank(20, 10, -4.5, 1.25, 4.6, 7.3));
      coupler(kit, -x, -1, 5.2);
      coupler(kit, x, 1, 5.2);

      // the cat ears that stand on the roof over the cab
      const earX = x - 3.4;
      const base = roofAt(S2270, 5.4) - 0.45;
      for (const s of [-1, 1] as const) {
        const lo = s > 0 ? 2.9 : -5.6;
        const hi = s > 0 ? 5.6 : -2.9;
        const tip = (lo + hi) / 2 + s * 0.1;
        kit.add(white, prism([[hi, base], [tip, base + 3], [lo, base]], earX - 2.3, earX));
        kit.add(pink, prism([[hi - s * 0.5, base + 0.4], [tip, base + 2.3], [lo + s * 0.5, base + 0.4]], earX - 0.5, earX + 0.08));
      }

      // the head and tail lamps
      for (const s of [-1, 1] as const) {
        const [hz, tz] = [s * 6.9, s * 5.35];
        kit.lamp('head', 0.78, nose(9.25, hz) + 0.12, 9.25, hz);
        kit.lamp('tail', 0.42, nose(9.25, tz) + 0.06, 9.25, tz);
      }
    },
  });
}
