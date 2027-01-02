import * as THREE from 'three';
import { type TrainType, type Unit, coachIn, streamlined } from '../../data/trains';
import { Assembly, bar, box, rod } from '../drawing/build';
import { DEAD_INK, INK, paint } from '../drawing/ink';
import { type Point, SIDES, drawn, pierced } from './china/engines';
import { backhead } from './europe/ivh';
import { seatsBehind } from './china/coaches';
import { seatsOfAF } from './china/cr400af';
import { SALOONS } from './europe/rheingold';
import { Car, setCabLamp, setFire, slabUp } from './kit';

/**
 * The places inside a train that one can look out from: the driver's cab, and
 * the saloon of a coach that has one. What is in a cab is only there while
 * somebody sits in it. The cab of the IV h is a real one. Other steam engines
 * get a back wall of the boiler, a floor and walls inside their closed cabs,
 * and look past their own boiler. All the rest get a desk with what belongs to
 * their time, and their own shell is left out meanwhile, as nobody could see
 * it from there. These desks are of no type in particular.
 */

type Spot = readonly [x: number, y: number, z: number];

/** Where somebody can be inside a vehicle, in its own frame. */
export interface Room {
  /** The seats, the best one first. */
  seats: readonly Spot[];
  /** How far one can lean forwards, or back. */
  lean?: number;
  /** Where one can walk up and down between them: how high the eyes are then, from where to where, and how far beside the middle of the coach it is. */
  aisle?: { y: number; from: number; to: number; z?: number };
  /** How far up one looks at first, in radians, and how far round to the side that the seat is on. */
  pitch: number;
  yaw?: number;
  /** How much one sees at first, in degrees from top to bottom, if not as much as usual. */
  fov?: number;
  /** One can go as far back as one likes, and not only see more with a wider lens. */
  free?: boolean;
}

export interface Cab extends Room {
  /** What is put into the vehicle. */
  inside: THREE.Group | null;
  /** The vehicle itself is not drawn. */
  bare: boolean;
  /** Which vehicle it is in, if not the first. */
  vehicle?: number;
  /** The hand of its speedometer, which turns about its own x axis. */
  hand?: THREE.Object3D;
}

/** The outline of an opening from z0 to z1 and from y0 to y1, with round corners. */
function opening(z0: number, z1: number, y0: number, y1: number, r: number): Point[] {
  return [[z1 - r, y1 - r, 0], [z0 + r, y1 - r, 90], [z0 + r, y0 + r, 180], [z1 - r, y0 + r, 270]].flatMap(([z, y, from]) =>
    [0, 30, 60, 90].map((more): Point => {
      const a = ((from + more) * Math.PI) / 180;
      return [z + r * Math.cos(a), y + r * Math.sin(a)];
    }));
}

const BLACK = paint('#232527', 'bare');
const STEEL = paint('#b9bdbe', 'bare');
const RED = paint('#b2332b', 'bare');

// ---------------------------------------------------------------------------
// Cabs with a desk

interface Look {
  wall: string;
  desk: string;
  panel: string;
  /** So many millimetres that the windscreen leans back for each one upwards, and how far behind it the driver sits. */
  rake: number;
  back: number;
  /** Two panes with a post between them, or one. */
  panes: 1 | 2;
  /** Dials with hands, or screens. */
  screens: boolean;
  /** Where the panes begin beside the middle and where they end, how high they go, and half the width of the cab. */
  glass?: readonly [inner: number, outer: number, head: number];
  half?: number;
  /** How far out the eyes are, if not right behind the instruments. */
  out?: number;
  /** The driver sits on the right, as far as the best seat goes. */
  right?: boolean;
  /** The power is turned on with a large wheel, and not with a lever. */
  wheel?: boolean;
}

const LOOKS: Record<'old' | 'new' | 'fast', Look> = {
  old: { wall: '#9fb39c', desk: '#6f8378', panel: '#55665e', rake: 0.08, back: 9.2, panes: 2, screens: false },
  new: { wall: '#c9c7bd', desk: '#5d6468', panel: '#34383b', rake: 0.22, back: 9.6, panes: 2, screens: true },
  fast: { wall: '#cfccc2', desk: '#4b5157', panel: '#2b2f33', rake: 0.85, back: 12, panes: 1, screens: true },
};

/** Half the width inside, the floor, the lower and upper edge of the windows, and the ceiling. */
const [USUAL, FLOOR, SILL, BROW, CEILING] = [8.5, 8.4, 14.9, 20.7, 22.2];
/** How far out the driver sits, and how high the eyes are. */
const [OUT, EYES] = [3.9, 17.7];

/** A round instrument `r` in size at (x, y) on the board, white with marks round its edge. Its hand is left out if it has one that moves. */
function dial(kit: Assembly, x: number, y: number, r: number, points: number | null): void {
  kit.add(BLACK, rod(r * 1.14, 0.16, 'z', x, y, 0.06, 28));
  // it is lit from inside, or nobody could read it at night
  kit.add(paint('#dcd6bd', 'lamp'), rod(r, 0.05, 'z', x, y, 0.15, 28));
  for (let i = 0; i <= 10; i++) {
    const a = (225 - i * 27) * (Math.PI / 180);
    const at = (part: number): Spot => [x + r * part * Math.cos(a), y + r * part * Math.sin(a), 0.18];
    kit.add(BLACK, bar([...at(0.74)], [...at(0.92)], r * 0.06));
  }
  if (points !== null) kit.add(RED, bar([x, y, 0.2], [x + r * 0.7 * Math.cos(points), y + r * 0.7 * Math.sin(points), 0.2], r * 0.08));
  kit.add(BLACK, rod(r * 0.12, 0.1, 'z', x, y, 0.2, 12));
}

/** A screen that is on, with its middle at (x, y). Which of them it is tells what is on it. */
function screen(kit: Assembly, x: number, y: number, kind: 'speed' | 'list' | 'plan'): void {
  const [w, h] = [3.1, 2.15];
  kit.add(BLACK, box(w, h, 0.24, x, y, 0.08));
  const lit = (color: string, u: number, v: number, wide: number, high: number, off = 0): void => void kit.add(paint(color, 'lamp'), box(wide, high, 0.04, x + u, y + v, 0.21 + off));
  lit('#10243a', 0, 0, w - 0.3, h - 0.3);
  lit('#2f6ea8', 0, 0.78, w - 0.3, 0.2, 0.02);
  if (kind === 'speed') {
    kit.add(paint('#9fd6ef', 'lamp'), rod(0.72, 0.04, 'z', x - 0.45, y - 0.12, 0.23, 32));
    kit.add(paint('#10243a', 'lamp'), rod(0.64, 0.04, 'z', x - 0.45, y - 0.12, 0.245, 32));
    for (const [i, color] of ['#7fe08a', '#f2d35a', '#9fd6ef'].entries()) lit(color, 0.95, 0.4 - i * 0.5, 0.5, 0.26, 0.02);
  } else if (kind === 'list') {
    for (let i = 0; i < 5; i++) {
      lit('#b9dcee', -0.85, 0.45 - i * 0.3, 0.8, 0.09, 0.02);
      lit(i % 3 ? '#7fe08a' : '#f2d35a', 0.5, 0.45 - i * 0.3, 1.5 - ((i * 7) % 5) * 0.2, 0.13, 0.02);
    }
  } else {
    for (let i = 0; i < 6; i++) lit(i % 2 ? '#7fe08a' : '#9fd6ef', -1.1 + i * 0.44, -0.55 + (((i * 5) % 7) * 0.13) / 2, 0.26, 0.2 + ((i * 5) % 7) * 0.13, 0.02);
    lit('#f2d35a', 0, 0.48, 2.3, 0.05, 0.02);
  }
}

/** A chair that looks forwards: how far along, and how far out. */
function chair(kit: Assembly, x: number, z: number, up: number): void {
  const cloth = paint('#39465a', 'bare');
  const y = FLOOR + up;
  kit.add(BLACK, rod(0.35, 3, 'y', x, y + 1.5, z, 12), rod(1.3, 0.3, 'y', x, y + 0.15, z, 20));
  kit.add(cloth, box(3, 0.8, 3, x, y + 3.3, z), slabUp([[x - 1.4, y + 3.4], [x - 0.8, y + 3.4], [x - 1.5, y + 8], [x - 2, y + 8]], 1.4, z));
  for (const s of SIDES) kit.add(BLACK, box(2, 0.3, 0.4, x - 0.2, y + 5, z + s * 1.7));
}

/** The cab of anything without a boiler. Its windscreen stands at `front`, and all of it `up` higher than usual. */
function desk(look: Look, front: number, up: number, bare: boolean, eyes?: number): Cab {
  const { rake, back, panes, screens, half: HALF = USUAL, glass: [within, wide, HEAD] = [0.35, HALF - 0.9, BROW], out = OUT, right = false } = look;
  const TOP = HEAD + CEILING - BROW;
  const level = eyes ?? (HEAD < BROW ? (SILL + HEAD) / 2 : EYES);
  const kit = new Car();
  const [wall, top, board] = [paint(look.wall, 'bare'), paint(look.desk, 'bare'), paint(look.panel, 'bare')];
  const behind = -back - 5.5;
  const glass = (y: number): number => -rake * (y - SILL);
  // the front wall leans back, and the side walls meet it
  const holes = panes === 2 ? SIDES.map((s) => (s > 0 ? opening(within, wide, SILL, HEAD, 0.5) : opening(-wide, -within, SILL, HEAD, 0.5))) : [opening(-wide, wide, SILL, HEAD, 1.1)];
  const shear = (g: THREE.BufferGeometry): THREE.BufferGeometry => {
    const { position } = g.attributes;
    for (let i = 0; i < position.count; i++) position.setX(i, position.getX(i) + glass(position.getY(i)));
    g.computeVertexNormals();
    return g;
  };
  kit.add(wall, shear(drawn([[-HALF, FLOOR], [HALF, FLOOR], [HALF, TOP], [-HALF, TOP]], -0.2, 0.2, holes.map((hole) => [...hole].reverse()))));
  const ahead = glass(HEAD) - 3;
  for (const s of SIDES) {
    const outline: Point[] = [[behind, FLOOR], [glass(FLOOR), FLOOR], [glass(TOP), TOP], [behind, TOP]];
    kit.add(wall, pierced(outline, [opening(-back - 2.2, Math.min(ahead + 1.6, -back + 4.6), SILL + 0.4, HEAD - 0.1, 0.5).reverse()], 0.16, s * HALF));
    kit.add(top, box(back + 2, 0.4, 0.8, -back / 2 - 2.5, SILL - 0.1, s * (HALF - 0.5)));
  }
  kit.add(paint('#4c4a46', 'bare'), box(-behind + 7, 0.3, 2 * HALF, behind / 2 + 3, FLOOR - 0.15, 0));
  kit.add(paint('#dedace', 'bare'), box(glass(TOP) - behind + 0.4, 0.3, 2 * HALF, (glass(TOP) + behind) / 2, TOP, 0), box(0.3, TOP - FLOOR, 2 * HALF, behind, (TOP + FLOOR) / 2, 0));
  kit.add(board, box(0.2, 11, 4, behind + 0.2, FLOOR + 5.5, 0), box(1.2, 0.7, 2 * HALF - 1, glass(HEAD) - 0.9, HEAD + 0.5, 0)); // a door, and the blinds rolled up
  // The desk: a shelf under the windscreen, a board that leans towards the driver, and a top for the hands.
  const [far, high, near, low] = [-1.5, SILL + 0.1, -3.3, SILL - 1.9];
  kit.add(top, slabUp([[near - 2, FLOOR], [3, FLOOR], [3, SILL - 0.35], [far, SILL - 0.35], [near, low], [near - 2.2, low - 0.25], [near - 2.2, low - 0.8], [near - 2, low - 0.9]], HALF - 0.2));
  kit.add(board, slabUp([[far + 0.5, SILL - 0.4], [far, high], [near, low], [near + 0.5, low - 0.2]], HALF - 0.6));
  // what is on the board, drawn upright and then leaned against it. Its x runs to the driver's right
  const on = new Assembly();
  const slope = new THREE.Vector3(far - near, high - low, 0);
  const tall = slope.length();
  slope.normalize();
  const middle = new THREE.Vector3((far + near) / 2, (high + low) / 2, -OUT);
  const place = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), slope, new THREE.Vector3(-slope.y, slope.x, 0)).setPosition(middle);
  const speedAt: Point = screens ? [-0.45, -0.12] : [-0.95, 0.05];
  if (screens) {
    screen(on, 0, 0, 'speed');
    screen(on, -3.25, 0, 'list');
    screen(on, 3.3, 0, 'plan');
    dial(on, 5.9, 0.25, 0.62, 2.2);
    dial(on, 7.5, 0.25, 0.62, 2.6);
  } else {
    dial(on, speedAt[0], speedAt[1], 0.98, null);
    for (const [i, x] of [-3.1, 1.1, 2.75].entries()) dial(on, x, 0.12, 0.72, 2.9 - i * 0.55);
    for (const [i, x] of [5.3, 6.6, 7.9].entries()) dial(on, x, 0.25, 0.52, 2.2 - i * 0.3);
  }
  for (let i = 0; i < 9; i++) on.add(paint(['#e8c24a', '#d8493b', '#7fc98a'][i % 3], i % 4 === 1 ? 'lamp' : 'bare'), rod(0.13, 0.16, 'z', 4.9 + i * 0.42, -tall / 2 + 0.28, 0.1, 10));
  kit.include(on, place);
  // the lever for the power on the left, that for the brake on the right, and a row of switches
  const handle = (z: number, lean: number, knob: typeof RED): void => {
    const foot: Spot = [near - 1, low - 0.05, z];
    kit.add(BLACK, box(1.9, 0.5, 0.8, foot[0], foot[1], z));
    kit.add(STEEL, bar([foot[0], foot[1] + 0.2, z], [foot[0] + lean, foot[1] + 1.5, z], 0.2));
    kit.add(knob, rod(0.24, 0.95, 'z', foot[0] + lean, foot[1] + 1.55, z, 12));
  };
  if (look.wheel) {
    const [x, y, z] = [near - 1, low + 1.3, -OUT - 1.6];
    kit.add(BLACK, rod(0.5, 1.7, 'y', x, y - 0.8, z, 14));
    kit.add(STEEL, new THREE.TorusGeometry(1.6, 0.17, 8, 30).rotateX(Math.PI / 2).translate(x, y, z), rod(0.34, 0.3, 'y', x, y, z, 12), ...[0, 1, 2, 3].map((i) => rod(0.12, 1.5, 'x', 0.8, 0, 0, 6).rotateY((i * Math.PI) / 2).translate(x, y, z)));
    kit.add(BLACK, rod(0.2, 0.7, 'y', x + 1.5, y + 0.4, z, 10));
  } else handle(-OUT - 2.3, 0.35, BLACK);
  handle(-OUT + 2.5, -0.3, RED);
  for (let i = 0; i < 5; i++) kit.add(STEEL, rod(0.1, 0.4, 'y', near - 1.1, low + 0.05, -OUT - 0.9 + i * 0.42, 8));
  kit.add(paint('#f2efe2', 'bare'), box(1.3, 0.05, 1.7, near - 1.1, low - 0.1, 0.9)); // the timetable
  kit.add(BLACK, box(0.5, 1.9, 0.6, -back + 3.4, SILL - 1.3, -HALF + 0.6)); // a telephone
  chair(kit, -back - 0.2, OUT, 0);
  // a lamp under the ceiling, behind the driver's head
  kit.add(BLACK, rod(1.05, 0.2, 'y', -back - 1, TOP - 0.22, 0, 24)).lens('cab', rod(0.85, 0.16, 'y', -back - 1, TOP - 0.36, 0, 24));
  const inside = new THREE.Group().add(kit.body());
  inside.userData.aboard = true;
  // the hand of the speedometer
  // a wiper for each pane turns about its foot below the glass, on the outside of it
  const normal = new THREE.Vector3(1, rake, 0).normalize();
  const towards = ([y, z]: Point, over: number): THREE.Vector3 => new THREE.Vector3(glass(y), y, z).addScaledVector(normal, over);
  for (const s of SIDES) {
    const [root, knee, from, to, sweep]: [Point, Point, Point, Point, number] = panes === 2
      ? [[SILL - 0.2, s * 4.4], [SILL + 1.9, s * 2.5], [SILL + 0.5, s * 3.6], [SILL + 4.1, s * 0.7], s * 1.45]
      : [[SILL - 0.3, s * 4.9], [SILL + 0.5, s * 2.4], [SILL + 0.3, s * 4.1], [SILL + 0.9, s * 0.2], s * 1.5];
    const foot = towards(root, 0.45);
    const line = (a: Point, b: Point, thick: number, over: number): THREE.BufferGeometry => {
      const [p, q] = [towards(a, over).sub(foot), towards(b, over).sub(foot)];
      return bar(p.toArray(), q.toArray(), thick);
    };
    const wiper = new Assembly().add(BLACK, line(root, knee, 0.16, 0.45), line(from, to, 0.12, 0.34)).mesh();
    wiper.name = 'wiper';
    wiper.position.copy(foot);
    wiper.userData.turn = [...normal.toArray(), sweep];
    inside.add(wiper);
  }
  const pointer = new Assembly().add(RED, bar([0, 0, 0], [(screens ? 0.56 : 0.7), 0, 0], 0.09));
  const hand = new THREE.Group().add(pointer.mesh());
  const holder = new THREE.Group().add(hand);
  holder.applyMatrix4(place.clone().multiply(new THREE.Matrix4().makeTranslation(speedAt[0], speedAt[1], 0.3)));
  inside.add(holder);
  inside.position.set(front, up, 0);
  // whoever drives on the right has all of it the other way round
  if (right) inside.scale.z = -1;
  return { inside, hand, bare, seats: (right ? [out, -out] : [-out, out]).map((z): Spot => [front - back, level + up, z]), lean: 2.5, pitch: -0.13 };
}

// ---------------------------------------------------------------------------
// Steam engines

interface Footplate {
  /** The front and the rear wall, half the width, the floor and the eaves. */
  front: number;
  rear: number;
  half: number;
  floor: number;
  eaves: number;
  /** The boiler: its axis and how thick it is. */
  axis: number;
  r: number;
  /** The windows in front, from side to side and from bottom to top, and the one in either side wall. */
  ahead: readonly [z0: number, z1: number, y0: number, y1: number];
  beside: readonly [x0: number, x1: number, y0: number, y1: number];
  /** The driver is on the right. */
  right?: boolean;
  wall?: string;
  /** Its own front wall is closed, and it is left out with everything else of the engine: what one sees past it is a boiler so long, and the boards beside that, so wide and so high. */
  long?: number;
  board?: readonly [half: number, y: number];
  colour?: string;
}

const FOOTPLATES: Record<string, Footplate> = {
  qj: { front: -36.47, rear: -52, half: 9.8, floor: 12.5, eaves: 23.7, axis: 19.35, r: 6.9, ahead: [7.35, 9.45, 17.9, 22.9], beside: [-49.5, -40.5, 17.4, 22.4] },
  rm: { front: -30.39, rear: -42, half: 9.45, floor: 12, eaves: 22.8, axis: 18.17, r: 6.35, ahead: [6.6, 8.8, 18, 21.8], beside: [-40.5, -33, 17.4, 21.8] },
  d51: { front: -30.1, rear: -40.5, half: 9, floor: 11.4, eaves: 21.4, axis: 16.95, r: 5.4, ahead: [5.9, 8.5, 16.6, 20.6], beside: [-38.2, -32.1, 16.6, 20.9] },
  a3: { front: -32.7, rear: -44.4, half: 8.3, floor: 9.4, eaves: 22.4, axis: 18.9, r: 6.7, ahead: [6.35, 7.9, 20, 22.5], beside: [-41.05, -33.95, 17.8, 21.85], wall: '#6f9a55', long: 74, board: [9.1, 13.1] },
  a4: { front: -31.9, rear: -43.8, half: 9.2, floor: 9.4, eaves: 22.6, axis: 18.9, r: 6.9, ahead: [7, 8.85, 20, 22.6], beside: [-40.3, -32.8, 17.6, 21.5], wall: '#4b6d9c', long: 62, board: [9.2, 12.4] },
  j3a: { front: -39.45, rear: -50.25, half: 9.75, floor: 11.8, eaves: 22.9, axis: 19.5, r: 7.1, ahead: [7.8, 9.4, 17.6, 20.5], beside: [-49.15, -42.25, 17.2, 21.3], right: true, wall: '#5f7a68', long: 84, board: [9.9, 16.9] },
  gs4: { front: -45.15, rear: -58.55, half: 10, floor: 13.3, eaves: 25.2, axis: 19.9, r: 7.4, ahead: [7.9, 9.5, 20.6, 24], beside: [-55.65, -49.95, 18.8, 23.2], right: true, wall: '#5f7a68', long: 92, board: [10.1, 17.8], colour: '#3c3b39' },
  bigboy: { front: -52.45, rear: -67.55, half: 10.3, floor: 15.9, eaves: 25.3, axis: 21.9, r: 7.6, ahead: [8, 9.8, 21.7, 24.6], beside: [-65.8, -56.35, 19.9, 24.4], right: true, wall: '#5f7a68', long: 116, board: [10, 17.6] },
  c62: { front: -32.6, rear: -46, half: 9.2, floor: 11, eaves: 22.9, axis: 17.5, r: 6.3, ahead: [6.95, 8.75, 18.2, 21.4], beside: [-40.3, -33.7, 17.4, 21.8] },
};

function footplate({ front, rear, half, floor, eaves, axis, r, ahead: [z0, z1, y0, y1], beside, right = false, wall: colour = '#86a08a', long, board, colour: skin }: Footplate, body: string): Cab {
  const kit = new Car();
  const wall = paint(colour, 'bare');
  for (const s of SIDES) {
    // it goes on behind the wall of the boiler
    const inner = r * 0.45;
    const outline: Point[] = [[s * inner, floor], [s * half, floor], [s * half, eaves], [s * half * 0.8, eaves + 1.6], [s * half * 0.55, eaves + 2.2], [s * inner, eaves + 2.5]];
    kit.add(wall, drawn(s > 0 ? outline : outline.reverse(), front - 0.3, front - 0.05, [(s > 0 ? opening(z0, z1, y0, y1, 0.4) : opening(-z1, -z0, y0, y1, 0.4)).reverse()]));
    kit.add(wall, pierced([[rear, floor], [front, floor], [front, eaves], [rear, eaves]], [opening(...beside, 0.4).reverse()], 0.14, s * (half - 0.2)));
    kit.add(paint('#6a4a30', 'bare'), box(beside[1] - beside[0], 0.3, 0.9, (beside[0] + beside[1]) / 2, beside[2] - 0.1, s * (half - 0.5)));
    // a seat on either side
    kit.add(paint('#4a3a2e', 'bare'), rod(1.2, 0.5, 'y', front - 7.6, floor + 3.2, s * (half - 2.1), 20)).add(BLACK, rod(0.25, 3, 'y', front - 7.6, floor + 1.5, s * (half - 2.1), 10));
  }
  kit.add(wall, box(0.25, Math.max(eaves + 2.5 - axis - r * 0.8, 0.5), 1.2 * r, front - 0.18, (eaves + 2.5 + axis + r * 0.8) / 2, 0));
  // the roof from below, in flat fields, and a floor of boards
  const arch = Array.from({ length: 11 }, (_, i): Point => [half * Math.cos((Math.PI * i) / 10), eaves + 2.4 * Math.sin((Math.PI * i) / 10)]);
  for (let i = 1; i < arch.length; i++) {
    const [[a, c], [b, d]] = [arch[i - 1], arch[i]];
    kit.add(paint('#9db3a0', 'bare'), box(front - rear, 0.14, Math.hypot(a - b, c - d) + 0.06).rotateX(-Math.atan2(d - c, b - a)).translate((front + rear) / 2, (c + d) / 2, (a + b) / 2));
  }
  kit.add(paint('#6f5a41', 'bare'), box(front - rear + 4, 0.3, 2 * half, (front + rear) / 2 - 2, floor - 0.15, 0));
  // a lamp under the middle of the roof
  const lampY = eaves + 1.7;
  kit.add(BLACK, rod(0.9, 0.3, 'y', front - 5, lampY + 0.35, 0, 20)).lens('cab', rod(0.7, 0.4, 'y', front - 5, lampY, 0, 18));
  if (long) {
    const coat = paint(skin ?? body);
    kit.add(coat, rod(r, long, 'x', front + long / 2, axis, 0, 44), rod(1.9, 3.4, 'y', front + long - 9, axis + r + 0.4, 0, 20));
    for (const d of [0.25, 0.5, 0.75]) kit.add(STEEL, rod(r + 0.06, 0.35, 'x', front + long * d, axis, 0, 44));
    if (board) for (const s of SIDES) {
      const inner = Math.sqrt(Math.max(r ** 2 - (board[1] - axis) ** 2, 0)) - 0.4;
      kit.add(coat, box(long - 8, 0.4, board[0] - inner, front + long / 2 - 4, board[1], (s * (board[0] + inner)) / 2));
      kit.add(STEEL, rod(0.16, long - 14, 'x', front + long / 2, board[1] + 4.2, s * (r + 0.7), 8));
    }
  }
  const inside = new THREE.Group().add(kit.body());
  inside.userData.aboard = true;
  // the wall of the boiler is that of the IV h, as large as it has to be, with the driver on the left
  const { body: end, wall: from, axis: its, r: size } = backhead();
  const times = r / size;
  const thing = new THREE.Group().add(end);
  // what the driver needs is on that side
  thing.scale.set(1, times, right ? times : -times);
  thing.position.set(front - 0.9 - from, axis - its * times, 0);
  setFire(end, { red: 0.7, yellow: 0.5 });
  inside.add(thing);
  const out = (z0 + z1) / 2;
  return { inside, bare: !!long, seats: (right ? [out, -out] : [-out, out]).map((z): Spot => [front - 7.2, (y0 + y1) / 2 - 0.2, z * 0.9]), lean: 5, pitch: -0.06, yaw: -0.3 };
}

// ---------------------------------------------------------------------------
// All of them

/** What tells a cab from the usual ones: how much higher it is, and how far behind the end of the vehicle its windscreen stands. */
const OWN: Record<string, { up?: number; set?: number }> = {
  '485': { up: 4.2, set: 12 },
  '583': { up: 4.2, set: 8 },
  mei7000: { up: 6, set: 14 },
  kiha85: { up: 1.5 },
  ss1: { up: 1.5 },
  e4: { up: 2.5, set: 32 },
  '885': { set: 12 },
  rapit: { set: 16 },
};

/** Cabs made after those of one engine: where the windscreen stands, how much higher than usual all of it is, and what it looks like. Those behind a hood look out over it. */
const AFTER: Record<string, { front: number; up: number; look: Look; closed?: true; vehicle?: number }> = {
  br103: { front: 55, up: 3.3, look: { wall: '#a9b3a2', desk: '#4a5450', panel: '#262b2d', rake: 0.9, back: 10.5, panes: 2, screens: false, glass: [0.3, 7.2, 18.3], right: true, wheel: true } },
  glacier: { front: 47.4, up: 0, look: { wall: '#d9d5c8', desk: '#6a6f72', panel: '#2f3437', rake: 0.6, back: 9.6, panes: 1, screens: true, glass: [0, 7.5, 19.6] } },
  p42: { front: 58, up: 6.75, look: { wall: '#bcc0bd', desk: '#50575b', panel: '#2c3134', rake: 0.9, back: 10, panes: 2, screens: true, glass: [0.55, 7.25, 17.7], half: 9.2, right: true } },
  f7: { front: 35.6, up: 7.1, closed: true, look: { wall: '#8fa08c', desk: '#5f7062', panel: '#414d45', rake: 0.6, back: 8.6, panes: 2, screens: false, glass: [0.9, 7.9, 18.2], half: 9, right: true } },
  sd70: { front: 53.6, up: 9.1, closed: true, look: { wall: '#b4b8b5', desk: '#4d5458', panel: '#2b3033', rake: 0.12, back: 9, panes: 2, screens: true, glass: [0.5, 8.5, 18.8], half: 9.4, right: true } },
  gg1: { front: 30.6, up: 5.9, closed: true, look: { wall: '#8fa08c', desk: '#4f5d52', panel: '#36423a', rake: 0.5, back: 7.2, panes: 2, screens: false, glass: [6.3, 9, 18.8], half: 9.6, out: 7.4, right: true } },
  croc: { front: 19.3, up: 3.8, vehicle: 1, look: { wall: '#9aa48d', desk: '#5d5348', panel: '#3b3630', rake: 0, back: 8.6, panes: 2, screens: false, glass: [1.8, 5.6, 17.9], half: 8.6, wheel: true } },
};
/** In which vehicle the cab of a steam engine is, if that is not the first. */
const ABOVE: Record<string, number> = { bigboy: 1 };

/** How far the cab of an engine reaches back from its front, as far as its windows tell. */
const DEEP: Record<string, number> = { ss8: 20, ss9: 24, hxd1: 16, hxd3d: 16, df4b: 12.2, df4bk: 12.2 };

/** From where to where along an engine there is light when the lamp in its cab is on, or null if that is a real one behind real windows. */
export function cabSpan(type: TrainType, { length, model }: Unit): readonly [from: number, to: number] | null {
  const { id } = type;
  if (id === 'ivh' || (id === 'croc' && model !== 'engine-cab') || (id === 'bigboy' && model !== 'engine')) return null;
  if (id === 'croc') return [-16, 16];
  if (id === 'dd51' || id === 'hokutosei') return [-13, 13];
  const plate = FOOTPLATES[id === 'tsubame' ? 'c62' : id];
  const after = AFTER[id];
  if (after) return [after.front - 16, after.front + 6];
  return plate ? [plate.rear - 1, plate.front + 2] : [length / 2 - (DEEP[id] ?? 14), length / 2 + 2];
}

/** Light the lamp in a cab that somebody sits in, or put it out, and the same for its instruments, which are on as long as the train is in `use`. */
export function lightCab({ inside }: Cab, on: boolean, use: boolean): void {
  if (!inside) return;
  const [body] = inside.children;
  setCabLamp(body, on);
  for (const child of body.children) if (child instanceof THREE.Mesh && (child.material === INK || child.material === DEAD_INK)) child.material = use ? INK : DEAD_INK;
}

const made = new Map<string, Cab>();

function make(type: TrainType, unit: Unit): Cab {
  const { id, since } = type;
  if (id === 'ivh') return { inside: null, bare: false, seats: [[-39.6, 19.3, 6.9], [-39.6, 19.3, -6.9]], lean: 5, pitch: -0.08, yaw: -0.3 };
  if (id === 'tsubame') return make({ ...type, id: 'c62' }, unit);
  if (id in FOOTPLATES) return { ...footplate(FOOTPLATES[id], type.liveries[0].body), vehicle: ABOVE[id] };
  // The cab of a DD51 is in the middle and looks over the bonnet, which runs right through it: the desk stands on top of that.
  if (id === 'dd51' || id === 'hokutosei') return desk({ ...LOOKS.old, back: 8.2, half: 8.4, glass: [0.35, 7.5, 17.8] }, 12.8, 5.9, false);
  const after = AFTER[id];
  if (after) return { ...desk(after.look, after.front, after.up, !after.closed), vehicle: after.vehicle };
  const { up = 0, set = streamlined(type) ? 26 : 3.5 } = OWN[id] ?? {};
  // the first fast ones had dials as well
  return desk(streamlined(type) ? { ...LOOKS.fast, screens: since > 1995 } : since < 1994 ? LOOKS.old : LOOKS.new, unit.length / 2 - set, up, true);
}

/** The driver's cab of a type of train, in the vehicle at its front. */
export function cabOf(type: TrainType, unit: Unit): Cab {
  let cab = made.get(type.id);
  if (!cab) made.set(type.id, (cab = make(type, unit)));
  return cab;
}

/** The coach of a train in which one can sit, and what there is in it: the one that is asked for if that has any seats, or else the best of them. */
export function saloonOf(type: TrainType, units: readonly Unit[], wanted = -1): { vehicle: number; room: Room } | null {
  const vehicle = coachIn(type, units, wanted);
  if (vehicle < 0) return null;
  const { model } = units[vehicle];
  const room = seatsBehind(model) ?? (type.id === 'cr400af' ? seatsOfAF(model) : SALOONS[model]);
  return room ? { vehicle, room } : null;
}
