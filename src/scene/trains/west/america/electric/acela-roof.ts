import * as THREE from 'three';
import { bar, box, facePolygon, pipe, rod } from '../../../../drawing/build';
import { paint } from '../../../../drawing/ink';
import { type Place, singleArm } from '../../../china/modern';
import { type Car, RAISED, bothSides, laidOn, loft } from '../../../kit';
import type { Point, Spot } from '../../kit/papered';
import { SLOPE, slope } from './acela-paint';
import { CAB_END, GUTTER, REAR, TOP, X, wide } from './acela-shape';

/**
 * The roof of a power car behind its cab: two slopes, and between them a deck for the pantographs, half of which lies under a raised cover. Where
 * things stand on it has been worked out from a photograph of 2001 taken from a bridge, and the slopes from one of 2030 from the side as well.
 */

const COAT = paint('#a3aeb5');
const FLOOR = paint('#6c7880');
const COVER = paint('#96a2aa');
const JOINT = paint('#4d5860', 'bare');
const CLAY = paint('#7c3f38');
const IRON = paint('#5a646b');
const ARM = paint('#96383a');
const CASE = paint('#d3d6d2');

export const at: Place = (d, y, a) => [X(d), y, a];

/** How far out a slope is so high up, and how thick it is. */
const lean = (h: number): number => 9.33 - 0.495 * (h - GUTTER);
const THICK = 0.35;
/** Its upper edge, which begins where the cab rounds off, has two notches beside the pantographs and comes down at the rear. */
const EDGE: Point[] = [
  [CAB_END, 25.15], [30.5, 25.4], [92.5, 25.4], [92.9, 24.9], [93.7, 24.45], [95.2, 24.3], [96.8, 24.45], [97.6, 24.9], [98, 25.4], [101.6, 25.4], [102, 24.85], [102.8, 24.35], [104.2, 24.2],
  [105.6, 24.35], [106.4, 24.85], [106.8, 25.4], [120.5, 25.4], [124.1, 23.1], [126, 22.9], [REAR, 22.4],
];

function slopes(kit: Car): void {
  const long = REAR - CAB_END;
  const drawings = bothSides(long, GUTTER, SLOPE.high, 14, slope);
  const outline: Point[] = [[CAB_END, GUTTER], ...EDGE, [REAR, GUTTER]];
  ([1, -1] as const).forEach((s, i) => {
    const flat = (inside: number, way: number): THREE.BufferGeometry => {
      const g = laidOn((u, h): Spot => [way * u, h, s * (lean(h) - inside)], outline.map(([d, h]): Point => [way * X(d), h]));
      g.computeVertexNormals();
      return g;
    };
    const outer = flat(0, s);
    const { position } = outer.attributes;
    const uv = Array.from({ length: position.count }, (_, k) => {
      const u = (position.getX(k) - X(REAR)) / long;
      return [s > 0 ? u : 1 - u, (position.getY(k) - GUTTER) / (SLOPE.high - GUTTER)];
    });
    kit.paste(drawings[i], outer.setAttribute('uv', new THREE.Float32BufferAttribute(uv.flat(), 2)));
    const rim = [0, THICK].map((inside) => (s > 0 ? EDGE : [...EDGE].reverse()).map(([d, h]): Spot => [X(d), h, s * (lean(h) - inside)]));
    kit.add(COAT, flat(THICK, -s), loft(rim));
  });
}

/** An insulator on the deck, with an iron cap. */
function post(kit: Car, d: number, a: number, high: number, r: number, color = CLAY): void {
  const sheds = high > 2 ? 4 : 3;
  const line = Array.from({ length: 2 * sheds + 1 }, (_, i) => new THREE.Vector2(i % 2 ? r : r * 0.55, (high * i) / (2 * sheds)));
  kit.add(color, new THREE.LatheGeometry([...line, new THREE.Vector2(0, high)], 10).translate(X(d), DECK - 0.05, a));
  kit.add(IRON, rod(r * 0.5, 0.3, 'y', X(d), DECK + high + 0.05, a, 8));
}

const DECK = 23.4;

/** What a pantograph stands on: three insulators under a frame that lies across them, with its shaft over the middle. */
function base(kit: Car, shaft: number, legs: readonly Point[], [d, a]: Point): void {
  const y = DECK + 1.95;
  for (const [ld, la] of legs) {
    post(kit, ld, la, 1.75, 0.66);
    kit.add(ARM, bar(at(ld, y, la), at(shaft, y, 0), 0.34));
  }
  kit.add(ARM, box(3, 0.4, 2.6, X(shaft), y + 0.05, 0));
  kit.add(IRON, box(0.9, 1.6, 0.9, X(d), DECK + 0.7, a)).add(CASE, box(3, 1.5, 2.3, X(d), DECK + 2.2, a));
}

export function roof(kit: Car): void {
  slopes(kit);
  const row = (d: number, h: number, half: number): Spot[] => [at(d, h, half), at(d, h, -half)];
  kit.add(FLOOR, loft([row(REAR, 22.15, 8.52), row(126, 22.7, 8.25), row(123.6, DECK, 8.05), row(CAB_END, DECK, 8.05)], 0.05));
  // the upright end of the cab over the deck
  const heights = [DECK - 0.3, 24.2, 24.8, 25.2, 25.4, 25.55, 25.7, 25.8, 25.88];
  const right = heights.map((h): Point => [wide(h) - (h < 25.2 ? 0.2 : 0), h]);
  kit.add(paint('#5b6870'), facePolygon([...right, [0, TOP], ...right.map(([a, h]): Point => [-a, h]).reverse()], -X(CAB_END)).rotateY(Math.PI));

  // the raised cover over the left half, in six plates
  kit.add(COVER, box(33.1, 2.25, 9.7, X(65.75), 24.375, -2.25));
  kit.add(JOINT, box(33, 0.12, 0.3, X(65.75), 25.5, -1.55), ...[60, 73].map((d) => box(0.16, 0.12, 9.6, X(d), 25.5, -2.25)));
  // a pipe along the right side, on insulators
  for (const d of [56.4, 67.4, 77.5, 85.9]) post(kit, d, 4.9, 2.35, 0.5, IRON);
  kit.add(COVER, rod(0.17, 43, 'x', X(77.5), DECK + 2.55, 4.9, 8));
  post(kit, 37.2, -5, 2.2, 0.85);
  for (const [d, a] of [[41, -0.3], [41, -2.6], [41.5, -5]]) post(kit, d, a, 1.5, 0.5, IRON);
  kit.add(IRON, ...pipe([at(37.2, DECK + 2.35, -5), at(41.5, DECK + 1.65, -5), at(41, DECK + 1.65, -2.6), at(41, DECK + 1.65, -0.3)], 0.16));

  // one pantograph is up, with its knee to the rear, the other lies folded with its knee to the front
  base(kit, 104.5, [[98.6, 4], [101, -4.9], [105.9, -5.2]], [109.3, 3.3]);
  base(kit, 94.6, [[87.8, -4.9], [91.6, -5.4], [90.8, 3.5]], [96, -3.4]);
  singleArm(kit, at, { shaft: [104.5, 25.75], knee: [113.4, 29.7], head: [102.6, 33.9], half: 6 }, ARM);
  folded(kit);
}

function folded(kit: Car): void {
  const [y, head] = [25.75, 97.3];
  kit.dear(RAISED, () => {
    kit.add(ARM, rod(0.55, 3.4, 'z', ...at(94.6, y, 0), 12), bar(at(94.6, y, 0), at(85, y + 0.55, 0), 0.6), rod(0.28, 2.3, 'z', ...at(85, y + 0.6, 0), 10));
    for (const s of [1, -1]) {
      kit.add(ARM, bar(at(85, y + 0.6, s * 1.05), at(head, y + 0.75, s * 2.2), 0.36), box(3.2, 0.2, 0.24, ...at(head, y + 0.8, s * 2.4)));
      for (const d of [head - 1.4, head + 1.4]) kit.add(ARM, ...pipe([at(d, y + 0.95, s * 3.7), at(d, y + 0.6, s * 4.8), at(d, y - 0.75, s * 5.9)], 0.24));
    }
    for (const d of [head - 1.4, head + 1.4]) kit.add(paint('#6a6f71'), box(0.36, 0.26, 7.6, ...at(d, y + 0.98, 0)));
  });
}
