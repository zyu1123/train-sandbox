import { type Paint, atWindow } from '../../drawing/ink';
import { Site } from './site';
import { P, airCon, parapet, sash } from './parts';
import type { SignPen } from './pen';
import { type Drawing, drawing } from './sheet';

/** The house that a shop is in, and what the fronts of most shops have. */

/** Where the fronts stand: behind this line the building, and before it seven millimetres of pavement. */
export const FRONT = -16;
export const DEPTH = 37;
/** Middle of the building, from front to back. */
export const MIDDLE = FRONT + DEPTH / 2;
/** Height of the ground floor, and of each floor above it. */
export const GROUND = 22;
export const STOREY = 17;

/** What signs are painted in. */
export const INKS = { red: '#c5372a', cream: '#f6ecd2', gold: '#e6b23f', navy: '#22406b', brown: '#4a3325', green: '#2c7440' } as const;

export interface Shell {
  width: number;
  /** Storeys, the ground floor included. */
  floors: number;
  /** Height of the walls, if they end lower or higher than the storeys do. */
  tall?: number;
  wall: Paint;
  /** The open front: how high it is, how far one can walk in, and how wide the walls beside it are. */
  open: number;
  deep: number;
  pier?: number;
  inside?: Paint;
  /** Frames of the windows. */
  frame?: Paint;
  /** A flat roof behind a low wall, unless the shop brings its own. */
  flat?: boolean;
}

export interface Shop {
  b: Site;
  /** To the top of the walls, and half the width. */
  height: number;
  half: number;
}

/** Go up on the flat roof of a shop, to stand there facing the back. */
export const onRoof = ({ b, height }: Pick<Shop, 'b' | 'height'>): Site => b.facing(0, 0, height + 0.4, MIDDLE);

/** Go to the front of a shop, which faces the street. */
export const front = (b: Site): Site => b.facing(Math.PI, 0, 0, FRONT);

/** The walls of a shop with its open front, its back where people live, and the pavement it stands on. Leaves off facing the front. */
export function shell({ width, floors, tall, wall, open, deep, pier = 1.6, inside = P.ivory, frame = P.alu, flat = true }: Shell): Shop {
  const b = new Site();
  const height = tall ?? GROUND + (floors - 1) * STOREY;
  const half = width / 2;
  b.facing(0).block(P.pavement, -29, 29, 0, 0.6, -23, 23, false);
  if (flat) parapet(b, wall, width, DEPTH, height, MIDDLE);

  // the back: windows, a kitchen door, a drainpipe
  b.facing(0, 0, 0, FRONT + DEPTH);
  for (let i = 0; i < floors; i++) {
    const v = i ? GROUND + (i - 1) * STOREY + 6 : 7.5;
    sash(b, -half * 0.45, v, 9, 6.6, { frame, inside: i % 2 ? 'both' : 'one' });
    sash(b, half * 0.42, v + 1.8, 5.4, 4.6, { frame, glass: P.curtain });
    if (i) airCon(b, half * 0.78, v - 4.6, 0.3, 5);
  }
  b.rect(P.bronze, -2.6, 3.6, 0.6, 13.6).rect(P.dim, -1.6, 2.6, 7.4, 12.6, 0.3);
  b.block(P.white, 1 - half, 1.6 - half, 0.6, height - 0.5, 0, 0.6);
  // the sides, which stand close to the neighbours'
  for (const s of [-1, 1]) {
    b.facing((s * Math.PI) / 2, s * half, 0, MIDDLE);
    for (let i = 1; i < floors; i++) {
      const v = GROUND + (i - 1) * STOREY + 6;
      sash(b, -8, v + 1, 5.4, 5.4, { frame });
      sash(b, 9, v + 2.4, 3.6, 3.6, { frame, glass: P.curtain, leaves: 1 });
    }
    b.block(P.white, 14, 14.6, 0.6, height - 0.5, 0, 0.6).block(P.steel, 1.6, 4, 7, 10.4, 0, 1.2).block(P.steel, 2.6, 3, 0.6, 7, 0, 0.4);
    if (s < 0) airCon(b, -9, 2.4, 0.4, 8);
  }

  front(b);
  b.block(wall, -half, half, 0, height, -DEPTH, -deep);
  b.block(wall, -half, half, open, height, -deep, 0);
  b.block(wall, -half, pier - half, 0, open, -deep, 0).block(wall, half - pier, half, 0, open, -deep, 0);
  b.rect(inside, pier - half, half - pier, 0.6, open, 0.1 - deep);
  return { b, height, half };
}

/** A board over the shop front. */
export const fascia = (name: string, width: number, height: number, draw: (pen: SignPen) => void): Drawing => drawing(`fascia:${name}`, width, height, draw, 15);

/** A sign that stands out from the wall and reads downwards. */
export const flagSign = (name: string, width: number, height: number, draw: (pen: SignPen) => void): Drawing => drawing(`flag:${name}`, width, height, draw, 14);

/** Shelves of small packets, every one of another colour. */
export const packets = (name: string, width: number, height: number, rows: number, colours: string[]): Drawing =>
  drawing(`packets:${name}`, width, height, (pen) => {
    pen.ground('#efe9d8');
    const high = height / rows;
    for (let r = 0; r < rows; r++) {
      for (let x = 0.2, i = r * 3; x < width - 0.7; i++) {
        const w = 0.8 + ((i * 7) % 4) * 0.22;
        const h = high * (0.62 + ((i * 5) % 3) * 0.1);
        pen.fill(x, Math.min(x + w, width - 0.1), r * high + 0.25, r * high + 0.25 + h, colours[(i * 3 + r) % colours.length]);
        pen.fill(x + 0.1, Math.min(x + w - 0.1, width - 0.2), r * high + 0.25 + h * 0.45, r * high + 0.25 + h * 0.68, i % 2 ? INKS.cream : '#f0c23c');
        x += w + 0.1;
      }
      pen.fill(0, width, r * high, r * high + 0.22, '#a9a08c');
    }
  }, 15);

/** Glass doors that slide, two or more of them, in the middle at u. */
export function slidingDoors(b: Site, u: number, width: number, height: number, w: number, frame: Paint, leaves = 2, glass = P.glass): void {
  b.rect(frame, u - width / 2, u + width / 2, 0.6, height, w);
  const each = width / leaves;
  // all the leaves are in front of the same hall
  const lit = atWindow(glass, u, 3.2);
  for (let i = 0; i < leaves; i++) {
    const x = u - width / 2 + i * each;
    b.rect(lit, x + 0.45, x + each - 0.45, 3.2, height - 0.7, w + 0.15).rect(P.steel, x + (i % 2 ? 0.6 : each - 1), x + (i % 2 ? 1 : each - 0.6), 5.6, 8, w + 0.3);
  }
}

/** Waves, as on whatever has to do with the sea: rows of arcs that cover each other. */
export function waves(pen: SignPen, x0: number, x1: number, y0: number, rows: number, r: number, dark: string, light: string): void {
  for (let row = rows - 1; row >= 0; row--) {
    for (let x = x0 + (row % 2) * r; x <= x1 + r; x += 2 * r) {
      if (x < x0 - 0.01 || x > x1 + 0.01) continue;
      for (const [k, colour] of [[1, light], [0.8, dark], [0.6, light], [0.4, dark]] as const) pen.disc(x, y0 + row * r * 0.5, r * k, colour);
    }
  }
}

/** The square spiral that runs round everything Chinese. */
export function meander(pen: SignPen, x0: number, x1: number, y: number, size: number, colour: string): void {
  const count = Math.floor((x1 - x0) / (size * 1.25));
  const step = (x1 - x0) / count;
  for (let i = 0; i < count; i++) {
    const x = x0 + i * step + step * 0.08;
    const at = (a: number, c: number): [number, number] => [x + a * size, y + c * size];
    pen.line([at(0.34, 0.36), at(0.62, 0.36), at(0.62, 0.66), at(0.06, 0.66), at(0.06, 0.06), at(0.96, 0.06), at(0.96, 0.96), at(0, 0.96)], size * 0.13, colour);
  }
}
