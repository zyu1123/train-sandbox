import * as THREE from 'three';
import { OPEN_CABS, type OpenCab, SINGLE_CABS, type TrainType, hasDriver, isCabOpen, plainModel, streamlined, trainType } from '../../data/trains';
import { type Assembly, bar, box, rod } from '../drawing/build';
import { type Paint, paint } from '../drawing/ink';
import { SIDES } from './china/engines';
import { FOOTPLATES, type Footplate } from './footplates';
import { AT_REAR, type Openings, lampsOfRoom, roomOf, slab } from './kit';
import { CREW, person } from './people';

/**
 * What one sees from outside through the windows of a cab: the desk with its
 * instruments, two chairs, the wall behind them with its door, and whoever
 * drives. Whoever sits down in there gets a cab with a great deal more in it:
 * see cabs.ts. The windows themselves are left open in two ways. Wherever
 * glass has been drawn as far as the cab reaches, the ink leaves it out. Where
 * there is a pane of its own on the body, all that is behind it is cut away:
 * see `opened` in kit/car.ts.
 */
export interface Cabin {
  /** The lower and the upper edge of the windscreen, and how far behind the front of the vehicle it is there. */
  sill: readonly [y: number, d: number];
  head: readonly [y: number, d: number];
  /** From where to where a pane of it goes, from the middle outwards. One that begins in the middle goes all the way across. */
  pane: readonly [inner: number, outer: number];
  /** How far back the wall behind the seats is. */
  deep: number;
  /** The colours of the panes that lie on the body. */
  glass?: readonly string[];
  /** How much there is behind them to be cut away, if it is more than usual. */
  thick?: number;
  /** Half the width inside, at the desk and under the ceiling. */
  half?: number;
  crown?: number;
  /** How far out the driver sits, and on the right if that is where it is. */
  out?: number;
  right?: true;
  screens?: true;
  /** There is no wall behind the seats, but another windscreen. */
  through?: true;
  /** From where on glass is left out, if the whole front is not a part of the cab. */
  from?: number;
}

const [PANE, DARK_PANE, PALE_PANE] = ['#56666c', '#46545a', '#8698a0'];
const screens = true;
/** The same body under another coat, or nearly so. */
const DF4B: Cabin = { sill: [18.72, 0.7], head: [23.08, 2], pane: [1.17, 7.62], deep: 12.2 };
const DF4D: Cabin = { sill: [17.5, 0.35], head: [22, 1.8], pane: [1.05, 7.5], deep: 13 };
const DD51: Cabin = { sill: [19.64, 45], head: [22.88, 45.7], pane: [1.8, 7.9], deep: 65, through: true, from: 43 };
const ROUND: Cabin = { sill: [19.6, 23.6], head: [23.6, 31.5], pane: [0.3, 5.5], deep: 38.5, half: 6.6, crown: 4.2, from: 20 };
const S700: Cabin = { sill: [17, 28.2], head: [20.5, 37.7], pane: [0, 4.2], deep: 44, half: 5.6, crown: 4.2, glass: [PANE], screens };

export const CABINS: Partial<Record<OpenCab, Cabin>> = {
  hxd3d: { sill: [16.67, 1.95], head: [20.83, 4.15], pane: [0.53, 6.37], deep: 16, screens },
  hxd1: { sill: [16.95, 0.8], head: [21.78, 2.9], pane: [0.74, 6.5], deep: 16, screens },
  hxd1d: { sill: [17.12, 2.4], head: [21.46, 5.8], pane: [0.5, 6.1], deep: 17, screens },
  ss1: { sill: [17.09, 1.4], head: [21.48, 1.75], pane: [0.52, 8], deep: 14 },
  ss8: { sill: [16.98, 1.8], head: [20.87, 3.75], pane: [1.49, 7.3], deep: 20 },
  ss9: { sill: [17.03, 2.3], head: [21.4, 5], pane: [0.72, 7.17], deep: 24 },
  df4b: DF4B,
  df4bk: DF4B,
  df4d: DF4D,
  df4dh: DF4D,
  df11: { sill: [18.25, 1.7], head: [22.3, 3.6], pane: [0.83, 7.83], deep: 14 },
  df11g: { sill: [17.6, 2.7], head: [21.4, 4.9], pane: [0.6, 8], deep: 14 },
  ef65: { sill: [17.6, 0.15], head: [21.3, 0.65], pane: [0.7, 8.8], deep: 14 },
  ef81: { sill: [17.85, 0.1], head: [21.35, 0.55], pane: [0.85, 9.6], deep: 14 },
  ef210: { sill: [16.6, 0.7], head: [21.4, 1.8], pane: [0.35, 9.2], deep: 14, screens },
  dd51: DD51,
  hokutosei: DD51,
  br103: { sill: [18.08, 2.3], head: [21.2, 4], pane: [0.15, 5.9], deep: 15, half: 7.8, crown: 6.8, right: true },
  glacier: { sill: [13.9, 1.3], head: [19.5, 4.2], pane: [0, 7.9], deep: 14, half: 8.2, crown: 7.4, screens },
  croc: { sill: [18.74, 10.4], head: [21.6, 10.4], pane: [1.81, 5.59], deep: 21, half: 8.2, from: 9 },
  gg1: { sill: [20.8, 40.2], head: [24.6, 42.7], pane: [6.35, 8.9], deep: 59, half: 9, crown: 8, out: 7, right: true, from: 38 },
  f7: { sill: [22, 9.6], head: [25.1, 11.9], pane: [0.95, 8], deep: 26, half: 8.8, crown: 7.2, right: true },
  p42: { sill: [21.7, 5.5], head: [24.5, 8], pane: [0.5, 7.3], deep: 18.3, half: 8.4, crown: 7.2, right: true, glass: ['#20272c'], screens },
  sd70: { sill: [24.05, 11.5], head: [26.82, 11.5], pane: [0.78, 8.74], deep: 27, half: 9.2, right: true, screens, from: 10.9 },

  '485': { sill: [22.3, 15], head: [25.6, 19.5], pane: [0.3, 6.9], deep: 29, half: 6.8, crown: 5.8, glass: [DARK_PANE] },
  '583': { sill: [21.7, 2.1], head: [25.3, 8.3], pane: [0.3, 8.6], deep: 17, half: 8.4, crown: 6, glass: [DARK_PANE] },
  '285': { sill: [20.9, 0.9], head: [24.6, 5.4], pane: [0.2, 8], deep: 15, half: 8.4, crown: 6, screens },
  e353: { sill: [22.2, 1.4], head: [25.9, 6.7], pane: [0.1, 4.9], deep: 14, half: 7, crown: 5, glass: [PALE_PANE], screens },
  rapit: { sill: [16.8, 7.2], head: [21.4, 9], pane: [0.5, 6], deep: 24, half: 7, crown: 5.4, glass: ['#a9b6b6'], thick: 7 },
  mei7000: { sill: [23.2, 22], head: [25.9, 24], pane: [0, 4.2], deep: 31, half: 5.4, crown: 4.2, from: 20 },
  '885': { sill: [15.2, 6.5], head: [22.4, 16.8], pane: [0, 6.6], deep: 28, half: 7.4, crown: 5.4, glass: [PALE_PANE], thick: 3, screens },
  '103': { sill: [14.35, 0.2], head: [18.9, 0.5], pane: [0, 7.85], deep: 11 },
  '115': { sill: [17.15, 0.4], head: [20.8, 0.8], pane: [3.55, 9], deep: 11 },
  e235: { sill: [14.7, 0.3], head: [20.9, 0.4], pane: [0, 8.8], deep: 11.5, screens },
  e233: { sill: [16, 0.5], head: [20.7, 1.7], pane: [0, 9.2], deep: 11.5, screens },
  metro1000: { sill: [11.7, 0.4], head: [19.8, 0.9], pane: [0, 7.9], deep: 10.5, half: 8, screens },
  hankyu1000: { sill: [14, 0.4], head: [19.6, 1], pane: [3.9, 7.9], deep: 11.5, half: 8.4, screens },
  keikyu2100: { sill: [13.9, 0.3], head: [22.4, 2.4], pane: [0, 8.1], deep: 11, half: 8.5, crown: 7.4 },
  enoden300: { sill: [12.75, 0.6], head: [17.95, 0.8], pane: [0, 6.7], deep: 9, half: 7.2 },
  tama: { sill: [13.45, 0.3], head: [19.6, 0.6], pane: [2.6, 8.2], deep: 11, half: 8.2 },
  kiha40: { sill: [17, 0.4], head: [20.9, 0.8], pane: [3.6, 9.2], deep: 11.5 },
  kiha58: { sill: [16.15, 0.3], head: [19.72, 0.5], pane: [3.3, 8.95], deep: 9 },
  kiha85: { sill: [13.3, 1.4], head: [19.6, 6.4], pane: [0, 7.5], deep: 17 },
  dc01: { sill: [11.6, 0.6], head: [20.6, 1.5], pane: [3, 7.3], deep: 12, half: 8 },
  sfm04: { sill: [10.85, 0.3], head: [17.5, 2.3], pane: [0, 5.9], deep: 12, half: 7.4, crown: 6, screens },

  s0: ROUND,
  s200: ROUND,
  s100: { sill: [21.2, 22], head: [24.6, 27.4], pane: [0.2, 6.6], deep: 36, half: 7.4, crown: 5.6, glass: [PANE] },
  s300: { sill: [18, 16], head: [20.6, 23], pane: [0.42, 6.4], deep: 30, half: 7.4, crown: 6.2, glass: ['#44565e', '#3d4c53'] },
  s500: { sill: [16, 27], head: [22, 50], pane: [0, 3.4], deep: 56, half: 4.6, crown: 3, screens },
  e2: { sill: [16.2, 17.4], head: [19.1, 23.9], pane: [0, 4], deep: 31, half: 6, crown: 4.6, glass: ['#3f5560', '#56707c'], screens },
  e4: { sill: [16.1, 22], head: [18.2, 26.3], pane: [0, 3.6], deep: 35, half: 6.4, crown: 4.8, glass: [PANE], screens },
  s700: S700,
  s923: S700,
  s800: { sill: [17.5, 31.2], head: [20, 39.5], pane: [0, 4], deep: 46, half: 6, crown: 5, glass: [PANE], screens },
  n700: { sill: [16, 28], head: [19.4, 36.8], pane: [0, 4], deep: 43, half: 5.4, crown: 3.6, screens },
  n700s: { sill: [16.3, 26], head: [19.3, 33.4], pane: [0, 2.7], deep: 41, half: 5.2, crown: 3.6, glass: ['#2b4246', '#242b30'], screens },
  e5: { sill: [15.3, 37.9], head: [18.8, 46.8], pane: [0, 4.5], deep: 53, half: 5.2, crown: 4.2, glass: [PANE], screens },
  e6: { sill: [14.1, 24.5], head: [19.7, 37.1], pane: [0, 4.5], deep: 43, half: 5.2, crown: 4, glass: [PANE], screens },
  e7: { sill: [16.7, 19.5], head: [19.6, 27.1], pane: [0, 5.8], deep: 37, half: 6.6, crown: 5.4, glass: [PANE], screens },
  e8: { sill: [14.4, 15.4], head: [17.8, 23.3], pane: [0, 2.9], deep: 31, half: 4.8, crown: 3.6, glass: ['#4e6a74', '#3a464c'], screens },

  crh2a: { sill: [16.2, 17.4], head: [18.8, 23.8], pane: [0, 4.2], deep: 32, half: 6, crown: 4.8, glass: ['#5b6d74'], screens },
  crh380a: { sill: [16.4, 26.5], head: [20.7, 39.4], pane: [0, 4.7], deep: 46, half: 5.4, crown: 4.2, glass: ['#5b6d74'], screens },
  crh380b: { sill: [14.9, 8], head: [18.5, 15.2], pane: [0, 5.2], deep: 24, half: 6.4, crown: 5.4, glass: ['#4a5f69'], screens },
  crh5a: { sill: [16.2, 20.9], head: [20.9, 27.6], pane: [0, 5.1], deep: 42, half: 6.8, crown: 5.4, glass: ['#5b727b'], screens },
  cr200j: { sill: [17.4, 12.3], head: [22.2, 19.6], pane: [0, 5.5], deep: 31, half: 7.2, crown: 5.6, glass: ['#8498a0'], screens },
  cr200jc: { sill: [16.9, 11.8], head: [22.4, 18.4], pane: [0, 6], deep: 29, half: 7.2, crown: 5.8, glass: ['#6f838d'], screens },
  cr300af: { sill: [15.3, 11.3], head: [20.8, 24.3], pane: [0, 4.8], deep: 34, half: 6, crown: 4.6, glass: ['#53666f'], screens },
  cr300bf: { sill: [15, 11.3], head: [18.8, 19.1], pane: [0, 5.5], deep: 32, half: 6.2, crown: 5, glass: ['#53666f'], screens },
  cr400af: { sill: [14.6, 17.2], head: [20.6, 33.5], pane: [0, 4.5], deep: 44, half: 5.4, crown: 4.4, glass: ['#53666f'], screens },
  cr400bf: { sill: [14.4, 12.1], head: [19.9, 26.2], pane: [0, 5.4], deep: 36, half: 6, crown: 4.8, glass: ['#4f636c', '#56646a'], screens },
  cr400afz: { sill: [14, 16.6], head: [20.8, 34.6], pane: [0, 5.1], deep: 50, half: 5.6, crown: 4.4, glass: ['#566a73'], screens },
  cr400bfz: { sill: [14.8, 15.7], head: [20.1, 30.2], pane: [0, 5.5], deep: 40, half: 5.8, crown: 4.6, glass: ['#566a73'], screens },

  tgvpse: { sill: [16.5, 15.5], head: [18.9, 21], pane: [0.92, 6.2], deep: 29, half: 7.4, crown: 6, glass: ['#20272c'] },
  e373: { sill: [16.1, 10.4], head: [20.7, 18.5], pane: [0, 3.2], deep: 27, half: 6.4, crown: 5, glass: ['#20272c'], screens },
  ice1: { sill: [15.78, 8.8], head: [19.6, 13.7], pane: [0.42, 6.4], deep: 25, half: 7.6, crown: 6.4, glass: ['#5d7078'], screens },
  hst: { sill: [16.95, 6.8], head: [20.72, 10.3], pane: [0, 5.24], deep: 20, half: 7.4 },
  acela: { sill: [16.95, 9.3], head: [21.25, 16.1], pane: [0.5, 5.3], deep: 31, half: 7, crown: 5.6, right: true, screens },
};

/** From the sill down to the floor, which is no lower than that of any other vehicle, and up to the cushions of the chairs. */
const [DOWN, LOWEST, SEAT] = [6.6, 8.8, 3.3];
/** Half the width inside, if nothing else is said, and how far under the ceiling the walls lean in. */
const [HALF, LEAN] = [8.6, 0.8];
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
const STEEL = paint('#b9bdbe', 'bare');
const BRASS = paint('#c79a45', 'bare');
const COPPER = paint('#a5633c', 'bare');
const WOOD = paint('#6a4a30', 'bare');
/** What is on the dials and the screens, which are lit from inside. */
const DIAL = paint('#f0e3b4', 'inner');
const [SCREEN, GAUGE, WARNING] = [paint('#3f8fd6', 'inner'), paint('#bfe6f5', 'inner'), paint('#7fe08a', 'inner')];
const GLOW = paint('#ff8a3c', 'inner');

/** The ends that have one: 1 is the front. */
export const endsOf = (id: string): readonly (1 | -1)[] => (SINGLE_CABS.includes(id) ? [1] : [1, -1]);
type Place = (d: number, y: number, a: number) => [number, number, number];
/** From what is d behind an end, y up and a to the right of whoever drives from there. */
const placeIn = (long: number, e: 1 | -1): Place => (d, y, a) => [e * (long / 2 - d), y, e * a];
const floorOf = ({ sill: [sill] }: Cabin): number => Math.max(sill - DOWN, LOWEST);
/** How far out either seat is. */
const outOf = ({ out, half = HALF }: Cabin): number => out ?? Math.min(OUT, half * 0.47);
/** How far back the lamp is, and how high. */
const lampOf = ({ head: [head, d1], deep }: Cabin): [d: number, y: number] => [(d1 + Math.min(deep, d1 + 14)) / 2 + 0.6, head];

/** How near the walls anything in there may come, and how fine the grid is on which they are measured. */
const [CLEAR, MESH] = [0.45, 0.5];
/** How far a body goes from the middle to the sides at x and y, as far as its cab reaches: that is what its nose leaves of the room. */
function roomIn(body: THREE.Object3D, x0: number, x1: number): (x: number, y: number) => number {
  const [wide, high] = [Math.ceil((x1 - x0) / MESH) + 1, 80];
  const most = new Float32Array(wide * high);
  const corner = [0, 1, 2].map(() => new THREE.Vector3());
  const measure = (): void => {
    const [a, b, c] = corner;
    if (Math.max(a.z, b.z, c.z) <= 0 || Math.max(a.x, b.x, c.x) < x0 || Math.min(a.x, b.x, c.x) > x1) return;
    const all = (b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y);
    if (Math.abs(all) < 1e-7) return;
    for (let i = Math.max(Math.ceil((Math.min(a.x, b.x, c.x) - x0) / MESH), 0); i < wide && x0 + i * MESH <= Math.max(a.x, b.x, c.x); i++) {
      const x = x0 + i * MESH;
      for (let j = Math.max(Math.ceil(Math.min(a.y, b.y, c.y) / MESH), 0); j < high && j * MESH <= Math.max(a.y, b.y, c.y); j++) {
        const y = j * MESH;
        const u = ((x - a.x) * (c.y - a.y) - (c.x - a.x) * (y - a.y)) / all;
        const v = ((b.x - a.x) * (y - a.y) - (x - a.x) * (b.y - a.y)) / all;
        if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) continue;
        most[i * high + j] = Math.max(most[i * high + j], a.z + u * (b.z - a.z) + v * (c.z - a.z));
      }
    }
  };
  const glass = (body.userData.glass as number[] | undefined) ?? [];
  for (let i = 0; i < glass.length; i += 9) {
    corner.forEach((one, k) => one.fromArray(glass, i + 3 * k));
    measure();
  }
  const shell = body.children[0];
  // there is none when a vehicle is made once more for the sake of its drawings alone
  if (shell instanceof THREE.Mesh && shell.geometry.attributes.position) {
    const { index, attributes: { position } } = shell.geometry as THREE.BufferGeometry;
    for (let i = 0; i < (index ?? position).count; i += 3) {
      corner.forEach((one, k) => one.fromBufferAttribute(position, index ? index.getX(i + k) : i + k));
      measure();
    }
  }
  const at = (i: number, j: number): number => (i >= 0 && i < wide && j >= 0 && j < high ? most[i * high + j] : 0);
  return (x, y) => {
    const [i, j] = [(x - x0) / MESH, y / MESH];
    const [i0, j0] = [Math.floor(i), Math.floor(j)];
    return Math.max(Math.min(at(i0, j0), at(i0 + 1, j0), at(i0, j0 + 1), at(i0 + 1, j0 + 1)) - CLEAR, 0);
  };
}

/** Whether it is a fast train of a kind whose driver has one seat in the middle with screens all round. The first ones had dials, like any other. */
export const isRound = (type: TrainType): boolean => streamlined(type) && type.since > 1995;

/** The head of whoever drives is so far above the cushion, with the cap, and has so much room beside it. */
const [TALL, ROOMY] = [6.2, 1];
/** How far back the seat in the middle of a long nose is: there is room for a head over it. */
function seatOf(cabin: Cabin, long: number, e: 1 | -1, room: (x: number, y: number) => number): number {
  const { sill: [, d0], deep } = cabin;
  let d = d0 + BACK;
  while (d < deep - 4 && room(e * (long / 2 - d), floorOf(cabin) + SEAT + TALL) < ROOMY) d += 0.5;
  return d;
}

/** The same with one seat in the middle, d behind the front, and five screens in an arc before it. */
function furnishRound(kit: Assembly, cabin: Cabin, long: number, e: 1 | -1, d: number): void {
  const { sill: [sill, d0], head: [head, d1], deep, half = HALF, crown = half - LEAN } = cabin;
  const at = placeIn(long, e);
  const floor = floorOf(cabin);
  const block = (colour: Paint, [da, db]: [number, number], [ya, yb]: [number, number], [a, b]: [number, number]): void =>
    void kit.add(colour, box(db - da, yb - ya, b - a, ...at((da + db) / 2, (ya + yb) / 2, (a + b) / 2)));
  const near = d - 6.4;
  block(WALL, [d1 + 1.4, deep], [head + 0.6, head + 0.8], [-crown, crown]);
  block(WALL, [deep - 0.3, deep], [floor, head - 1.2], [-half, half]);
  block(WALL, [deep - 0.3, deep], [head - 1.2, head + 0.7], [-crown, crown]);
  block(DOOR, [deep - 0.45, deep - 0.3], [floor, head - 0.6], [-1.9, 1.9]);
  // from the glass to the screens it is black, and narrow between the headlights
  const top = Math.min(sill - 0.4, floor + SEAT + 2.6);
  block(BLACK, [d0 + 1, near - 0.6], [top - 0.25, top], [-2.1, 2.1]);
  for (let i = -2; i <= 2; i++) {
    const a = (i * 33 * Math.PI) / 180;
    const turned = (wide: number, high: number, thick: number, r: number, y: number): THREE.BufferGeometry =>
      box(thick, high, wide).rotateY(-a).translate(r * Math.cos(a), y, r * Math.sin(a)).rotateY(e > 0 ? 0 : Math.PI).translate(...at(d, 0, 0));
    kit.add(BLACK, turned(2.9, 1.9, 0.25, 4.6, top + 0.35)).add([SCREEN, GAUGE, SCREEN, GAUGE, WARNING][i + 2], turned(2.3, 1.3, 0.06, 4.42, top + 0.4));
    kit.add(GREY, turned(2.9, 0.3, 1.9, 3.9, top - 0.75), turned(3, top - 0.9 - floor, 0.3, 4.7, (top - 0.9 + floor) / 2));
    // a thin line of light along the upper edge, which is all of it that is seen from in front
    kit.add([GAUGE, WARNING][Math.abs(i) % 2], turned(1.6, 0.08, 0.2, 4.55, top + 1.34));
  }
  const chair = (x: number, z: number): void => {
    kit.add(BLACK, rod(0.45, SEAT - 0.6, 'y', ...at(x, floor + (SEAT - 0.6) / 2, z), 8));
    kit.add(CLOTH, box(2.8, 0.7, 2.8, ...at(x, floor + SEAT - 0.4, z)), box(0.6, 4.4, 2.5, ...at(x + 1.6, floor + SEAT + 1.9, z)), box(0.55, 0.9, 1.5, ...at(x + 1.65, floor + SEAT + 4.5, z)));
  };
  chair(d, 0);
  const [dl, y] = lampOf(cabin);
  kit.add(LAMP, rod(0.9, 0.25, 'y', ...at(dl, y + 0.45, 0), 14));
}

/** The floor, from under the windscreen to the wall behind and out to the sides of the body everywhere. With any gap in it one sees the track from above, lit by the lamp in there. */
function ground(kit: Assembly, cabin: Cabin, long: number, e: 1 | -1, room: (x: number, y: number) => number, most: number): void {
  const { sill: [, d0], deep } = cabin;
  const at = placeIn(long, e);
  const floor = floorOf(cabin);
  // under a front that stands nearly upright it ends behind that
  const front = Math.max(d0 - 0.6, 0.3);
  const parts = Math.ceil((deep - front) / 1.2);
  const edge = Array.from({ length: parts + 1 }, (_, i) => {
    const d = front + ((deep - front) * i) / parts;
    return [d, Math.min(room(at(d, 0, 0)[0], floor) + CLEAR, most) - 0.05] as const;
  });
  for (const [i, [d, a]] of edge.slice(1).entries()) {
    const [before, wide] = edge[i];
    const plan = [[before, -wide], [before, wide], [d, a], [d, -a]].map(([x, z]): [number, number] => [e * (long / 2 - x), e * z]);
    kit.add(FLOOR, slab(plan, floor - 0.3, floor));
  }
}

function furnish(kit: Assembly, cabin: Cabin, long: number, e: 1 | -1): void {
  const { sill: [sill, d0], head: [head, d1], deep, screens, half = HALF, crown = half - LEAN, through } = cabin;
  const at = placeIn(long, e);
  const floor = floorOf(cabin);
  const out = outOf(cabin);
  const block = (colour: Paint, [da, db]: [number, number], [ya, yb]: [number, number], [a, b]: [number, number]): void =>
    void kit.add(colour, box(db - da, yb - ya, b - a, ...at((da + db) / 2, (ya + yb) / 2, (a + b) / 2)));
  if (!through) {
    block(WALL, [d1 + 1.4, deep], [head + 0.6, head + 0.8], [-crown, crown]);
    // the wall behind, a door in it, a cupboard, and what puts out a fire
    block(WALL, [deep - 0.3, deep], [floor, head - 1.2], [-half, half]);
    block(WALL, [deep - 0.3, deep], [head - 1.2, head + 0.7], [-crown, crown]);
    block(DOOR, [deep - 0.45, deep - 0.3], [floor, head - 0.6], [-1.9, 1.9]);
    block(BLACK, [deep - 0.5, deep - 0.45], [sill - 0.4, head - 1.2], [-1, 1]);
    block(screens ? GREY : GREEN, [deep - 2.4, deep - 0.3], [floor, sill + 1.4], [Math.min(3.2, half - 2.6), half - 0.3]);
    kit.add(RED, rod(0.5, 2.6, 'y', ...at(deep - 1, floor + 1.5, -3.2), 10));
  }
  // the desk, higher in front of the glass, and what there is to be read on it
  const desk = screens ? GREY : GREEN;
  block(desk, [d0 + 0.9, d0 + 2.6], [floor, sill - 0.3], [-half, half]);
  block(desk, [d0 + 2.6, d0 + 4.9], [sill - 3.2, sill - 1.9], [-half, half]);
  const each = Math.min(1, out / 3.3);
  for (const s of SIDES) {
    if (screens) {
      // a screen that leans towards the driver is seen from in front over the edge of the desk as well
      for (const k of [-1.7, 1.7]) {
        const z = s * out + k * each;
        kit.add(BLACK, box(0.3, 2, 2.9 * each, ...at(d0 + 2.8, sill - 0.5, z))).add(SCREEN, box(0.06, 1.6, 2.5 * each, ...at(d0 + 2.98, sill - 0.5, z)));
        kit.add(GAUGE, k < 0 ? rod(0.5 * each, 0.05, 'x', ...at(d0 + 3.03, sill - 0.45, z - 0.3 * each), 16) : box(0.05, 0.16, 1.7 * each, ...at(d0 + 3.03, sill - 0.1, z)));
        kit.add(WARNING, box(0.05, 0.22, 0.5 * each, ...at(d0 + 3.03, sill - 0.95, z + 0.6 * each)));
      }
    } else for (const k of [-2, 0, 2]) kit.add(BLACK, rod(0.82 * each, 0.3, 'x', ...at(d0 + 2.75, sill - 0.9, s * out + k * each), 14)).add(DIAL, rod(0.68 * each, 0.06, 'x', ...at(d0 + 2.94, sill - 0.9, s * out + k * each), 14));
    // a row of lamps on top of the desk, which are seen through the windscreen
    for (let i = 0; i < 5; i++) kit.add(screens ? [GAUGE, WARNING][i % 2] : DIAL, box(0.3, 0.1, 0.34, ...at(d0 + 1.5, sill - 0.26, s * out + (i - 2) * 0.62 * each)));
    // the chair, and a lever beside each hand
    const x = d0 + BACK;
    kit.add(BLACK, rod(0.35, SEAT - 0.6, 'y', ...at(x, floor + (SEAT - 0.6) / 2, s * out), 8));
    kit.add(CLOTH, box(2.8, 0.7, 2.8, ...at(x, floor + SEAT - 0.4, s * out)), box(0.6, 4.6, 2.7, ...at(x + 1.6, floor + SEAT + 2, s * out)));
    kit.add(s < 0 ? RED : BLACK, bar(at(d0 + 4.2, sill - 1.9, s * out + 2.3 * each), at(d0 + 4.5, sill - 0.6, s * out + 2.3 * each), 0.24));
  }
  const [d, y] = lampOf(cabin);
  kit.add(LAMP, rod(0.9, 0.25, 'y', ...at(d, y + 0.45, 0), 14));
}

/** The same behind the boiler of a steam engine: its rear wall with all that is on it, a floor of boards, and two seats. */
function hearth(kit: Assembly, { front, rear: end, half, floor, eaves, axis, r, right }: Footplate): void {
  const rear = end + 0.3;
  const s = right ? 1 : -1;
  const x = front - 0.6;
  kit.add(WOOD, box(front - rear, 0.3, 2 * half - 0.8, (front + rear) / 2, floor - 0.15, 0));
  kit.add(BLACK, rod(r, 0.9, 'x', x, axis, 0, 32), box(1.4, Math.max(axis - r * 0.5 - floor, 1), 1.5 * r, x + 0.2, (axis - r * 0.5 + floor) / 2, 0));
  // the door of the fire, with its glow round the edge, and the gauges over it
  const door = Math.max(floor + 2, axis - r * 0.72);
  kit.add(GLOW, rod(1.45, 0.1, 'x', x - 0.5, door, 0, 20)).add(GREY, rod(1.25, 0.3, 'x', x - 0.65, door, 0, 20));
  for (const [a, h, size] of [[-1.5, 0.62, 0.85], [0.6, 0.7, 0.7], [2.3, 0.55, 0.6]] as const) {
    const at: [number, number, number] = [x - 0.85, axis + r * h, -s * a];
    kit.add(BRASS, rod(size, 0.5, 'x', ...at, 18)).add(DIAL, rod(size * 0.8, 0.08, 'x', at[0] - 0.28, at[1], at[2], 18));
  }
  for (const a of [-1, 1]) kit.add(BRASS, rod(0.16, 2.4, 'y', x - 0.8, axis + r * 0.1, a * 1.9, 8)).add(DIAL, rod(0.1, 1.7, 'y', x - 0.95, axis + r * 0.1, a * 1.9, 8));
  for (const a of [-0.72, -0.4, 0.45, 0.75]) kit.add(COPPER, rod(0.17, r * 1.1, 'y', x - 0.62, axis - r * 0.05, a * r, 8));
  // the lever for the steam across it, and a red wheel before the driver
  kit.add(STEEL, bar([x - 1, axis + r * 0.42, s * 0.6], [x - 1.3, axis + r * 0.3, s * r * 0.75], 0.24));
  kit.add(RED, ring(1.3, x - 2.2, axis - r * 0.15, s * r * 0.82), bar([x - 2.2, axis - r * 0.15, s * r * 0.82], [x - 0.5, axis - r * 0.15, s * r * 0.82], 0.24));
  for (const side of SIDES) {
    const z = side * (half - 2.2);
    kit.add(CLOTH, box(2.6, 0.6, 2.4, front - 6.4, floor + SEAT - 0.35, z)).add(BLACK, rod(0.3, SEAT - 0.6, 'y', front - 6.4, floor + (SEAT - 0.6) / 2, z, 8));
  }
  kit.add(LAMP, rod(0.7, 0.3, 'y', front - 5, eaves + 1.5, 0, 14));
}
/** A hand wheel that looks backwards. */
const ring = (r: number, x: number, y: number, z: number): THREE.BufferGeometry => new THREE.TorusGeometry(r, 0.16, 6, 20).rotateY(Math.PI / 2).translate(x, y, z);

const nameOf = (id: string, long: number, e: 1 | -1): string => `cab-${id}-${long}${e < 0 ? AT_REAR : ''}`;
/** How long the vehicles of a type are that are driven from, of which there may be two kinds. */
const longOnes = (type: TrainType): number[] => [...new Set([type.cars.min, type.cars.usual, type.cars.max].flatMap((count) => type.units(count)).filter(({ model }) => hasDriver(type, plainModel(model))).map(({ length }) => length))];
for (const id of OPEN_CABS) {
  const [cabin, plate] = [CABINS[id], FOOTPLATES[id]];
  for (const long of longOnes(trainType(id))) for (const e of endsOf(id)) {
    if (cabin) {
      const [d, y] = lampOf(cabin);
      lampsOfRoom(nameOf(id, long, e), SIDES.map((s) => placeIn(long, e)(d, y + 0.1, s * Math.min(2.5, outOf(cabin)))), { hue: '#ffd596', each: 0.95, shaded: streamlined(trainType(id)) });
    } else lampsOfRoom(nameOf(id, long, e), SIDES.map((s) => [plate.front - 5, plate.eaves + 1, s * 3] as const), { hue: '#ffc983', each: 0.95 });
  }
}

/** From where to where along a vehicle its cab is, as far as glass is left out there. */
export function cabReach(id: string, long: number): readonly [from: number, to: number] {
  const [cabin, plate] = [CABINS[id as OpenCab], FOOTPLATES[id]];
  // what is in front of the windscreen on a long nose, like the joints round the cover of a coupler, gets none of the light in there
  const from = cabin?.from ?? (cabin && cabin.sill[1] > 6 ? cabin.sill[1] - 3 : -2);
  if (cabin) return [long / 2 - cabin.deep, long / 2 - from];
  return [plate.rear - 1.5, plate.front + 0.15];
}

/** What has to be taken away from a vehicle for one to look into it. */
export function cutOf(id: string, long: number): Openings {
  const [cabin, plate] = [CABINS[id as OpenCab], FOOTPLATES[id]];
  const reach = cabReach(id, long)[0] - 1;
  return cabin ? { glass: cabin.glass, tinted: streamlined(trainType(id)), thick: cabin.thick, reach } : { reach, wall: [...plate.beside, plate.half], ...(!plate.skewed && { front: [plate.front + 0.1, ...plate.ahead] as const }) };
}

/** What is in the cabs of a vehicle that is so long, each by itself, and somebody to drive in each of them, or nothing if one cannot look in. Only whoever is in the cab that leads is ever to be seen. */
export function cabinsOf(id: string, long: number, body: THREE.Object3D): THREE.Mesh[] {
  const [cabin, plate] = [CABINS[id as OpenCab], FOOTPLATES[id]];
  if (!isCabOpen(trainType(id))) return [];
  const old = trainType(id).since < 1950;
  const look = { ...CREW.driver, moustache: old };
  const round = !!cabin && isRound(trainType(id));
  const wide = Math.min(...trainType(id).units(trainType(id).cars.min).map(({ width }) => width));
  return endsOf(id).flatMap((e) => {
    const ends = cabin ? [long / 2 - cabin.deep - 1, long / 2 - cabin.sill[1] + 1].map((x) => e * x) : [];
    const room = cabin ? roomIn(body, Math.min(...ends), Math.max(...ends)) : null;
    const middle = round ? seatOf(cabin, long, e, room!) : 0;
    return [
    roomOf(nameOf(id, long, e), (kit) => {
      if (!cabin) return hearth(kit, plate);
      if (round) furnishRound(kit, cabin, long, e, middle);
      else furnish(kit, cabin, long, e);
      kit.within(room!);
      ground(kit, cabin, long, e, room!, wide / 2);
    }),
    roomOf(`${nameOf(id, long, e)}folk`, (kit) => {
      if (round) person(kit, look, placeIn(long, e)(middle + 0.2, floorOf(cabin) + SEAT, 0), e > 0 ? 0 : Math.PI, SEAT, true);
      else if (cabin) person(kit, look, placeIn(long, e)(cabin.sill[1] + BACK + 0.2, floorOf(cabin) + SEAT, (cabin.right ? 1 : -1) * outOf(cabin)), e > 0 ? 0 : Math.PI, SEAT, true);
      else person(kit, look, [plate.front - 6.2, plate.floor + SEAT, (plate.right ? 1 : -1) * (plate.half - 2.2)], 0, SEAT, true);
    }),
    ];
  });
}
