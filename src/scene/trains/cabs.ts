import * as THREE from 'three';
import { type OpenCab, type TrainType, type Unit, coachIn, isCabOpen, plainModel, streamlined } from '../../data/trains';
import { Assembly, bar, box, rod } from '../drawing/build';
import { DEAD_INK, INK, paint } from '../drawing/ink';
import { type Point, SIDES, drawn, pierced } from './china/engines';
import { backhead } from './europe/ivh';
import { FOOTPLATES, type Footplate } from './footplates';
import { seatsBehind } from './china/coaches';
import { seatsOfAF } from './china/cr400af';
import { seatsInFast } from './china/rooms';
import { seatsOfGlacier } from './west/switzerland/glacier-inside';
import { SALOONS } from './europe/rheingold';
import { CABINS, cabReach, isRound } from './driving';
import { type Laid, laidInside } from './wipers';
import { Car, setCabLamp, setFire, slab, slabUp } from './kit';

/**
 * The places inside a train that one can look out from: the driver's cab, and
 * the saloon of a coach that has one. What is in a cab is only there while
 * somebody sits in it. The cabs of the IV h and the Big Boy are their own.
 * Other steam engines get a back wall of the boiler, a floor and walls inside
 * their closed cabs, and look past their own boiler. All the rest get a desk
 * with what belongs to their time, and their own shell is left out meanwhile,
 * as nobody could see it from there. These desks are of no type in particular.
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
  /** One seat in the middle, and a desk that goes round it: see `roundDesk`. */
  round?: boolean;
}

const LOOKS: Record<'old' | 'new' | 'fast', Look> = {
  old: { wall: '#9fb39c', desk: '#6f8378', panel: '#55665e', rake: 0.08, back: 9.2, panes: 2, screens: false },
  new: { wall: '#c9c7bd', desk: '#5d6468', panel: '#34383b', rake: 0.22, back: 9.6, panes: 2, screens: true },
  fast: { wall: '#d6d7d3', desk: '#858a8f', panel: '#34383c', rake: 1.05, back: 12.6, panes: 1, screens: true, out: 0, round: true, glass: [0.35, 7.9, 21.3] },
};

/** Half the width inside, the floor, the lower and upper edge of the windows, and the ceiling. */
const [USUAL, FLOOR, SILL, BROW, CEILING] = [8.5, 8.4, 14.9, 20.7, 22.2];
/** How far out the driver sits, and how high the eyes are. */
const [OUT, EYES] = [3.9, 17.7];

/** A round instrument `r` in size at (x, y) on the board, white with marks round its edge. Its hand is left out if it has one that moves. */
function dial(kit: Assembly, x: number, y: number, r: number, points: number | null): void {
  kit.add(BLACK, rod(r * 1.14, 0.16, 'z', x, y, 0.06, 28));
  // it is lit from inside, or nobody could read it at night
  kit.add(paint('#dcd6bd', 'dial'), rod(r, 0.05, 'z', x, y, 0.15, 28));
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
  const lit = (color: string, u: number, v: number, wide: number, high: number, off = 0): void => void kit.add(paint(color, 'dial'), box(wide, high, 0.04, x + u, y + v, 0.21 + off));
  lit('#10243a', 0, 0, w - 0.3, h - 0.3);
  lit('#2f6ea8', 0, 0.78, w - 0.3, 0.2, 0.02);
  if (kind === 'speed') {
    kit.add(paint('#9fd6ef', 'dial'), rod(0.72, 0.04, 'z', x - 0.45, y - 0.12, 0.23, 32));
    kit.add(paint('#10243a', 'dial'), rod(0.64, 0.04, 'z', x - 0.45, y - 0.12, 0.245, 32));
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

/** A receiver that hangs upright on a board. */
const telephone = (kit: Assembly, x: number): void => void kit.add(BLACK, box(0.42, 2.1, 0.3, x, 0.1, 0.2), box(0.55, 0.6, 0.5, x, 0.85, 0.22), box(0.55, 0.6, 0.5, x, -0.65, 0.22));

/** How far the boards of a desk that goes round the seat are from whoever sits there, and how many degrees from one to the next. */
const [REACH, TURN] = [6.3, 33];

/**
 * The desk of a modern fast train: five boards in an arc about the one seat in
 * the middle, all turned towards it, with a top for the hands in front of them.
 * Returns where the middle one is, which has the speedometer on it.
 */
function roundDesk(kit: Assembly, seat: number, top: ReturnType<typeof paint>, board: ReturnType<typeof paint>): THREE.Matrix4 {
  const [high, low, lean] = [SILL + 0.25, SILL - 2.15, 0.62];
  const edge = (r: number, deg: number): Point => {
    const a = (deg * Math.PI) / 180;
    return [seat + r * Math.cos(a), r * Math.sin(a)];
  };
  const half = TURN / 2;
  const tall = (high - low) / Math.cos(lean);
  const wide = 2 * REACH * Math.tan((half * Math.PI) / 180);
  let middle = new THREE.Matrix4();
  for (let i = -2; i <= 2; i++) {
    const a = (i * TURN * Math.PI) / 180;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const right = new THREE.Vector3(-s, 0, c);
    const up = new THREE.Vector3(c * Math.sin(lean), Math.cos(lean), s * Math.sin(lean));
    const place = new THREE.Matrix4().makeBasis(right, up, right.clone().cross(up)).setPosition(seat + REACH * c, (high + low) / 2, REACH * s);
    const on = new Assembly();
    on.add(board, box(wide + 0.16, tall, 0.2, 0, 0, -0.12));
    if (Math.abs(i) < 2) {
      screen(on, 0, 0.22, i ? (i < 0 ? 'list' : 'plan') : 'speed');
      for (let k = 0; k < 7; k++) on.add(paint(['#dfe3e0', '#dfe3e0', '#e8c24a', '#7fc98a'][(k + i + 4) % 4], k % 3 === 1 ? 'dial' : 'bare'), box(0.26, 0.17, 0.1, -1.2 + k * 0.4, -tall / 2 + 0.24, 0.02));
    } else if (i < 0) {
      // a telephone, switches in rows, and a gauge for the brakes, as in a CRH380A
      telephone(on, -1.35);
      for (let k = 0; k < 3; k++) on.add(BLACK, rod(0.24, 0.3, 'z', -0.5 + k * 0.62, 0.85, 0.12, 12)).add(STEEL, box(0.07, 0.34, 0.1, -0.5 + k * 0.62, 0.85, 0.3));
      for (let k = 0; k < 2; k++) on.add(STEEL, box(0.3, 0.75, 0.16, -0.45 + k * 0.45, -0.45, 0.08));
      dial(on, 1, -0.4, 0.55, 2.1);
    } else {
      telephone(on, -1.35);
      screen(on, 0.55, 0.3, 'list');
    }
    kit.include(on, place);
    if (!i) middle = place;
    // the top for the hands, and the front of the desk under it, which leaves room for the knees in the middle
    const [from, to] = [(i - 0.5) * TURN, (i + 0.5) * TURN];
    const inner = i ? 3.7 : 4.5;
    kit.add(top, slab([edge(inner, to), edge(REACH + 0.2, to), edge(REACH + 0.2, from), edge(inner, from)], low - 0.5, low - 0.12));
    const front = i ? 4.2 : 6.2;
    kit.add(top, slab([edge(front, to), edge(front + 0.5, to), edge(front + 0.5, from), edge(front, from)], FLOOR, low - 0.5));
  }
  return middle;
}

/** The wipers on a windscreen whose panes go from `within` to `wide`, and which is so tall. */
type Wipe = (panes: Point, tall: number) => Omit<Laid, 'from'>[];

/** The cab of anything without a boiler. Its windscreen stands at `front`, and all of it `up` higher than usual. */
function desk(look: Look, front: number, up: number, bare: boolean, wipers: Wipe = () => []): Cab {
  const { rake, back, panes, screens, half: HALF = USUAL, glass: [within, wide, HEAD] = [0.35, HALF - 0.9, BROW], out = OUT, right = false } = look;
  const { round } = look;
  const TOP = HEAD + CEILING - BROW;
  const level = HEAD < BROW ? (SILL + HEAD) / 2 : EYES;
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
  if (round) {
    // one large dark pane in a black frame
    const edge = [...opening(-wide - 0.55, wide + 0.55, SILL - 0.5, HEAD + 0.6, 1.5)];
    kit.add(BLACK, shear(drawn(edge, -0.34, -0.2, [[...holes[0]].reverse()])));
    kit.lens('glass', shear(drawn([...holes[0]], 0.1, 0.14, [])));
  }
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
  if (!round) kit.add(top, slabUp([[near - 2, FLOOR], [3, FLOOR], [3, SILL - 0.35], [far, SILL - 0.35], [near, low], [near - 2.2, low - 0.25], [near - 2.2, low - 0.8], [near - 2, low - 0.9]], HALF - 0.2));
  if (!round) kit.add(board, slabUp([[far + 0.5, SILL - 0.4], [far, high], [near, low], [near + 0.5, low - 0.2]], HALF - 0.6));
  // what is on the board, drawn upright and then leaned against it. Its x runs to the driver's right
  const on = new Assembly();
  const slope = new THREE.Vector3(far - near, high - low, 0);
  const tall = slope.length();
  slope.normalize();
  const middle = new THREE.Vector3((far + near) / 2, (high + low) / 2, -OUT);
  let place = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), slope, new THREE.Vector3(-slope.y, slope.x, 0)).setPosition(middle);
  const speedAt: Point = round ? [-0.45, 0.1] : screens ? [-0.45, -0.12] : [-0.95, 0.05];
  if (round) {
    place = roundDesk(kit, -back + 0.5, top, board);
    // behind the boards it is flat and black up to the windscreen, or that would be full of it
    const r = REACH + 1;
    const behindBoards = Array.from({ length: 9 }, (_, i): Point => {
      const a = ((80 - i * 20) * Math.PI) / 180;
      return [-back + 0.5 + r * Math.cos(a), r * Math.sin(a)];
    });
    kit.add(board, slab([...behindBoards.reverse(), [-back + 1.6, HALF - 0.2], [0.3, HALF - 0.2], [0.3, -HALF + 0.2], [-back + 1.6, -HALF + 0.2]], SILL - 0.7, SILL - 0.5));
  } else if (screens) {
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
  if (!round) for (let i = 0; i < 9; i++) on.add(paint(['#e8c24a', '#d8493b', '#7fc98a'][i % 3], i % 4 === 1 ? 'dial' : 'bare'), rod(0.13, 0.16, 'z', 4.9 + i * 0.42, -tall / 2 + 0.28, 0.1, 10));
  if (!round) kit.include(on, place);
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
  } else if (!round) handle(-OUT - 2.3, 0.35, BLACK);
  if (!round) handle(-OUT + 2.5, -0.3, RED);
  if (!round) for (let i = 0; i < 5; i++) kit.add(STEEL, rod(0.1, 0.4, 'y', near - 1.1, low + 0.05, -OUT - 0.9 + i * 0.42, 8));
  if (round) {
    // a lever with a bar across it by the right hand, a small one beside that, and a flat knob by the left
    const y = SILL - 2.27;
    const [right, small, left]: Spot[] = [[-back + 4.9, y, 2.5], [-back + 4.3, y, 3.9], [-back + 4.9, y, -2.5]];
    kit.add(STEEL, rod(0.75, 0.08, 'y', right[0], y + 0.04, right[2], 20), bar(right, [right[0] + 0.1, y + 1.1, right[2]], 0.22)).add(BLACK, rod(0.17, 1.3, 'z', right[0] + 0.1, y + 1.15, right[2], 12));
    kit.add(STEEL, rod(0.55, 0.08, 'y', small[0], y + 0.04, small[2], 18), rod(0.09, 0.7, 'y', small[0], y + 0.4, small[2], 8)).add(BLACK, rod(0.24, 0.3, 'y', small[0], y + 0.8, small[2], 12));
    kit.add(STEEL, rod(0.7, 0.22, 'y', left[0], y + 0.1, left[2], 20)).add(BLACK, box(1, 0.2, 0.3, left[0], y + 0.3, left[2]));
    for (const [i, colour] of [RED, paint('#4f9a5e', 'bare'), BLACK, BLACK].entries()) kit.add(colour, rod(0.17, 0.3, 'y', -back + 3 + (i % 2) * 0.55, y + 0.12, -4.1 - Math.floor(i / 2) * 0.55, 10));
    // and one more seat behind, for somebody who comes along
    chair(kit, -back - 4, 4.6, 0);
  } else {
    kit.add(paint('#f2efe2', 'bare'), box(1.3, 0.05, 1.7, near - 1.1, low - 0.1, 0.9)); // the timetable
    kit.add(BLACK, box(0.5, 1.9, 0.6, -back + 3.4, SILL - 1.3, -HALF + 0.6)); // a telephone
    chair(kit, -back - 0.2, OUT, 0);
  }
  // a lamp under the ceiling, behind the driver's head
  kit.add(BLACK, rod(1.05, 0.2, 'y', -back - 1, TOP - 0.22, 0, 24)).lens('cab', rod(0.85, 0.16, 'y', -back - 1, TOP - 0.36, 0, 24));
  const inside = new THREE.Group().add(kit.body());
  inside.userData.aboard = true;
  // the same wipers as outside, where they are on the outside of this glass
  const normal = new THREE.Vector3(1, rake, 0).normalize();
  const rise = Math.hypot(1, rake);
  for (const { foot, knee, blade, upright, by } of wipers([panes === 2 ? within : 0, wide], (HEAD - SILL) * rise)) {
    const on = ([a, up]: readonly [number, number], over: number): THREE.Vector3 => {
      const y = SILL + up / rise;
      return new THREE.Vector3(glass(y), y, right ? -a : a).addScaledVector(normal, over);
    };
    const put = (name: string, origin: THREE.Vector3, turn: number[], ...solids: [THREE.Vector3, THREE.Vector3, number][]): void => {
      const wiper = new Assembly().add(BLACK, ...solids.map(([p, q, thick]) => bar(p.clone().sub(origin).toArray(), q.clone().sub(origin).toArray(), thick))).mesh();
      wiper.name = name;
      wiper.position.copy(origin);
      wiper.userData.turn = turn;
      inside.add(wiper);
    };
    const [root, hold, ...tips] = [on(foot, 0.45), on(knee, 0.45), on(blade[0], 0.34), on(blade[1], 0.34)];
    const turn = [...normal.toArray(), right ? by : -by];
    const strip: [THREE.Vector3, THREE.Vector3, number] = [tips[0], tips[1], 0.12];
    const arm: [THREE.Vector3, THREE.Vector3, number] = [root, hold, 0.16];
    if (!upright) {
      put('wiper', root, turn, arm, strip, [hold, tips[0].clone().lerp(tips[1], 0.5), 0.14]);
      continue;
    }
    put('wiper', root, turn, arm);
    put('wiper-blade', hold, [...turn, ...hold.clone().sub(root).toArray()], strip);
  }
  // the hand of the speedometer
  const pointer = new Assembly().add(RED, bar([0, 0, 0], [(screens ? 0.56 : 0.7), 0, 0], 0.09));
  const hand = new THREE.Group().add(pointer.mesh());
  const holder = new THREE.Group().add(hand);
  holder.applyMatrix4(place.clone().multiply(new THREE.Matrix4().makeTranslation(speedAt[0], speedAt[1], 0.3)));
  inside.add(holder);
  inside.position.set(front, up, 0);
  // whoever drives on the right has all of it the other way round
  if (right) inside.scale.z = -1;
  return { inside, hand, bare, seats: round ? [[front - back, level + up + 0.3, 0], [front - back - 3.6, level + up + 0.6, 4.6]] : (right ? [out, -out] : [-out, out]).map((z): Spot => [front - back, level + up, z]), lean: 2.5, pitch: round ? -0.2 : -0.13 };
}

// ---------------------------------------------------------------------------
// Steam engines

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

/** From where to where along a vehicle there is light when the lamp in its cab is on, or null if that is a real one behind real windows. */
export const cabSpan = (type: TrainType, { length }: Unit): readonly [from: number, to: number] | null =>
  !isCabOpen(type) ? null : cabReach(type.id, length);

/** Light the lamp in a cab that somebody sits in, or put it out, and the same for its instruments, which are on as long as the train is in `use`. */
export function lightCab({ inside }: Cab, on: boolean, use: boolean): void {
  if (!inside) return;
  const [body] = inside.children;
  setCabLamp(body, on);
  for (const child of body.children) if (child instanceof THREE.Mesh && (child.material === INK || child.material === DEAD_INK)) child.material = use ? INK : DEAD_INK;
}

const made = new Map<string, Cab>();

function make(type: TrainType, unit: Unit, liveryId: string): Cab {
  const { id, since } = type;
  const wipers: Wipe = (panes, tall) => laidInside(id, plainModel(unit.model), liveryId, panes, tall);
  const panes = (CABINS[id as OpenCab]?.pane[0] ?? 0) < 0.15 ? 1 : 2;
  if (id === 'ivh') return { inside: null, bare: false, seats: [[-39.6, 19.3, 6.9], [-39.6, 19.3, -6.9]], lean: 5, pitch: -0.08, yaw: -0.3 };
  if (id === 'bigboy') return { inside: null, bare: false, vehicle: 1, seats: [[-59.7, 23, 7.9], [-59.7, 23, -7.9]], lean: 5, pitch: -0.06, yaw: -0.3 };
  if (id === 'tsubame') return make({ ...type, id: 'c62' }, unit, liveryId);
  if (id in FOOTPLATES) return footplate(FOOTPLATES[id], type.liveries[0].body);
  // The cab of a DD51 is in the middle and looks over the bonnet, which runs right through it: the desk stands on top of that.
  if (id === 'dd51' || id === 'hokutosei') return desk({ ...LOOKS.old, back: 8.2, half: 8.4, glass: [0.35, 7.5, 17.8] }, 12.8, 5.9, false, wipers);
  const after = AFTER[id];
  if (after) return { ...desk(after.look, after.front, after.up, !after.closed, wipers), vehicle: after.vehicle };
  const { up = 0, set = streamlined(type) ? 26 : 3.5 } = OWN[id] ?? {};
  return desk({ ...(streamlined(type) ? (isRound(type) ? LOOKS.fast : { ...LOOKS.fast, screens: false, out: OUT, round: false }) : since < 1994 ? LOOKS.old : LOOKS.new), panes }, unit.length / 2 - set, up, true, wipers);
}

/** The driver's cab of a type of train, in the vehicle at its front. */
export function cabOf(type: TrainType, unit: Unit, liveryId = ''): Cab {
  const key = `${type.id}:${liveryId}`;
  let cab = made.get(key);
  if (!cab) made.set(key, (cab = make(type, unit, liveryId)));
  return cab;
}

/** The coach of a train in which one can sit, and what there is in it: the one that is asked for if that has any seats, or else the best of them. */
export function saloonOf(type: TrainType, units: readonly Unit[], wanted = -1): { vehicle: number; room: Room } | null {
  const vehicle = coachIn(type, units, wanted);
  if (vehicle < 0) return null;
  const { model } = units[vehicle];
  const room = seatsBehind(model) ?? seatsInFast(type, model) ?? (type.id === 'cr400af' ? seatsOfAF(model) : type.id === 'glacier' ? seatsOfGlacier(model) : SALOONS[model]);
  return room ? { vehicle, room } : null;
}
