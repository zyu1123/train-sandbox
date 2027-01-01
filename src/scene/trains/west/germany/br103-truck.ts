import { type Assembly, type Point, bar, box, pipe, rod } from '../../../drawing/build';
import { paint } from '../../../drawing/ink';
import { type Place, ring } from '../../china/modern';
import { type BogieStyle, M, slabUp, tapered } from '../../kit';

/** The bogies of a class 103: three axles, each hung under a balance beam of its own between two springs of rubber. */

const FRAME = paint('#54595b');
const PART = paint('#676d6f');
const EDGE = paint('#8f9493', 'bare');
const SAND = paint('#60676b');
const TREAD = paint('#b6b8b2');

const WHEEL = 3.906;
const AXLES = [14.06, 0, -14.06];

/** The balance beam, from below the axle, as (x, y). */
const BEAM: [number, number][] = [[-4.05, 1.25], [-3.75, 1.6], [-0.9, 2.12], [0.9, 2.12], [3.75, 1.6], [4.05, 1.25], [3.6, 0.92], [0, 0.86], [-3.6, 0.92]];

function axle(kit: Assembly, x: number, s: number): void {
  kit.add(PART, slabUp(BEAM.map(([dx, y]): [number, number] => [x + dx, y]), 0.2, s * 6.65));
  // its upper edge catches the light
  for (const e of [-1, 1]) {
    kit.add(EDGE, bar([x + e * 3.6, 1.66, s * 6.7], [x + e * 0.9, 2.16, s * 6.7], 0.16), box(0.14, 1.16, 0.12, x + e * 0.5, 1.5, s * 6.88), ring(0.2, 0.4, 0.24, x + e * 3.72, 1.25, s * 6.84));
    kit.add(FRAME, rod(0.3, 1, 'y', x + e * 3.72, 1.8, s * 6.4, 8), ...[2.25, 2.6, 2.95].map((y) => rod(0.92, 0.28, 'y', x + e * 3.72, y, s * 6.4, 14)));
  }
  kit.add(FRAME, box(3.8, 0.5, 1.3, x, 2.7, s * 6.45), rod(1.2, 1.6, 'z', x, WHEEL, s * 6.7, 20));
  kit.add(PART, rod(0.97, 0.45, 'z', x, WHEEL, s * 7.65, 20)).add(EDGE, rod(0.42, 0.12, 'z', x, WHEEL, s * 7.92, 4));
}

/** A box for sand at a corner of the bogie. Its outer side follows the frame of the engine, which is narrower towards the end. */
function sandBox(kit: Assembly, e: number, s: number): void {
  const plan = (off: number): [number, number][] => [[17.6, 7.2], [17.6, 9.2 - off], [20.05, 8.86 - off], [20.7, 8.5 - off], [20.7, 7.2]].map(([x, z]) => [e * x, s * z]);
  kit.add(SAND, tapered(plan(0), plan(0), 3.42, 4.42), tapered(plan(0), plan(0.35), 4.42, 4.68));
  kit.add(EDGE, rod(0.42, 0.16, 'y', e * 18.6, 4.72, s * 7.7, 12), rod(0.16, 0.08, 'z', e * 19.6, 3.9, s * 8.94, 8));
  // it hangs from the frame, and the sand runs down from it before the wheel
  kit.add(FRAME, box(1.6, 0.5, 1.4, e * 19, 4.35, s * 6.6), ...pipe([[e * 18.2, 3.5, s * 7.4], [e * 18.3, 2.3, s * 6.8], [e * 20.3, 1.5, s * 5.4], [e * 18.7, 0.8, s * 4.75]], 0.2));
}

/** Both halves are alike but for the damper, which is on the side towards the nearer end of the engine: that is where `way` points. */
function truck(kit: Assembly, way: 1 | -1): void {
  for (const s of [-1, 1]) {
    // the side of the frame is a plate behind all that, cut out over the axles
    const lower = AXLES.flatMap((x): [number, number][] => [[x - 2, 3.1], [x - 1.7, 4.5], [x + 1.7, 4.5], [x + 2, 3.1]]).sort(([a], [b]) => a - b);
    kit.add(FRAME, slabUp([[20.4, 5], [-20.4, 5], [-20.4, 4.1], ...lower, [20.4, 4.1]], 0.3, s * 5.95));
    for (const x of AXLES) axle(kit, x, s);
    for (const e of [-1, 1]) {
      sandBox(kit, e, s);
      // a cylinder of the brakes, and the rod that comes out of it
      kit.add(PART, rod(0.52, 2.3, 'x', e * 10.8, 3.9, s * 8.4, 14), rod(0.6, 0.3, 'x', e * 9.6, 3.9, s * 8.4, 14), box(0.5, 1.2, 2.2, e * 11.8, 3.9, s * 7.2));
      kit.add(EDGE, rod(0.14, 2.4, 'x', e * 8.3, 3.9, s * 8.4, 8)).add(FRAME, box(0.4, 1.3, 2.6, e * 7.1, 3.8, s * 7.2));
      kit.add(FRAME, ...pipe([[e * 15.6, 4.5, s * 7.5], [e * 13, 2.95, s * 8.2], [e * 9.9, 3, s * 8.3]], 0.2));
    }
    // against swaying at speed there is a damper that lies along the bogie, between a plate here and a bracket of the body
    kit.add(PART, rod(0.36, 3.6, 'x', way * -1.3, 4.1, s * 8.85, 12), rod(0.2, 6, 'x', way * -0.9, 4.1, s * 8.85, 8), box(1.5, 1.15, 0.3, way * -4.5, 4.15, s * 8.85), box(1, 0.7, 3, way * -4.5, 4.15, s * 7.4));
    kit.add(PART, rod(0.42, 0.75, 'y', way * 0.1, 4.7, s * 8.5, 10));
  }
  kit.add(M.grille, box(38, 1.7, 8.6, 0, 4, 0));
  for (const x of [7.4, -7.4, 19.4, -19.4]) kit.add(FRAME, box(1.6, 1.1, 11.8, x, 4.4, 0));
}

const STYLE = { base: 28.12, wheel: WHEEL, frame: 'none', axles: AXLES, wheels: ['#b0ada5', '#6c6a66', '#514f4c'] } as const;
export const TRUCKS_103: BogieStyle[] = [{ ...STYLE, axles: AXLES, own: (kit) => truck(kit, 1) }, { ...STYLE, axles: AXLES, own: (kit) => truck(kit, -1) }];

/** What the body has under its floor: a tank for air on either side, the treads under the doors, and the brackets that the dampers are tied to. */
export function belly(kit: Assembly, at: (end: 1 | -1) => Place): void {
  for (const end of [1, -1] as const) {
    const here = at(end);
    kit.add(SAND, rod(1.5, 12.6, 'x', ...here(64.4, 3.75, 7), 18), rod(1.2, 13.4, 'x', ...here(64.4, 3.75, 7), 18));
    for (const d of [60.6, 68.4]) kit.add(FRAME, rod(1.56, 0.4, 'x', ...here(d, 3.75, 7), 18), box(0.4, 1.8, 1, ...here(d, 4.9, 7.4)));
    kit.add(FRAME, box(4.2, 2, 2, ...here(54.6, 4.6, 7)), box(16, 1.6, 9, ...here(62, 4.8, 0)));
    for (const s of [-1, 1]) {
      kit.add(TREAD, box(2.5, 0.2, 0.9, ...here(20.2, 3.25, s * 9.15)));
      for (const d of [19.15, 21.25]) kit.add(FRAME, bar(here(d, 5.5, s * 9), here(d, 3.25, s * 9.2), 0.2));
      const bracket: Point[] = [here(26.5, 5.6, s * 9.2), here(28.1, 5.6, s * 9.2), here(28.9, 3.7, s * 9.2), here(28.2, 3.7, s * 9.2)];
      kit.add(PART, slabUp(bracket.map(([x, y]): [number, number] => [x, y]), 0.12, bracket[0][2]), box(1.1, 0.5, 0.5, ...here(28.9, 4.1, s * 8.95)));
    }
  }
}
