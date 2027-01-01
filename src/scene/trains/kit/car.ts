import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Assembly, box, rod } from '../../drawing/build';
import { wash } from '../../drawing/ink';
import { FacePen } from './pen';

const HEAD_LIT = wash('#fff7dc', 1, 1);
const HEAD_DARK = wash('#dedbd0');
const TAIL_LIT = wash('#ff6a5c', 1, 1);
const TAIL_DARK = wash('#8f2f28');

/** The lamps at a vehicle's front, and those at its rear if it has a cab there too. */
type LampName = 'head' | 'tail' | 'rear-head' | 'rear-tail';

/**
 * Show the lamps at one end of a vehicle for the way the train is going:
 * headlights when that end leads, tail lights when it trails, and none of them
 * where something is coupled to it.
 */
export function setLamps(body: THREE.Object3D, leading: boolean | null, end: '' | 'rear-' = ''): void {
  for (const child of body.children) {
    if (!(child instanceof THREE.Mesh)) continue;
    const head = child.name === `${end}head`;
    if (!head && child.name !== `${end}tail`) continue;
    const lit = head === leading;
    child.visible = lit || !child.userData.hidden;
    child.material = head ? (lit ? HEAD_LIT : HEAD_DARK) : lit ? TAIL_LIT : TAIL_DARK;
  }
}

/** Is there any lamp on a vehicle that could be lit? */
export const hasLamps = (body: THREE.Object3D): boolean => body.children.some(({ name }) => /^(rear-)?(head|tail)$/.test(name));

/** How far the headlamps of a train light its way, how far down it from the train they are pointed, and the cosine of half the angle of their beam. */
const [BEAM, AIMED, WIDE] = [520, 330, Math.cos(0.24)];

/** Where the lamps are that this is made of: what is within so many millimetres belongs to one of them. */
const APART = 3.2;
function middles({ attributes: { position } }: THREE.BufferGeometry): THREE.Vector3[] {
  const found: { sum: THREE.Vector3; count: number; first: THREE.Vector3 }[] = [];
  for (let i = 0; i < position.count; i++) {
    const at = new THREE.Vector3().fromBufferAttribute(position, i);
    const own = found.find(({ first }) => first.distanceTo(at) < APART);
    if (own) {
      own.sum.add(at);
      own.count++;
    } else found.push({ sum: at.clone(), count: 1, first: at });
  }
  return found.map(({ sum, count }) => sum.divideScalar(count));
}

/** What light comes from the lamps of a vehicle that are lit just now, in the numbers of lamplight.ts. */
export function lampsLit(body: THREE.Object3D, tell: (lamps: readonly number[]) => void): void {
  for (const mesh of body.children) {
    if (!(mesh instanceof THREE.Mesh) || (mesh.material !== HEAD_LIT && mesh.material !== TAIL_LIT)) continue;
    let { lamps } = mesh.userData;
    if (!lamps) {
      const way = mesh.name.startsWith('rear-') ? -1 : 1;
      const all: THREE.Vector3[] = mesh.userData.middles;
      const share = 1 / Math.sqrt(all.length);
      lamps = mesh.userData.lamps = all.flatMap(({ x, y, z }) => {
        const [px, py] = [x + mesh.position.x + way * 0.5, y + mesh.position.y];
        return mesh.name.endsWith('head')
          ? [px, py, z, BEAM, px + way * BEAM, py - (py / AIMED) * BEAM, z * 0.5, WIDE, 1.2 * share, 1.08 * share, 0.84 * share, 0.5 * share]
          : [px, py, z, 24, px, py, z, -1, 0.9 * share, 0.16 * share, 0.1 * share, 0.4 * share];
      });
    }
    tell(lamps);
  }
}

/** All the lamps of one name on a vehicle. They are dark until somebody sets them. A hidden one cannot be seen until it is lit. */
export function lens(name: string, shape: THREE.BufferGeometry, isHidden: boolean): THREE.Mesh {
  const mesh = new THREE.Mesh(shape, name.endsWith('head') ? HEAD_DARK : TAIL_DARK);
  mesh.name = name;
  mesh.userData.hidden = isHidden;
  // once it is on the graphics card nobody can read any more where its corners are
  mesh.userData.middles = middles(shape);
  return mesh;
}

/** A vehicle in the making: an assembly that can carry lamps and signs as well. */
export class Car extends Assembly {
  private readonly lenses = new Map<string, { name: LampName; hidden: boolean; shapes: THREE.BufferGeometry[] }>();
  /** How far forwards all of it is moved in the end: it is put on the track by its middle, which is not where it was drawn if a part of its nose is missing. */
  ahead = 0;

  /** A lamp facing forwards: round, or a rectangle if given a height as well. */
  lamp(name: LampName, size: number | [number, number], x: number, y: number, z: number): this {
    const shape = typeof size === 'number' ? rod(size, 0.35, 'x', 0, 0, 0, 20) : box(0.35, size[1], size[0]);
    return this.lens(name, shape.translate(x, y, z));
  }

  /** A lamp of any shape, such as one that follows the curve of a nose. A hidden one cannot be seen until it is lit. */
  lens(name: LampName, shape: THREE.BufferGeometry, hidden = false): this {
    const plain = new THREE.BufferGeometry().setAttribute('position', shape.attributes.position);
    plain.setIndex(shape.index ?? Array.from({ length: shape.attributes.position.count }, (_, i) => i));
    const key = `${name}:${hidden}`;
    const like = this.lenses.get(key);
    if (like) like.shapes.push(plain);
    else this.lenses.set(key, { name, hidden, shapes: [plain] });
    return this;
  }

  /** A board with something painted on it. It stands on the middle of the car facing forwards until `place` moves it. */
  sign(width: number, height: number, draw: (pen: FacePen) => void, place: (board: THREE.BufferGeometry) => void): this {
    const pen = new FacePen(width / 2, 0, height, 32);
    draw(pen);
    const board = new THREE.PlaneGeometry(width, height).rotateY(Math.PI / 2);
    place(board);
    return this.paste(pen.canvas, board);
  }

  /** The finished vehicle: its body, and a mesh for each set of lamps. */
  body(): THREE.Group {
    const group = new THREE.Group();
    const add = (mesh: THREE.Mesh): void => {
      if (this.ahead) mesh.geometry.translate(this.ahead, 0, 0);
      group.add(mesh);
    };
    add(this.mesh());
    for (const { name, hidden, shapes } of this.lenses.values()) add(lens(name, mergeGeometries(shapes), hidden));
    return group;
  }
}
