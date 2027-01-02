import { type Assembly, type Point, bar, box, pipe, rod } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { type Car, M, RAISED, type Way } from '../../../kit';

/**
 * What stands on the hoods of a GG1: a large pantograph on either of them, whose frame rests on four stacks of brown insulators, and a horn that sounds both
 * ways. Measured on 4935 from the side, from ahead and from above.
 */

const [CLAY, IRON, ARM] = [paint('#7a4a38'), paint('#3f4443'), paint('#4c5150', 'bare')];

/** Half of its frame: from the middle to the insulators, and from side to side. */
const FRAME = { long: 9.15, wide: 5.1, low: 24.1, high: 26.95 };
/** Where its lower arms turn, and how long both pairs are. */
const SHAFT = { x: 5.4, h: 26.9 };
const ARMS = [10.2, 14.93];

/** Where the knee and the head are when the lower arm stands at so many degrees: distances from the middle, and heights. */
function bent(degrees: number): { knee: Point; head: Point } {
  const up = (degrees * Math.PI) / 180;
  const knee: Point = [SHAFT.x + ARMS[0] * Math.cos(up), SHAFT.h + ARMS[0] * Math.sin(up), 4];
  const out = knee[0] - 0.75;
  return { knee, head: [0.75, knee[1] + Math.sqrt(Math.max(ARMS[1] ** 2 - out ** 2, 0)), 3.2] };
}

/** A pantograph whose middle is at `x`. */
export function pantograph(kit: Car, x: number, way: Way): void {
  const { long, wide, low, high } = FRAME;
  for (const e of [1, -1]) {
    for (const s of [1, -1]) {
      const at = (h: number): [number, number, number] => [x + e * long, h, s * wide];
      kit.add(IRON, box(1.5, 0.9, 1.3, x + e * long, low + 0.2, s * wide), rod(0.42, 2, 'y', ...at(25.7), 8));
      kit.add(CLAY, rod(0.85, 0.34, 'y', ...at(24.95), 10, 0.6), rod(0.85, 0.34, 'y', ...at(26.1), 10, 0.6));
    }
  }
  kit.dear(RAISED, () => {
    for (const s of [1, -1]) kit.add(IRON, box(2 * long + 1.4, 0.5, 0.32, x, high, s * wide));
    // the shafts, the springs that lift the arms, and the cylinder that pulls them down
    for (const e of [1, -1]) {
      kit.add(IRON, rod(0.36, 2 * wide, 'z', x + e * SHAFT.x, SHAFT.h, 0, 8), box(0.4, 0.4, 2 * wide, x + e * long, high, 0));
      for (const s of [1, -1]) kit.add(IRON, rod(0.36, 4, 'x', x + e * 2.9, SHAFT.h + 0.15, s * 3.1, 8));
    }
    kit.add(IRON, rod(0.62, 3.6, 'x', x - 4.4, 27.35, 4.5, 12));
  });
  // either half of the diamond folds by itself
  const [{ knee, head }, { head: down }] = [bent(23), bent(-2.5)];
  const foot: Point = [SHAFT.x, SHAFT.h, 4];
  for (const e of [1, -1]) {
    const spot = ([d, h, a]: Point, s: number): Point => [x + e * d, h, s * a];
    const on = ([d, h]: Point): [number, number] => [x + e * d, h];
    kit.arm(way, { shaft: on(foot), knee: on(knee), tip: on(head), down: on(down) }, ARM, {
      // no shaft joins the knees: from either of them a tube goes across to the other side, below and above
      lower: (one) => { for (const s of [1, -1]) one.add(ARM, bar(spot(foot, s), spot(knee, s), 0.34), bar(spot(foot, -s), spot(knee, s), 0.2), box(0.5, 0.5, 0.5, ...spot(knee, s))); },
      upper: (one) => { for (const s of [1, -1]) one.add(ARM, bar(spot(knee, s), spot(head, s), 0.26), bar(spot(knee, s), spot(head, -s), 0.2)); },
      // the shoes, whose ends are bent down
      head: (one) => {
        const [d, h] = [e * 0.75, head[1] + 0.25];
        one.add(IRON, box(0.55, 0.3, 7.4, x + d, h, 0));
        for (const s of [1, -1]) one.add(IRON, ...pipe([[x + d, h, s * 3.6], [x + d, h - 0.25, s * 4.6], [x + d, h - 1.15, s * 5.9]], 0.24), box(0.95, 0.4, 0.3, x + e * 0.475, head[1], s * 3.2));
      },
    }, false, e < 0);
  }
}

/** The horn, one bell of which looks forwards and the other backwards. */
export function horn(kit: Assembly, x: number, a: number): void {
  const h = 26.05;
  for (const e of [1, -1]) kit.add(IRON, rod(e > 0 ? 0.32 : 0.8, 1.1, 'x', x + e * 1.45, h, a, 14, e > 0 ? 0.8 : 0.32));
  kit.add(IRON, rod(0.34, 2, 'x', x, h, a, 10), box(0.5, 1.6, 0.5, x, h - 0.8, a)).add(M.brass, rod(0.2, 0.5, 'y', x, h + 0.4, a, 8));
}
