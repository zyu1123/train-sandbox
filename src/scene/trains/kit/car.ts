import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Extra } from '../../../data/trains';
import { type Light, lampsOf } from '../../drawing/beams';
import { Assembly, box, rod } from '../../drawing/build';
import { type CabinLight, type Paint, frosted, roomInk, unlit, wash } from '../../drawing/ink';
import { Sheet } from '../../drawing/sheets';
import { RAISED } from './gear';
import type { Joints, Way } from './moving';
import { FacePen } from './pen';

const HEAD_LIT = wash('#fff3d0');
/** The same with light-emitting diodes. */
const COLD_LIT = wash('#f2f8ff');
/** Glass with nothing behind it that shines. */
const HEAD_DARK = unlit('#6c7172');
const TAIL_LIT = wash('#ff4534');
/** Each of many small ones is so bright that it is no longer quite red. */
const DOTS_LIT = wash('#ff6c3c');
const TAIL_DARK = unlit('#4e0f0c');

/** The lamps at a vehicle's front, and those at its rear if it has a cab there too. */
type LampName = 'head' | 'tail' | 'rear-head' | 'rear-tail' | 'glass' | 'milk' | Extra;

/**
 * Show the lamps at one end of a vehicle for the way the train is going:
 * headlights when that end leads, tail lights when it trails, and none of them
 * where something is coupled to it. Newer ones are `cold`.
 */
export function setLamps(body: THREE.Object3D, leading: boolean | null, end: '' | 'rear-' = '', lanterns = false, dots = false, cold = false): void {
  for (const child of body.children) {
    if (!(child instanceof THREE.Mesh)) continue;
    // the lanterns that are hung on the last one of a train, and taken off again when it is no longer that
    if (child.name === `${end}lantern`) child.visible = leading === false;
    if (child.name === DRIVER && leading !== true) child.visible = false;
    const head = child.name === `${end}head`;
    if (!head && child.name !== `${end}tail`) continue;
    const lit = head === leading;
    // it throws light on what is in front of it: see drawing/beams.ts
    child.userData.lantern = lanterns;
    child.userData.dots = dots;
    child.userData.cold = cold;
    child.userData.beam = lit ? (head ? 'head' : 'tail') : null;
    child.visible = lit || !child.userData.hidden;
    child.material = head ? (lit ? (cold ? COLD_LIT : HEAD_LIT) : HEAD_DARK) : lit ? (dots ? DOTS_LIT : TAIL_LIT) : TAIL_DARK;
  }
}

/** Is there any lamp on a vehicle that could be lit? */
export const hasLamps = (body: THREE.Object3D): boolean => body.children.some(({ name }) => /^(rear-)?(head|tail)$/.test(name));

/** The fire as it is seen through its door, from embers to flames, and the hole when there is none. */
const FIRES = ['#7a1d0e', '#b8300f', '#e2561a', '#f58a2a', '#ffc04a'].map((color) => wash(color));
const ASHES = unlit('#1c1817');
const ROOF_LIT = wash('#ffedc2');
const ROOF_DARK = unlit('#8b877b');
/** Two lamps make the fire in a model, a red one and a yellow one, and neither knows what the other does. */
const [RED, YELLOW, WARM] = ['#ff2a0c', '#ffb01e', '#ffd596'];
const [BACK, DOWN] = [new THREE.Vector3(-1, 0.05, 0), new THREE.Vector3(0, -1, 0)];

/** How high the floor of a cab is. None of the light in there comes through it. */
const FLOOR = 9.6;

/** Light the lamp under the roof of the cab, or put it out. */
export function setCabLamp(body: THREE.Object3D, on: boolean): void {
  for (const child of body.children) {
    if (!(child instanceof THREE.Mesh) || child.name !== 'cab') continue;
    child.material = on ? ROOF_LIT : ROOF_DARK;
    child.userData.lights = on ? lightsIn(child, (y) => [{ way: DOWN, hue: WARM, strength: 9, reach: 24, floor: y - FLOOR, size: 0.5 }]) : undefined;
  }
}

/** The same with the lamps under the running boards: they shine down on the wheels and rods, and inwards. */
export function setGearLamps(body: THREE.Object3D, on: boolean): void {
  for (const child of body.children) {
    if (!(child instanceof THREE.Mesh) || child.name !== 'gear') continue;
    child.material = on ? HEAD_LIT : HEAD_DARK;
    child.userData.lights = on ? lightsIn(child, (_, z) => [{ way: new THREE.Vector3(0, -1, -0.45 * Math.sign(z)).normalize(), hue: WARM, strength: 2.4, reach: 26, size: 0.9, hangs: true, sunk: true }]) : undefined;
  }
}

/** The glass in windows that one can look through. */
const GLASS = wash('#4d5c5a', 0.14, 0);
/** White glass, through which one sees no more than that there is something, with the lamps on behind it and without. */
const [MILK_LIT, MILK_DARK] = [frosted('#dfe8ee', 0.94), frosted('#b3bdb8', 0)];

/** Rooms that one can look into, by their names: where the lamps in them are, and what they wear with these on and off. */
const rooms = new Map<string, { lamps: readonly Spot[]; lit: THREE.Material; dark: THREE.Material; dials: THREE.Material }>();
/** One over a door outside lights the steps as well, and one under the ceiling of a saloon is a bare bulb, which leaves most of the light to those on the tables. */
type Spot = readonly [x: number, y: number, z: number, where?: 'outside' | 'ceiling'];
const BULB = 0.42;
/** Say where the lamps of a room are. It is enough to do so once for all the coaches that have one like it. They may be tubes, which have a colour of their own, and each of them so strong. */
export function lampsOfRoom(name: string, lamps: readonly Spot[], tubes?: { hue: string; each: number }): void {
  const at = lamps.map(([x, y, z, where]) => [x, y, z, tubes?.each ?? (where === 'ceiling' ? BULB : 1)] as const);
  // what tubes throw out of the windows is made like that of any other coach
  rooms.set(name, { lamps: tubes ? [] : lamps, lit: roomInk(at, true, tubes?.hue), dark: roomInk(at, false, tubes?.hue), dials: roomInk(at, false, tubes?.hue, true) });
}
const ROOM = 'room:';
/** What the people are called, by themselves or after the room that they are in. */
const FOLK = 'folk';
/** Whoever drives a train with a cab in its first coach and in its last. */
const DRIVER = `driver-${FOLK}`;
const isFolk = ({ name }: THREE.Object3D): boolean => name.endsWith(FOLK);

/** Have the people get on, or off. Those who work on the engine are only there while the train is in use. Who drives is at the end that leads: see `setCabWindows`. */
export function setFolk(body: THREE.Object3D, on: boolean, crew: boolean): void {
  for (const child of body.children) if (isFolk(child) && !isCab(child)) child.visible = on && (crew || child.name.startsWith(ROOM));
}

/** What is in a cab: that at the front of an engine, and that at its rear. */
const CAB = `${ROOM}cab-`;
const isCab = ({ name }: THREE.Object3D): boolean => name.startsWith(CAB);
export const AT_REAR = '@rear';

/** Whoever drives gives up the seat for as long as somebody else wants to sit there. */
export const isCrew = (mesh: THREE.Object3D): boolean => mesh.name === FOLK || isCab(mesh);

/** One of the rooms in a vehicle by itself, or the people in it if its name ends in that. */
export function roomOf(name: string, furnish: (kit: Assembly) => void): THREE.Mesh {
  const kit = new Assembly();
  furnish(kit);
  const mesh = kit.mesh();
  mesh.name = ROOM + name;
  return mesh;
}

/** How much of the light in a coach gets out, and how far it goes from the middle of it. */
const [OUT, REACH] = [1.5, 48];

/** Light the lamps of the passengers, or put them out: behind the windows that are drawn on a vehicle, and in the rooms of one that can be looked into. What falls out of them lies beside the track. */
export function setSaloonLamps(body: THREE.Object3D, on: boolean, light: CabinLight, folk = true): void {
  for (const child of body.children) {
    if (!(child instanceof THREE.Mesh)) continue;
    if (child.name.startsWith(ROOM)) {
      if (isCab(child)) continue;
      const [name, folk] = child.name.slice(ROOM.length).split(FOLK);
      const room = rooms.get(name);
      if (!room) continue;
      child.material = on ? room.lit : room.dark;
      // whoever sits in there is in the light of the same lamps, which shine only once
      if (folk !== undefined) continue;
      child.userData.lights = on ? room.lamps.map((at) => ({ at: new THREE.Vector3(at[0], at[1], at[2]), way: DOWN, hue: WARM, ...(at[3] === 'outside' ? { strength: 1.5, reach: 20, size: 0.7, spare: true } : { strength: at[3] ? 0.8 : 0.55, size: 0.5, bare: true }) })) : undefined;
      continue;
    }
    if (child.name === 'milk') child.material = on ? MILK_LIT : MILK_DARK;
    const sheet = Sheet.of(child.material as THREE.Material);
    if (!sheet) continue;
    // where one sees what is in there, one does so without light as well
    child.material = light.seats ? sheet.withLight({ ...light, strength: on ? light.strength : 0, folk }) : on ? sheet.withLight(light) : sheet.material;
    const { boundingSphere } = child.geometry;
    const half = (boundingSphere?.radius ?? 0) * 0.85;
    child.userData.lights = on && half ? [{ at: new THREE.Vector3(0, 15.5, 0), way: DOWN, hue: light.hue, strength: OUT * light.strength, reach: REACH, long: half }] : undefined;
  }
}

/** What is on in a cab, and where: at the front, at the rear, or at neither. Whoever drives is there as well, unless `driven` says otherwise, and so are the lamps in the instruments, which are on as long as the train is in `use`. */
export interface CabState {
  lamp: boolean;
  hall: boolean;
  end: 1 | -1 | 0;
  use: boolean;
  driven: boolean;
}

/** The same behind the windows of an engine: those of its cab, and those of the passage beside its machines if there is one. */
export function setCabWindows(body: THREE.Object3D, { lamp, hall: isHallLit, end, use, driven }: CabState, { hall, ...light }: CabinLight): void {
  const on = lamp && end !== 0;
  // windows that one can look through are open without any light as well
  const lit: CabinLight | null = on || light.open || (isHallLit && hall) ? { ...light, strength: on ? light.strength : 0, ...(light.ends && { ends: end || 1 }), ...(isHallLit && hall && { hall }) } : null;
  for (const child of body.children) {
    if (!(child instanceof THREE.Mesh)) continue;
    if (isCab(child)) {
      const [name, folk] = child.name.slice(ROOM.length).split(FOLK);
      const room = rooms.get(name);
      const leads = name.endsWith(AT_REAR) ? end < 0 : end > 0;
      if (room) child.material = leads && lamp ? room.lit : leads && use ? room.dials : room.dark;
      if (folk !== undefined) child.visible = leads && use && driven;
      continue;
    }
    const sheet = Sheet.of(child.material as THREE.Material);
    if (sheet) child.material = lit ? sheet.withLight(lit) : sheet.material;
  }
}

/** Let the fire burn, with so much red and so much yellow in it from 0 to 1, or put it out. It shines out of its door into the cab. */
export function setFire(body: THREE.Object3D, burns: { red: number; yellow: number } | null): void {
  for (const child of body.children) {
    if (!(child instanceof THREE.Mesh) || child.name !== 'fire') continue;
    child.material = burns ? FIRES[Math.min(FIRES.length - 1, Math.floor((0.3 * burns.red + 0.7 * burns.yellow) * FIRES.length))] : ASHES;
    child.userData.lights = burns
      ? lightsIn(child, (y) => {
          const same = { way: BACK, reach: 17, floor: y - FLOOR, size: 0.65 };
          return [{ ...same, hue: RED, strength: 4 * burns.red }, { ...same, hue: YELLOW, strength: 3.4 * burns.yellow }];
        })
      : undefined;
  }
}
/** The light of every lamp that a mesh is made of, a little in front of the glass. */
const lightsIn = ({ userData }: THREE.Object3D, of: (y: number, z: number) => Omit<Light, 'at'>[]): Light[] =>
  ((userData.lamps ?? []) as [number, number, number][]).flatMap((lamp) => of(lamp[1], lamp[2]).map((one) => ({ ...one, at: new THREE.Vector3(...lamp).addScaledVector(one.way, 0.3) })));

/** All the lamps of one name on a vehicle. They are dark until somebody sets them. A hidden one cannot be seen until it is lit. */
export function lens(name: string, shape: THREE.BufferGeometry, isHidden: boolean, rows: readonly THREE.Vector3[] = []): THREE.Mesh {
  const mesh = new THREE.Mesh(shape, name === 'glass' ? GLASS : name === 'milk' ? MILK_DARK : name === 'fire' ? ASHES : name === 'cab' ? ROOF_DARK : name === 'gear' || name.endsWith('head') ? HEAD_DARK : TAIL_DARK);
  mesh.name = name;
  mesh.userData.hidden = isHidden;
  mesh.visible = !isHidden;
  // where each of them is, for the light that comes from it
  mesh.userData.rows = rows.length > 0;
  mesh.userData.lamps = (rows.length ? rows : lampsOf(shape)).map(({ x, y, z }) => [x, y, z]);
  return mesh;
}

/** A vehicle in the making: an assembly that can carry lamps and signs as well. */
export class Car extends Assembly {
  private readonly lenses = new Map<string, { name: LampName; hidden: boolean; shapes: THREE.BufferGeometry[]; rows: THREE.Vector3[] }>();
  /** How far forwards all of it is moved in the end: it is put on the track by its middle, which is not where it was drawn if a part of its nose is missing. */
  ahead = 0;

  /** What is not always to be seen, or has light of its own, and so is a mesh by itself. */
  private readonly aside: { name: string; kit: Assembly; hidden: boolean; at?: [number, number, number]; turn?: number[] }[] = [];
  private apart(name: string, make: (kit: Assembly) => void, hidden = false): this {
    const kit = new Assembly();
    make(kit);
    this.aside.push({ name, kit, hidden });
    return this;
  }
  /** What can be seen through the openings in its sides. It has light of its own: see `lampsOfRoom`. */
  room(name: string, furnish: (kit: Assembly) => void): this {
    return this.apart(ROOM + name, furnish);
  }
  /** The people on board, in a room or on the engine. */
  folk(seat: (kit: Assembly) => void, room?: string): this {
    return this.apart(room ? ROOM + room + FOLK : FOLK, seat);
  }
  /** Somebody on the engine who stays when the driver gives up the seat. */
  /** Whoever drives a train that has a cab at either end: only the one that leads has somebody in it. */
  driver(seat: (kit: Assembly) => void): this {
    return this.apart(DRIVER, seat);
  }
  mate(seat: (kit: Assembly) => void): this {
    return this.apart(`mate-${FOLK}`, seat);
  }
  /**
   * A pantograph that is up when the train goes `ahead`, or when it goes back, and lies on the roof otherwise. Its parts are
   * drawn as they are when it is up, each where it belongs on the vehicle: see moving.ts. What is made for the front is
   * `turned` round for the rear.
   */
  arm(way: Way, { shaft, knee, tip, down, rod: lift }: Joints, metal: Paint, draw: Record<'lower' | 'upper' | 'head', (kit: Assembly) => void>, turned = false): this {
    const s = turned ? -1 : 1;
    const part = (name: string, [x, y, z]: readonly [number, number, number], make: (kit: Assembly) => void, turn?: number[]): void => {
      const kit = new Assembly();
      const own = new Assembly();
      own.dear(RAISED, () => make(own));
      kit.include(own, new THREE.Matrix4().makeRotationY(turned ? Math.PI : 0).setPosition(-s * x, -y, -s * z));
      this.aside.push({ name: `arm-${way}-${name}`, kit, hidden: false, at: [s * x, y, s * z], turn });
    };
    part('lower', [...shaft, 0], draw.lower);
    part('upper', [...knee, 0], draw.upper);
    part('head', [...tip, 0], draw.head, [s * down[0], down[1]]);
    if (!lift) return this;
    // it is made one millimetre long, and drawn out to what it has to be
    const kit = new Assembly().add(metal, rod(lift.thick / 2, 1, 'x', 0.5, 0, 0, 8));
    this.aside.push({ name: `arm-${way}-rod`, kit, hidden: false, at: [s * lift.foot[0], lift.foot[1], s * lift.foot[2]], turn: [s * lift.holds[0], lift.holds[1]] });
    return this;
  }
  /** What is hung on the rear of the last one in a train. */
  lanterns(make: (kit: Assembly) => void): this {
    return this.apart('rear-lantern', make, true);
  }
  /** All the solids that there are in it, for whoever wants to know whether they hold together. */
  get assemblies(): readonly Assembly[] {
    return [this, ...this.aside.map(({ kit }) => kit)];
  }

  /** A lamp facing forwards: round, or a rectangle if given a height as well. */
  lamp(name: LampName, size: number | [number, number], x: number, y: number, z: number): this {
    const shape = typeof size === 'number' ? rod(size, 0.35, 'x', 0, 0, 0, 20) : box(0.35, size[1], size[0]);
    return this.lens(name, shape.translate(x, y, z));
  }

  /** A lamp of any shape, such as one that follows the curve of a nose. A hidden one cannot be seen until it is lit. If it is made of rows of small ones, `rows` are the places along them that its shine comes from. */
  lens(name: LampName, shape: THREE.BufferGeometry, hidden = false, rows: readonly THREE.Vector3[] = []): this {
    const plain = new THREE.BufferGeometry().setAttribute('position', shape.attributes.position);
    plain.setIndex(shape.index ?? Array.from({ length: shape.attributes.position.count }, (_, i) => i));
    const key = `${name}:${hidden}`;
    const like = this.lenses.get(key);
    if (like) {
      like.shapes.push(plain);
      like.rows.push(...rows);
    } else this.lenses.set(key, { name, hidden, shapes: [plain], rows: [...rows] });
    return this;
  }

  /** A board with something painted on it. It stands on the middle of the car facing forwards until `place` moves it. With a `bend` it goes round an upright pipe of that radius, whose axis is there then. */
  sign(width: number, height: number, draw: (pen: FacePen) => void, place: (board: THREE.BufferGeometry) => void, bend = 0): this {
    const pen = new FacePen(width / 2, 0, height, 32);
    draw(pen);
    const board = new THREE.PlaneGeometry(width, height, bend ? 12 : 1).rotateY(Math.PI / 2);
    if (bend) {
      const { position } = board.attributes;
      for (let i = 0; i < position.count; i++) position.setXYZ(i, bend * Math.cos(position.getZ(i) / bend), position.getY(i), bend * Math.sin(position.getZ(i) / bend));
      board.computeVertexNormals();
    }
    place(board);
    return this.paste(pen.canvas, board);
  }

  /** The finished vehicle: its body, and a mesh for each set of lamps. */
  body(): THREE.Group {
    const group = new THREE.Group();
    if (this.figures.length) group.userData.figures = this.figures;
    const mesh = this.mesh();
    mesh.geometry.translate(this.ahead, 0, 0);
    group.add(mesh);
    for (const { name, kit, hidden, at, turn } of this.aside) {
      const one = kit.mesh();
      if (at) one.position.set(...at);
      if (turn) one.userData.turn = turn;
      one.name = name;
      one.userData.hidden = hidden;
      one.visible = !hidden;
      group.add(one);
    }
    for (const { name, hidden, shapes, rows } of this.lenses.values()) group.add(lens(name, mergeGeometries(shapes).translate(this.ahead, 0, 0), hidden, rows.map((at) => at.clone().setX(at.x + this.ahead))));
    return group;
  }
}
