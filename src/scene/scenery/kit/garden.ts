import { type Paint, paint } from '../../drawing/ink';
import type { Site } from './site';
import { P, bars, sapling } from './parts';
import { type Drawing, drawing } from './sheet';

/** What is round a house: walls and hedges, a gate, a car, bottles of gas. */

/** Half the width and depth of the plots that houses stand on. */
export const PLOT: readonly [x: number, z: number] = [26, 21];

const stones = (): Drawing =>
  drawing('wall:stones', 24, 4.6, (pen) => {
    pen.ground('#a89c84');
    for (let row = 0; row < 3; row++) {
      for (let x = -((row * 7) % 5) * 0.4, i = row * 4; x < 24; i++) {
        const w = 1.5 + ((i * 7) % 5) * 0.28;
        pen.round(x + 0.1, x + w - 0.08, row * 1.5 + 0.14, row * 1.5 + 1.48, 0.5, ['#c4b89d', '#b5a88c', '#cfc3a8', '#ab9f86'][(i * 5 + row) % 4]);
        x += w;
      }
    }
  }, 11);

/** Concrete blocks, with an openwork one here and there. */
const blocks = (): Drawing =>
  drawing('wall:blocks', 24, 5.2, (pen) => {
    pen.ground('#c9c0aa');
    for (const y of [1.3, 2.6, 3.9]) pen.fill(0, 24, y - 0.05, y + 0.05, '#a39a84');
    for (let row = 0; row < 4; row++) for (let x = row % 2 ? 1.33 : 0; x < 24; x += 2.67) pen.fill(x - 0.05, x + 0.05, row * 1.3, row * 1.3 + 1.3, '#a39a84');
    for (const x of [2.67, 10.67, 18.67]) {
      pen.fill(x + 0.05, x + 2.6, 2.65, 3.85, '#8d846f');
      for (let k = 0; k < 3; k++) pen.disc(x + 0.5 + k * 0.85, 2.65, 0.42, '#c9c0aa', 0.6).disc(x + 0.5 + k * 0.85, 3.85, 0.42, '#c9c0aa', 0.6);
      pen.line([[x + 0.05, 3.25], [x + 2.6, 3.25]], 0.14, '#c9c0aa');
    }
  }, 11);

const nameplate = (name: string): Drawing => drawing(`plate:${name}`, 1.5, 3.2, (pen) => pen.ground('#5b4331').down(name, 0.75, 2.75, 1.02, '#f0e3c4', { type: 'clerk', max: 2.4, apart: 0.12 }), 20);

type Fence = 'blocks' | 'stones' | 'kerb' | 'hedge' | 'mesh' | 'bamboo' | 'pickets';

const wire = paint('#a4aa9f', 'bare', 0.7);

/** One length of it, standing on the ground from u0 to u1 as seen from outside, its face at w = 0. */
function length(b: Site, kind: Fence, u0: number, u1: number): void {
  const on = (what: Drawing, coat: Paint, high: number): void => {
    b.block(coat, u0, u1, 0.4, 0.4 + high, -1, 0);
    // the drawing is as long as half a plot: what is not needed is left off
    const [s, t, ds, dt] = what.at;
    for (let x = u0; x < u1 - 0.01; x += what.width) {
      const wide = Math.min(what.width, u1 - x);
      b.drawn({ at: [s, t, (ds * wide) / what.width, dt], width: wide, height: what.height }, x + wide / 2, 0.4, 0.05, wide, high);
    }
  };
  switch (kind) {
    case 'blocks':
      on(blocks(), P.concrete, 5.2);
      b.block(P.concrete, u0 - 0.1, u1 + 0.1, 5.6, 6, -1.2, 0.2, false);
      break;
    case 'kerb':
      on(stones(), P.concrete, 3.4);
      break;
    case 'stones':
      on(stones(), P.concrete, 3.4);
      b.block(P.hedge, u0, u1, 3.8, 7.4, -2.4, -0.3);
      break;
    case 'hedge':
      b.block(P.hedge, u0, u1, 0.4, 6.4, -2.6, -0.2);
      break;
    case 'mesh':
      b.block(P.concrete, u0, u1, 0.4, 1.8, -0.8, 0, false).rect(wire, u0, u1, 5.8, 6.1, -0.4).rect(wire, u0, u1, 3.7, 3.85, -0.4);
      bars(b, wire, u0 + 0.2, u1 - 0.2, 1.8, 6, -0.4, Math.max(2, Math.round((u1 - u0) / 2.6)), 0.22);
      break;
    case 'bamboo':
      b.block(paint('#bfa869', 'ribs'), u0, u1, 0.4, 6.6, -0.7, 0);
      for (const v of [2, 5.2]) b.block(paint('#8f7a42'), u0, u1, v, v + 0.5, 0, 0.3, false);
      break;
    case 'pickets':
      b.afar(2, () => {
        for (const v of [2.2, 4.6]) b.block(P.white, u0, u1, v, v + 0.5, -0.6, -0.3, false);
        for (let x = u0 + 0.6, count = Math.round((u1 - u0) / 2), i = 0; i < count; i++, x += (u1 - u0 - 1.2) / (count - 1)) b.rect(P.white, x - 0.55, x + 0.55, 0.4, 6, 0);
      }, () => b.block(P.white, u0, u1, 0.4, 5.8, -0.6, 0, false));
      break;
  }
}

interface Yard {
  /** What stands along the street, and what along the neighbours, if that is something else. */
  street: Fence;
  sides?: Fence;
  /** The gap for the gate, as seen from the street. */
  gate: readonly [number, number];
  name: string;
  /** Another gap, wide enough for a car. */
  drive?: readonly [number, number];
  ground?: Paint;
}

/** The plot of a house, walled in. */
export function yard(b: Site, { street, sides = street, gate, name, drive, ground = paint('#c6b792') }: Yard): void {
  const [X, Z] = PLOT;
  b.facing(0).block(ground, -X, X, 0, 0.4, -Z, Z, false);
  b.facing(Math.PI, 0, 0, -Z + 0.3);
  const gaps = [gate, ...(drive ? [drive] : [])].sort((a, c) => a[0] - c[0]);
  let from = -X + 0.3;
  for (const gap of [...gaps, [X - 0.3, X] as const]) {
    // beside the gate the fence ends inside the post, and a stump that hardly looks out of it is left away
    const into = gap === gate ? 0.2 : 0;
    if (gap[0] - from > 3.4) length(b, street, from, gap[0] - into);
    from = gap[1] + into;
  }
  // posts with the name of the family, a letter box and a bell
  const [a, c] = gate;
  const pillar = street === 'hedge' || street === 'stones' || street === 'kerb' ? paint('#b9ad95') : P.concrete;
  for (const u of [a - 0.9, c + 0.9]) b.block(pillar, u - 0.9, u + 0.9, 0.4, 7.6, -1.7, 0.15);
  b.drawn(nameplate(name), a - 0.9, 3.7, 0.26).block(paint('#b7402f'), c + 0.3, c + 1.5, 3.6, 5.8, 0.15, 0.9, false);
  b.rect(P.dark, c + 0.45, c + 1.35, 5, 5.25, 0.95);
  if (sides === 'pickets') return;
  b.facing(0, 0, 0, Z - 0.3);
  length(b, sides, -X + 0.3, X - 0.3);
  for (const s of [-1, 1]) {
    b.facing((s * Math.PI) / 2, s * (X - 0.3), 0, 0);
    length(b, sides, -Z + 1.4, Z - 1.4);
  }
}

/** A path from the gate to the door, given as seen from the front with w from the house. */
export function path(b: Site, u: number, w0: number, w1: number, coat: Paint = paint('#a89f8b'), wide = 5.4): void {
  b.block(coat, u - wide / 2, u + wide / 2, 0.4, 0.75, w0, w1, false);
}

export function steps(b: Site, spots: readonly (readonly [u: number, w: number])[]): void {
  for (const [u, w] of spots) b.at(u, 0.45, w, () => b.disc(P.concrete, 0, 0, 1.7, 0.1, 8), 0, Math.PI / 2);
}

/** A car no longer than the law allows for a small one, its nose towards the viewer at turn 0. */
export function car(b: Site, u: number, w: number, colour: string, turn = 0): void {
  const [body, glass] = [paint(colour), paint('#70858a', 'bare')];
  b.at(u, 0.4, w, () => {
    // seen from its right-hand side: a box on wheels with a cabin that leans back
    b.at(0, 0, 0, () => {
      b.prism(body, [[-11, 1.6], [11, 1.6], [11, 5.4], [7.6, 6.6], [-11, 6.6]], -4.8, 4.8);
      b.prism(body, [[-10.6, 6.5], [7.4, 6.5], [4, 11], [-9.6, 11]], -4.4, 4.4);
      for (const s of [1, -1]) {
        b.at(0, 0, 0, () => {
          b.shape(glass, s > 0 ? [[-9.4, 7], [-2.8, 7], [-2.8, 10.4], [-9, 10.4]] : [[2.8, 7], [9.4, 7], [9, 10.4], [2.8, 10.4]], 4.5);
          b.shape(glass, s > 0 ? [[-2, 7], [6, 7], [3.6, 10.4], [-2, 10.4]] : [[-6, 7], [2, 7], [2, 10.4], [-3.6, 10.4]], 4.5);
          for (const x of [-7, 7]) b.disc(P.dark, x, 2.1, 2.1, 4.9, 12).disc(P.steel, x, 2.1, 1.1, 5, 8);
        }, s > 0 ? 0 : Math.PI);
      }
    }, -Math.PI / 2);
    b.facet(glass, [[-4, 7, 7.2], [4, 7, 7.2], [3.8, 10.5, 4.6], [-3.8, 10.5, 4.6]], false);
    b.rect(P.white, -4.2, -2.4, 3.6, 4.9, 11.1).rect(P.white, 2.4, 4.2, 3.6, 4.9, 11.1).rect(paint('#f0d35a', 'bare'), -1.5, 1.5, 2, 3.2, 11.1);
    b.at(0, 0, 0, () => b.rect(glass, -3.8, 3.8, 7.2, 10.4, 10.2).rect(paint('#b7402f'), -4.4, -3.2, 3.8, 5.6, 11.1).rect(paint('#b7402f'), 3.2, 4.4, 3.8, 5.6, 11.1), Math.PI);
  }, turn);
}

/** Two bottles of gas on the wall by the kitchen. */
export function gas(b: Site, u: number, w = 1.6): void {
  for (const x of [-1.7, 1.7]) b.rod(P.steel, [u + x, 0.5, w], [u + x, 7.2, w], 1.4, { sides: 9 }).rod(P.steel, [u + x, 7.2, w], [u + x, 8.4, w], 1.4, { to: 0.5, sides: 9 });
}

/** A small tree full of ripe fruit: so many on the side that is seen, and so many behind. */
export function fruitTree(b: Site, u: number, v: number, w: number, high: number, r: number, leaves: Paint, colour: string, count: number, size = 0.55, behind = 0): void {
  const before = b.built;
  sapling(b, u, v, w, high, r, leaves);
  for (const [side, many] of [[0, count], [Math.PI, behind]]) {
    for (let i = 0; i < many; i++) {
      const [turn, up] = [side - 1.5 + ((i * 0.7549) % 1) * 3, -0.35 + ((i * 0.5698) % 1) * 1.25];
      b.onto(before, u, v + high, w, turn, up, () => b.disc(paint(colour, 'bare'), 0, 0, size, 0.1, size > 0.8 ? 8 : 6));
    }
  }
}

/** A lantern of stone. */
export function stoneLantern(b: Site, u: number, w: number): void {
  const stone = paint('#a9a08d');
  b.rod(stone, [u, 0.4, w], [u, 1.4, w], 1.5, { to: 1.1, sides: 6 }).rod(stone, [u, 1.4, w], [u, 5, w], 0.55, { sides: 6 }).rod(stone, [u, 5, w], [u, 5.8, w], 0.7, { to: 1.5, sides: 6 });
  b.rod(paint('#d9bd84', 'lamp'), [u, 5.8, w], [u, 7.5, w], 0.95, { sides: 6 }).rod(stone, [u, 7.4, w], [u, 9, w], 2.1, { to: 0.3, sides: 6 });
}

/** Rows of vegetables. */
export function kitchenGarden(b: Site, u0: number, u1: number, w0: number, w1: number): void {
  b.block(paint('#9a7a55'), u0, u1, 0.4, 0.8, w0, w1, false);
  const rows = Math.round((w1 - w0) / 2.6);
  for (let i = 0; i < rows; i++) {
    const w = w0 + ((i + 0.5) * (w1 - w0)) / rows;
    b.block(P.leaves, u0 + 0.6, u1 - 0.6, 0.8, 1.9 + (i % 2) * 0.8, w - 0.6, w + 0.6, false);
  }
}

const [COMB, BEAK] = [paint('#c2392b'), paint('#d9b04a')];

export function hen(b: Site, u: number, w: number, turn: number, coat = paint('#a8683f')): void {
  b.at(u, 0.5, w, () => {
    b.ball(coat, 0, 1.25, 0, 0.7, 0.75, 1.05, { round: 7, rows: 4 }).ball(coat, 0, 2.2, 0.9, 0.38, 0.5, 0.42, { round: 6, rows: 4 }).block(COMB, -0.1, 0.1, 2.5, 3, 0.7, 1.2, false);
    b.block(coat, -0.15, 0.15, 1.4, 2.5, -1.5, -0.8, false).rod(BEAK, [0, 0, 0], [0, 0.7, 0], 0.18, { sides: 4 });
  }, turn);
}

/** The corner of a roof held up over a parked car. */
export function carport(b: Site, u0: number, u1: number, w0: number, w1: number, high = 14.4): void {
  const sheet = paint('#b9c0b0', 'ribs');
  b.facet(sheet, [[u0, high, w1], [u1, high + 1, w1], [u1, high + 1, w0], [u0, high, w0]]).facet(sheet, [[u0, high - 0.4, w0], [u1, high + 0.6, w0], [u1, high + 0.6, w1], [u0, high - 0.4, w1]]);
  b.rect(P.steel, u0, u1, high + 0.1, high + 0.9, w1);
  for (const w of [w0 + 1.5, w1 - 1.5]) b.block(P.steel, u0 + 0.4, u0 + 1.2, 0.4, high, w - 0.4, w + 0.4, false).block(P.steel, u1 - 1.2, u1 - 0.4, 0.4, high + 0.8, w - 0.4, w + 0.4, false);
}
