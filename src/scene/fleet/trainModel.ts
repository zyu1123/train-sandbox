import * as THREE from 'three';
import { type Pose, clamp, compose, pose } from '../../core/math';
import type { Ride } from '../../core/motion';
import type { CarPose } from '../../core/train';
import { type TrainType, type Unit, isEngine, isHauled, plainModel } from '../../data/trains';
import { Copies } from '../drawing/copies';
import { lamplight } from '../drawing/lamplight';
import { type Level, levelFor, levelsOf } from '../drawing/levels';
import { TRACK, placeAt } from '../drawing/look';
import { type View, Watched } from '../drawing/view';
import type { Stack } from '../trains';
import { axlesOf, bogieFrame, type BogieStyle, hasLamps, lampsLit, setLamps, styleKey, wheelset } from '../trains/kit';
import { type Body, clearOut, fetchBody, ownerOf } from './bodies';
import { linkBetween } from './link';
import { stockOf } from './stocks';

interface Vehicle {
  body: THREE.Object3D;
  /** The solids that it is made of, the ways in which each of them can be drawn, and which of these it is at the moment. */
  parts: { mesh: THREE.Mesh; list: readonly Level[]; at: number }[];
  /** How far any of it is from its middle. */
  reach: number;
  /** What it is a copy of. */
  like: Body;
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

/** Is there anybody in a vehicle, and light for them? Not in a goods wagon. */
const isInhabited = ({ goods }: TrainType, model: string): boolean => !goods || /-(seat|sleeper|soft|diner)|compartment|open|diner|dome/.test(model);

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
  /** There is somebody at either end of it who has the lamps there on. */
  private readonly pulls: boolean;
  /** Which of the vehicles have light behind their windows. That comes from a battery if there is no engine. */
  private readonly lit: readonly boolean[];
  /** What there is of light on it: behind the windows of every coach, and at its ends. */
  private readonly lamps: Parameters<typeof lamplight.add>[0] = (put) => {
    this.vehicles.forEach(({ body }, i) => {
      const { elements } = body.matrixWorld;
      lampsLit(body, (lamps) => put(lamps, elements));
      const half = this.units[i].length / 2 - 12;
      if (this.lit[i]) put([-half, 13.5, 0, 46, half, 13.5, 0, -1, 0.6, 0.5, 0.32, 0], elements);
    });
  };

  constructor(type: TrainType, private readonly units: Unit[], liveryId: string) {
    this.pulls = !isHauled(type) || units.some(({ model }) => isEngine(model));
    this.lit = units.map((unit) => isInhabited(ownerOf(type, liveryId, unit).type, unit.model));
    const styles = new Map<string, { style: BogieStyle; at: [number, number][] }>();
    const alike = new Map<Body, number[]>();
    let head = 0;
    this.vehicles = units.map((unit, i) => {
      const { model, length, insets, trucks = [], gap = type.gap } = unit;
      const pivots = [insets[0], length - insets[1], ...trucks];
      const owner = ownerOf(type, liveryId, unit);
      const like = fetchBody(owner, model);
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
      const own = { reach: length / 2 + BEYOND, like, gear: stock.gear?.(kind, body) };
      if (own.gear || hasLamps(body)) {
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
    this.stacks = units.flatMap((unit, vehicle) => (stockOf(ownerOf(type, liveryId, unit).type).stacks?.(plainModel(unit.model)) ?? []).map((stack) => ({ ...stack, vehicle })));
  }

  /** Millimetres from one beat of a steam engine's exhaust to the next. */
  get beat(): number | undefined {
    return this.stacks.find(({ kind }) => kind === 'steam')?.beat;
  }

  /** It is on the table now, and not in somebody's hand or in a picture. */
  lightUp(): void {
    lamplight.add(this.lamps);
  }

  bodyOf(vehicle: number): THREE.Object3D {
    return this.vehicles[vehicle].body;
  }

  isTurned(vehicle: number): boolean {
    return !!this.units[vehicle].turned;
  }

  /** The leading end shows its headlights and the trailing one its tail lights. Cabs in between are dark, and so is whatever stands somewhere without an engine. */
  light(direction: 1 | -1): void {
    const last = this.vehicles.length - 1;
    this.vehicles.forEach(({ body }, i) => {
      const [ahead, behind] = this.isTurned(i) ? (['rear-', ''] as const) : (['', 'rear-'] as const);
      setLamps(body, this.pulls && i === 0 ? direction > 0 : null, ahead);
      setLamps(body, this.pulls && i === last ? direction < 0 : null, behind);
    });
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
    lamplight.delete(this.lamps);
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
