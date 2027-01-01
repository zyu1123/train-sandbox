import * as THREE from 'three';
import { STUFF, type Soup } from '../../core/own/soup';

/** All the faces of a model that has been read, wherever they hang in it, as one soup in the units of the file. */

/** A picture on a model. */
export interface Picture {
  image: CanvasImageSource & { width: number; height: number };
}

export interface Flat {
  /** Its `uv` say where on the picture a corner is: from the left, and from above. They may go beyond its edges, where it begins anew. */
  soup: Soup;
  pictures: Picture[];
  /** Which of them each face has, or -1. */
  of: Int32Array;
  /** Nobody has given it any colours. */
  isPlain: boolean;
}

/** What something is made of goes by how its material looks, or else by what somebody has called it. */
const NAMES: readonly (readonly [RegExp, number])[] = [
  [/glass|window|fenster|vitre|玻璃|窗|ガラス|窓/i, STUFF.glass],
  [/leaf|leaves|foliage|树叶|树冠|葉/i, STUFF.leaves],
  [/headlight|taillight|lamp|前照灯|尾灯|车灯|ライト/i, STUFF.lamp],
];

/** The properties that materials of one kind or another have. */
type Looks = THREE.Material & { color?: THREE.Color; map?: THREE.Texture | null; emissive?: THREE.Color; emissiveIntensity?: number; emissiveMap?: THREE.Texture | null; transmission?: number };

function stuffOf({ name, transparent, opacity, transmission = 0 }: Looks, mesh: string): number {
  if ((transparent && opacity < 0.75) || transmission > 0.3) return STUFF.glass;
  return (NAMES.find(([sign]) => sign.test(name)) ?? NAMES.find(([sign]) => sign.test(mesh)))?.[1] ?? STUFF.plain;
}

/** What shines of something: all of it, nothing, or what a picture says that goes with it, and whose corners these are. */
interface Shine {
  uv: THREE.BufferAttribute;
  isBright(u: number, v: number): boolean;
}
/** So many pixels along a side are enough to tell where it is bright, which it is from here on, out of 255. No more than this part of it is, if it has been made to show where the lamps are. */
const [SMALL, BRIGHT, FEW] = [128, 110, 0.4];

function shineOf({ emissive, emissiveIntensity = 1, emissiveMap, map }: Looks, { attributes }: THREE.BufferGeometry): Shine | boolean {
  if (!emissive || emissiveIntensity * Math.max(emissive.r, emissive.g, emissive.b) <= 0.6) return false;
  const image = emissiveMap?.image as Picture['image'] | undefined;
  if (!emissiveMap || !image?.width) return true;
  const uv = attributes[emissiveMap.channel ? `uv${emissiveMap.channel}` : 'uv'] as THREE.BufferAttribute | undefined;
  // some have all of a model shine as it is, to keep the light of their program off it
  if (!uv || image === map?.image) return false;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SMALL;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0, SMALL, SMALL);
  const { data } = ctx.getImageData(0, 0, SMALL, SMALL);
  const bright = Uint8Array.from({ length: SMALL * SMALL }, (_, i) => +(Math.max(data[4 * i], data[4 * i + 1], data[4 * i + 2]) > BRIGHT));
  if (bright.reduce((sum, one) => sum + one, 0) > FEW * bright.length) return false;
  const spot = new THREE.Vector2();
  const pixel = (at: number): number => Math.min(Math.floor((at - Math.floor(at)) * SMALL), SMALL - 1);
  emissiveMap.updateMatrix();
  return {
    uv,
    isBright: (u, v) => {
      spot.set(u, v).applyMatrix3(emissiveMap.matrix);
      return !!bright[pixel(emissiveMap.flipY ? 1 - spot.y : spot.y) * SMALL + pixel(spot.x)];
    },
  };
}

/** What the usual grey of a file without colours is not further from than this. */
const isGrey = (color: THREE.Color | undefined): boolean => !color || Math.max(color.r, color.g, color.b) - Math.min(color.r, color.g, color.b) < 0.02;

/** Lists that grow. */
class Heap {
  readonly position: number[] = [];
  readonly normal: number[] = [];
  readonly paint: number[] = [];
  readonly uv: number[] = [];
  readonly order: number[] = [];
  readonly of: number[] = [];
}

/** Take in what one material covers of a mesh. */
function take(heap: Heap, mesh: THREE.Mesh, material: Looks, start: number, count: number, picture: number, place: THREE.Matrix4): void {
  const { geometry } = mesh;
  const { normal, color } = geometry.attributes;
  const { map } = material;
  const uv = map && (geometry.attributes[map.channel ? `uv${map.channel}` : 'uv'] as THREE.BufferAttribute | undefined);
  map?.updateMatrix();
  const isMirrored = place.determinant() < 0;
  const facing = new THREE.Matrix3().getNormalMatrix(place);
  const base = material.color ?? new THREE.Color(1, 1, 1);
  const shine = shineOf(material, geometry);
  const usual = shine === true ? STUFF.lamp : stuffOf(material, mesh.name);
  const index = geometry.index;
  const numbers = new Map<number, number>();
  const [at, own, spot] = [new THREE.Vector3(), new THREE.Color(), new THREE.Vector2()];

  const corner = (i: number, stuff: number): number => {
    // it is another one where what shines meets what does not
    const key = stuff === usual ? i : -1 - i;
    const known = numbers.get(key);
    if (known !== undefined) return known;
    const number = heap.position.length / 3;
    mesh.getVertexPosition(i, at).applyMatrix4(place);
    heap.position.push(at.x, at.y, at.z);
    if (normal) at.fromBufferAttribute(normal, i).applyMatrix3(facing).normalize();
    else at.set(0, 0, 0);
    heap.normal.push(at.x, at.y, at.z);
    own.copy(base);
    if (color && material.vertexColors) own.multiply(new THREE.Color().fromBufferAttribute(color as THREE.BufferAttribute, i));
    const hex = own.getHex();
    heap.paint.push(hex >> 16, (hex >> 8) & 255, hex & 255, stuff);
    if (uv && map) {
      spot.fromBufferAttribute(uv, i).applyMatrix3(map.matrix);
      heap.uv.push(spot.x, map.flipY ? 1 - spot.y : spot.y);
    } else heap.uv.push(-1, -1);
    numbers.set(key, number);
    return number;
  };
  const shines = (corners: readonly number[]): boolean => {
    if (typeof shine === 'boolean') return shine;
    const middle = (k: 'getX' | 'getY'): number => corners.reduce((sum, i) => sum + shine.uv[k](i), 0) / 3;
    return shine.isBright(middle('getX'), middle('getY'));
  };

  for (let i = start; i + 2 < start + count; i += 3) {
    const corners = [i, i + 1, i + 2].map((k) => (index ? index.getX(k) : k));
    const stuff = shines(corners) ? STUFF.lamp : usual;
    const [a, b, c] = corners.map((one) => corner(one, stuff));
    heap.order.push(a, ...(isMirrored ? [c, b] : [b, c]));
    heap.of.push(uv ? picture : -1);
  }
}

/** Corners that face nowhere, because the file does not say where to, are to face as their faces do. Those of a face that is bent against the next one get corners of their own. */
function faced(soup: Soup): Soup {
  const { normal, order } = soup;
  if (!order.some((corner) => !normal[3 * corner] && !normal[3 * corner + 1] && !normal[3 * corner + 2])) return soup;
  const g = new THREE.BufferGeometry();
  const each = <T extends Float32Array | Uint8Array>(from: T, n: number): T => {
    const to = new (from.constructor as new (length: number) => T)(order.length * n);
    order.forEach((corner, i) => {
      for (let k = 0; k < n; k++) to[i * n + k] = from[corner * n + k];
    });
    return to;
  };
  const position = each(soup.position, 3);
  g.setAttribute('position', new THREE.BufferAttribute(position, 3));
  creased(g);
  return { position, normal: g.attributes.normal.array as Soup['normal'], paint: each(soup.paint, 4), uv: soup.uv && each(soup.uv, 2), order: Uint32Array.from({ length: order.length }, (_, i) => i) };
}

/** Faces that meet at less than this run smoothly into each other. */
const CREASE = Math.cos(0.6);

/** Which way the corners of single faces look: the mean of all the faces that meet there and are not bent too much against it. */
function creased(g: THREE.BufferGeometry): void {
  const { array: at } = g.attributes.position;
  const faces = at.length / 9;
  const across = new Float32Array(3 * faces);
  const meeting = new Map<string, number[]>();
  const keys: string[] = [];
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (let face = 0; face < faces; face++) {
    a.fromArray(at, 9 * face);
    b.fromArray(at, 9 * face + 3).sub(a);
    c.fromArray(at, 9 * face + 6).sub(a);
    b.cross(c).toArray(across, 3 * face);
    for (let k = 0; k < 3; k++) {
      const i = 9 * face + 3 * k;
      const key = `${at[i].toPrecision(6)},${at[i + 1].toPrecision(6)},${at[i + 2].toPrecision(6)}`;
      keys.push(key);
      const list = meeting.get(key);
      if (list) list.push(face);
      else meeting.set(key, [face]);
    }
  }
  const normal = new Float32Array(at.length);
  const long = (face: number): number => Math.hypot(across[3 * face], across[3 * face + 1], across[3 * face + 2]) || 1;
  keys.forEach((key, corner) => {
    const own = Math.floor(corner / 3);
    a.set(0, 0, 0);
    for (const face of meeting.get(key)!) {
      const alike = (across[3 * own] * across[3 * face] + across[3 * own + 1] * across[3 * face + 1] + across[3 * own + 2] * across[3 * face + 2]) / (long(own) * long(face));
      if (face === own || alike > CREASE) a.add(b.fromArray(across, 3 * face));
    }
    a.normalize().toArray(normal, 3 * corner);
  });
  g.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
}

export function flatten(model: THREE.Object3D): Flat {
  model.updateMatrixWorld(true);
  const heap = new Heap();
  const pictures: Picture[] = [];
  const known = new Map<unknown, number>();
  let isPlain = true;
  const pictureOf = ({ map }: Looks): number => {
    const image = map?.image as Picture['image'] | undefined;
    if (!image?.width) return -1;
    let number = known.get(image);
    if (number === undefined) known.set(image, (number = pictures.push({ image }) - 1));
    return number;
  };
  model.traverseVisible((mesh) => {
    if (!(mesh instanceof THREE.Mesh)) return;
    const geometry = mesh.geometry as THREE.BufferGeometry;
    if (!geometry.attributes.position) return;
    const materials = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) as Looks[];
    const all = geometry.index?.count ?? geometry.attributes.position.count;
    const groups = Array.isArray(mesh.material) && geometry.groups.length ? geometry.groups : [{ start: 0, count: all, materialIndex: 0 }];
    const places = mesh instanceof THREE.InstancedMesh
      ? Array.from({ length: mesh.count }, (_, i) => {
          const own = new THREE.Matrix4();
          mesh.getMatrixAt(i, own);
          return own.premultiply(mesh.matrixWorld);
        })
      : [mesh.matrixWorld];
    for (const { start, count, materialIndex = 0 } of groups) {
      const material = materials[materialIndex] ?? materials[0];
      const picture = pictureOf(material);
      if (picture >= 0 || !isGrey(material.color) || (material.vertexColors && geometry.attributes.color)) isPlain = false;
      for (const place of places) take(heap, mesh, material, start, Math.min(count, all - start), picture, place);
    }
  });
  const { position, normal, paint, uv, order, of } = heap;
  const soup = { position: Float32Array.from(position), normal: Float32Array.from(normal), paint: Uint8Array.from(paint), uv: Float32Array.from(uv), order: Uint32Array.from(order) };
  return { soup: faced(soup), pictures, of: Int32Array.from(of), isPlain };
}
