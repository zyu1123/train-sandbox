import * as THREE from 'three';
import { bar, box, rod } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { type Point, SIDES, type Spot, bent, drawn, lathed, stick } from '../../../china/engines';
import type { Car } from '../../../kit';

/**
 * The cab of a Big Boy from inside, after photographs of 4014 and 4017: the
 * black wall of the firebox with its butterfly door and the screen beside it,
 * two columns with the glasses for the water, valves with red wheels wherever
 * there is room, the fireman's gauges on the left, and on the right the
 * throttle that hangs from above, the stand of the brakes and the reverse
 * lever. The seats stand on boxes that are higher than the floor.
 */

const PLATE = paint('#2b2d30', 'bare');
const IRON = paint('#1f2123', 'bare');
const EDGE = paint('#43474b', 'bare');
const STEEL = paint('#a9adac', 'bare');
const BRASS = paint('#b8924a', 'bare');
const WHEEL = paint('#a5322d', 'bare');
export const GREEN = paint('#3a6b4c', 'bare');
const LEATHER = paint('#26221f', 'bare');
const PLANKS = paint('#7d654a', 'bare');
const FACE = paint('#ece8d8', 'bare');
const GLASS = paint('#cfdcd8', 'bare');

/** What is taken from the photographs: how far to the right of the middle of the door, and how high, in the picture. */
const across = (px: number): number => (px - 470) * 0.022;
const up = (py: number): number => 27 - (py - 50) * 0.0159;

/** The wheels of the valves, as they are in the picture, and their size there. */
const VALVES = [
  // the fireman's: blower, stoker, the seven jets, and the water for the ash pan
  [203, 340, 20], [140, 352, 18], [155, 398, 11], [195, 413, 10], [217, 410, 10], [238, 411, 10], [273, 412, 10], [213, 446, 10], [240, 446, 10], [268, 444, 10], [178, 473, 14], [195, 528, 17], [229, 570, 18], [305, 648, 16],
  // those on the columns, and between them
  [356, 212, 10], [405, 284, 11], [357, 330, 13], [432, 250, 10], [505, 256, 10], [547, 290, 11], [565, 340, 11], [457, 318, 12], [365, 92, 11], [562, 102, 11],
  // the driver's: cylinder cocks, steam for the reverse gear
  [709, 190, 17], [694, 260, 12], [686, 404, 18], [727, 408, 14], [712, 470, 12],
] as const;
/** The plugs for washing out the boiler. */
const PLUGS = [[298, 258], [470, 238], [487, 360], [458, 700], [640, 258]] as const;
/** The gauges: where, how large, and how far round the hand stands. */
const GAUGES = [[132, 190, 0.66, 0.9], [187, 187, 0.42, -0.5], [142, 256, 0.5, -0.9], [196, 250, 0.5, 0.3], [667, 318, 0.66, 0.6], [800, 186, 0.44, -0.4], [812, 258, 0.5, 0.5]] as const;

/** The wheel of a valve, with its rim and two bars across. */
function wheel(kit: Car, [x, y, z]: Spot, r: number): void {
  const thick = r * 0.17;
  kit.add(WHEEL, new THREE.TorusGeometry(r, thick, 5, 16).rotateY(Math.PI / 2).translate(x, y, z), box(thick * 1.4, r * 2, thick * 1.5, 0, 0, 0).rotateX(0.5).translate(x, y, z), box(thick * 1.4, thick * 1.5, r * 2, 0, 0, 0).rotateX(0.5).translate(x, y, z), rod(thick * 1.9, thick * 2.6, 'x', x, y, z, 8));
}

/** From where the small things in there are too small to be seen. */
const SMALL = 0.5;
/** Where the roof begins. */
const EAVES = 25.3;

const ellipse = (z: number, y: number, a: number, b: number, power = 1): Point[] =>
  Array.from({ length: 32 }, (_, i): Point => {
    const w = ((i + 0.5) * Math.PI) / 16;
    const [c, s] = [Math.cos(w), Math.sin(w)];
    return [z + a * Math.sign(c) * Math.abs(c) ** power, y + b * Math.sign(s) * Math.abs(s) ** power];
  });

/** All of it, behind a front wall at `front`, over a floor at `floor`, as far as `rear` and `half` to either side. */
export function insideBigBoy(kit: Car, { front, rear, half, floor }: { front: number; rear: number; half: number; floor: number }): void {
  const wall = front - 1.1;
  /** So far behind the wall, which is towards whoever looks at it. */
  const out = (off: number): number => wall - off;

  // the wall of the firebox: nearly straight at its sides, and flat above
  const side: Point[] = [[7.35, floor], [7.55, 19], [7.5, 21.4], [7.1, 23.6], [6.2, 25.3], [4.7, 26.4], [2.6, 27]];
  const edge = (by: number): Point[] => [...side.map(([z, y]): Point => [z - by, y - (y > 21 ? by * 0.6 : 0)]), ...side.map(([z, y]): Point => [by - z, y - (y > 21 ? by * 0.6 : 0)]).reverse()];
  /** What is open between the two halves of the door, like a piece of a cake. */
  const gap: Point[] = [[1.25, 18.95], [0.4, 20.85], [-0.4, 20.85], [-1.25, 18.95], [-0.6, 18.72], [0.6, 18.72]];
  kit.add(EDGE, drawn(edge(0), wall - 0.02, front));
  kit.add(PLATE, drawn(edge(0.3), out(0.1), wall, [gap]));
  // its lagging is in sheets, with a row of bolts along each joint
  for (const [z0, y0, z1, y1] of [[-7.2, up(385), -3.4, up(385)], [-7.2, up(512), -2.3, up(512)], [-3.4, up(385), -3.4, up(210)], [-2.2, up(575), -2.2, floor], [2.1, up(575), 2.1, floor], [-3.4, up(215), 3.6, up(215)]]) {
    kit.add(EDGE, bar([out(0.13), y0, z0], [out(0.13), y1, z1], 0.07));
    const long = Math.hypot(z1 - z0, y1 - y0);
    kit.afar(SMALL, () => { for (let i = 0.4; i < long; i += 0.9) kit.add(IRON, rod(0.085, 0.14, 'x', out(0.14), y0 + ((y1 - y0) * i) / long + 0.14, z0 + ((z1 - z0) * i) / long + 0.14, 6)); }, () => {});
  }

  // the butterfly door: its two halves swing up to either side in a frame as wide as a pair of spectacles
  kit.lens('fire', drawn(gap, out(0.06), out(0.02)));
  kit.add(IRON, drawn(ellipse(0, 19.85, 2.35, 1.45, 0.72), out(0.42), out(0.1), [gap]));
  for (const s of SIDES) {
    const leaf: Point[] = [[0.42, 20.9], [1.2, 20.98], [1.95, 20.5], [2.1, 19.85], [1.85, 19.1], [1.3, 18.9]];
    kit.add(EDGE, drawn(s > 0 ? [...leaf].reverse() : leaf.map(([z, y]): Point => [-z, y]), out(0.58), out(0.4)));
    for (const [z, y] of [[1, 20.5], [1.6, 20.3], [1.2, 19.8], [1.75, 19.7], [1.5, 19.2]]) kit.add(IRON, rod(0.11, 0.06, 'x', out(0.6), y, s * z, 8));
    kit.add(EDGE, rod(0.16, 0.5, 'x', out(0.45), 21, s * 0.95, 10), rod(0.13, 0.5, 'x', out(0.45), 18.6, s * 1.5, 10));
  }
  // over it the cylinder that opens it, and below it a ledge
  kit.add(IRON, rod(0.26, 1.5, 'z', out(0.6), 21.75, 0.25, 14), rod(0.13, 2.4, 'z', out(0.6), 21.75, -1.2, 10), box(0.7, 0.16, 1.5, out(0.55), 18.2, 0), box(0.5, 0.5, 0.9, out(0.35), 17.85, 0));
  kit.add(STEEL, stick([out(0.9), 21.9, 0.5], [out(1.1), 20.8, -1], 0.07, 8));

  // a screen keeps the glare from the driver, and there is a tray on top of it
  kit.add(IRON, box(1.7, 4.5, 0.1, out(0.85), 19.4, 4.25), box(1.75, 0.1, 3.2, out(0.87), 21.66, 2.7), box(0.08, 0.4, 3.2, out(1.72), 21.85, 2.7), box(0.1, 4.5, 1.7, out(0.16), 19.4, 3.4));
  kit.add(EDGE, box(0.06, 4.5, 0.16, out(1.72), 19.4, 4.25));
  kit.add(STEEL, lathed([[0, 21.72], [0.3, 21.72], [0.3, 22.2], [0.12, 22.4], [0.12, 22.6], [0, 22.6]], out(1), 2.1, 14));

  // a column on either side of the middle, each with a glass in a cage that shows how high the water is
  for (const [z, glass] of [[across(366), across(403)], [across(568), across(535)]] as const) {
    kit.add(IRON, rod(0.2, 5, 'y', out(0.75), 23.4, z, 12), ...[25.4, 24.2, 22.9, 21.4].flatMap((y) => [rod(0.28, 0.36, 'y', out(0.75), y, z, 12), rod(0.13, 0.75, 'x', out(0.4), y, z, 8)]));
    kit.add(BRASS, ...[25.1, 23.3].flatMap((y) => [rod(0.17, 0.5, 'y', out(0.75), y, glass, 10), bar([out(0.75), y, z], [out(0.75), y, glass], 0.16)]));
    kit.add(GLASS, rod(0.1, 1.5, 'y', out(0.75), 24.2, glass, 10));
    for (const w of [0, 1, 2, 3]) kit.add(STEEL, rod(0.03, 1.5, 'y', out(0.75) + 0.19 * Math.cos(w * 1.57 + 0.78), 24.2, glass + 0.19 * Math.sin(w * 1.57 + 0.78), 5));
    kit.add(IRON, ...bent(0.09, 0.3, [out(0.75), 25.3, glass], [out(0.75), 26.5, glass], [out(0.4), 26.5, z], [out(0.4), 25, z]), ...bent(0.1, 0.4, [out(0.75), 23.1, glass], [out(0.75), 21.9, glass], [out(0.35), 21.7, glass]));
    // a lamp that shines on the glass
    kit.add(STEEL, stick([out(1.5), 25.6, z * 1.3], [out(1.15), 25, z * 1.12], 0.16, 10, 0.2));
  }

  kit.afar(SMALL, () => {
    for (const [x, y] of PLUGS) {
      kit.add(EDGE, rod(0.33, 0.14, 'x', out(0.12), up(y), across(x), 18)).add(IRON, rod(0.24, 0.16, 'x', out(0.14), up(y), across(x), 14)).add(STEEL, box(0.2, 0.17, 0.17, out(0.18), up(y), across(x)));
    }
    for (const [x, y, r] of VALVES) {
      const [far, size] = [out(0.55 + r * 0.02), r * 0.0185];
      kit.add(IRON, rod(0.09, far < wall ? wall - far : 0.5, 'x', (far + wall) / 2, up(y), across(x), 8), rod(0.17, 0.3, 'x', out(0.3), up(y), across(x), 8));
      wheel(kit, [far, up(y), across(x)], size);
    }
  }, () => {});
  // the pipe of the seven jets, and others that go down to the floor
  kit.add(IRON, rod(0.11, 2.3, 'z', out(0.3), up(430), across(238), 8), ...bent(0.13, 0.5, [out(0.3), up(340), across(203)], [out(0.3), up(300), across(240)], [out(0.3), 25.8, across(250)]));
  kit.add(IRON, ...bent(0.16, 0.6, [out(0.35), 25.9, across(600)], [out(0.35), up(200), across(604)], [out(0.35), up(290), across(690)], [out(0.35), floor, across(700)]));

  for (const [x, y, r, turn] of GAUGES) {
    const [z, h, near] = [across(x), up(y), out(0.75)];
    kit.add(IRON, rod(r, 0.35, 'x', near + 0.2, h, z, 24), bar([near + 0.3, h, z], [wall + 0.2, h - 0.3, z * 0.92], 0.16));
    kit.add(FACE, rod(r * 0.86, 0.05, 'x', near, h, z, 24));
    // strokes three quarters of the way round, and a hand
    kit.afar(SMALL, () => { for (let i = 0; i <= 8; i++) {
      const w = (-225 + i * 33.75) * (Math.PI / 180);
      kit.add(IRON, bar([near - 0.035, h - r * 0.78 * Math.sin(w), z + r * 0.78 * Math.cos(w)], [near - 0.035, h - r * 0.62 * Math.sin(w), z + r * 0.62 * Math.cos(w)], 0.035));
    } }, () => {});
    kit.add(IRON, bar([near - 0.05, h - r * 0.15 * Math.cos(turn), z - r * 0.15 * Math.sin(turn)], [near - 0.05, h + r * 0.66 * Math.cos(turn), z + r * 0.66 * Math.sin(turn)], 0.05), rod(0.06, 0.08, 'x', near - 0.05, h, z, 10));
  }

  // the lubricator on the left
  const oiler: Spot = [out(0.7), up(155), across(272)];
  kit.add(STEEL, rod(0.55, 1, 'y', ...oiler, 18), rod(0.34, 0.5, 'y', oiler[0], oiler[1] + 0.7, oiler[2], 14), rod(0.16, 1.7, 'z', oiler[0] - 0.2, oiler[1] - 0.2, oiler[2], 10), box(0.5, 0.3, 0.3, oiler[0] + 0.5, oiler[1], oiler[2]));
  // two braces under the roof, and the handle of the whistle on its cord
  for (const s of SIDES) kit.add(IRON, stick([out(0.3), 25.9, 0.15 * s], [out(4.6), 27, s * 3.2], 0.15, 10));
  const pull = out(3.4);
  kit.add(IRON, stick([pull, 27.2, 0.4], [pull, 25.9, 0.4], 0.035, 6));
  kit.add(STEEL, ...bent(0.1, 0.18, [pull, 25.9, 0.4], [pull, 25.65, 0.05], [pull, 25.3, 0.05], [pull, 25.3, 0.75], [pull, 25.65, 0.75], [pull, 25.9, 0.4]));

  // the fireman's injector, with its long red handle
  kit.add(IRON, rod(0.16, 4.2, 'y', out(1.1), 19.9, -8.2, 10), box(0.5, 0.9, 0.5, out(1.1), 21, -8.2));
  kit.add(WHEEL, stick([out(1.6), 21.2, -8.5], [out(1.8), 19.2, -7.7], 0.12, 8));

  // The throttle hangs from the roof, a bright bar with a grip at its lower end.
  kit.add(IRON, rod(0.22, 1.7, 'z', out(2.3), 26, 6.5, 12), stick([wall, 25.6, 6.1], [out(2.3), 26, 6.1], 0.16, 8));
  kit.add(STEEL, bar([out(2.3), 26.1, 6.75], [out(2.7), 21.9, 6.75], 0.2)).add(WHEEL, stick([out(2.7), 21.9, 6.75], [out(3.7), 21.75, 6.75], 0.14, 10));
  // the stand of the brakes, with its two brass handles, one over the other
  const [sx, sz] = [out(2.5), 6.2];
  kit.add(IRON, box(1.3, 1.4, 1.5, sx, floor + 0.7, sz));
  kit.add(EDGE, lathed([[0, 17.2], [0.45, 17.2], [0.45, 18.3], [0.72, 18.4], [0.72, 19.3], [0.5, 19.5], [0.5, 19.9], [0.66, 20], [0.66, 20.7], [0.3, 21], [0.18, 21.3], [0, 21.3]], sx, sz, 20));
  kit.add(IRON, ...[[0.5, 18.8], [-0.5, 19.1], [0.3, 20.3]].flatMap(([z, y]) => bent(0.12, 0.4, [sx, y, sz + z], [sx + 0.3, y, sz + z * 2.4], [sx + 0.5, floor + 0.4, sz + z * 2.4])));
  kit.add(BRASS, stick([sx, 21.25, sz], [sx - 1.5, 21.35, sz - 0.9], 0.11, 8, 0.15), stick([sx, 20.5, sz + 0.3], [sx - 1.3, 20.55, sz + 1.1], 0.1, 8, 0.14), rod(0.24, 0.25, 'y', sx, 21.3, sz, 14));
  // the reverse lever beside it, on an arc with notches, and the bell and the sand
  const [rx, rz] = [out(2.2), 8.7];
  kit.add(IRON, box(2, 1.9, 0.9, rx, 18.7, rz), ...bent(0.16, 0.5, ...Array.from({ length: 7 }, (_, i): Spot => [rx + 1.3 * Math.cos(0.35 + i * 0.4), 19.6 + 1.3 * Math.sin(0.35 + i * 0.4), rz])));
  for (const [z, lean] of [[rz - 0.25, -0.5], [rz + 0.3, 0.35]]) kit.add(STEEL, stick([rx, 19.5, z], [rx + lean, 21.1, z], 0.08, 8)).add(WHEEL, stick([rx + lean, 21.1, z], [rx + lean * 1.45, 21.9, z], 0.13, 10));
  kit.add(GREEN, box(1.2, 1.3, 0.9, out(4.2), 18.8, 9.3));

  // the roof from below, in flat fields, and a lamp under it, behind everything that hangs there
  const arch = Array.from({ length: 11 }, (_, i): Point => [half * Math.cos((Math.PI * i) / 10), EAVES + 2.4 * Math.sin((Math.PI * i) / 10)]);
  for (let i = 1; i < arch.length; i++) {
    const [[a, c], [b, d]] = [arch[i - 1], arch[i]];
    kit.add(GREEN, box(front - rear, 0.14, Math.hypot(a - b, c - d) + 0.06, 0, 0, 0).rotateX(-Math.atan2(d - c, b - a)).translate((front + rear) / 2, (c + d) / 2, (a + b) / 2));
  }
  kit.add(IRON, rod(0.9, 0.3, 'y', front - 9.4, EAVES + 2.1, 0, 20)).lens('cab', rod(0.7, 0.4, 'y', front - 9.4, EAVES + 1.75, 0, 18));

  // the floor is of steel with a pattern, and beside it are the boxes that the seats stand on
  const back = rear + 0.3;
  kit.add(EDGE, box(wall - back, 0.1, 11, (wall + back) / 2, floor + 0.05, 0));
  kit.afar(SMALL, () => { for (let x = back + 1; x < wall - 1; x += 1.3) for (const z of [-4, -2, 0, 2, 4]) kit.add(IRON, box(0.75, 0.12, 0.12, x, floor + 0.12, z)); }, () => {});
  for (const s of SIDES) {
    const [inner, outer] = [5.7, half - 0.3];
    const end = wall - (s > 0 ? 3.6 : 1.9);
    kit.add(IRON, box(end - back, 1.5, 0.15, (end + back) / 2, floor + 0.75, s * inner), box(0.15, 1.5, outer - inner, end, floor + 0.75, (s * (inner + outer)) / 2));
    kit.afar(SMALL, () => { for (let x = back + 0.5; x < end; x += 1.1) kit.add(EDGE, rod(0.09, 0.1, 'z', x, floor + 1.3, s * (inner - 0.1), 6)); }, () => {});
    for (let i = 0; i < 4; i++) {
      const wide = (outer - inner + 0.3) / 4;
      kit.add(PLANKS, box(end - back + 0.1, 0.16, wide - 0.05, (end + back) / 2, floor + 1.58, s * (inner - 0.15 + wide * (i + 0.5))));
    }
    // a seat with a cushion and a green back on a post
    const [x, z] = [front - 8, s * 8];
    kit.add(GREEN, rod(0.3, 1.5, 'y', x, floor + 2.4, z, 12), box(2.3, 0.14, 2.3, x, floor + 3.1, z), box(0.14, 3, 2.4, x - 1.35, floor + 5, z), ...bent(0.12, 0.3, [x - 1.35, floor + 3.2, z - 1.25], [x - 1.35, floor + 6.6, z - 1.25], [x - 1.35, floor + 6.6, z + 1.25], [x - 1.35, floor + 3.2, z + 1.25]));
    kit.add(LEATHER, box(2.3, 0.5, 2.2, x + 0.05, floor + 3.4, z), box(0.3, 2.4, 2, x - 1.15, floor + 5, z));
  }
}
