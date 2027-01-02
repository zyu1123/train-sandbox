import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { type OpenCab, type TrainType, hasCab, isCabOpen } from '../../data/trains';
import { Assembly, bar, rod } from '../drawing/build';
import { paint } from '../drawing/ink';
import { levelsOf } from '../drawing/levels';
import { CABINS, endsOf } from './driving';
import { lathed } from './china/engines';
import { lens } from './kit';

/**
 * What is put on an engine when it is finished: the wipers on its windscreens,
 * and the lamps under its frame by which the bogies are looked after. Both go
 * where its surface is, which is found out here, so that they fit whatever has
 * been built and hang on nothing.
 */

type Point = readonly [a: number, y: number];

/** The corners of a body that are drawn from near by, three to a face. */
function facesOf(body: THREE.Object3D): { at: ArrayLike<number>; index: ArrayLike<number>; from: number; to: number } | null {
  const [mesh] = body.children as THREE.Mesh[];
  const { position } = mesh.geometry.attributes;
  if (!position || !mesh.geometry.index) return null;
  const { geometry: { drawRange: { start, count } } } = levelsOf(mesh.geometry).list[0];
  const { array } = mesh.geometry.index;
  return { at: position.array, index: array, from: start, to: Math.min(start + count, array.length) };
}

/** Where a line along one axis (0 is x, 1 is y, 2 is z) goes through the faces of a body, if it has these places on the two others. */
function hits({ at, index, from, to }: NonNullable<ReturnType<typeof facesOf>>, axis: 0 | 1 | 2, u: number, v: number): number[] {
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

/** A wiper at rest, seen from in front: where it turns, where its arm holds the blade, and the ends of that. The blade of some stays upright on its way. */
interface Wiper {
  foot: Point;
  knee: Point;
  blade: readonly [Point, Point];
  upright?: true;
}

const straight = (foot: Point, tip: Point): Wiper => {
  const on = (t: number): Point => [foot[0] + (tip[0] - foot[0]) * t, foot[1] + (tip[1] - foot[1]) * t];
  return { foot, knee: on(0.6), blade: [on(0.28), tip] };
};
const jointed = (foot: Point, knee: Point, from: Point, to: Point, upright?: true): Wiper => ({ foot, knee, blade: [from, to], ...(upright && { upright }) });
/** The same on the other side. */
const pair = (make: (s: 1 | -1) => Wiper): Wiper[] => [make(-1), make(1)];

/** How they lie in photographs, and from where to where a pane goes from the middle outwards. An engine that has them otherwise in some colours is there with these after its name. */
const WIPERS: Record<OpenCab | `${OpenCab}:${string}`, { pane: Point; all: readonly Wiper[] }> = {
  hxd3d: { pane: [0.53, 6.37], all: pair((s) => jointed([s * 5, 15.9], [s * 2.7, 16.9], [s * 0.45, 16.95], [s * 4.5, 16.95])) },
  hxd1: { pane: [0.74, 6.5], all: pair((s) => jointed([s * 3.62, 15.9], [s * 0.75, 19.2], [s * 0.75, 17.15], [s * 0.75, 20.4], true)) },
  ss1: { pane: [0.52, 8], all: pair((s) => jointed([s * 4.2, 22], [s * 4.78, 20.96], [s * 4.78, 20.96], [s * 7.55, 18.7])) },
  'ss1:taiyuan': { pane: [0.52, 8], all: pair((s) => jointed([s * 4.3, 22], [s * 5.45, 20.3], [s * 5.45, 20.3], [s * 6.65, 17.9])) },
  ss8: { pane: [1.49, 7.3], all: pair((s) => straight([s * 4.2, 21.4], [s * 6.95, 18.4])) },
  'ss8:guangzhou': { pane: [1.49, 7.3], all: pair((s) => straight([s * 4.2, 21.4], [s * 6.9, 18.2])) },
  ss9: { pane: [0.72, 7.17], all: [jointed([3.96, 16.43], [1.38, 18.66], [1.79, 17.23], [1.16, 20.02], true), jointed([-4.03, 16.48], [-6.4, 18.57], [-6.49, 17.37], [-6.53, 20.15], true)] },
  'ss9:shenyang': { pane: [0.72, 7.17], all: pair((s) => jointed([s * 4.06, 16.45], [s * 5.9, 18.75], [s * 5.9, 17.5], [s * 5.95, 19.9], true)) },
  df4b: { pane: [1.17, 7.62], all: pair((s) => jointed([s * 5.75, 23.6], [s * 6.95, 21.35], [s * 7.33, 22], [s * (s > 0 ? 7.15 : 6.45), 19.6])) },
  df4bk: { pane: [1.17, 7.62], all: pair((s) => jointed([s * 5.75, 23.6], [s * 6.95, 21.35], [s * 7.33, 22], [s * (s > 0 ? 7.15 : 6.45), 19.6])) },
  df11: { pane: [0.83, 7.83], all: [jointed([4.55, 17.25], [4.23, 19.85], [5.16, 19.09], [2.77, 20.66]), jointed([-4.55, 17.25], [-6.47, 19.12], [-6.32, 20.77], [-6.7, 18.5])] },
  'df11:white': { pane: [0.83, 7.83], all: [jointed([4.5, 17.35], [6.75, 19.85], [7.55, 20.87], [5.92, 18.8]), jointed([-4.55, 17.35], [-5.55, 19.4], [-6.76, 21.25], [-5.34, 18.95])] },
  df11g: { pane: [0.6, 8], all: pair((s) => jointed([s * 6.1, 16.6], [s * 2.8, 17.45], [s * 0.7, 17.9], [s * 4.7, 17.3])) },
  ef65: { pane: [0.7, 8.8], all: [straight([-5, 21.4], [-4.2, 18]), straight([3.2, 21.4], [4, 18])] },
  ef81: { pane: [0.85, 9.6], all: pair((s) => straight([s * 5.2, 21.4], [s * 3.4, 18.2])) },
  ef210: { pane: [0.35, 9.2], all: [straight([-4.6, 16.5], [-2.6, 20.6]), straight([4.4, 16.5], [2.6, 20.6])] },
};

const BLACK = paint('#24292b', 'bare');
/** So far over the glass the arm and the blade are. */
const OVER = 0.2;
/** They go round no further than this, in degrees, and no nearer to the edge of the glass. */
const [FURTHEST, EDGE] = [105, 0.25];
/** And as far beyond it, if they lie there. */
const SLACK = 0.1;

/** The wipers of an engine, each on a windscreen that is there already. */
function* wipersOf(id: OpenCab, liveryId: string, body: THREE.Object3D): Generator<THREE.Mesh> {
  const faces = facesOf(body);
  if (!faces) return;
  const cabin = CABINS[id];
  const { long, sill: [y0, d0], head: [y1, d1] } = cabin;
  const { pane: [inner, outer], all } = WIPERS[`${id}:${liveryId}`] ?? WIPERS[id];
  const meant = (y: number): number => long / 2 - (d0 + ((d1 - d0) * (y - y0)) / (y1 - y0));
  for (const e of endsOf(cabin)) {
    for (const { foot, knee, blade, upright } of all) {
      const s = Math.sign(blade[0][0] + blade[1][0]);
      // the glass, as a plane. Of all that is at this place on the front it is what is nearest to where it ought to be
      const glass = (a: number, y: number): number => hits(faces, 0, y, e * a).map((x) => e * x).filter((x) => Math.abs(x - meant(y)) < 2.4).sort((p, q) => Math.abs(p - meant(y)) - Math.abs(q - meant(y)))[0] ?? meant(y);
      const [middle, mid] = [(s * (inner + outer)) / 2, (y0 + y1) / 2];
      const rise = (glass(middle, y1 - 0.6) - glass(middle, y0 + 0.6)) / (y1 - y0 - 1.2);
      const [in1, out1] = [s * (inner + 0.6), s * (outer - 1.4)];
      const aside = (glass(out1, mid) - glass(in1, mid)) / (out1 - in1);
      const flat = (a: number, y: number): number => glass(middle, mid) + rise * (y - mid) + aside * (a - middle);
      // where the glass is bowed, nothing of it stands out over that plane
      const bow = Math.max(0, ...[in1, middle, out1].flatMap((a) => [y0 + 0.5, mid, y1 - 0.5].map((y) => glass(a, y) - flat(a, y)).filter((off) => off < 0.8)));
      const normal = new THREE.Vector3(1, -rise, -aside).normalize();
      const at = ([a, y]: Point, over = OVER): THREE.Vector3 => new THREE.Vector3(flat(a, y) + bow, y, a).addScaledVector(normal, over);
      // round its foot, in the one direction or the other, as far as the blade stays on the glass
      const root = at(foot);
      const [k, ...tips] = [knee, ...blade].map((p) => at(p).sub(root));
      const gone = (by: number): number => {
        const turn = (v: THREE.Vector3): THREE.Vector3 => v.clone().applyAxisAngle(normal, by);
        return Math.max(...tips.map((tip, i) => {
          // one that begins above the glass or below it comes no further out than it is at rest
          const own = blade[i][1];
          const [low, high] = [Math.min(y0 + EDGE, own - SLACK), Math.max(y1 - EDGE, own + SLACK)];
          const { y, z } = (upright ? turn(k).add(tip).sub(k) : turn(tip)).add(root);
          return Math.max(inner + EDGE - s * z, s * z - outer + EDGE, low - y, y - high);
        }));
      };
      const most = Math.max(0, gone(0));
      const reach = [1, -1].map((way) => {
        let far = 0;
        for (let deg = 3; deg <= FURTHEST; deg += 3) {
          // what rests beyond the edge has to come onto the glass first
          if (gone((way * deg * Math.PI) / 180) > Math.max(most * (1 - deg / 40), 0)) break;
          far = way * deg;
        }
        return far;
      });
      const by = ((Math.abs(reach[0]) >= Math.abs(reach[1]) ? reach[0] : reach[1]) * Math.PI) / 180;
      const turned = new THREE.Matrix4().makeRotationY(e > 0 ? 0 : Math.PI);
      const put = (name: string, from: THREE.Vector3, turn: number[], ...solids: THREE.BufferGeometry[]): THREE.Mesh => {
        const own = new Assembly().add(BLACK, ...solids);
        const kit = new Assembly();
        kit.include(own, turned.clone().multiply(new THREE.Matrix4().makeTranslation(-from.x, -from.y, -from.z)));
        const mesh = kit.mesh();
        mesh.name = name;
        mesh.position.copy(from).applyMatrix4(turned);
        mesh.userData.turn = turn;
        return mesh;
      };
      const axis = normal.clone().applyMatrix4(turned);
      const line = (from: Point, to: Point, thick: number, over = OVER): THREE.BufferGeometry => bar(at(from, over).toArray(), at(to, over).toArray(), thick);
      const arm = [line(foot, knee, 0.15), bar(root.clone().addScaledVector(normal, 0.1).toArray(), root.clone().addScaledVector(normal, -1).toArray(), 0.42)];
      const strip = line(blade[0], blade[1], 0.2, OVER - 0.05);
      if (!upright) {
        yield put('wiper', root, [...axis.toArray(), by], ...arm, strip, line(knee, [(blade[0][0] + blade[1][0]) / 2, (blade[0][1] + blade[1][1]) / 2], 0.14));
        continue;
      }
      yield put('wiper', root, [...axis.toArray(), by], ...arm);
      const hold = at(knee);
      yield put('wiper-blade', hold, [...axis.toArray(), by, ...k.clone().applyMatrix4(turned).toArray()], strip, rod(0.16, 0.3, 'x', ...hold.toArray(), 8));
    }
  }
}

// ---------------------------------------------------------------------------
// Lamps over the wheels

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
  const places = axles?.length ? axles.map((x) => x + 1.9) : pivots.length > 2 ? pivots : pivots.flatMap((x) => [x - BESIDE, x + BESIDE]);
  // the boards along a boiler are far above the frame
  const [low, high] = axles?.length ? [9.2, 16] : [4.6, 12];
  const bulbs: THREE.BufferGeometry[] = [];
  for (const x of places) for (const s of [-1, 1]) {
    const spots = OUT.map((z) => ({ z, foot: Math.min(...hits(faces, 1, x, s * z).filter((y) => y > low - 1)) })).filter(({ foot }) => foot >= low && foot <= high);
    const isFree = ({ z, foot }: (typeof spots)[number]): boolean => !hits(faces, 2, x, foot - LONG / 2).some((wall) => s * wall > z && s * wall < z + BEHIND);
    const spot = spots.find(isFree) ?? spots[spots.length - 1];
    if (spot) {
      const { z, foot } = spot;
      const end = Array.from({ length: 6 }, (_, i): [number, number] => [THICK * Math.sin((i * Math.PI) / 10), foot - LONG + THICK * (1 - Math.cos((i * Math.PI) / 10))]);
      bulbs.push(lathed([...end, [THICK, foot + 0.1]], x, s * z, 14));
    }
  }
  if (!bulbs.length) return null;
  return lens('gear', mergeGeometries(bulbs.map((one) => {
    const plain = new THREE.BufferGeometry().setAttribute('position', one.attributes.position);
    return plain.setIndex(one.index ?? Array.from({ length: one.attributes.position.count }, (_, i) => i));
  })), false);
}

/** All of that for an engine of this type. */
export function fittingsOf(type: TrainType, kind: string, liveryId: string, body: THREE.Object3D, axles?: readonly number[]): THREE.Mesh[] {
  if (!hasCab(type, kind)) return [];
  const gear = gearOf(type, kind, body, axles);
  return [...(isCabOpen(type) ? wipersOf(type.id as OpenCab, liveryId, body) : []), ...(gear ? [gear] : [])];
}
