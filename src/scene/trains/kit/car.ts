import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Extra } from '../../../data/trains';
import { type Light, lampsOf } from '../../drawing/beams';
import { Assembly, box, rod } from '../../drawing/build';
import { type CabinLight, type Paint, frosted, glazing, roomInk, unlit, wash } from '../../drawing/ink';
import { Sheet } from '../../drawing/sheets';
import { between, turnTo } from './bulbs';
import { RAISED } from './gear';
import { M } from './materials';
import type { Joints, Way } from './moving';
import { FacePen } from './pen';
import { cutBy } from './solids';

/** The glass of a headlight and of a tail light, without any light and with that of a bulb. */
const [HEAD, TAIL] = [['#6c7172', '#fff3d0'], ['#4e0f0c', '#ff4534']] as const;
const HEAD_LIT = wash(HEAD[1]);
/** The same with light-emitting diodes. */
const COLD_LIT = wash('#f2f8ff');
const shaded = (power: number, [dark, lit]: readonly [string, string]): THREE.Material => between(dark, lit, power);
/** Glass with nothing behind it that shines. */
const HEAD_DARK = unlit(HEAD[0]);
const TAIL_LIT = wash(TAIL[1]);
/** Each of many small ones is so bright that it is no longer quite red. */
const DOTS_LIT = wash('#ff6c3c');
const TAIL_DARK = unlit(TAIL[0]);

/** The lamps at a vehicle's front, and those at its rear if it has a cab there too. */
type LampName = 'head' | 'tail' | 'rear-head' | 'rear-tail' | 'glass' | 'pane' | 'tint' | 'milk' | 'marker' | 'board' | Extra;

/** How much power such a lamp on a vehicle has now. */
const lampOf = (body: THREE.Object3D, name: string): number => Math.max(0, ...body.children.filter((one) => one.name === name).map((one) => (one.userData.power as number | undefined) ?? 0));

/**
 * Show the lamps at one end of a vehicle for the way the train is going:
 * headlights when that end leads, tail lights when it trails, and none of them
 * where something is coupled to it. Newer ones are `cold`, and a `bulb` takes
 * a moment: see bulbs.ts.
 */
export function setLamps(body: THREE.Object3D, leading: boolean | null, end: '' | 'rear-' = '', lanterns = false, dots = false, cold = false, bulb = false): void {
  for (const child of body.children) {
    if (!(child instanceof THREE.Mesh)) continue;
    // the lanterns that are hung on the last one of a train, and taken off again when it is no longer that
    if (child.name === `${end}lantern`) child.visible = leading === false;
    const head = child.name === `${end}head`;
    if (!head && child.name !== `${end}tail`) continue;
    // it throws light on what is in front of it: see drawing/beams.ts
    child.userData.lantern = lanterns;
    child.userData.dots = dots;
    child.userData.cold = cold;
    // a coloured glass that is put before a lamp, or taken away again, does not go out by and by: nothing of it is left in front of the other light
    const before = !!child.userData.hidden && (leading === true || (leading === false && lampOf(body, `${end}head`) > 0));
    turnTo(child, head === leading, bulb && !before, (power) => {
      child.userData.beam = power ? (head ? 'head' : 'tail') : null;
      child.visible = power > 0 || !child.userData.hidden;
      if (power > 0 && power < 1) child.material = shaded(power, head ? HEAD : TAIL);
      else child.material = head ? (power ? (cold ? COLD_LIT : HEAD_LIT) : HEAD_DARK) : power ? (dots ? DOTS_LIT : TAIL_LIT) : TAIL_DARK;
    });
  }
}

/** Is there any lamp on a vehicle that could be lit? */
export const hasLamps = (body: THREE.Object3D): boolean => body.children.some(({ name }) => /^(rear-)?(head|tail)$/.test(name));

/** The fire as it is seen through its door, from embers to flames, and the hole when there is none. */
const FIRES = ['#7a1d0e', '#b8300f', '#e2561a', '#f58a2a', '#ffc04a'].map((color) => wash(color));
const ASHES = unlit('#1c1817');
const ROOF = ['#8b877b', '#ffedc2'] as const;
const [ROOF_DARK, ROOF_LIT] = [unlit(ROOF[0]), wash(ROOF[1])];
/** The glass of a lamp with so much power. */
const glassOf = (power: number, [dark, lit]: readonly [THREE.Material, THREE.Material], shades: readonly [string, string]): THREE.Material => (power <= 0 ? dark : power >= 1 ? lit : shaded(power, shades));
/** Two lamps make the fire in a model, a red one and a yellow one, and neither knows what the other does. */
const [RED, YELLOW, WARM] = ['#ff2a0c', '#ffb01e', '#ffd596'];
const [BACK, DOWN] = [new THREE.Vector3(-1, 0.05, 0), new THREE.Vector3(0, -1, 0)];

/** How high the floor of a cab is, if it does not say so. None of the light in there comes through it. */
const FLOOR = 9.6;

/** Light the lamp under the roof of the cab, or put it out: by and by if it is a `bulb`. */
export function setCabLamp(body: THREE.Object3D, on: boolean, bulb = false): void {
  for (const child of body.children) {
    if (!(child instanceof THREE.Mesh) || child.name !== 'cab') continue;
    turnTo(child, on, bulb, (power) => {
      child.material = glassOf(power, [ROOF_DARK, ROOF_LIT], ROOF);
      child.userData.lights = power ? (child.userData.lights ?? lightsIn(child, (y) => [{ way: DOWN, hue: WARM, strength: 9, reach: 24, floor: y - (child.userData.floor ?? FLOOR), size: 0.5 }])) : undefined;
    });
  }
}

/** The same with the lamps under the running boards: they shine down on the wheels and rods, and inwards. */
export function setGearLamps(body: THREE.Object3D, on: boolean, bulb = false): void {
  for (const child of body.children) {
    if (!(child instanceof THREE.Mesh) || child.name !== 'gear') continue;
    turnTo(child, on, bulb, (power) => {
      child.material = glassOf(power, [HEAD_DARK, HEAD_LIT], HEAD);
      child.userData.lights = power ? (child.userData.lights ?? lightsIn(child, (_, z) => [{ way: new THREE.Vector3(0, -1, -0.45 * Math.sign(z)).normalize(), hue: WARM, strength: 2.4, reach: 26, size: 0.9, hangs: true, sunk: true }])) : undefined;
    });
  }
}

/** The small lamps high on the smokebox of an engine in use, and those that light the boards with its number. These stand in front of a board that looks a little aside. */
export function setMarkers(body: THREE.Object3D, on: boolean, bulb = false): void {
  for (const child of body.children) {
    if (!(child instanceof THREE.Mesh) || (child.name !== 'marker' && child.name !== 'board')) continue;
    const ways = (z: number): Omit<Light, 'at'> => (child.name === 'marker'
      ? { way: new THREE.Vector3(1, -0.05, 0.1 * Math.sign(z)).normalize(), hue: WARM, size: 0.8, mute: true }
      : { way: new THREE.Vector3(-0.94, 0.28, -0.2 * Math.sign(z)).normalize(), hue: WARM, strength: 5, reach: 5, unseen: true, spare: true });
    turnTo(child, on, bulb, (power) => {
      child.material = glassOf(power, [HEAD_DARK, HEAD_LIT], HEAD);
      child.userData.lights = power ? (child.userData.lights ?? lightsIn(child, (_, z) => [ways(z)])) : undefined;
    });
  }
}

/** The glass in windows that one can look through. */
const GLASS = wash('#43524f', 0.26, 0);
/** And that in front of whoever drives: of a fast train it is dark. */
const [PANE, TINT] = [glazing(false), glazing(true)];
/** White glass, through which one sees no more than that there is something, with the lamps on behind it and without. */
const [MILK_LIT, MILK_WARM, MILK_DARK] = [frosted('#a7b4bb', 0.95), frosted('#b3a07a', 0.95), frosted('#a3aca8', 0)];
/** Whether a light is rather yellow than white or blue. */
const isYellow = (hue: string): boolean => parseInt(hue.slice(1, 3), 16) > parseInt(hue.slice(5, 7), 16);

/** Rooms that one can look into, by their names: where the lamps in them are, and what they wear with these on and off. */
const rooms = new Map<string, { lamps: readonly Spot[]; lit: (power: number) => THREE.Material; dark: THREE.Material; dials: THREE.Material }>();
/** One over a door outside lights the steps as well, and one under the ceiling of a saloon is a bare bulb, which leaves most of the light to those on the tables. */
type Spot = readonly [x: number, y: number, z: number, where?: 'outside' | 'ceiling'];
const BULB = 0.42;
/** Say where the lamps of a room are. It is enough to do so once for all the coaches that have one like it. They may be tubes, which have a colour of their own, and each of them so strong; `bright` is for a room that is lit all over by more than these. */
export function lampsOfRoom(name: string, lamps: readonly Spot[], tubes?: { hue: string; each: number; shaded?: boolean; bright?: number }): void {
  const at = lamps.map(([x, y, z, where]) => [x, y, z, tubes?.each ?? (where === 'ceiling' ? BULB : 1)] as const);
  // what tubes throw out of the windows is made like that of any other coach
  const lit = new Map<number, THREE.Material>();
  const litBy = (power: number): THREE.Material => lit.get(power) ?? lit.set(power, roomInk(at, power, tubes?.hue, name.startsWith('cab-'), tubes?.shaded, tubes?.bright)).get(power)!;
  rooms.set(name, { lamps: tubes ? [] : lamps, lit: litBy, dark: roomInk(at, 0, tubes?.hue, false, tubes?.shaded), dials: roomInk(at, 0, tubes?.hue, true, tubes?.shaded) });
}
const ROOM = 'room:';
/** What the people are called, by themselves or after the room that they are in. */
const FOLK = 'folk';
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

/** The lamps in a coach are seen at no more than so many steps on their way, or there would be too many kinds of everything. */
const dimmed = (power: number): number => (power > 0 && power < 1 ? Math.min(Math.ceil(power * 5), 4) / 5 : power);

/** Where the light comes out of a coach: the middle of that, and how far it is from there to either end. It is as long as the room of the passengers, as there are no lamps of theirs in a nose, or about as long as the coach if none is modelled. */
function lengthOf(body: THREE.Object3D, shell: THREE.Mesh): [middle: number, half: number] {
  const room = body.children.find((child): child is THREE.Mesh => child instanceof THREE.Mesh && child.name.startsWith(ROOM) && !isCab(child) && !isFolk(child) && rooms.has(child.name.slice(ROOM.length)));
  if (!room) return [0, (shell.geometry.boundingSphere?.radius ?? 0) * 0.85];
  if (!room.geometry.boundingBox) room.geometry.computeBoundingBox();
  const { min, max } = room.geometry.boundingBox!;
  return [(min.x + max.x) / 2, Math.max((max.x - min.x) / 2 - 6, 0)];
}

/** Light the lamps of the passengers, as far as their `power` goes from 0 to 1, or put them out: behind the windows that are drawn on a vehicle, and in the rooms of one that can be looked into. What falls out of them lies beside the track. */
export function setSaloonLamps(body: THREE.Object3D, power: number, light: CabinLight, folk = true): void {
  const [on, part] = [power > 0, dimmed(power)];
  for (const child of body.children) {
    if (!(child instanceof THREE.Mesh)) continue;
    if (child.name.startsWith(ROOM)) {
      if (isCab(child)) continue;
      const [name, folk] = child.name.slice(ROOM.length).split(FOLK);
      const room = rooms.get(name);
      if (!room) continue;
      child.material = on ? room.lit(part) : room.dark;
      child.userData.power = power;
      // whoever sits in there is in the light of the same lamps, which shine only once
      if (folk !== undefined) continue;
      child.userData.lights = on ? room.lamps.map((at) => ({ at: new THREE.Vector3(at[0], at[1], at[2]), way: DOWN, hue: isYellow(light.hue) ? WARM : light.hue, ...(at[3] === 'outside' ? { strength: 1.5, reach: 20, size: 0.7, spare: true } : { strength: at[3] ? 0.8 : 0.55, size: 0.5, bare: true }) })) : undefined;
      continue;
    }
    if (child.name === 'milk') child.material = power <= 0.5 ? MILK_DARK : isYellow(light.hue) ? MILK_WARM : MILK_LIT;
    const sheet = Sheet.of(child.material as THREE.Material);
    if (!sheet) continue;
    child.userData.saloon = on || light.seats ? { ...light, strength: part * light.strength, ...(light.seats && { folk }) } : null;
    // where one sees what is in there, one does so without light as well
    child.material = light.seats ? sheet.withLight({ ...light, strength: part * light.strength, folk }) : on || light.tinted ? sheet.withLight({ ...light, strength: part * light.strength }) : sheet.material;
    child.userData.power = power;
    const [middle, half] = lengthOf(body, child);
    child.userData.lights = on && half ? [{ at: new THREE.Vector3(middle, 15.5, 0), way: DOWN, hue: light.hue, strength: OUT * light.strength, reach: REACH, long: half }] : undefined;
  }
}

/** What is on in a cab, how far from 0 to 1, and where: at the front, at the rear, or at neither. Whoever drives is there as well, unless `driven` says otherwise, and so are the lamps in the instruments, which are on as long as the train is in `use`. */
export interface CabState {
  lamp: number;
  hall: number;
  end: 1 | -1 | 0;
  use: boolean;
  driven: boolean;
}

/** The same behind the windows of an engine: those of its cab, and those of the passage beside its machines if there is one. */
export function setCabWindows(body: THREE.Object3D, { lamp, hall: along, end, use, driven }: CabState, { hall, ...light }: CabinLight): void {
  const on = lamp > 0 && end !== 0;
  const open = light.open && { ...light.open, strength: on ? dimmed(lamp) * light.strength : 0 };
  const passage = hall && along > 0 && { hall: { ...hall, strength: dimmed(along) * hall.strength } };
  // windows that one can look through are open without any light as well
  const ends = light.ends && { ends: end || 1 };
  const lit: CabinLight | null = on || open || passage ? { ...light, strength: on ? dimmed(lamp) * light.strength : 0, open, ...ends, ...passage } : null;
  for (const child of body.children) {
    if (!(child instanceof THREE.Mesh)) continue;
    if (isCab(child)) {
      const [name, folk] = child.name.slice(ROOM.length).split(FOLK);
      const room = rooms.get(name);
      const leads = name.endsWith(AT_REAR) ? end < 0 : end > 0;
      if (room) child.material = leads && lamp ? room.lit(dimmed(lamp)) : leads && use ? room.dials : room.dark;
      if (folk !== undefined) child.visible = leads && use && driven;
      continue;
    }
    const sheet = Sheet.of(child.material as THREE.Material);
    // behind the other windows of a coach with a cab are its passengers, whose lamps are on by themselves
    const saloon = child.userData.saloon as CabinLight | null | undefined;
    if (sheet) child.material = saloon !== undefined && open ? sheet.withLight({ ...(saloon ?? { hue: light.hue, strength: 0 }), open, ...ends }) : lit ? sheet.withLight(lit) : sheet.material;
  }
}

/** Let the fire burn, with so much red and so much yellow in it from 0 to 1, or put it out. It shines out of its door into the cab. */
export function setFire(body: THREE.Object3D, burns: { red: number; yellow: number } | null): void {
  for (const child of body.children) {
    if (!(child instanceof THREE.Mesh) || child.name !== 'fire') continue;
    child.material = burns ? FIRES[Math.min(FIRES.length - 1, Math.floor((0.3 * burns.red + 0.7 * burns.yellow) * FIRES.length))] : ASHES;
    child.userData.lights = burns
      ? lightsIn(child, (y) => {
          const same = { way: BACK, reach: 17, floor: y - (child.userData.floor ?? FLOOR), size: 0.65 };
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
  const mesh = new THREE.Mesh(shape, name === 'glass' ? GLASS : name === 'pane' ? PANE : name === 'tint' ? TINT : name === 'milk' ? MILK_DARK : name === 'fire' ? ASHES : name === 'cab' ? ROOF_DARK : name === 'gear' || name === 'marker' || name === 'board' || name.endsWith('head') ? HEAD_DARK : TAIL_DARK);
  mesh.name = name;
  mesh.userData.hidden = isHidden;
  mesh.visible = !isHidden;
  // where each of them is, for the light that comes from it
  mesh.userData.rows = rows.length > 0;
  mesh.userData.lamps = (rows.length ? rows : lampsOf(shape)).map(({ x, y, z }) => [x, y, z]);
  return mesh;
}

/** The same with what is needed to see that it is bowed. */
function rounded(pane: THREE.BufferGeometry): THREE.BufferGeometry {
  const whole = mergeVertices(pane, 0.01);
  whole.computeVertexNormals();
  return whole;
}

/** A vehicle in the making: an assembly that can carry lamps and signs as well. */
const SIDES = [1, -1] as const;
/** So far behind its glass the wall of a cab may be. */
const THICK = 1.3;
/** And so far before and behind a wall everything belongs to it. */
const DEEP = 0.9;
/** The colours of the panes behind which the cab of what is being made is open, and how far along it they begin. */
let cutting: Openings | null = null;
/** What of a vehicle is open: the panes on it by their colours, as far from the front as `reach`, and how much there is behind them. Or windows that have been drawn on a wall with something solid behind it: from where to where along it, from which height to which, and how far out it is inside. */
export interface Openings {
  glass?: readonly string[];
  /** The glass that there is again where these panes have been is dark. */
  tinted?: boolean;
  reach: number;
  thick?: number;
  wall?: readonly [x0: number, x1: number, y0: number, y1: number, out: number];
  /** The same for the windows on either side of a boiler: where the wall is that they are in, and from where to where outwards and upwards they go. */
  front?: readonly [x: number, z0: number, z1: number, y0: number, y1: number];
}
/** Make a vehicle with its cab open behind panes of these colours. */
export function opened<T>(cut: Openings, make: () => T): T {
  cutting = cut;
  try {
    return make();
  } finally {
    cutting = null;
  }
}

/** Something that has been cut, in the colour it had: those are bytes. */
function recoated(cut: THREE.BufferGeometry, solid: THREE.BufferGeometry): THREE.BufferGeometry {
  const bytes = (solid.attributes.paint.array as Uint8Array).slice(0, 4);
  cut.setAttribute('paint', new THREE.BufferAttribute(Uint8Array.from({ length: cut.attributes.paint.count * 4 }, (_, i) => bytes[i % 4]), 4, true));
  return cut.setIndex(Array.from({ length: cut.attributes.position.count }, (_, i) => i));
}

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
  mate(seat: (kit: Assembly) => void): this {
    return this.apart(`mate-${FOLK}`, seat);
  }
  /**
   * A pantograph that is up when the train goes `ahead`, or when it goes back, and lies on the roof otherwise. Its parts are
   * drawn as they are when it is up, each where it belongs on the vehicle: see moving.ts. What is made for the front is
   * `turned` round for the rear. One whose arms make a diamond is two of these back to back, each with its half of the head: the `second` goes with the first.
   */
  arm(way: Way, { shaft, knee, tip, down, rod: lift }: Joints, metal: Paint, draw: Record<'lower' | 'upper' | 'head', (kit: Assembly) => void>, turned = false, second = false): this {
    const s = turned ? -1 : 1;
    const half = second ? '2' : '';
    const part = (name: string, [x, y, z]: readonly [number, number, number], make: (kit: Assembly) => void, turn?: number[]): void => {
      const kit = new Assembly();
      const own = new Assembly();
      own.dear(RAISED, () => make(own));
      kit.include(own, new THREE.Matrix4().makeRotationY(turned ? Math.PI : 0).setPosition(-s * x, -y, -s * z));
      this.aside.push({ name: `arm-${way}-${name}${half}`, kit, hidden: false, at: [s * x, y, s * z], turn });
    };
    part('lower', [...shaft, 0], draw.lower);
    part('upper', [...knee, 0], draw.upper);
    part('head', [...tip, 0], draw.head, [s * down[0], down[1]]);
    if (!lift) return this;
    // it is made one millimetre long, and drawn out to what it has to be
    const kit = new Assembly().add(metal, rod(lift.thick / 2, 1, 'x', 0.5, 0, 0, 8));
    this.aside.push({ name: `arm-${way}-rod${half}`, kit, hidden: false, at: [s * lift.foot[0], lift.foot[1], s * lift.foot[2]], turn: [s * lift.holds[0], lift.holds[1]] });
    return this;
  }

  /** Openings away what lies behind panes of glass in these colours, and the panes themselves, as far from the front as `reach`. Returns where the glass has been: the corners of its faces, three to each. */
  private openUp({ glass: colours = [], reach, thick = THICK, wall, front }: Openings): number[] {
    if (wall) this.openWall(wall);
    if (front) this.openFront(front);
    const panes: THREE.BufferGeometry[] = [];
    const corner = [0, 1, 2].map(() => new THREE.Vector3());
    const facing = (out: THREE.Vector3): THREE.Vector3 => out.copy(corner[1]).sub(corner[0]).cross(new THREE.Vector3().copy(corner[2]).sub(corner[0]));
    const isBehind = (x: number): boolean => x < reach;
    this.rework((solid, color) => {
      if (!colours.includes(color)) return solid;
      const g = solid.index ? solid.toNonIndexed() : solid;
      g.computeBoundingBox();
      if (isBehind(g.boundingBox!.min.x)) return solid;
      panes.push(g);
      return null;
    });
    const glass: number[] = front ? SIDES.flatMap((s) => {
      const [x, z0, z1, y0, y1] = front;
      const [near, far] = s > 0 ? [z1, z0] : [-z0, -z1];
      return [[y0, near], [y0, far], [y1, far], [y0, near], [y1, far], [y1, near]].flatMap(([y, z]) => [x, y, z]);
    }) : [];
    for (const { attributes: { position } } of panes) {
      const [whole, one] = [new THREE.Vector3(), new THREE.Vector3()];
      const faces: { n: THREE.Vector3; p: THREE.Vector3; corners: THREE.Vector3[] }[] = [];
      for (let i = 0; i < position.count; i += 3) {
        corner.forEach((c, k) => c.fromBufferAttribute(position, i + k));
        whole.add(facing(one));
        if (one.lengthSq() < 1e-10) continue;
        faces.push({ n: one.clone().normalize(), p: corner[0].clone(), corners: corner.map((c) => c.clone()) });
        for (const c of corner) glass.push(c.x, c.y, c.z);
      }
      // all of the pane is seen from where it faces
      whole.normalize();
      const right = new THREE.Vector3(0, 1, 0).cross(whole).normalize();
      const up = new THREE.Vector3().crossVectors(whole, right);
      const seen = (x: number, y: number, z: number): readonly [number, number] => [right.x * x + right.y * y + right.z * z, up.x * x + up.y * y + up.z * z];
      const ahead = faces.filter(({ n }) => n.dot(whole) > 0.05);
      const triangles = ahead.map(({ corners }) => corners.map(({ x, y, z }) => new THREE.Vector2(...seen(x, y, z))));
      const near = new THREE.Box3().setFromBufferAttribute(position as THREE.BufferAttribute).expandByScalar(thick);
      const box = new THREE.Box3();
      this.rework((solid) => {
        if (!near.intersectsBox(box.setFromBufferAttribute(solid.attributes.position as THREE.BufferAttribute))) return solid;
        let isCut = false;
        const cut = cutBy(solid, triangles, seen, () => true, (x, y, z, i) => {
          const { n, p } = ahead[i];
          const over = n.x * (x - p.x) + n.y * (y - p.y) + n.z * (z - p.z);
          const gone = over > -thick && over < 0.03;
          isCut ||= gone;
          return gone;
        });
        if (!isCut) return solid;
        const { count } = cut.attributes.position;
        if (!count) return null;
        return recoated(cut, solid);
      });
    }
    return glass;
  }

  /** Take away what is solid behind the windows in either side wall, but not what is drawn on it. */
  private openWall([x0, x1, y0, y1, out]: NonNullable<Openings['wall']>): void {
    const spot = (x: number, y: number): THREE.Vector2 => new THREE.Vector2(x, y);
    const triangles = [[spot(x0, y0), spot(x1, y0), spot(x1, y1)], [spot(x0, y0), spot(x1, y1), spot(x0, y1)]];
    this.rework((solid) => {
      solid.computeBoundingBox();
      const { min, max } = solid.boundingBox!;
      if (min.x > x1 || max.x < x0 || min.y > y1 || max.y < y0 || Math.max(max.z, -min.z) < out - 1) return solid;
      let isCut = false;
      const cut = cutBy(solid, triangles, (x, y) => [x, y], () => true, (_x, _y, z) => {
        const gone = Math.abs(z) > out - 1 && Math.abs(z) < out + 1;
        isCut ||= gone;
        return gone;
      });
      return !isCut ? solid : cut.attributes.position.count ? recoated(cut, solid) : null;
    }, false);
  }

  /** And all there is of the wall in front where its windows are. Each gets a frame. */
  private openFront([x, z0, z1, y0, y1]: NonNullable<Openings['front']>): void {
    const spot = (z: number, y: number): THREE.Vector2 => new THREE.Vector2(z, y);
    const triangles = SIDES.flatMap((s) => [[spot(s * z0, y0), spot(s * z1, y0), spot(s * z1, y1)], [spot(s * z0, y0), spot(s * z1, y1), spot(s * z0, y1)]]);
    this.rework((solid) => {
      solid.computeBoundingBox();
      const { min, max } = solid.boundingBox!;
      if (min.x > x + DEEP || max.x < x - DEEP || min.y > y1 || max.y < y0 || Math.max(max.z, -min.z) < z0) return solid;
      let isCut = false;
      const cut = cutBy(solid, triangles, (_x, y, z) => [z, y], () => true, (at) => {
        const gone = Math.abs(at - x) < DEEP;
        isCut ||= gone;
        return gone;
      });
      return !isCut ? solid : cut.attributes.position.count ? recoated(cut, solid) : null;
    });
    const t = 0.2;
    for (const s of SIDES) {
      for (const y of [y0, y1]) this.add(M.dark, box(0.3, t, z1 - z0 + t, x + 0.12, y, (s * (z0 + z1)) / 2));
      for (const z of [z0, z1]) this.add(M.dark, box(0.3, y1 - y0, t, x + 0.12, (y0 + y1) / 2, s * z));
    }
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
    if (cutting) {
      const glass = this.openUp(cutting);
      if (glass.length) this.lens(cutting.tinted ? 'tint' : 'pane', new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(glass, 3)));
      if (glass.length) group.userData.glass = glass.map((v, i) => (i % 3 ? v : v + this.ahead));
    }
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
    for (const { name, hidden, shapes, rows } of this.lenses.values()) group.add(lens(name, (name === 'tint' || name === 'pane' ? rounded(mergeGeometries(shapes)) : mergeGeometries(shapes)).translate(this.ahead, 0, 0), hidden, rows.map((at) => at.clone().setX(at.x + this.ahead))));
    return group;
  }
}
