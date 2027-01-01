import * as THREE from 'three';
import { type Gate, INSIDE as EDGE_ROOM, MAST, STOP } from '../../../core/roads/over';
import { ROAD_WIDTH } from '../../../core/scenery';
import { type Model, once } from '../../drawing/build';
import { type Paint, paint, wash } from '../../drawing/ink';
import { here } from '../kit/country';
import { P } from '../kit/parts';
import { type Drawing, drawing } from '../kit/sheet';
import { Site, type Spot } from '../kit/site';

/**
 * A road over the track: it climbs to the rails, runs over them on boards, and
 * has a barrier, lamps and a bell on either side. In Japan it is painted in
 * yellow and black and everybody drives on the left, in China in red and white
 * and on the right.
 */

/** Half its length, and half the width of the road. */
const [LONG, WIDE] = [70, ROAD_WIDTH / 2];
/** Where the road begins to climb, how high it is by the rails, and how high it lies elsewhere. */
const [CLIMB, HIGH, LOW] = [58, 5, 0.6];
/** From the middle of a track: the inner edge of the boards beside the rails, and their outer edge; and the edge of those between the rails. */
const [RAIL, BOARDS, INSIDE] = [5.5, 10.4, 3.5];

const ASPHALT = paint('#827b72', 'plain', 0.4);
const EDGE = paint('#8f877a');
const GUTTER = paint('#aaa190', 'plain', 0.4);
const WHITE = paint('#eee7d6', 'bare', 0.6);
const PLANKS = paint('#8c7355', 'ribs');
const RUBBER = paint('#6d675f');
const BLACK = paint('#38332e', 'bare');
/** The two colours that warn of a train: they take turns along the arms and up the masts. */
const bright = (): Paint => here(paint('#e2b238', 'bare'), paint('#efe8d8', 'bare'), paint('#efe8d8', 'bare'));
const dark = (): Paint => here(BLACK, paint('#b8392b', 'bare'), paint('#b8392b', 'bare'));
const UNLIT = paint('#6f3a30', 'bare');
const LIT = '#ff2f12';

type Way = 1 | -1;
const BOTH: readonly Way[] = [1, -1];
/** The side of the road that people drive on, for whoever comes along it: 1 is the left, -1 the right. */
const keepTo = (): Way => here<Way>(1, -1, -1);

/** The height of the road at a place along it, if the boards end so far from its middle. */
const heightAt = (x: number, top: number): number => (Math.abs(x) >= CLIMB ? LOW : Math.abs(x) <= top ? HIGH : LOW + ((CLIMB - Math.abs(x)) / (CLIMB - top)) * (HIGH - LOW));

/** An arm is so long, and so thick. A road that is no wider than so much from its middle to its edge has only one on either side of the track. */
const [ARM, STOUT] = [14.6, 0.56];
const NARROW = 14;
/** It turns so high above the table, or above the road that it stands by, and stands so steep while the road is open. */
const [PIVOT, TURNS] = [7.4, 3.25];
const UPRIGHT = 1.48;

/** Where an arm turns, in the frame of the crossing, and which way it lies across the road. */
interface Arm {
  x: number;
  y: number;
  z: number;
  /** Along +z or along -z. */
  to: Way;
  /** It bars the way on to the track, and not the way off it. */
  entry: boolean;
}

/** One arm from either side of the road, before and behind the track. */
export const armsOf = (tracks: readonly number[]): Arm[] =>
  BOTH.flatMap((s) => BOTH.map((side): Arm => ({ x: s * (Math.max(...tracks) + STOP), y: PIVOT, z: side * (WIDE - EDGE_ROOM), to: side > 0 ? -1 : 1, entry: side === s * keepTo() })));

/** The arms on one side of a crossing that a drawn road leads over, in the frame of whoever stands there and looks away from the track. */
export const armsAt = ({ half, arms: { floors: [left, right] } }: Gate): Arm[] =>
  BOTH.filter((side) => half > NARROW || side === keepTo()).map((side) => ({ x: 0, y: (side > 0 ? right : left) + TURNS, z: side * (half - EDGE_ROOM), to: side > 0 ? -1 : 1, entry: side === keepTo() }));

/** How an arm lies in the frame of its crossing that is `down` so far: 0 while the road is open, 1 when it is closed. */
export const armAt = ({ x, y, z, to }: Arm, down: number): THREE.Matrix4 =>
  new THREE.Matrix4().makeRotationY((to * -Math.PI) / 2).multiply(new THREE.Matrix4().makeRotationZ(UPRIGHT * (1 - down))).setPosition(x, y, z);

/** An arm by itself, which turns about its origin and lies along +x. */
export const barrier = (): Model =>
  once(here('crossing:arm', 'crossing:arm in China', 'crossing:arm in China'), () => {
    const b = new Site().facing(0);
    const [from, stripe] = [1.1, (ARM - 1.1) / 7];
    for (let i = 0; i < 7; i++) b.block(i % 2 ? dark() : bright(), from + i * stripe, from + (i + 1) * stripe, -STOUT / 2, STOUT / 2, -STOUT / 2, STOUT / 2);
    // the weight that makes it easy to lift
    return b.block(BLACK, -3, -1.2, -0.7, 0.7, -0.5, 0.5).model();
  });

/** The red lamps of a mast: so high above the road, so far from the middle of it, and so large. */
const [LAMP_UP, LAMP_OFF, LAMP] = [12.6, 2.25, 1.15];
/** How far in front of the mast they are. */
const LAMP_OUT = 0.6;

/** Where a mast stands, or the works of a barrier. */
export interface Foot {
  x: number;
  z: number;
  floor: number;
}

/** The masts with the cross, the lamps and the bell, on that side of the road that whoever comes along keeps to. */
export const mastsOf = (tracks: readonly number[]): Foot[] => {
  const outer = Math.max(...tracks);
  return BOTH.map((s) => ({ x: s * (outer + MAST), z: s * keepTo() * (WIDE - EDGE_ROOM), floor: heightAt(outer + MAST, outer + BOARDS) }));
};

/** The one on one side of a crossing that a drawn road leads over. */
export const mastAt = ({ half, mast: { floors: [left, right] } }: Gate): Foot => ({ x: 0, z: keepTo() * (half - EDGE_ROOM), floor: keepTo() > 0 ? right : left });

/** Where those lamps are that are lit at the same time, the ones or the others: two on every mast, one for each way along the road. */
export const lampsOf = (masts: readonly Foot[], others: boolean): THREE.Matrix4[] =>
  masts.flatMap(({ x, z, floor }) =>
    BOTH.map((to) => new THREE.Matrix4().makeRotationY((to * Math.PI) / 2).setPosition(x + to * (LAMP_OUT + 0.06), floor + LAMP_UP, z + (others ? LAMP_OFF : -LAMP_OFF))),
  );

/** A lamp that is lit, and the shine of it round about. Both look along +z. */
export const lens = (): Model => once('crossing:lens', () => ({ geometry: new THREE.CircleGeometry(LAMP, 16), material: wash(LIT, 1, 1) }));
export const shine = (): Model => once('crossing:shine', () => ({ geometry: new THREE.CircleGeometry(LAMP + 1.2, 18).translate(0, 0, 0.7), material: wash(LIT, 0.42) }));

const cross = (): Drawing =>
  drawing('crossing:sign', 7, 3, (pen) => pen.ground(here('#e2b238', '#b8392b', '#efe8d8')).text(here('ふみきり', '小心火车', 'CROSSING'), 3.5, 1.5, 1.55, here('#38332e', '#f6efdf', '#38332e'), { type: 'heavy', max: 6.4 }));
const stop = (): Drawing =>
  drawing('crossing:stop', 7, 2.4, (pen) => pen.ground('#f1ead6').text(here('とまれみよ', '一停二看三通过', 'STOP LOOK LISTEN'), 3.5, 1.2, 1.2, '#b0382a', { type: 'round', max: 6.4 }));

/** A box with the works of a barrier in it. */
function works(b: Site, { x, z, floor }: Foot): void {
  b.block(P.concrete, x - 1.7, x + 1.7, floor - 0.8, floor + 0.5, z - 1.5, z + 1.5, false);
  b.block(paint('#d8d2c0'), x - 1.2, x + 1.2, floor + 0.5, floor + 6, z - 1.1, z + 1.1, false).block(bright(), x - 1.3, x + 1.3, floor + 6, floor + 8.6, z - 1.2, z + 1.2, false);
  b.block(dark(), x - 1.32, x + 1.32, floor + 6.9, floor + 7.6, z - 1.22, z + 1.22, false);
}

/** A mast, with the cross and the lamps on either side of it. */
function mast(b: Site, { x, z, floor }: Foot): void {
  b.block(P.concrete, x - 1.3, x + 1.3, floor - 1, floor + 0.4, z - 1.3, z + 1.3, false);
  for (let i = 0; i < 7; i++) b.rod(i % 2 ? dark() : bright(), [x, floor + i * 3.3, z], [x, floor + (i + 1) * 3.3, z], 0.42, { sides: 7, open: i < 6 });
  b.rod(P.steel, [x, floor + 23.1, z], [x, floor + 24, z], 0.95, { to: 0.4, sides: 9 });
  for (const to of BOTH) {
    b.at(x, floor, z, () => {
      for (const lean of [0.42, -0.42]) {
        const [c, d] = [Math.cos(lean) * 3.7, Math.sin(lean) * 3.7];
        for (const [k, coat] of [[-1, bright()], [-0.5, dark()], [0, bright()], [0.5, dark()]] as const) {
          const [px, py, qx, qy] = [c * k, d * k, c * (k + 0.5), d * (k + 0.5)];
          const [nx, ny] = [-Math.sin(lean) * 0.6, Math.cos(lean) * 0.6];
          b.shape(coat, [[px - nx, 21.2 + py - ny], [qx - nx, 21.2 + qy - ny], [qx + nx, 21.2 + qy + ny], [px + nx, 21.2 + py + ny]], lean > 0 ? 0.62 : 0.5);
        }
      }
      b.block(BLACK, -3.7, 3.7, LAMP_UP - 1.6, LAMP_UP + 1.6, 0.25, 0.5, false);
      for (const u of BOTH) b.disc(UNLIT, u * LAMP_OFF, LAMP_UP, LAMP, LAMP_OUT, 12);
      b.drawn(cross(), 0, 7.6, 0.55, 6.3, 2.7).drawn(stop(), 0, 5.4, 0.55, 6.3, 2.1);
    }, (to * Math.PI) / 2);
  }
}

/** Either of them by itself, for where a drawn road leads over a track. */
const alone = (name: string, make: (b: Site, foot: Foot) => void) => (): Model =>
  once(here(`crossing:${name}`, `crossing:${name} in China`, `crossing:${name} in the West`), () => {
    const b = new Site().facing(0);
    make(b, { x: 0, z: 0, floor: 0 });
    return b.model();
  });
export const worksAlone = alone('works', works);
export const mastAlone = alone('mast', mast);

/** A crossing over these tracks, with none of its lamps lit. It has arms that stand upright only if it is wanted `whole`: on the table they are apart from it, for they move. */
export function crossing(tracks: readonly number[], whole = false): Site {
  const b = new Site();
  const outer = Math.max(...tracks);
  const top = outer + BOARDS;
  b.facing(0);
  const height = (x: number): number => heightAt(x, top);
  for (const s of BOTH) {
    // the ramp, in two lengths, and its flanks
    for (const [x0, x1] of [[LONG, CLIMB], [CLIMB, top]]) {
      const at = (x: number, z: number, up = 0): Spot => [s * x, height(x) + up, s * z];
      const strip = (coat: Paint, z0: number, z1: number, up: number, casts: boolean): void => {
        b.facet(coat, [at(x1, z1, up), at(x0, z1, up), at(x0, z0, up), at(x1, z0, up)], casts);
      };
      strip(ASPHALT, -WIDE, WIDE, 0, true);
      for (const side of [-1, 1]) {
        strip(GUTTER, side > 0 ? WIDE - 2 : -WIDE, side > 0 ? WIDE : 2 - WIDE, 0.04, false);
        strip(WHITE, side * (WIDE - 4.7) - 0.3, side * (WIDE - 4.7) + 0.3, 0.05, false);
        const foot = (x: number): Spot => [s * x, 0, s * side * WIDE];
        const flank = [foot(x1), foot(x0), at(x0, side * WIDE), at(x1, side * WIDE)];
        b.facet(EDGE, side > 0 ? flank : flank.reverse());
      }
    }
    // where to stop
    const line = outer + STOP + 3.6;
    const [z0, z1] = keepTo() > 0 ? [0.6, WIDE - 5.4] : [5.4 - WIDE, -0.6];
    const y = height(line) + 0.09;
    b.facet(WHITE, [[s * (line - 1), y, s * z1], [s * (line + 1), y - 0.1, s * z1], [s * (line + 1), y - 0.1, s * z0], [s * (line - 1), y, s * z0]], false);
  }
  // the boards between the rails and beside them, and the road between two tracks
  const slab = (coat: Paint, x0: number, x1: number): void => {
    b.block(coat, x0, x1, 3, HIGH, -WIDE, WIDE);
  };
  for (const x of tracks) {
    slab(PLANKS, x - INSIDE, x + INSIDE);
    for (const s of [1, -1]) {
      slab(RUBBER, Math.min(x + s * RAIL, x + s * (RAIL + 1)), Math.max(x + s * RAIL, x + s * (RAIL + 1)));
      slab(PLANKS, Math.min(x + s * (RAIL + 1), x + s * BOARDS), Math.max(x + s * (RAIL + 1), x + s * BOARDS));
    }
  }
  if (tracks.length > 1) slab(ASPHALT, BOARDS - outer, outer - BOARDS);

  for (const { x, z, to } of armsOf(tracks)) {
    works(b, { x, z, floor: height(x) });
    if (whole) b.at(x, PIVOT, z, () => armUp(b), (to * -Math.PI) / 2);
  }
  for (const foot of mastsOf(tracks)) mast(b, foot);
  return b;
}

/** An arm that is up, for a crossing that nothing happens on: it leans a little to the road. */
function armUp(b: Site): void {
  const [from, stripe] = [1.1, (ARM - 1.1) / 7];
  for (let i = 0; i < 7; i++) {
    const [v0, v1] = [from + i * stripe, from + (i + 1) * stripe];
    const lean = ((v0 + v1) / 2) * Math.cos(UPRIGHT);
    b.block(i % 2 ? dark() : bright(), lean - STOUT / 2, lean + STOUT / 2, v0, v1, -STOUT / 2, STOUT / 2);
  }
}
