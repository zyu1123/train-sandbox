import * as THREE from 'three';
import { BEAM, LEG } from '../../core/footing/shape';
import { compose, pose } from '../../core/math';
import type { Pier, PierForm } from '../../core/piers';
import { Assembly, type Model, once, box as solid } from '../drawing/build';
import type { Placed } from '../drawing/crowd';
import type { Paint } from '../drawing/ink';
import { Later } from '../drawing/later';
import { BRICK, CONCRETE, CUT_STONE, DRESSED_STONE } from './coats';

/** The piers under a line above the table. x runs along the track, z across it, and they stand on y = 0, wherever the ground is. */

/** An upright with round ends: so long across the track and so thick along it. The foot may be of another size than the top. */
function round(long: number, thick: number, bottom: number, top: number, headLong = long, headThick = thick): THREE.BufferGeometry {
  const sides = 7;
  /** Half the outline, from one end of it to the other, for either end of the ring. */
  const ring = (l: number, t: number): [number, number][] =>
    [1, -1].flatMap((end) => Array.from({ length: sides + 1 }, (_, i): [number, number] => {
      const a = (Math.PI * i) / sides;
      return [(end * t * Math.cos(a)) / 2, end * ((l - t) / 2 + (t * Math.sin(a)) / 2)];
    }));
  const [low, high] = [ring(long, thick), ring(headLong, headThick)];
  const position: number[] = [];
  const count = low.length;
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % count;
    const [a, b, c, d] = [[low[i], bottom], [low[j], bottom], [high[j], top], [high[i], top]] as [[number, number], number][];
    for (const [[x, z], y] of [a, c, b, a, d, c]) position.push(x, y, z);
    for (const [x, z] of [high[i], [0, 0], high[j]]) position.push(x, top, z); // the lid
    for (const [x, z] of [low[j], [0, 0], low[i]]) position.push(x, bottom, z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.computeVertexNormals();
  return g;
}

/** With a ring round its top and another round its foot, as piers of stone and of brick have them. */
function oval(kit: Assembly, height: number, shaft: Paint, trim: Paint): void {
  kit.add(trim, round(25, 9.4, 0, 2.4), round(25, 9.4, height - 2.6, height)).add(shaft, round(22, 7.4, 2.4, height - 2.6));
}

/** With a head like a hammer, which carries two tracks on one leg. */
function hammer(kit: Assembly, height: number): void {
  const head = Math.min(9, height - 4);
  kit.add(CONCRETE, round(34, 11, 0, 2.4), round(29, 8.6, 2.4, height - head), round(29, 8.6, height - head, height - 3.4, 60, 9.6), round(60, 9.6, height - 3.4, height));
}

/** A square post with a cap as wide as the roadbed. */
function post(kit: Assembly, height: number): void {
  const [foot, cap] = [1.6, 2.4];
  kit.add(CONCRETE, solid(10, foot, 18, 0, foot / 2, 0), solid(5.4, height - foot - cap, 11, 0, (height + foot - cap) / 2, 0), solid(6.6, cap, 22, 0, height - cap / 2, 0));
}

/** No more than a block, at the foot of a slope: as wide as what it stands for. */
const LOW = 9;
const BLOCK: Record<Exclude<PierForm, 'own'>, [long: number, wide: number]> = { post: [7, 21], oval: [9, 25], brick: [9, 25], wide: [9, 56] };

/** What is less high than this is made as high as this. */
const LEAST = 0.5;

function build({ form, seat, ledge, both }: Pier, z: number): Model {
  const height = Math.max(z - seat, LEAST);
  const kit = new Assembly();
  if (ledge) {
    // two in one: the high half carries what lies on it, and the truss stands on the low one behind it
    const low = Math.max(z - ledge, LEAST);
    kit.add(CONCRETE, solid(9, height, 22, 5.5, height / 2, 0), solid(10, low, 26, -4, low / 2, 0));
  } else if (form === 'own') kit.add(CONCRETE, both ? solid(40, height, 28, 0, height / 2, 0) : solid(21.5, height, 28, -9.25, height / 2, 0)); // a little wider than the legs that stand on it
  else if (height < LOW) kit.add(CONCRETE, solid(BLOCK[form][0], height, BLOCK[form][1], 0, height / 2, 0));
  else if (form === 'wide') hammer(kit, height);
  else if (form === 'oval') oval(kit, height, CUT_STONE, CONCRETE);
  else if (form === 'brick') oval(kit, height, BRICK, DRESSED_STONE);
  else post(kit, height);
  return kit.model();
}

type Look = Pick<Placed, 'model' | 'fit'>;

/**
 * Under track that goes up and down with the ground hardly two piers are as
 * high as each other. So they are only made for every so many millimetres, and
 * whatever is to be higher or less high than one of these is that one drawn out
 * a little, or pressed together. All that stand under a line of the usual
 * piers are just what they are.
 */
const STEP = 2.5;
const nearest = (height: number, least: number): number => Math.max(Math.round(height / STEP) * STEP, least + STEP);
const drawnOut = (by: number): THREE.Matrix4 | undefined => (Math.abs(by - 1) < 1e-6 ? undefined : new THREE.Matrix4().makeScale(1, by, 1));

/** What a pier looks like. Those that are alike share a model, however high the ground is that they stand on. */
export function pierLook(pier: Pier): Look {
  const { form, seat, ledge, both } = pier;
  const height = pier.z - pier.foot;
  // the two halves of one with a ledge are not equally high
  const made = ledge ? height : nearest(height, seat);
  const model = once(`pier:${form}:${made.toFixed(1)}:${seat}:${ledge ?? ''}:${both ?? ''}`, () => new Later(() => build(pier, made)));
  return { model, fit: ledge ? undefined : drawnOut(Math.max(height - seat, LEAST) / (made - seat)) };
}

/** Half as thick as a leg, which stands on a block like any pier, and how high that is. */
const [SHAFT, BLOCK_HIGH] = [3.5, 1.6];
const beamModel = (long: number): Model =>
  once(`beam:${long.toFixed(1)}`, () => new Later(() => new Assembly().add(CONCRETE, solid(8, BEAM, long, 0, BEAM / 2, 0)).model()));
const buildLeg = (high: number): Model =>
  new Assembly().add(CONCRETE, solid(2 * LEG, BLOCK_HIGH, 2 * LEG, 0, BLOCK_HIGH / 2, 0), solid(2 * SHAFT, high - BLOCK_HIGH, 2 * SHAFT, 0, (high + BLOCK_HIGH) / 2, 0)).model();
function legLook(high: number): Look {
  const made = nearest(high, BLOCK_HIGH);
  return { model: once(`leg:${made.toFixed(1)}`, () => new Later(() => buildLeg(made))), fit: drawnOut(high / made) };
}

/** All that a pier is made of, each part of it where it stands: a beam that lies across the line has its legs somewhere beside that. */
export function pierParts(pier: Pier, id: string): Placed[] {
  const { beam } = pier;
  if (!beam) return [{ id, pose: { ...pier, z: pier.foot }, ...pierLook(pier) }];
  const { from, to } = beam;
  const under = pier.z - pier.seat - BEAM;
  const spot = (at: number, z: number): Placed['pose'] => ({ ...compose(pier, pose(0, at)), z });
  const legs = beam.legs.map(({ at, foot }, i): Placed => ({ id: `${id}:${i}`, pose: spot(at, foot), ...legLook(under - foot) }));
  return [{ id, pose: spot((from + to) / 2, under), model: beamModel(to - from) }, ...legs];
}
