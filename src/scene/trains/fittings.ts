import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { type OpenCab, type TrainType, hasGearLamps } from '../../data/trains';
import { Assembly, bar, rod } from '../drawing/build';
import { paint } from '../drawing/ink';
import { levelsOf } from '../drawing/levels';
import { CABINS, endsOf } from './driving';
import { lathed } from './china/engines';
import { lens } from './kit';
import { FURTHEST, laidOut, wipersOn, together } from './wipers';

/**
 * What is put on an engine when it is finished: the wipers on its windscreens, by
 * the table in wipers.ts, and the lamps under its frame by which the bogies are looked after. Both go
 * where its surface is, which is found out here, so that they fit whatever has
 * been built and hang on nothing.
 */

interface Faces {
  at: ArrayLike<number>;
  index: ArrayLike<number>;
  from: number;
  to: number;
}

/** The corners of a body that are drawn from near by, three to a face. */
function facesOf(body: THREE.Object3D): Faces | null {
  const [mesh] = body.children as THREE.Mesh[];
  const { position } = mesh.geometry.attributes;
  if (!position || !mesh.geometry.index) return null;
  const { geometry: { drawRange: { start, count } } } = levelsOf(mesh.geometry).list[0];
  const { array } = mesh.geometry.index;
  return { at: position.array, index: array, from: start, to: Math.min(start + count, array.length) };
}

/** Where a line along one axis (0 is x, 1 is y, 2 is z) goes through the faces of a body, if it has these places on the two others. */
function hits({ at, index, from, to }: Faces, axis: 0 | 1 | 2, u: number, v: number): number[] {
  const found: number[] = [];
  const [one, two] = axis === 2 ? [0, 1] : [1 - axis, 2];
  for (let i = from; i < to; i += 3) {
    const [a, b, c] = [3 * index[i], 3 * index[i + 1], 3 * index[i + 2]];
    const [au, az, bu, bz, cu, cz] = [at[a + one] - u, at[a + two] - v, at[b + one] - u, at[b + two] - v, at[c + one] - u, at[c + two] - v];
    if ((au > 0 && bu > 0 && cu > 0) || (au < 0 && bu < 0 && cu < 0) || (az > 0 && bz > 0 && cz > 0) || (az < 0 && bz < 0 && cz < 0)) continue;
    const all = (bu - au) * (cz - az) - (bz - az) * (cu - au);
    if (Math.abs(all) < 1e-9) continue;
    const [p, q] = [(bu * cz - bz * cu) / all, (cu * az - cz * au) / all];
    if (p < 0 || q < 0 || p + q > 1) continue;
    found.push(p * at[a + axis] + q * at[b + axis] + (1 - p - q) * at[c + axis]);
  }
  return found;
}

// ---------------------------------------------------------------------------
// Wipers

const BLACK = paint('#24292b', 'bare');
/** So far over the glass the arm and the blade are. */
const OVER = 0.2;
/** And so many degrees one may go that rests beside the glass before it has to be on it. */
const LATE = 24;
const UP = new THREE.Vector3(0, 1, 0);

/** Those faces of a body that are about the windscreen, by themselves, as there are so many others. */
function about({ at, index, from, to }: Faces, x0: number, x1: number): Faces {
  const own: number[] = [];
  for (let i = from; i < to; i += 3) {
    const xs = [at[3 * index[i]], at[3 * index[i + 1]], at[3 * index[i + 2]]];
    if (Math.max(...xs) > x0 && Math.min(...xs) < x1) own.push(index[i], index[i + 1], index[i + 2]);
  }
  return { at, index: own, from: 0, to: own.length };
}

/** The wipers of a vehicle, each on a windscreen that is there already. */
function* wipersOf(id: OpenCab, kind: string, liveryId: string, body: THREE.Object3D, long: number): Generator<THREE.Mesh> {
  const [all, cabin, set] = [facesOf(body), CABINS[id], wipersOn(id, kind, liveryId)];
  if (!all || !cabin || !set) return;
  const { sill: [y0, d0], head: [y1, d1] } = cabin;
  const { lies } = set;
  for (const e of endsOf(id)) {
    const ends = [e * (long / 2 - d1 - 6), e * (long / 2 - d0 + 4)].sort((p, q) => p - q) as [number, number];
    const near = about(all, ...ends);
    // where the glass is a pane of its own, which has been taken out, it has left its shape here
    const panes = e > 0 ? glassOf(body, ...ends) : null;
    /** What is on the vehicle at a place across and along or up, by the plan of its cab, and as it is. All of it as if this end were the front. */
    const meant = (a: number, at: number): THREE.Vector3 => (lies
      ? new THREE.Vector3(long / 2 - at, y0 + ((y1 - y0) * (at - d0)) / (d1 - d0), a)
      : new THREE.Vector3(long / 2 - d0 - ((d1 - d0) * (at - y0)) / (y1 - y0), at, a));
    const through = (faces: Faces, a: number, at: number): number[] => (lies ? hits(faces, 1, e * (long / 2 - at), e * a) : hits(faces, 0, at, e * a).map((x) => e * x));
    const surface = (a: number, at: number): THREE.Vector3 => {
      const p = meant(a, at);
      const own = lies ? p.y : p.x;
      const on = (faces: Faces | null, far: number): number | undefined => faces ? through(faces, a, at).filter((v) => Math.abs(v - own) < far).sort((u, v) => Math.abs(u - own) - Math.abs(v - own))[0] : undefined;
      const found = on(panes, 4) ?? on(near, 2.4) ?? own;
      return lies ? p.setY(found) : p.setX(found);
    };
    const isOnGlass = ({ x, y, z }: THREE.Vector3): boolean => !!panes && through(panes, z, lies ? long / 2 - x : y).length > 0;
    /** How far a wiper goes round on the glass that is there. */
    const plans = laidOut(cabin, set).map(({ upright, rect, by: flat, from }) => {
      // the glass under it, as a plane
      const [mid, half] = [(rect.a0 + rect.a1) / 2, (rect.a1 - rect.a0) * 0.3];
      const [low, high] = lies ? [d0, d1] : [y0, y1];
      const [c, r] = [(low + high) / 2, (high - low) * 0.3];
      const across = surface(mid + half, c).sub(surface(mid - half, c));
      const along = surface(mid, c + r).sub(surface(mid, c - r));
      const normal = along.cross(across).normalize();
      if (normal.dot(UP) + normal.x < 0) normal.negate();
      const at = (p: readonly [number, number]): THREE.Vector3 => surface(...p).addScaledVector(normal, OVER);
      const root = at(from.foot);
      const tips = from.blade.map(at);
      const k = at(from.knee);
      /** Where a point of it is after it has turned so far about some axis. */
      const turned = (p: THREE.Vector3, axis: THREE.Vector3, by: number): THREE.Vector3 => {
        const go = (v: THREE.Vector3): THREE.Vector3 => v.clone().sub(root).applyAxisAngle(axis, by).add(root);
        return upright ? go(k).add(p).sub(k) : go(p);
      };
      // from right to up is the other way round when one looks along this axis
      const way = -Math.sign(flat);
      let by = -flat;
      if (panes) {
        let far = 0;
        for (let deg = 3; deg <= FURTHEST; deg += 3) {
          const turn = (way * deg * Math.PI) / 180;
          const isOn = tips.every((tip) => isOnGlass(turned(tip, normal, turn)));
          if (isOn) far = turn;
          else if (deg > LATE) break;
        }
        if (far) by = far;
      }
      return { upright, normal, root, tips, k, turned, by };
    });
    const common = set.twice && together(plans.map(({ by }) => by));
    for (const { upright, normal, root, tips, k, turned, by: alone } of plans) {
      let by = common || alone;
      // on a pane that is bowed it turns about an axis that keeps its tip near the glass all the way, or the end of the arm if the blade only follows that
      const axis = normal.clone();
      {
        const tip = upright ? k : tips[1];
        const onto = ({ x, y, z }: THREE.Vector3): THREE.Vector3 => surface(z, lies ? long / 2 - x : y).addScaledVector(normal, OVER);
        const [half, far] = [onto(turned(tip, normal, by / 2)), onto(turned(tip, normal, by))];
        const better = half.clone().sub(tip).cross(far.clone().sub(tip)).normalize();
        if (better.dot(normal) < 0) better.negate();
        if (better.lengthSq() > 0.5 && better.dot(normal) > 0.9) {
          const [u, v] = [tip, far].map((p) => p.clone().sub(root).projectOnPlane(better));
          axis.copy(better);
          by = Math.sign(by) * u.angleTo(v);
        }
      }
      // and nothing of the glass stands out over its blade on the way
      let lift = 0;
      for (const part of [0, 0.25, 0.5, 0.75, 1]) for (const f of [0, 0.5, 1]) {
        const p = turned(tips[0].clone().lerp(tips[1], f), axis, by * part);
        const over = surface(p.z, lies ? long / 2 - p.x : p.y).sub(p).dot(normal) + 0.08;
        if (over < 1) lift = Math.max(lift, over);
      }
      for (const p of [root, k, ...tips]) p.addScaledVector(normal, lift);
      const round = new THREE.Matrix4().makeRotationY(e > 0 ? 0 : Math.PI);
      const put = (name: string, origin: THREE.Vector3, turn: number[], ...solids: THREE.BufferGeometry[]): THREE.Mesh => {
        const own = new Assembly().add(BLACK, ...solids);
        const kit = new Assembly();
        kit.include(own, round.clone().multiply(new THREE.Matrix4().makeTranslation(-origin.x, -origin.y, -origin.z)));
        const mesh = kit.mesh();
        mesh.name = name;
        mesh.position.copy(origin).applyMatrix4(round);
        mesh.userData.turn = turn;
        return mesh;
      };
      const turn = [...axis.clone().applyMatrix4(round).toArray(), by];
      const line = (p: THREE.Vector3, q: THREE.Vector3, thick: number): THREE.BufferGeometry => bar(p.toArray(), q.toArray(), thick);
      const arm = [line(root, k, 0.15), line(root.clone().addScaledVector(normal, 0.1), root.clone().addScaledVector(normal, -1 - lift), 0.42)];
      const strip = line(tips[0], tips[1], 0.2);
      if (!upright) {
        yield put('wiper', root, turn, ...arm, strip, line(k, tips[0].clone().lerp(tips[1], 0.5), 0.14));
        continue;
      }
      yield put('wiper', root, turn, ...arm);
      yield put('wiper-blade', k, [...turn, ...k.clone().sub(root).applyMatrix4(round).toArray()], strip, rod(0.16, 0.3, 'x', ...k.toArray(), 8));
    }
  }
}

/** The panes of a windscreen that one looks through: those that have been taken out of the body, and those of clear glass. */
function glassOf(body: THREE.Object3D, x0: number, x1: number): Faces | null {
  const at: number[] = [...((body.userData.glass as number[] | undefined) ?? [])];
  for (const child of body.children) {
    if (!(child instanceof THREE.Mesh) || (!['glass', 'pane', 'tint'].includes(child.name))) continue;
    const { index, attributes: { position } } = child.geometry as THREE.BufferGeometry;
    for (let i = 0; i < (index?.count ?? position.count); i++) {
      const j = index ? index.getX(i) : i;
      at.push(position.getX(j), position.getY(j), position.getZ(j));
    }
  }
  if (!at.length) return null;
  const faces = about({ at, index: Array.from({ length: at.length / 3 }, (_, i) => i), from: 0, to: at.length / 3 }, x0, x1);
  return faces.to ? faces : null;
}

// ---------------------------------------------------------------------------
// Lamps over the wheels

/** They hang no lower over driving wheels than this. */
const LOWEST = 11;
/** Between which heights the boards are that they hang under, where those lie just over the wheels. */
const BOARDS: Partial<Record<string, readonly [number, number]>> = { croc: [8.5, 10.4] };
/** How thick a bulb is, and how long. */
const [THICK, LONG] = [0.3, 0.62];
/** How far out they may be, the best place first, and how far to either side of the middle of a bogie. */
const OUT = [8.5, 8.1, 8.9, 7.7, 7.3, 6.8, 6.3];
/** Behind a skirt one hangs at least so far, or its shine would come through that. */
const BEHIND = 1.9;
const BESIDE = 6.5;

/** A small white bulb under the frame, on both sides wherever there are wheels. */
function gearOf(type: TrainType, kind: string, body: THREE.Object3D, axles?: readonly number[]): THREE.Mesh | null {
  const faces = facesOf(body);
  if (!faces || body.children.some(({ name }) => name === 'gear')) return null;
  const unit = [...(type.goods?.engine ?? []), ...type.units(type.cars.min), ...type.units(type.cars.max)].find(({ model }) => model === kind);
  if (!unit) return null;
  const { length, turned, trucks = [] } = unit;
  const insets = turned ? [unit.insets[1], unit.insets[0]] : unit.insets;
  const pivots = [length / 2 - insets[0], insets[1] - length / 2, ...trucks.map((d) => (turned ? -1 : 1) * (length / 2 - d))];
  const row = [...(axles ?? [])].sort((p, q) => p - q);
  // between the driving wheels, or on either side of the middle of a bogie
  const places = row.length > 1 ? row.slice(1).map((x, i) => (x + row[i]) / 2) : pivots.length > 2 ? pivots : pivots.flatMap((x) => [x - BESIDE, x + BESIDE]);
  // the boards along a boiler are far above the frame
  const [low, high] = BOARDS[type.id] ?? (row.length ? [LOWEST, 18.5] : [4.6, 12]);
  /** What there is over a place to hang one on, so far out. */
  const over = (x: number, z: number): number => Math.min(...hits(faces, 1, x, z).filter((y) => y > low && y <= high));
  const isFree = (x: number, z: number, foot: number): boolean => !hits(faces, 2, x, foot - LONG / 2).some((wall) => Math.sign(z) * wall > Math.abs(z) && Math.sign(z) * wall < Math.abs(z) + BEHIND);
  // All of them are in one line, as high as each other. It is where most of them have something above them, and nothing close in front.
  const all = places.flatMap((x) => [-1, 1].map((s) => ({ x, s })));
  const lines = OUT.map((z) => {
    const feet = all.map(({ x, s }) => over(x, s * z)).filter(Number.isFinite).sort((p, q) => p - q);
    const level = feet[Math.floor(feet.length * 0.3)] ?? Infinity;
    return { z, level, good: Number.isFinite(level) ? all.filter(({ x, s }) => over(x, s * z) > level - 0.05 && isFree(x, s * z, level)).length : 0 };
  });
  const { z, level, good } = lines.reduce((best, one) => (one.good > best.good ? one : best));
  const at = Number.isFinite(level) && good ? level : row.length && !BOARDS[type.id] ? LOWEST + 1.6 : Infinity;
  if (!Number.isFinite(at)) return null;
  const bulbs: THREE.BufferGeometry[] = [];
  for (const { x, s } of all) {
    const end = Array.from({ length: 6 }, (_, i): [number, number] => [THICK * Math.sin((i * Math.PI) / 10), at - LONG + THICK * (1 - Math.cos((i * Math.PI) / 10))]);
    bulbs.push(lathed([...end, [THICK, at + 0.1]], x, s * z, 14));
  }
  if (!bulbs.length) return null;
  return lens('gear', mergeGeometries(bulbs.map((one) => {
    const plain = new THREE.BufferGeometry().setAttribute('position', one.attributes.position);
    return plain.setIndex(one.index ?? Array.from({ length: one.attributes.position.count }, (_, i) => i));
  })), false);
}

/** All of that for a vehicle of this type, which has a cab to look into if it says how `long` it is. */
export function fittingsOf(type: TrainType, kind: string, liveryId: string, body: THREE.Object3D, long: number | null, axles?: readonly number[]): THREE.Mesh[] {
  const gear = hasGearLamps(type, kind) ? gearOf(type, kind, body, axles) : null;
  return [...(long !== null ? wipersOf(type.id as OpenCab, kind, liveryId, body, long) : []), ...(gear ? [gear] : [])];
}
