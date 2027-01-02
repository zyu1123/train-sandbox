import * as THREE from 'three';
import { ROAD_BEND, ROAD_WIDTH } from '../../../core/scenery';
import { Assembly, box, sheet } from '../../drawing/build';
import { type Paint, lamplit, paint } from '../../drawing/ink';
import { cider, medicine, milk, spa } from '../kit/adverts';
import { here } from '../kit/country';
import { P, bars, bush, powerPole } from '../kit/parts';
import type { SignPen } from '../kit/pen';
import { drawing } from '../kit/sheet';
import { INKS } from '../kit/shell';
import { type Kinds, Site, type Spot, each } from '../kit/site';
import { NAME, busSign } from '../kit/station';
import { TOWN } from '../kit/town';
import { motorCar } from '../kit/vehicles';

/** Roads, and what stands beside them and over them. */

const { cream, navy } = INKS;
const ASPHALT = '#827b72';
const PAINT = '#eee7d6';
const GUTTER = '#aaa190';
const EDGE = paint('#8f877a');
const ON_TOP = paint('#ffffff', 'plain', 0.15);
/** How thick a road is. */
const TOP = 0.6;
const W = ROAD_WIDTH;

/** A canvas in millimetres, its own (0, 0) in the lower left corner, painted all over. */
function asphalt(width: number, depth: number, px = 8) {
  const { canvas, ctx } = sheet(width, depth, px);
  ctx.fillStyle = ASPHALT;
  ctx.fillRect(0, 0, width, depth);
  const patch = (x: number, y: number, w: number, d: number, colour = PAINT): void => {
    ctx.fillStyle = colour;
    ctx.fillRect(x, y, w, d);
  };
  return { canvas, ctx, patch };
}

/** The gutters and the lines beside them, along a road that lies across the canvas. */
function edges(patch: (x: number, y: number, w: number, d: number, colour?: string) => void, length: number): void {
  for (const y of [0, W - 2]) patch(0, y, length, 2, GUTTER);
  for (const y of [4.4, W - 5]) patch(0, y, length, 0.6);
}

/** Bars to walk over, across a road that runs along x: from x0 on, so many millimetres wide. */
function zebra(patch: (x: number, y: number, w: number, d: number) => void, x0: number, wide: number): void {
  for (let i = 0; i < 6; i++) patch(x0, 3.4 + i * 4.8, wide, 2.6);
}

/** A drawing lying on its back, its top edge towards the back of the model. */
const lying = (width: number, depth: number, y: number): THREE.BufferGeometry => new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2).translate(0, y, 0);

const slab = (width: number, depth: number, top: HTMLCanvasElement): Assembly =>
  new Assembly().add(EDGE, box(width, TOP - 0.02, depth, 0, (TOP - 0.02) / 2, 0)).paste(top, lying(width, depth, TOP), ON_TOP);

function road(length: number): Assembly {
  const { canvas, patch } = asphalt(length, W);
  edges(patch, length);
  return slab(length, W, canvas);
}

/** With a place to cross it on foot. */
function crossWalk(): Assembly {
  const { canvas, patch } = asphalt(70, W, 10);
  edges(patch, 70);
  patch(30, 0, 10, W, ASPHALT);
  patch(30, 0, 10, 2, GUTTER);
  patch(30, W - 2, 10, 2, GUTTER);
  zebra(patch, 31, 8);
  // where cars stop for whoever walks there, each on its own side
  patch(26, 5, 1.2, W / 2 - 5);
  patch(42.8, W / 2, 1.2, W / 2 - 5);
  return slab(70, W, canvas);
}

/** Zebra crossings on those sides of a junction from which a road leads away. */
function junction(sides: 'all' | 'three'): Assembly {
  const { canvas, patch } = asphalt(W, W, 12);
  for (let i = 0; i < 4; i++) {
    const at = 8.6 + i * 4.8;
    // on the canvas the front is at the lower edge
    for (const edge of [1.2, W - 7.2]) {
      patch(edge, at, 6, 2.4);
      if (sides === 'all' || edge < W / 2) patch(at, edge, 2.4, 6);
    }
  }
  if (sides === 'three') {
    patch(0, W - 2, W, 2, GUTTER);
    patch(0, W - 5, W, 0.6);
  }
  return slab(W, W, canvas);
}

/** A flat part of a ring round the lower left corner of a square, laid on its back. */
function sector(size: number, inner: number, outer: number, y: number): THREE.BufferGeometry {
  const g = new THREE.RingGeometry(inner, outer, 28, 1, 0, Math.PI / 2);
  const { position, uv } = g.attributes;
  // stretch the drawing over the square that it is a part of
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / size, position.getY(i) / size);
  return g.translate(-size / 2, -size / 2, 0).rotateX(-Math.PI / 2).translate(0, y, 0);
}

/** The upright face of something that runs round the corner of a square, seen from outside the bend or from inside it. */
function rim(size: number, radius: number, high: number, inside: boolean): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(radius, radius, high, 28, 1, true, Math.PI / 2, Math.PI / 2).toNonIndexed();
  if (inside) {
    const { position, normal } = g.attributes;
    for (let i = 0; i < position.count; i += 3) {
      for (const list of [position, normal]) {
        const keep = [list.getX(i + 1), list.getY(i + 1), list.getZ(i + 1)];
        list.setXYZ(i + 1, list.getX(i + 2), list.getY(i + 2), list.getZ(i + 2));
        list.setXYZ(i + 2, keep[0], keep[1], keep[2]);
      }
    }
    for (let i = 0; i < normal.count; i++) normal.setXYZ(i, -normal.getX(i), -normal.getY(i), -normal.getZ(i));
  }
  return g.translate(-size / 2, high / 2, size / 2);
}

/** A strip that turns a quarter round the lower left corner of a square: from its left side to its front. */
export function bend(size: number, middle: number, width: number, top: HTMLCanvasElement, high = TOP, side: Paint = EDGE, coat = ON_TOP): Assembly {
  const [inner, outer] = [middle - width / 2, middle + width / 2];
  return new Assembly().add(side, rim(size, outer, high - 0.02, false), rim(size, inner, high - 0.02, true)).paste(top, sector(size, inner, outer, high), coat);
}

function roadBend(): Assembly {
  const size = 50;
  const { canvas, ctx } = asphalt(size, size, 12);
  const arc = (r: number, width: number, colour: string): void => {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI / 2);
    ctx.stroke();
  };
  for (const s of [-1, 1]) {
    arc(ROAD_BEND + s * (W / 2 - 1), 2, GUTTER);
    arc(ROAD_BEND + s * (W / 2 - 4.7), 0.6, PAINT);
  }
  return bend(size, ROAD_BEND, W, canvas);
}

/** A bridge of stone over a stream, with a hump, a lamp at each end and a name. */
function roadBridge(): Site {
  const b = new Site();
  const [stone, dark, top] = [paint('#b9ae98', 'bricks'), paint('#9b907b'), paint(ASPHALT, 'plain', 0.4)];
  const [HALF, HUMP] = [W / 2, 11.4];
  const height = (x: number): number => TOP + HUMP * Math.cos((Math.min(Math.abs(x), 60) / 60) * (Math.PI / 2)) ** 2;
  const xs = [-70, -60, -48, -36, -24, -12, 0, 12, 24, 36, 48, 60, 70];
  b.facing(0);
  for (let i = 0; i + 1 < xs.length; i++) {
    const [x0, x1, h0, h1] = [xs[i], xs[i + 1], height(xs[i]), height(xs[i + 1])];
    b.facet(top, [[x0, h0, HALF], [x1, h1, HALF], [x1, h1, -HALF], [x0, h0, -HALF]]);
    for (const s of [-1, 1]) {
      const line = (z: number, half: number, coat: Paint, up: number): void => {
        b.facet(coat, [[x0, h0 + up, z + half], [x1, h1 + up, z + half], [x1, h1 + up, z - half], [x0, h0 + up, z - half]], false);
      };
      line(s * (HALF - 1), 1, paint(GUTTER, 'plain', 0.4), 0.05);
      line(s * (HALF - 4.7), 0.3, paint(PAINT, 'bare', 0.6), 0.06);
    }
  }
  // two arches over the water, and walls with a coping
  const span = 19;
  const arch = (x: number): number => Math.max(0, 8.4 * Math.sqrt(Math.max(0, 1 - ((Math.abs(x) - span) / (span - 1.4)) ** 2)));
  for (const s of [-1, 1]) {
    b.facing(s > 0 ? 0 : Math.PI, 0, 0, s * HALF);
    for (let x = -70; x < 70; x += 2) {
      const [a, c] = [arch(x), arch(x + 2)];
      const [h0, h1] = [height(x), height(x + 2)];
      if (Math.abs(x + 1) < 2 * span - 1.4) b.prism(stone, [[x, a], [x + 2, c], [x + 2, h1], [x, h0]], -1.6, 0, false);
      else b.prism(stone, [[x, 0], [x + 2, 0], [x + 2, h1], [x, h0]], -1.6, 0, false);
      if (Math.abs(x + 1) < 62) b.prism(stone, [[x, h0], [x + 2, h1], [x + 2, h1 + 4.4], [x, h0 + 4.4]], -1.6, 0).prism(dark, [[x, h0 + 4.4], [x + 2, h1 + 4.4], [x + 2, h1 + 5.3], [x, h0 + 5.3]], -1.9, 0.3, false);
    }
    for (const u of [-span, span]) {
      for (let i = 0; i < 12; i++) {
        const [p, q] = [(i * Math.PI) / 12, ((i + 1) * Math.PI) / 12];
        const at = (t: number, k: number): readonly [number, number] => [u + (17.6 + k) * Math.cos(t), (8.4 + k) * Math.sin(t)];
        b.shape(dark, [at(p, 0), at(p, 1.7), at(q, 1.7), at(q, 0)], 0.12);
      }
    }
    for (const u of [-62, 62]) b.block(dark, u - 1.8, u + 1.8, 0, 8.6, -3, 0.6).shine([u, 11.2, -1.2], 50).rod(paint('#f3e7b8', 'lamp'), [u, 9.8, -1.2], [u, 12.6, -1.2], 1.1, { sides: 8 }).rod(P.iron, [u, 8.6, -1.2], [u, 9.8, -1.2], 0.4, { sides: 6 }).rod(P.iron, [u, 12.6, -1.2], [u, 13.6, -1.2], 1.4, { to: 0.3, sides: 8 });
    b.at(-62, 1.4, 0.65, () => b.drawn(drawing('bridge:name', 2.6, 6, (pen) => pen.ground('#5b5348').down(here(`${TOWN}橋`, '平安桥', '1887'), 1.3, 5.6, 1.6, cream, { type: 'clerk', max: 5.2 })), 0, 0, 0));
  }
  // the pier between the arches, with a cutwater at either end
  b.facing(0).block(dark, -1.6, 1.6, 0, 6, -HALF - 1.4, HALF + 1.4, false);
  // under the arches it is dark
  for (const s of [-1, 1]) b.block(paint('#5c564d', 'bare'), s * span - 17, s * span + 17, 0.1, 0.3, 1.7 - HALF, HALF - 1.7, false);
  return b;
}

/** Rows of bays with a few cars in them, a machine for tickets and a sign that can be seen from afar. */
function carPark(): Site {
  const b = new Site();
  const [X, Z] = [55, 35];
  const line = paint(PAINT, 'bare', 0.6);
  b.facing(0).block(paint(ASPHALT, 'plain', 0.4), -X, X, 0, TOP, -Z, Z, false);
  const flat = (coat: Paint, x0: number, x1: number, z0: number, z1: number, y = TOP + 0.06): void => {
    b.facet(coat, [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], false);
  };
  // nine bays along the back, and four on either side of the way in
  const [wide, deep] = [11.6, 29];
  for (let i = 0; i <= 9; i++) flat(line, -52.2 + i * wide - 0.3, -52.2 + i * wide + 0.3, Z - deep, Z - 1.6);
  for (const s of [-1, 1]) for (let i = 0; i <= 2; i++) flat(line, s * (28.4 + i * wide) - 0.3, s * (28.4 + i * wide) + 0.3, -Z + 1.6, -Z + 26);
  for (let i = 0; i < 9; i++) b.block(P.concrete, -52.2 + i * wide + 2, -52.2 + (i + 1) * wide - 2, TOP, TOP + 1, Z - 3.8, Z - 2.6, false);
  const parked: [x: number, z: number, turn: number, colour: string, shape: 'kei' | 'hatch' | 'saloon'][] = [
    [-46.4, 18.6, Math.PI, '#a8402f', 'kei'], [-23.2, 18.4, Math.PI, '#e4dfd0', 'hatch'], [-11.6, 18.4, 0, '#56707f', 'saloon'], [23.2, 18.6, Math.PI, '#8c9a86', 'kei'], [34.8, 18.4, Math.PI, '#c9c3b2', 'hatch'],
    [34.2, -20, 0, '#d9b45f', 'kei'], [-45.8, -20, Math.PI, '#4d4a47', 'hatch'],
  ];
  for (const [x, z, turn, colour, shape] of parked) motorCar(b, colour, shape, { parked: true, u: x, v: TOP, w: z, turn });
  // an arrow on the ground for each way
  for (const [x, s] of [[-7, 1], [7, -1]]) {
    flat(line, x - 0.7, x + 0.7, -28, -20);
    const [tip, base] = [s > 0 ? -16.4 : -31.6, s > 0 ? -20 : -28];
    const head: Spot[] = [[x - 2.2, TOP + 0.06, base], [x + 2.2, TOP + 0.06, base], [x, TOP + 0.06, tip]];
    b.facet(line, s > 0 ? head.reverse() : head, false);
  }
  // hedges on three sides
  for (const s of [-1, 1]) b.block(P.hedge, s * (X - 1.4) - 1.2, s * (X - 1.4) + 1.2, 0.4, 5, -Z + 1, Z - 1);
  b.facing(Math.PI, 0, 0, -Z);
  for (const s of [-1, 1]) b.block(P.concrete, s * 36 - 17, s * 36 + 17, TOP, 1.6, -1.6, -0.2, false);
  b.rod(P.white, [21, 0, -3], [21, 26, -3], 0.7, { sides: 8 });
  const sign = drawing('sign:parking', 9, 13, (pen) => {
    pen.ground('#2f6496').frame(0.2, 8.8, 0.2, 12.8, 0.24, cream).text('P', 4.5, 8.6, 7.4, cream, { type: 'latin' });
    pen.fill(0.2, 8.8, 0.2, 4.2, '#f1ead6').text(here('空', '空', 'FREE'), 2.7, 2.2, 2.6, '#2c7440', { type: 'heavy' }).text(here('30分', '每小时', '1 hour'), 6.2, 3, 1.4, navy, { type: 'round', max: 4.6 }).text(here('100円', '5 元', '1.50'), 6.2, 1.4, 1.3, '#c5372a', { type: 'round' });
  });
  for (const turn of [0, Math.PI]) b.at(21, 13.6, -3, () => b.drawn(sign, 0, 0, 0.62), turn);
  b.block(P.white, 16.5, 25.5, 13.6, 26.6, -3.6, -2.4);
  b.block(paint('#d5d2c4'), 15.4, 18, TOP, 8.4, -4.4, -2, false).rect(paint('#2f6496'), 15.8, 17.6, 5, 7.6, -1.9).rect(P.dark, 16.1, 17.3, 3, 3.6, -1.9);
  return b;
}

/** Steps up from one spot to another along w, as seen from whoever stands beside them. */
function flight(b: Site, coat: Paint, u0: number, u1: number, from: readonly [w: number, v: number], to: readonly [w: number, v: number], count: number): void {
  const [dw, dv] = [(to[0] - from[0]) / count, (to[1] - from[1]) / count];
  for (let i = 0; i < count; i++) {
    const [w0, w1] = [from[0] + i * dw, from[0] + (i + 1) * dw];
    b.block(coat, u0, u1, from[1] + i * dv + dv - 1.4, from[1] + (i + 1) * dv, Math.min(w0, w1), Math.max(w0, w1), false);
  }
}

/** A way over the road for those on foot, with stairs at both ends. */
function overpass(): Site {
  const b = new Site();
  const [steel, step, rail] = [paint('#a9bdb0'), paint('#b9b3a4'), paint('#8ba395')];
  const [DECK, END, HALF, OUT] = [36, 54, 5, 31];
  b.facing(0).block(steel, -END, END, DECK - 2.6, DECK - 0.6, -HALF, HALF).block(step, -END, END, DECK - 0.6, DECK, -HALF, HALF, false);
  for (const z of [-HALF, HALF]) b.block(steel, -END, END, DECK - 3, DECK + 0.6, z - 0.5, z + 0.5);
  for (const s of [-1, 1]) {
    b.facing(0);
    const u = s * 47;
    b.rod(P.concrete, [u, 0, 0], [u, DECK - 2.6, 0], 2, { sides: 10, casts: true });
    for (const side of [-1, 1]) {
      // a landing half way up, and a post under it
      flight(b, step, u - 5, u + 5, [side * OUT, 0], [side * 19.4, 17], 9);
      b.block(step, u - 5, u + 5, 15.6, 17, Math.min(side * 19.4, side * 14.4), Math.max(side * 19.4, side * 14.4), false);
      flight(b, step, u - 5, u + 5, [side * 14.4, 17], [side * HALF, DECK], 9);
      b.rod(P.concrete, [u, 0, side * 17], [u, 15.8, side * 17], 1.3, { sides: 8 });
      for (const x of [u - 5.2, u + 5.2]) {
        const line = (up: number): void => {
          const spots: Spot[] = [[x, up, side * OUT], [x, 17 + up, side * 19.4], [x, 17 + up, side * 14.4], [x, DECK + up, side * HALF]];
          for (let i = 0; i < 3; i++) b.rod(up > 3 ? rail : steel, spots[i], spots[i + 1], up > 3 ? 0.35 : 0.8, { sides: 5, open: true });
        };
        line(-0.4);
        line(4.6);
        line(7.4);
        for (const [w, v] of [[OUT, 0], [25.2, 8.4], [19.4, 17], [14.4, 17], [9.8, 26.4]]) b.rod(rail, [x, v, side * w], [x, v + 7.4, side * w], 0.35, { sides: 5 });
      }
    }
    // the end of the deck is closed
    b.facing((s * Math.PI) / 2, s * END, DECK, 0);
    b.block(rail, -HALF, HALF, 6.9, 7.4, -0.5, 0, false);
    bars(b, rail, -HALF, HALF, 0, 7, -0.25, 7, 0.3);
  }
  for (const turn of [0, Math.PI]) {
    b.facing(turn, 0, DECK, HALF * (turn ? -1 : 1));
    b.block(rail, -41.6, 41.6, 6.9, 7.4, -0.3, 0.3, false).block(rail, -41.6, 41.6, 3.4, 3.7, -0.15, 0.15, false);
    bars(b, rail, -41.6, 41.6, 0, 7, 0.05, 44, 0.3);
    b.board(drawing('overpass:name', 30, 4.4, (pen) => pen.ground('#2f6496').frame(0.16, 29.84, 0.16, 4.24, 0.2, cream).text(here(`${NAME}駅前歩道橋`, '过街请走天桥', 'PLEASE CROSS HERE'), 15, 2.2, 2.6, cream, { type: 'round', max: 27.6 })), P.steel, 0, -2.6, 0.6, 0.5);
  }
  return b;
}

/** A bridge from platform to platform: boarded in, under a roof, with stairs down behind the platforms at either end. */
function footbridge(): Site {
  const b = new Site();
  const [boards, trim, roof, step] = [paint('#d9cdae', 'boards'), paint('#4f6f68'), paint('#6f7a7c', 'ribs'), paint('#b3aa98')];
  const [DECK, END, HALF, OUT, HIGH] = [48.4, 78, 7, 33, 17];
  /** What is drawn on both long sides of something that lies along u: its foot rises with it. */
  const cabin = (u0: number, u1: number, at: (u: number) => number, half: number, panes: number): void => {
    for (const turn of [0, Math.PI]) {
      b.at(0, 0, 0, () => {
        const f = turn ? -1 : 1;
        const quad = (coat: Paint, a: number, c: number, lo: number, hi: number, w: number, casts: boolean): void => {
          const spots: Spot[] = [[f * a, at(a) + lo, w], [f * c, at(c) + lo, w], [f * c, at(c) + hi, w], [f * a, at(a) + hi, w]];
          b.facet(coat, f > 0 ? spots : spots.reverse(), casts);
        };
        quad(boards, u0, u1, -2, HIGH - 1.4, half, true);
        quad(trim, u0, u1, -2.4, -0.6, half + 0.12, false);
        const each = (u1 - u0) / panes;
        for (let i = 0; i < panes; i++) {
          const [a, c] = [u0 + i * each + 0.7, u0 + (i + 1) * each - 0.7];
          quad(trim, a - 0.4, c + 0.4, 6.4, 13.6, half + 0.12, false);
          quad(P.glass, a, c, 6.9, 13.1, half + 0.24, false);
          quad(trim, (a + c) / 2 - 0.2, (a + c) / 2 + 0.2, 6.9, 13.1, half + 0.36, false);
        }
      }, turn);
    }
    // the floor and the roof over it
    const under: Spot[] = [[u1, at(u1) - 2, half], [u0, at(u0) - 2, half], [u0, at(u0) - 2, -half], [u1, at(u1) - 2, -half]];
    b.facet(trim, under);
    const rise = 3.4;
    for (const s of [-1, 1]) {
      const slope: Spot[] = [[u0, at(u0) + HIGH - 1.8, s * (half + 1.4)], [u1, at(u1) + HIGH - 1.8, s * (half + 1.4)], [u1, at(u1) + HIGH + rise, 0], [u0, at(u0) + HIGH + rise, 0]];
      b.facet(roof, s > 0 ? slope : slope.slice().reverse());
      const below = slope.map(([u, v, w]): Spot => [u, v - 0.6, w]);
      b.facet(trim, s > 0 ? below.reverse() : below);
    }
  };
  b.facing(0);
  cabin(-END, END, () => DECK, HALF, 20);
  for (const s of [-1, 1]) {
    b.facing((s * Math.PI) / 2, s * END, DECK, 0);
    b.shape(boards, [[-HALF, -2], [HALF, -2], [HALF, HIGH - 1.4], [0, HIGH + 2.4], [-HALF, HIGH - 1.4]], 0);
    b.rect(trim, -3.4, 3.4, 6.4, 13.6, 0.12).rect(P.glass, -2.9, 2.9, 6.9, 13.1, 0.24).rect(trim, -0.2, 0.2, 6.9, 13.1, 0.36);
    // the stairs go down on both sides, the way the track runs
    for (const side of [-1, 1]) {
      b.facing((side * -Math.PI) / 2, s * 69, 0, 0);
      const at = (u: number): number => DECK - ((u - HALF) / (OUT - HALF)) * DECK;
      cabin(HALF, OUT - 3, (u) => Math.max(at(u), 3), 8, 3);
      b.block(step, OUT - 6, OUT, 0, 1.4, -7, 7, false);
      b.at(OUT - 3, 0, 0, () => b.rect(P.dim, -7, 7, 1, 16, 0.1).rect(trim, -8, -7, 1, 18, 0.2).rect(trim, 7, 8, 1, 18, 0.2), Math.PI / 2);
      for (const w of [-6.6, 6.6]) b.block(trim, 14, 15.4, 0, at(15) - 1, w - 0.6, w + 0.6);
    }
    b.facing(0);
    for (const z of [-5.4, 5.4]) b.block(trim, s * 60.4 - 0.9, s * 60.4 + 0.9, 0, DECK - 2, z - 0.9, z + 0.9);
  }
  b.facing(Math.PI, 0, DECK, -HALF);
  b.board(drawing('footbridge:name', 25, 3.4, (pen) => pen.ground('#f1ead6').frame(0.12, 24.88, 0.12, 3.28, 0.16, '#24696b').text(here(`${NAME}駅 のりかえ口`, '天桥 往各站台', 'TO ALL PLATFORMS'), 12.5, 1.7, 2, '#24696b', { type: 'round', max: 23 })), P.steel, 0, 0.8, 0, 0.7);
  return b;
}

// ---------------------------------------------------------------------------
// Posts

function streetLamp(): Site {
  const b = new Site();
  const steel = paint('#8a948e');
  const curve: Spot[] = [[0, 41, 0], [0, 43.4, 1.2], [0, 44.6, 3.6], [0, 44.8, 7]];
  b.facing(Math.PI).afar(2, () => {
    b.rod(P.concrete, [0, 0, 0], [0, 1.2, 0], 1, { sides: 8 }).rod(steel, [0, 1.2, 0], [0, 41, 0], 0.55, { to: 0.4, sides: 7 });
    for (let i = 0; i < 3; i++) b.rod(steel, curve[i], curve[i + 1], 0.38, { sides: 6, open: true });
  }, () => b.block(steel, -0.9, 0.9, 0, 43, -0.9, 0.9, false).dear(2, () => b.rod(steel, [0, 42.6, 0], [0, 44.8, 7], 0.8, { sides: 4, open: true })));
  b.block(steel, -1.1, 1.1, 44.4, 45.6, 6.6, 11.4, false).block(paint('#f4e6b0', 'lamp'), -0.8, 0.8, 43.9, 44.4, 7.2, 11, false);
  b.shine([0, 43, 9.1], 92);
  return b;
}

/** Of the lamps of a traffic light one is lit. */
const lens = (colour: string): Paint => (colour === '#3f8f74' ? lamplit(colour) : paint(colour, 'bare'));

/** Lights for the cars on an arm over the road, and beside the post those for whoever is on foot. */
function trafficLight(): Site {
  const b = new Site();
  const [steel, box] = [paint('#8a948e'), paint('#6f7a72')];
  b.facing(Math.PI).afar(2, () => {
    b.rod(P.concrete, [0, 0, 0], [0, 1, 0], 1, { sides: 8 }).rod(steel, [0, 1, 0], [0, 38, 0], 0.65, { sides: 7 }).rod(steel, [0, 36, 0], [0, 38.4, 13.6], 0.4, { sides: 6 });
  }, () => b.block(steel, -0.9, 0.9, 0, 38, -0.9, 0.9, false).dear(2, () => b.rod(steel, [0, 36, 0], [0, 38.4, 13.6], 0.8, { sides: 4, open: true })));
  // it hangs across the road, and looks at those who come along it from the right
  for (const turn of [Math.PI / 2, -Math.PI / 2]) {
    b.at(0, 34.4, 9.6, () => {
      b.block(box, -4.2, 4.2, 0, 2.9, 0, 0.8, false);
      const face = 0.95;
      ([['#3f8f74', -2.6], ['#6f6038', 0], ['#6f3a30', 2.6]] as const).forEach(([colour, u]) => b.disc(lens(colour), u, 1.45, 1.05, face, 12));
      b.block(box, -4, 4, 2.6, 2.9, 0.8, 1.9, false);
    }, turn);
    b.at(0, 16, 0, () => {
      b.block(box, -1.2, 1.2, 0, 4.4, 0.7, 1.8, false).rect(lens('#6f3a30'), -0.85, 0.85, 2.4, 4, 1.9).rect(lens('#3f8f74'), -0.85, 0.85, 0.4, 2, 1.9);
    }, turn);
  }
  b.at(0, 7, 0, () => b.block(paint('#e2b238'), -0.8, 0.8, 0, 2.6, 0.6, 1.3, false).disc(lens('#b0382a'), 0, 1.6, 0.4, 1.35, 8));
  b.drawn(drawing('sign:corner', 8, 2, (pen) => pen.ground('#2f6496').text(here(`${TOWN}一丁目`, '前进路口', 'MILL LANE'), 4, 1, 1.25, cream, { type: 'plain', max: 7.4 })), 0, 27, 0.8);
  return b;
}

function lonePole(transformer: boolean): Site {
  const b = new Site();
  b.facing(Math.PI);
  powerPole(b, 0, 0, { high: 70, transformer });
  return b;
}

/** A hoarding on a frame of steel, lit from above. */
const HOARDINGS = { cider, spa, milk, medicine };
type Hoarding = keyof typeof HOARDINGS;
const HOARDING_NAMES = Object.keys(HOARDINGS) as Hoarding[];

function billboard(which: Hoarding): Site {
  const b = new Site();
  const picture = HOARDINGS[which]();
  const [half, high] = [22, (44 * picture.height) / picture.width];
  const foot = 41 - high;
  b.facing(Math.PI);
  for (const u of [-16, 0, 16]) {
    b.block(P.concrete, u - 1.4, u + 1.4, 0, 1, -3.8, 2, false).block(P.steel, u - 0.7, u + 0.7, 1, foot + high, -1.4, -0.2).rod(P.steel, [u, 1, -3.4], [u, foot + high * 0.6, -0.8], 0.4, { sides: 5 });
  }
  b.block(paint('#cfc6b0', 'ribs'), -half - 0.8, half + 0.8, foot - 0.8, foot + high + 0.8, -0.2, 0.9).drawn(picture, 0, foot, 1, 2 * half, high, true);
  b.shine([-13, foot + high + 1.4, 5], 34, { to: [13, foot + high + 1.4, 5], strong: 0.9, air: 0.12 });
  for (const u of [-14, 0, 14]) b.rod(P.iron, [u, foot + high + 0.8, 0.4], [u, foot + high + 2, 2.8], 0.22, { sides: 4 }).block(P.iron, u - 1.6, u + 1.6, foot + high + 1.4, foot + high + 2.2, 2.4, 3.5, false).block(paint('#f4e6b0', 'lamp'), u - 1.3, u + 1.3, foot + high + 1.25, foot + high + 1.4, 2.6, 3.3, false);
  bush(b, -19, 0, 1.4, 2);
  bush(b, 9, 0, 1.6, 1.6);
  return b;
}

/** Somewhere to wait for a bus that is late. */
function busStop(): Site {
  const b = new Site();
  const [steel, roof] = [paint('#7d8f88'), paint('#5f8f86', 'ribs')];
  const [X, Z] = [20, 6.4];
  b.facing(0).block(P.pavement, -X, X, 0, 1, -Z, Z, false);
  b.facing(Math.PI, 0, 1, 0);
  for (const u of [-13, 9]) for (const w of [-5, 2.6]) b.block(steel, u - 0.4, u + 0.4, 0, 16.4, w - 0.4, w + 0.4, false);
  b.shine([-9, 15.4, -1], 32, { to: [5, 15.4, -1], strong: 0.8, air: 0.1 });
  b.block(steel, -14.4, 10.4, 16.4, 17, -5.8, 4.8, false).block(roof, -14.8, 10.8, 17, 18, -6.2, 5.2);
  b.rect(paint('#b9c9c4', 'window'), -12.6, 8.6, 3.4, 15.4, -4.9).rect(steel, -12.6, 8.6, 9.2, 9.5, -4.8);
  b.at(0, 0, 0, () => b.rect(paint('#b9c9c4', 'window'), -8.6, 12.6, 3.4, 15.4, 5.1), Math.PI);
  for (const s of [-13, 9]) b.block(paint('#b9c9c4', 'window'), s - 0.12, s + 0.12, 3.4, 15.4, -4.6, 0.8, false);
  // a bench, and what goes where
  b.block(P.timber, -11, 1, 2.8, 3.4, -3.8, -0.8, false).block(P.timber, -11, 1, 5, 7.2, -4.3, -3.9, false);
  for (const u of [-9.6, -0.4]) b.block(steel, u - 0.25, u + 0.25, 0, 2.8, -3.6, -1, false).block(steel, u - 0.25, u + 0.25, 2.8, 6.8, -4.6, -3.7, false);
  b.block(steel, 3, 7.6, 4, 12, -4.7, -4.3, false).drawn(timetable(), 5.3, 4.4, -4.2);
  b.rod(P.white, [15.4, 0, 2.4], [15.4, 14, 2.4], 0.35, { sides: 6 }).at(15.4, 15.6, 2.4, () => {
    b.rod(P.white, [0, 0, -0.2], [0, 0, 0.2], 2.3, { sides: 18, open: true });
    for (const turn of [0, Math.PI]) b.at(0, 0, 0, () => b.roundel(busSign(), 0, 0, 2.3, 0.25), turn);
  });
  b.block(P.white, 13.8, 17, 6, 11.6, 2.2, 2.6, false).drawn(timetable(), 15.4, 6.2, 2.65, 2.9, 5.2).block(P.concrete, 14.2, 16.6, 0, 0.9, 1.2, 3.6, false);
  return b;
}

const timetable = () =>
  drawing('bus:timetable', 3.8, 7.2, (pen: SignPen) => {
    pen.ground('#f1ead6').fill(0, 3.8, 6.3, 7.2, '#e29a3a').text(here('時刻表', '时刻表', 'TIMES'), 1.9, 6.75, 0.62, cream, { type: 'round' });
    for (let r = 0; r < 10; r++) for (let i = 0; i < 2 + ((r * 3) % 3); i++) pen.fill(0.4 + i * 0.8, 0.9 + i * 0.8, 0.4 + r * 0.56, 0.62 + r * 0.56, '#4a4641');
  });

export const ROADS: Kinds = {
  road: { '': () => road(140) },
  'road-short': { '': () => road(70) },
  'road-walk': { '': crossWalk },
  'road-bend': { '': roadBend },
  'road-tee': { '': () => junction('three') },
  'road-cross': { '': () => junction('all') },
  'road-bridge': { '': roadBridge },
  'car-park': { '': carPark },
  overpass: { '': overpass },
  footbridge: { '': footbridge },
  'street-lamp': { '': streetLamp },
  'traffic-light': { '': trafficLight },
  'power-pole': { plain: () => lonePole(false), transformer: () => lonePole(true) },
  billboard: each(HOARDING_NAMES, billboard),
  'bus-stop': { '': busStop },
};
