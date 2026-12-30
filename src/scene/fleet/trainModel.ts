import * as THREE from 'three';
import { type Pose, clamp, compose, pose } from '../../core/math';
import type { Ride } from '../../core/motion';
import type { CarPose } from '../../core/train';
import { type TrainType, type Unit, plainModel } from '../../data/trains';
import { Copies } from '../drawing/copies';
import { type Level, levelFor, levelsOf } from '../drawing/levels';
import { TRACK, placeAt } from '../drawing/look';
import { type View, Watched } from '../drawing/view';
import { STOCK, type Stack } from '../trains';
import { axlesOf, bogieFrame, type BogieStyle, setLamps, styleKey, wheelset } from '../trains/kit';
import { type Body, clearOut, fetchBody, ownerOf } from './bodies';
import { linkBetween } from './link';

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

/** All the bogies of one style in a train, which are drawn together: their frames, and their wheels. */
interface Trucks {
  axles: number[];
  wheel: number;
  frames: Copies | null;
  wheels: Copies;
  /** How far the wheels are seen to have turned, in radians. */
  turn: number;
  /** Which of the vehicle's trucks each of them is. */
  at: [vehicle: number, truck: number][];
}

/** One end of a vehicle, `ahead` of the middle of its body. */
const endOf = ({ body, climb }: CarPose, ahead: number): Pose => compose(body, { ...pose(ahead, 0), z: ahead * Math.sin(climb) });

const holder = new THREE.Object3D();
const matrix = new THREE.Matrix4();

/** A whole train, free to be put anywhere on the track. */
export class TrainModel {
  readonly group = new Watched((view) => this.look(view));
  private readonly vehicles: Vehicle[];
  /** Every chimney and exhaust on the train, and which vehicle it is on. */
  readonly stacks: (Stack & { vehicle: number })[];
  /** How far behind the front of the train each of its axles is. */
  readonly axles: number[] = [];
  private readonly trucks: Trucks[] = [];
  /** What is between two trains that are coupled, and which is the first vehicle behind it. */
  private readonly links: { part: THREE.Mesh; rear: number }[] = [];
  private travelled = 0;

  constructor(
    type: TrainType,
    private readonly units: Unit[],
    liveryId: string,
  ) {
    const styles = new Map<string, { style: BogieStyle; at: [number, number][] }>();
    let head = 0;
    this.vehicles = units.map((unit, i) => {
      const { model, length, insets, trucks = [], gap = type.gap } = unit;
      const pivots = [insets[0], length - insets[1], ...trucks];
      const owner = ownerOf(type, liveryId, unit);
      const like = fetchBody(owner, model);
      like.users++;
      const [stock, kind] = [STOCK[owner.type.id], plainModel(model)];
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
      const body = like.model.clone();
      this.group.add(body);
      const part = unit.of && !units[i - 1].of && linkBetween(type, owner.type, units[i - 1].gap!);
      if (part) this.links.push({ part, rear: i });
      return { body, parts: partsOf(body), reach: length / 2 + BEYOND, like, gear: stock.gear?.(kind, body) };
    });
    for (const { part } of this.links) this.group.add(part);
    clearOut();
    for (const { style, at } of styles.values()) {
      const [axles, frame] = [axlesOf(style), bogieFrame(style)];
      const frames = frame && new Copies(this.group, frame, at.length);
      const wheels = new Copies(this.group, wheelset(style), at.length * axles.length);
      this.trucks.push({ axles, wheel: style.wheel, frames, wheels, turn: 0, at });
    }
    this.stacks = units.flatMap((unit, vehicle) => (STOCK[ownerOf(type, liveryId, unit).type.id].stacks?.(plainModel(unit.model)) ?? []).map((stack) => ({ ...stack, vehicle })));
  }

  /** Millimetres from one beat of a steam engine's exhaust to the next. */
  get beat(): number | undefined {
    return this.stacks.find(({ kind }) => kind === 'steam')?.beat;
  }

  bodyOf(vehicle: number): THREE.Object3D {
    return this.vehicles[vehicle].body;
  }

  isTurned(vehicle: number): boolean {
    return !!this.units[vehicle].turned;
  }

  /** The leading end shows its headlights and the trailing one its tail lights. Cabs in between are dark. */
  light(direction: 1 | -1): void {
    const last = this.vehicles.length - 1;
    for (const { body } of this.vehicles.slice(1, -1)) setLamps(body, null);
    setLamps(this.vehicles[0].body, direction > 0);
    if (this.units[last].turned) setLamps(this.vehicles[last].body, direction < 0);
    else setLamps(this.vehicles[last].body, direction < 0, 'rear-');
  }

  /** Put every part where it belongs once the train has come `travelled` millimetres, with its bodies as they ride. */
  place(poses: CarPose[], travelled = 0, ride?: Pick<Ride, 'leans' | 'pitch'>): void {
    this.vehicles.forEach(({ body, gear }, i) => {
      const give = gear ? STIFF : 1;
      seatBody(body, poses[i].body, this.isTurned(i), (ride?.leans[i] ?? 0) * give, (ride?.pitch ?? 0) * give, poses[i].climb);
      gear?.(travelled);
    });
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
        axles.forEach((x, k) => {
          matrix.makeRotationZ(-trucks.turn).setPosition(x, wheel, 0).premultiply(holder.matrix);
          wheels.put(i * axles.length + k, matrix);
        });
      });
      frames?.settle(at.length);
      wheels.settle(at.length * axles.length);
    }
  }

  /** Draw every part as finely as it has to be for where it is seen from. */
  private look(view: View): void {
    for (const { body: { position: { x, y, z } }, parts, reach, like } of this.vehicles) {
      const speck = view.speckAt(x, y, z, reach);
      if (speck < 0) continue;
      like.sheet?.seen(speck);
      for (const part of parts) {
        part.at = levelFor(part.list, speck, part.at);
        part.mesh.geometry = part.list[part.at].geometry;
      }
    }
    for (const { frames, wheels } of this.trucks) {
      frames?.look(view);
      wheels.look(view);
    }
  }

  /** The bodies are shared, and stay for as long as they are in use. */
  dispose(): void {
    for (const { frames, wheels } of this.trucks) {
      frames?.dispose();
      wheels.dispose();
    }
    for (const { part } of this.links) part.geometry.dispose();
    for (const { like } of this.vehicles) like.users--;
    clearOut();
  }
}
