import * as THREE from 'three';
import type { Pier, PierForm } from '../../core/piers';
import { Assembly, type Model, once, box as solid } from '../drawing/build';
import { Later } from '../drawing/later';
import type { Paint } from '../drawing/ink';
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

function build({ form, seat, ledge, both }: Pier, z: number): Model {
  const height = Math.max(z - seat, 0.5);
  const kit = new Assembly();
  if (ledge) {
    // two in one: the high half carries what lies on it, and the truss stands on the low one behind it
    const low = Math.max(z - ledge, 0.5);
    kit.add(CONCRETE, solid(9, height, 22, 5.5, height / 2, 0), solid(10, low, 26, -4, low / 2, 0));
  } else if (form === 'own') kit.add(CONCRETE, both ? solid(40, height, 28, 0, height / 2, 0) : solid(21.5, height, 28, -9.25, height / 2, 0)); // a little wider than the legs that stand on it
  else if (height < LOW) kit.add(CONCRETE, solid(BLOCK[form][0], height, BLOCK[form][1], 0, height / 2, 0));
  else if (form === 'wide') hammer(kit, height);
  else if (form === 'oval') oval(kit, height, CUT_STONE, CONCRETE);
  else if (form === 'brick') oval(kit, height, BRICK, DRESSED_STONE);
  else post(kit, height);
  return kit.model();
}

/** The model of a pier. Those that are alike share one, however high the ground is that they stand on. */
export function pierModel(pier: Pier): Model {
  const height = pier.z - pier.foot;
  return once(`pier:${pier.form}:${height.toFixed(1)}:${pier.seat}:${pier.ledge ?? ''}:${pier.both ?? ''}`, () => new Later(() => build(pier, height)));
}
