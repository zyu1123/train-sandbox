import * as THREE from 'three';
import { type Pose, clamp, compose, pose } from '../../core/math';
import type { Ride } from '../../core/motion';
import type { CarPose } from '../../core/train';
import { type Extra, type TrainType, type Unit, CAB_LIGHT, HALL_LIGHT, SINGLE_CABS, cabinLight, isBulb, hasDriver, hasColdLamps, hasHall, isCabOpen, isEngine, isHauled, plainModel, streamlined } from '../../data/trains';
import type { Figures } from '../drawing/build';
import { Copies } from '../drawing/copies';
import { type Level, levelFor, levelsOf } from '../drawing/levels';
import { TRACK, placeAt } from '../drawing/look';
import { Sheet } from '../drawing/sheets';
import { type View, Watched } from '../drawing/view';
import type { Stack } from '../trains';
import { Arms, Wipers, axlesOf, bogieFrame, type BogieStyle, hasLamps, isCrew, numbersOf, placeOf, setCabLamp, setCabWindows, setFire, setFolk, setGearLamps, setLamps, setMarkers, setSaloonLamps, styleKey, wheelset } from '../trains/kit';
import { type Body, type Worn, bodyFor, clearOut, fetchBody, ownerOf } from './bodies';
import { linkBetween } from './link';
import { cabSpan } from '../trains/cabs';
import type { CabinLight } from '../drawing/ink';
import { stockOf } from './stocks';
import { warmUp, warmer } from '../trains/kit/bulbs';

interface Vehicle {
  body: THREE.Object3D;
  /** The solids that it is made of, the ways in which each of them can be drawn, and which of these it is at the moment. */
  parts: { mesh: THREE.Mesh; list: readonly Level[]; at: number }[];
  /** How far any of it is from its middle. */
  reach: number;
  /** What it is a copy of. */
  like: Body;
  /** The light that its passengers have, if it takes any. */
  light: ReturnType<typeof cabinLight>;
  /** That behind the windows of its cab, if it is an engine. */
  cab: CabinLight | null;
  gear?: (travelled: number) => void;
}

/** Vehicles that look the same and have nothing on them that moves or could be lit, like most wagons. They are drawn together, however many they are. */
interface Alike {
  which: number[];
  /** The solids that each of them is made of, and where on it they are. */
  parts: { copies: Copies; on: THREE.Matrix4 }[];
}

/** A vehicle is a little longer than from one end of its body to the other. */
const BEYOND = 12;

function partsOf(body: THREE.Object3D): Vehicle['parts'] {
  const parts: Vehicle['parts'] = [];
  body.traverse((mesh) => {
    if (mesh instanceof THREE.Mesh) parts.push({ mesh, list: levelsOf(mesh.geometry).list, at: 0 });
  });
  return parts;
}

/** How high above the rails the point is that a body leans and nods about. */
const PIVOT = 6;
/** An engine whose wheels are held in its frame has hardly any springs: it moves by this part of what others do. */
const STIFF = 0.3;
/**
 * The furthest that a wheel is seen to turn from one frame to the next. At
 * speed it really turns further, but the bolts on it are a quarter turn apart,
 * and it would seem to stand still or to roll backwards.
 */
const BLUR = 0.52;

/**
 * Put a body where it belongs, leaning to its right and pointing up in front
 * by so many radians, on a track that climbs by `climb`.
 */
function seatBody(body: THREE.Object3D, at: Pose, turned: boolean, lean: number, pitch: number, climb: number): void {
  placeAt(body, at, TRACK.railTop, turned ? Math.PI : 0);
  const facing = turned ? -1 : 1;
  // it nods about a point above the rails, and follows a slope about the middle between its bogies
  body.rotation.set(facing * lean, body.rotation.y, facing * (pitch + climb), 'YZX');
  const [c, s] = [Math.cos(at.h) * PIVOT, Math.sin(at.h) * PIVOT];
  body.position.x += c * pitch - s * lean;
  body.position.z -= s * pitch + c * lean;
}

/** All the bogies of one style in a train, which are drawn together: their frames, and their wheels, unless these are a part of the frame. */
interface Trucks {
  axles: number[];
  wheel: number;
  frames: Copies | null;
  wheels: Copies | null;
  /** How far the wheels are seen to have turned, in radians. */
  turn: number;
  /** Which of the vehicle's trucks each of them is. */
  at: [vehicle: number, truck: number][];
}

/** One end of a vehicle, `ahead` of the middle of its body. */
export const endOf = ({ body, climb }: CarPose, ahead: number): Pose => compose(body, { ...pose(ahead, 0), z: ahead * Math.sin(climb) });

const holder = new THREE.Object3D();
const matrix = new THREE.Matrix4();

/** A whole train, free to be put anywhere on the track. */
export class TrainModel {
  readonly group = new Watched((view) => this.look(view));
  private readonly vehicles: Vehicle[];
  private readonly alike: Alike[];
  /** Every chimney and exhaust on the train, and which vehicle it is on. */
  readonly stacks: (Stack & { vehicle: number })[];
  /** How far behind the front of the train each of its axles is. */
  readonly axles: number[] = [];
  private readonly trucks: Trucks[] = [];
  /** What is between two trains that are coupled, and which is the first vehicle behind it. */
  private readonly links: { part: THREE.Mesh; rear: number }[] = [];
  private travelled = 0;
  /** There is somebody at either end of it who has the lamps there on, as there is not where it stands without an engine. */
  private readonly pulls: boolean;
  /** How bright the red and the yellow of its fire are. */
  private readonly fire = { red: 0.7, yellow: 0.4 };
  private burns = false;
  private direction: 1 | -1 = 1;
  private dark: readonly Extra[] = [];
  /** It has bulbs, and not diodes, and some of them are not yet as bright as they are to be. */
  private readonly bulbs: boolean;
  private warming = false;
  /** How far on the lamps behind its windows are. */
  private inside: Record<'cab' | 'hall' | 'saloon', number> | null = null;
  private readonly arms: Arms;
  private readonly wipers: Wipers;
  /** The wipers in front of whoever sits in its cab, and what else is in there. */
  private own: { inside: THREE.Object3D; wipers: Wipers } | null = null;

  constructor(
    private readonly type: TrainType,
    private readonly units: Unit[],
    worn: Worn,
    thrifty = false,
  ) {
    this.bulbs = !hasColdLamps(type, type.liveries.find(({ id }) => id === worn.livery));
    this.pulls = !isHauled(type) || units.some(({ model }) => isEngine(model));
    const styles = new Map<string, { style: BogieStyle; at: [number, number][] }>();
    const alike = new Map<Body, number[]>();
    let head = 0;
    this.vehicles = units.map((unit, i) => {
      const { model, length, insets, trucks = [], gap = type.gap } = unit;
      const pivots = [insets[0], length - insets[1], ...trucks];
      const owner = ownerOf(type, worn, unit);
      const made = bodyFor(owner, model, thrifty);
      const like = fetchBody(owner, made);
      like.users++;
      const [stock, kind] = [stockOf(owner.type), plainModel(model)];
      stock.trucks(kind, owner.livery.id).forEach((style, k) => {
        if (!style) return;
        this.axles.push(...axlesOf(style).map((x) => head + pivots[k] - x));
        const key = styleKey(style);
        const others = styles.get(key);
        if (others) others.at.push([i, k]);
        else styles.set(key, { style, at: [[i, k]] });
      });
      this.axles.push(...(stock.axles?.(kind) ?? []).map((x) => head + length / 2 - x));
      head += length + gap;
      const part = i && type.couples && unit.of && !units[i - 1].of ? linkBetween(type, owner.type, units[i - 1].gap!) : null;
      if (part) this.links.push({ part, rear: i });
      const body = like.model.clone();
      if (like.model.userData.figures) body.add(numbersOf(like.model.userData.figures as Figures[], placeOf(i)));
      const isOpen = isCabOpen(owner.type);
      const span = hasDriver(owner.type, kind) ? cabSpan(owner.type, unit) : null;
      const cab = span && { ...CAB_LIGHT, span, ...(streamlined(owner.type) && { tinted: true as const }), ...(isOpen && { open: { ...CAB_LIGHT, span } }), ...(isOpen && !SINGLE_CABS.includes(owner.type.id) && { ends: 1 as const }), ...(hasHall(owner.type, kind) && { hall: HALL_LIGHT }) };
      if (cab && isOpen) {
        const [shell] = body.children as THREE.Mesh[];
        const sheet = Sheet.of(shell.material as THREE.Material);
        if (sheet) {
          const glass = new THREE.Mesh(shell.geometry, sheet.glass(cab.span, !!cab.ends, !!cab.tinted));
          glass.name = 'panes';
          body.add(glass);
        }
      }
      const own = { cab, reach: length / 2 + BEYOND, like, light: cabinLight(owner.type, kind, made !== model), gear: stock.gear?.(kind, body) };
      // whatever has more to it than what is painted on it is not like any other
      if (own.gear || own.cab || own.light || hasLamps(body) || body.children.length > 1) {
        this.group.add(body);
        return { body, parts: partsOf(body), ...own };
      }
      const others = alike.get(like);
      if (others) others.push(i);
      else alike.set(like, [i]);
      return { body: new THREE.Object3D(), parts: [], ...own };
    });
    this.alike = [...alike].map(([{ model }, which]) => ({
      which,
      parts: partsOf(model).map(({ mesh }) => {
        mesh.updateMatrix();
        const { geometry, material, matrix: on } = mesh;
        return { copies: new Copies(this.group, { geometry, material: material as THREE.ShaderMaterial }, which.length), on };
      }),
    }));
    for (const { part } of this.links) this.group.add(part);
    clearOut();
    for (const { style, at } of styles.values()) {
      const [axles, frame, pair] = [axlesOf(style), bogieFrame(style), wheelset(style)];
      const frames = frame && new Copies(this.group, frame, at.length);
      const wheels = pair && new Copies(this.group, pair, at.length * axles.length);
      this.trucks.push({ axles, wheel: style.wheel, frames, wheels, turn: 0, at });
    }
    const bodies = this.vehicles.map(({ body }) => body);
    this.arms = new Arms(bodies);
    this.arms.turn(true, true);
    this.wipers = new Wipers(bodies);
    this.stacks = units.flatMap((unit, vehicle) => (stockOf(ownerOf(type, worn, unit).type).stacks?.(plainModel(unit.model)) ?? []).map((stack) => ({ ...stack, vehicle })));
  }

  /** Millimetres from one beat of a steam engine's exhaust to the next. */
  get beat(): number | undefined {
    return this.stacks.find(({ kind }) => kind === 'steam')?.beat;
  }

  bodyOf(vehicle: number): THREE.Object3D {
    return this.vehicles[vehicle].body;
  }

  /** Somebody sits in one of its vehicles: what is inside is put there, and its shell is not drawn if it is `bare`. Nobody is aboard any more without one. */
  enter(vehicle: number | null, inside: THREE.Object3D | null = null, bare = false): void {
    if (this.own?.inside !== (inside ?? undefined)) this.own = inside && { inside, wipers: new Wipers([inside]) };
    this.vehicles.forEach(({ parts, body }, i) => {
      const isIn = i === vehicle;
      if (isIn && inside && inside.parent !== body) body.add(inside);
      if (!isIn) for (const one of body.children.filter((child) => child.userData.aboard)) one.removeFromParent();
      for (const { mesh } of parts) {
        // its lamps go on throwing their light, but nothing of it is to be seen from behind, and the wipers are on the glass of the cab
        if (isIn && (bare || isCrew(mesh) || (inside && mesh.name.startsWith('wiper')))) mesh.layers.disable(0);
        else mesh.layers.enable(0);
      }
    });
  }

  isTurned(vehicle: number): boolean {
    return !!this.units[vehicle].turned;
  }

  /** The leading end shows its headlights and the trailing one its tail lights. Cabs in between are dark. At `once` the pantographs are where they belong for that, and otherwise they go there by and by. */
  light(direction: 1 | -1, once = true): void {
    this.direction = direction;
    this.arms.turn(direction > 0, once);
    this.lamps();
  }

  /** Light everything in it but what is to be dark, and have the people on board unless they are to stay at home. */
  extras(dark: readonly Extra[]): void {
    this.dark = dark;
    this.burns = !dark.includes('fire');
    this.inside ??= { cab: this.aim('cab'), hall: this.aim('hall'), saloon: this.aim('saloon') };
    this.warming = true;
    this.saloons();
    for (const { body } of this.vehicles) {
      setFolk(body, !dark.includes('folk'), !dark.includes('lamps'));
      setCabLamp(body, !dark.includes('cab'), this.bulbs);
      setGearLamps(body, !dark.includes('gear'), this.bulbs);
      setFire(body, this.burns ? this.fire : null);
    }
    this.lamps();
  }

  /** Whether such lamps are to be on. */
  private readonly aim = (one: Extra): number => (this.dark.includes(one) ? 0 : 1);

  /** The lamps in its coaches. White tubes are on at once. */
  private saloons(): void {
    for (const { body, light } of this.vehicles) if (light) setSaloonLamps(body, isBulb(light) ? this.inside!.saloon : this.aim('saloon'), light, !this.dark.includes('folk'));
  }

  /** Time goes by for the bulbs in it. Returns whether any is still on its way. */
  private warm(dt: number): boolean {
    if (!this.warming) return false;
    this.warming = false;
    for (const { body } of this.vehicles) if (warmUp(body, dt)) this.warming = true;
    const { inside } = this;
    if (!inside) return true;
    for (const one of ['cab', 'hall', 'saloon'] as const) {
      if (inside[one] === this.aim(one)) continue;
      inside[one] = warmer(inside[one], this.aim(one), dt);
      if (inside[one] !== this.aim(one)) this.warming = true;
      if (one === 'saloon') this.saloons();
      this.cabs();
    }
    return true;
  }

  /** The lamps at its ends, and what there is in its cabs. Without these lamps it is not in use: nobody drives it, and the instruments are dark. */
  private lamps(): void {
    const { direction, dark, vehicles } = this;
    const last = vehicles.length - 1;
    const use = this.pulls && !dark.includes('lamps');
    const { lanterns, dots } = this.type;
    const cold = !this.bulbs;
    this.warming = true;
    vehicles.forEach(({ body }, i) => {
      const [ahead, behind] = this.isTurned(i) ? (['rear-', ''] as const) : (['', 'rear-'] as const);
      setMarkers(body, use, this.bulbs);
      setLamps(body, use && i === 0 ? direction > 0 : null, ahead, lanterns, dots, cold, this.bulbs && !dots);
      setLamps(body, use && i === last ? direction < 0 : null, behind, lanterns, dots, cold, this.bulbs && !dots);
    });
    this.cabs();
  }

  /** What is behind the windows of its cabs. */
  private cabs(): void {
    const { direction, dark, vehicles, inside, bulbs } = this;
    const use = this.pulls && !dark.includes('lamps');
    const [lamp, hall] = (['cab', 'hall'] as const).map((one) => (bulbs && inside ? inside[one] : this.aim(one)));
    // it is driven from the cab that comes first
    const cabs = vehicles.flatMap(({ cab }, i) => (cab ? [i] : []));
    const leading = direction > 0 ? cabs[0] : cabs[cabs.length - 1];
    vehicles.forEach(({ body, cab }, i) => {
      if (!cab) return;
      const end = !cab.open ? 1 : i !== leading ? 0 : !cab.ends ? 1 : this.isTurned(i) ? (-direction as 1 | -1) : direction;
      setCabWindows(body, { lamp, hall, end, use, driven: !dark.includes('folk') }, cab);
    });
  }

  /** Time goes by for its pantographs and its bulbs. Returns whether any of them is still on its way. */
  raise(dt: number): boolean {
    const warms = this.warm(dt);
    return this.arms.step(dt) || warms;
  }

  /** And for its wipers, which go while it is in use and something falls. Returns whether there is anything new to see. */
  wipe(dt: number, falls: 'rain' | 'snow' | null): boolean {
    const wet = this.dark.includes('lamps') ? null : falls;
    const inside = this.own?.wipers.step(wet, dt) ?? false;
    return this.wipers.step(wet, dt) || inside;
  }

  /** How far somebody is from the nearest end of it. */
  farFrom(eyes: THREE.Vector3): number {
    return Math.min(...[this.vehicles[0], this.vehicles[this.vehicles.length - 1]].map(({ body }) => body.position.distanceTo(eyes)));
  }

  /** The fire blazes up and dies down, the red of it and the yellow each by themselves and at random. */
  flicker(): void {
    if (!this.burns) return;
    const { fire } = this;
    fire.red = Math.random() < 0.3 ? 0.35 + 0.65 * Math.random() : Math.max(0.3, fire.red * 0.86);
    fire.yellow = Math.random() < 0.22 ? 0.4 + 0.6 * Math.random() : fire.yellow * 0.68;
    for (const { body } of this.vehicles) setFire(body, fire);
  }

  /** Put every part where it belongs once the train has come `travelled` millimetres, with its bodies as they ride. */
  place(poses: CarPose[], travelled = 0, ride?: Pick<Ride, 'leans' | 'pitch'>): void {
    this.vehicles.forEach(({ body, gear }, i) => {
      const give = gear ? STIFF : 1;
      seatBody(body, poses[i].body, this.isTurned(i), (ride?.leans[i] ?? 0) * give, (ride?.pitch ?? 0) * give, poses[i].climb);
      // one that stands the other way round goes backwards
      gear?.(this.isTurned(i) ? -travelled : travelled);
    });
    for (const { which, parts } of this.alike) {
      which.forEach((vehicle, i) => {
        const { body } = this.vehicles[vehicle];
        body.updateMatrix();
        body.matrixWorld.copy(body.matrix);
        for (const { copies, on } of parts) copies.put(i, matrix.multiplyMatrices(body.matrix, on));
      });
      for (const { copies } of parts) copies.settle(which.length);
    }
    for (const { part, rear } of this.links) {
      const [from, to] = [endOf(poses[rear], this.units[rear].length / 2), endOf(poses[rear - 1], -this.units[rear - 1].length / 2)];
      const long = Math.hypot(to.x - from.x, to.y - from.y);
      placeAt(part, { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2, z: (from.z + to.z) / 2, h: Math.atan2(to.y - from.y, to.x - from.x) }, TRACK.railTop);
      part.rotation.set(0, part.rotation.y, Math.atan2(to.z - from.z, long), 'YZX');
    }
    const moved = travelled - this.travelled;
    this.travelled = travelled;
    for (const trucks of this.trucks) {
      const { axles, wheel, frames, wheels, at } = trucks;
      trucks.turn += clamp(moved / wheel, -BLUR, BLUR);
      at.forEach(([vehicle, truck], i) => {
        placeAt(holder, poses[vehicle].bogies[truck], TRACK.railTop);
        holder.rotation.set(0, holder.rotation.y, poses[vehicle].slopes[truck], 'YZX');
        holder.updateMatrix();
        frames?.put(i, holder.matrix);
        if (!wheels) return;
        axles.forEach((x, k) => {
          matrix.makeRotationZ(-trucks.turn).setPosition(x, wheel, 0).premultiply(holder.matrix);
          wheels.put(i * axles.length + k, matrix);
        });
      });
      frames?.settle(at.length);
      wheels?.settle(at.length * axles.length);
    }
  }

  /** Draw every part as finely as it has to be for where it is seen from. */
  private look(view: View): void {
    for (const { body: { position: { x, y, z } }, parts, reach, like } of this.vehicles) {
      if (!parts.length) continue;
      const speck = view.speckAt(x, y, z, reach);
      if (speck < 0) continue;
      like.sheet?.seen(speck);
      for (const part of parts) {
        part.at = levelFor(part.list, speck, part.at);
        part.mesh.geometry = part.list[part.at].geometry;
      }
    }
    for (const { parts } of this.alike) for (const { copies } of parts) copies.look(view);
    for (const { frames, wheels } of this.trucks) {
      frames?.look(view);
      wheels?.look(view);
    }
  }

  /** The bodies are shared, and stay for as long as they are in use. */
  dispose(): void {
    for (const { parts } of this.alike) for (const { copies } of parts) copies.dispose();
    for (const { frames, wheels } of this.trucks) {
      frames?.dispose();
      wheels?.dispose();
    }
    for (const { part } of this.links) part.geometry.dispose();
    for (const { like } of this.vehicles) like.users--;
    clearOut();
  }
}
