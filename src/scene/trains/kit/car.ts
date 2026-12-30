import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Assembly, box, rod } from '../../drawing/build';
import { wash } from '../../drawing/ink';
import { FacePen } from './pen';

const HEAD_LIT = wash('#fff7dc');
const HEAD_DARK = wash('#dedbd0');
const TAIL_LIT = wash('#ff6a5c');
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

/** All the lamps of one name on a vehicle. They are dark until somebody sets them. A hidden one cannot be seen until it is lit. */
export function lens(name: string, shape: THREE.BufferGeometry, isHidden: boolean): THREE.Mesh {
  const mesh = new THREE.Mesh(shape, name.endsWith('head') ? HEAD_DARK : TAIL_DARK);
  mesh.name = name;
  mesh.userData.hidden = isHidden;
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
