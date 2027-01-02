import type * as THREE from 'three';
import type { OpenCab } from '../../data/trains';
import { type Assembly, bar, box, rod } from '../drawing/build';
import { type Paint, paint } from '../drawing/ink';
import { SIDES } from './china/engines';
import { AT_REAR, lampsOfRoom, roomOf } from './kit';
import { CREW, person } from './people';

/**
 * What one sees from outside through the windows of an engine: the desk, two
 * chairs, the wall behind them with its door, and whoever drives. Whoever sits
 * down in there gets a cab with a great deal more in it: see cabs.ts. The
 * windows themselves are left open by the ink, wherever glass has been drawn on
 * the engine as far as its cab reaches, so that nothing has to be cut out.
 */
export interface Cabin {
  long: number;
  /** The lower and the upper edge of the windscreen, and how far behind the front of the engine it is there. */
  sill: readonly [y: number, d: number];
  head: readonly [y: number, d: number];
  /** How far back the wall behind the seats is. */
  deep: number;
  /** There is one at the front only. */
  single?: boolean;
  screens?: boolean;
}

export const CABINS: Record<OpenCab, Cabin> = {
  hxd3d: { long: 137.8, sill: [16.67, 1.95], head: [20.83, 4.15], deep: 16, screens: true },
  hxd1: { long: 108.95, sill: [16.95, 0.8], head: [21.78, 2.9], deep: 16, single: true, screens: true },
  ss1: { long: 121.25, sill: [17.09, 1.4], head: [21.48, 1.75], deep: 14 },
  ss8: { long: 104.3, sill: [16.98, 1.8], head: [20.87, 3.75], deep: 20 },
  ss9: { long: 136.33, sill: [17.03, 2.3], head: [21.4, 5], deep: 24 },
  df4b: { long: 128.3, sill: [18.72, 0.7], head: [23.08, 2], deep: 12.2 },
  df4bk: { long: 128.3, sill: [18.72, 0.7], head: [23.08, 2], deep: 12.2 },
  df11: { long: 130.3, sill: [18.25, 1.7], head: [22.3, 3.6], deep: 14 },
  df11g: { long: 134.8, sill: [17.6, 2.7], head: [21.4, 4.9], deep: 14, single: true },
  ef65: { long: 102.7, sill: [17.6, 0.15], head: [21.3, 0.65], deep: 14 },
  ef81: { long: 118.7, sill: [17.85, 0.1], head: [21.35, 0.55], deep: 14 },
  ef210: { long: 113.5, sill: [16.6, 0.7], head: [21.4, 1.8], deep: 14, screens: true },
};

/** From the sill down to the floor, and up to the cushions of the chairs. */
const [DOWN, SEAT] = [6.6, 3.3];
/** Half the width inside. */
const half = 8.6;
/** How far out the driver sits, and how far behind the lower edge of the windscreen. */
const [OUT, BACK] = [4, 7.6];

const WALL = paint('#c9cbbd', 'bare');
const BLACK = paint('#2b2e30', 'bare');
const CLOTH = paint('#39465a', 'bare');
const GREEN = paint('#6f8378', 'bare');
const GREY = paint('#5d6468', 'bare');
const LAMP = paint('#ffffff', 'lamp');
const DOOR = paint('#9ea69c', 'bare');
const RED = paint('#b2332b', 'bare');
const FLOOR = paint('#4c4a46', 'bare');

/** The ends that have one: 1 is the front. */
export const endsOf = ({ single }: Cabin): readonly (1 | -1)[] => (single ? [1] : [1, -1]);
/** From what is d behind an end, y up and a to the right of whoever drives from there. */
const placeIn = ({ long }: Cabin, e: 1 | -1) => (d: number, y: number, a: number): [number, number, number] => [e * (long / 2 - d), y, e * a];

function furnish(kit: Assembly, cabin: Cabin, e: 1 | -1): void {
  const { sill: [sill, d0], head: [head, d1], deep, screens } = cabin;
  const at = placeIn(cabin, e);
  const floor = sill - DOWN;
  const block = (colour: Paint, [da, db]: [number, number], [ya, yb]: [number, number], [a, b]: [number, number]): void =>
    void kit.add(colour, box(db - da, yb - ya, b - a, ...at((da + db) / 2, (ya + yb) / 2, (a + b) / 2)));
  block(FLOOR, [d0 + 0.8, deep], [floor - 0.3, floor], [-half, half]);
  block(WALL, [d1 + 1.4, deep], [head + 0.6, head + 0.8], [-half + 0.8, half - 0.8]);
  // the wall behind, a door in it, a cupboard, and what puts out a fire
  block(WALL, [deep - 0.3, deep], [floor, head + 0.7], [-half, half]);
  block(DOOR, [deep - 0.45, deep - 0.3], [floor, head - 0.6], [-1.9, 1.9]);
  block(BLACK, [deep - 0.5, deep - 0.45], [sill - 0.4, head - 1.2], [-1, 1]);
  block(screens ? GREY : GREEN, [deep - 2.4, deep - 0.3], [floor, sill + 1.4], [3.2, half - 0.3]);
  kit.add(RED, rod(0.5, 2.6, 'y', ...at(deep - 1, floor + 1.5, -3.2), 10));
  // the desk, higher in front of the glass, and what there is to be read on it
  const desk = screens ? GREY : GREEN;
  block(desk, [d0 + 0.9, d0 + 2.6], [floor, sill - 0.3], [-half, half]);
  block(desk, [d0 + 2.6, d0 + 4.9], [sill - 3.2, sill - 1.9], [-half, half]);
  for (const s of SIDES) {
    if (screens) for (const k of [-1.7, 1.7]) kit.add(BLACK, box(0.3, 2, 2.9, ...at(d0 + 2.8, sill - 0.5, s * OUT + k))).add(paint('#2f6ea8', 'inner'), box(0.06, 1.6, 2.5, ...at(d0 + 2.98, sill - 0.5, s * OUT + k)));
    else for (const k of [-2, 0, 2]) kit.add(BLACK, rod(0.82, 0.3, 'x', ...at(d0 + 2.75, sill - 0.9, s * OUT + k), 14)).add(paint('#dcd6bd', 'inner'), rod(0.68, 0.06, 'x', ...at(d0 + 2.94, sill - 0.9, s * OUT + k), 14));
    // the chair, and a lever beside each hand
    const x = d0 + BACK;
    kit.add(BLACK, rod(0.35, SEAT - 0.6, 'y', ...at(x, floor + (SEAT - 0.6) / 2, s * OUT), 8));
    kit.add(CLOTH, box(2.8, 0.7, 2.8, ...at(x, floor + SEAT - 0.4, s * OUT)), box(0.6, 4.6, 2.7, ...at(x + 1.6, floor + SEAT + 2, s * OUT)));
    kit.add(s < 0 ? RED : BLACK, bar(at(d0 + 4.2, sill - 1.9, s * OUT + 2.3), at(d0 + 4.5, sill - 0.6, s * OUT + 2.3), 0.24));
  }
  kit.add(LAMP, rod(0.9, 0.25, 'y', ...at((d1 + Math.min(deep, d1 + 14)) / 2 + 0.6, head + 0.45, 0), 14));
}

const nameOf = (id: string, e: 1 | -1): string => `cab-${id}${e < 0 ? AT_REAR : ''}`;
for (const [id, cabin] of Object.entries(CABINS)) {
  const { head: [head, d1], deep } = cabin;
  for (const e of endsOf(cabin)) lampsOfRoom(nameOf(id, e), SIDES.map((s) => placeIn(cabin, e)((d1 + Math.min(deep, d1 + 14)) / 2 + 0.6, head + 0.1, s * 2.5)), { hue: '#ffd596', each: 0.95 });
}

/** What is in the cabs of an engine, each by itself, and somebody to drive in each of them, or nothing if one cannot look in. They sit on the left in China as in Japan. Only the one in the cab that leads is ever to be seen. */
export function cabinsOf(id: string): THREE.Mesh[] {
  if (!(id in CABINS)) return [];
  const cabin = CABINS[id as OpenCab];
  const { sill: [sill, d0] } = cabin;
  return endsOf(cabin).flatMap((e) => [
    roomOf(nameOf(id, e), (kit) => furnish(kit, cabin, e)),
    roomOf(`${nameOf(id, e)}folk`, (kit) => person(kit, { ...CREW.driver, moustache: false }, placeIn(cabin, e)(d0 + BACK + 0.2, sill - DOWN + SEAT, -OUT), e > 0 ? 0 : Math.PI, SEAT, true)),
  ]);
}
