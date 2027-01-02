import * as THREE from 'three';
import { type TrainType, type Unit, coachIn, isCabBuilt, streamlined } from '../../data/trains';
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
}

const LOOKS: Record<'old' | 'new' | 'fast', Look> = {
  old: { wall: '#9fb39c', desk: '#6f8378', panel: '#55665e', rake: 0.08, back: 9.2, panes: 2, screens: false },
  new: { wall: '#c9c7bd', desk: '#5d6468', panel: '#34383b', rake: 0.22, back: 9.6, panes: 2, screens: true },
  fast: { wall: '#cfccc2', desk: '#4b5157', panel: '#2b2f33', rake: 0.85, back: 12, panes: 1, screens: true },
};

/** Half the width inside, the floor, the lower and upper edge of the windows, and the ceiling. */
const [HALF, FLOOR, SILL, HEAD, TOP] = [8.5, 8.4, 14.9, 20.7, 22.2];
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
function desk(look: Look, front: number, up: number, bare: boolean, eyes = EYES): Cab {
  const { rake, back, panes, screens } = look;
  const kit = new Car();
  const [wall, top, board] = [paint(look.wall, 'bare'), paint(look.desk, 'bare'), paint(look.panel, 'bare')];
  const behind = -back - 5.5;
  const glass = (y: number): number => -rake * (y - SILL);
  // the front wall leans back, and the side walls meet it
  const wide = HALF - 0.9;
  const holes = panes === 2 ? SIDES.map((s) => (s > 0 ? opening(0.35, wide, SILL, HEAD, 0.5) : opening(-wide, -0.35, SILL, HEAD, 0.5))) : [opening(-wide, wide, SILL, HEAD, 1.1)];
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
  handle(-OUT - 2.3, 0.35, BLACK);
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
  return { inside, hand, bare, seats: [-OUT, OUT].map((z): Spot => [front - back, eyes + up, z]), lean: 2.5, pitch: -0.13 };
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
}

const FOOTPLATES: Record<string, Footplate> = {
  qj: { front: -36.47, rear: -52, half: 9.8, floor: 12.5, eaves: 23.7, axis: 19.35, r: 6.9, ahead: [7.35, 9.45, 17.9, 22.9], beside: [-49.5, -40.5, 17.4, 22.4] },
  rm: { front: -30.39, rear: -42, half: 9.45, floor: 12, eaves: 22.8, axis: 18.17, r: 6.35, ahead: [6.6, 8.8, 18, 21.8], beside: [-40.5, -33, 17.4, 21.8] },
  d51: { front: -30.1, rear: -40.5, half: 9, floor: 11.4, eaves: 21.4, axis: 16.95, r: 5.4, ahead: [5.9, 8.5, 16.6, 20.6], beside: [-38.2, -32.1, 16.6, 20.9] },
  c62: { front: -32.6, rear: -46, half: 9.2, floor: 11, eaves: 22.9, axis: 17.5, r: 6.3, ahead: [6.95, 8.75, 18.2, 21.4], beside: [-40.3, -33.7, 17.4, 21.8] },
};

function footplate({ front, rear, half, floor, eaves, axis, r, ahead: [z0, z1, y0, y1], beside }: Footplate): Cab {
  const kit = new Car();
  const wall = paint('#86a08a', 'bare');
  for (const s of SIDES) {
    // it goes on behind the wall of the boiler
    const inner = r * 0.45;
    const outline: Point[] = [[s * inner, floor], [s * half, floor], [s * half, eaves], [s * half * 0.8, eaves + 1.45], [s * inner, eaves + 2.2]];
    kit.add(wall, drawn(s > 0 ? outline : outline.reverse(), front - 0.3, front - 0.05, [(s > 0 ? opening(z0, z1, y0, y1, 0.4) : opening(-z1, -z0, y0, y1, 0.4)).reverse()]));
    kit.add(wall, pierced([[rear, floor], [front, floor], [front, eaves], [rear, eaves]], [opening(...beside, 0.4).reverse()], 0.14, s * (half - 0.2)));
    kit.add(paint('#6a4a30', 'bare'), box(beside[1] - beside[0], 0.3, 0.9, (beside[0] + beside[1]) / 2, beside[2] - 0.1, s * (half - 0.5)));
    // a seat on either side
    kit.add(paint('#4a3a2e', 'bare'), rod(1.2, 0.5, 'y', front - 7.6, floor + 3.2, s * (half - 2.1), 20)).add(BLACK, rod(0.25, 3, 'y', front - 7.6, floor + 1.5, s * (half - 2.1), 10));
  }
  kit.add(wall, box(0.25, Math.max(eaves + 2.2 - axis - r * 0.8, 0.5), 2 * r, front - 0.18, (eaves + 2.2 + axis + r * 0.8) / 2, 0));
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
  const inside = new THREE.Group().add(kit.body());
  inside.userData.aboard = true;
  // the wall of the boiler is that of the IV h, as large as it has to be, with the driver on the left
  const { body, wall: from, axis: its, r: size } = backhead();
  const times = r / size;
  const thing = new THREE.Group().add(body);
  thing.scale.set(1, times, -times);
  thing.position.set(front - 0.9 - from, axis - its * times, 0);
  setFire(body, { red: 0.7, yellow: 0.5 });
  inside.add(thing);
  const out = (z0 + z1) / 2;
  return { inside, bare: false, seats: [-out, out].map((z): Spot => [front - 7.2, (y0 + y1) / 2 - 0.2, z * 0.9]), lean: 5, pitch: -0.06, yaw: -0.3 };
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

/** How far the cab of an engine reaches back from its front, as far as its windows tell. */
const DEEP: Record<string, number> = { ss8: 20, ss9: 24, hxd1: 16, hxd3d: 16, df4b: 12.2, df4bk: 12.2 };

/** From where to where along an engine there is light when the lamp in its cab is on, or null if that is a real one behind real windows. */
export function cabSpan(type: TrainType, { length }: Unit): readonly [from: number, to: number] | null {
  const { id } = type;
  if (id === 'ivh' || !isCabBuilt(type)) return null;
  if (id === 'dd51' || id === 'hokutosei') return [-13, 13];
  const plate = FOOTPLATES[id === 'tsubame' ? 'c62' : id];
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
  if (id in FOOTPLATES) return footplate(FOOTPLATES[id]);
  // The cab of a DD51 is in the middle and looks over the bonnet, which runs right through it: the desk stands on top of that.
  if (id === 'dd51' || id === 'hokutosei') return desk({ ...LOOKS.old, back: 8.6 }, 14.2, 6.7, false, 15.9);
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
