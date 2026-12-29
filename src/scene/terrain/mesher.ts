import * as THREE from 'three';
import type { Paint } from '../drawing/ink';

/**
 * Puts a surface together corner by corner. It is given places on the layout,
 * with x to the east, y to the north and z up, and writes down what the shader
 * wants to know in half the room that other solids take: the ground is worked
 * out again and again while somebody shapes it.
 */

/** Written on the corners of all that is not water, for which it is how deep that is there. */
export const DRY = -1;
/** The deepest water that can be written down, in millimetres. The shader counts on it. */
const DEEPEST_WATER = 16;

/** What an attribute holds once it is on the graphics card, where nobody but the shader asks for it any more. */
const GONE = new Uint8Array(0);
const isSent = function (this: THREE.BufferAttribute): void {
  this.array = GONE;
};

export const attribute = (array: THREE.TypedArray, size: number, normalized = false): THREE.BufferAttribute => new THREE.BufferAttribute(array, size, normalized).onUpload(isSent);

/** There is room for so many corners to begin with, and for twice as many whenever that is not enough. Most tables never need any. */
const FEW = 256;

export class Mesher {
  corners = 0;
  private count = 0;
  private places = new Float32Array(3 * FEW);
  private facings = new Int8Array(4 * FEW);
  private depths = new Int16Array(2 * FEW);
  private paints = new Uint32Array(FEW);
  private order = new Uint32Array(6 * FEW);
  private coat = 0;
  private readonly most = new THREE.Vector3();
  private readonly least = new THREE.Vector3();

  constructor() {
    this.clear();
  }

  /** What follows is painted like this. */
  paint(paint: Paint): this {
    [this.coat] = new Uint32Array(Uint8Array.from(paint).buffer);
    return this;
  }

  /** A corner at a place on the layout, facing that way. Returns its number. */
  corner(x: number, y: number, z: number, nx: number, ny: number, nz: number, deep = DRY): number {
    const i = this.corners++;
    if (i >= this.paints.length) this.grow();
    this.places[3 * i] = x;
    this.places[3 * i + 1] = z;
    this.places[3 * i + 2] = -y;
    const long = 127 / Math.hypot(nx, ny, nz);
    this.facings[4 * i] = Math.round(nx * long);
    this.facings[4 * i + 1] = Math.round(nz * long);
    this.facings[4 * i + 2] = Math.round(-ny * long);
    // no drawing is pasted on here
    this.depths[2 * i] = -32767;
    this.depths[2 * i + 1] = deep === DRY ? -32767 : Math.round(Math.max(Math.min(deep / DEEPEST_WATER, 1), -0.45) * 32767);
    this.paints[i] = this.coat;
    const { least, most } = this;
    if (x < least.x) least.x = x;
    if (x > most.x) most.x = x;
    if (y < least.y) least.y = y;
    if (y > most.y) most.y = y;
    if (z < least.z) least.z = z;
    if (z > most.z) most.z = z;
    return i;
  }

  /** Three corners, counter-clockwise for whoever looks at it. */
  triangle(a: number, b: number, c: number): void {
    if (this.count + 3 > this.order.length) {
      const order = new Uint32Array(this.order.length * 2);
      order.set(this.order);
      this.order = order;
    }
    this.order[this.count++] = a;
    this.order[this.count++] = b;
    this.order[this.count++] = c;
  }

  quad(a: number, b: number, c: number, d: number): void {
    this.triangle(a, b, c);
    this.triangle(a, c, d);
  }

  /** All that there has been since the last time, as one solid. Null if that is nothing. */
  solid(): THREE.BufferGeometry | null {
    const { corners, count, least, most } = this;
    if (!count) {
      this.clear();
      return null;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', attribute(this.places.slice(0, 3 * corners), 3));
    g.setAttribute('normal', attribute(this.facings.slice(0, 4 * corners), 4, true));
    g.setAttribute('uv', attribute(this.depths.slice(0, 2 * corners), 2, true));
    g.setAttribute('paint', attribute(new Uint8Array(this.paints.slice(0, corners).buffer), 4, true));
    const order = this.order.subarray(0, count);
    g.setIndex(attribute(corners > 65535 ? order.slice() : Uint16Array.from(order), 1));
    const middle = least.clone().add(most).multiplyScalar(0.5);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(middle.x, middle.z, -middle.y), least.distanceTo(most) / 2);
    this.clear();
    return g;
  }

  private clear(): void {
    this.corners = this.count = 0;
    this.least.setScalar(Infinity);
    this.most.setScalar(-Infinity);
  }

  private grow(): void {
    const twice = <A extends Float32Array | Int8Array | Int16Array | Uint32Array>(array: A): A => {
      const larger = new (array.constructor as new (length: number) => A)(array.length * 2);
      larger.set(array);
      return larger;
    };
    this.places = twice(this.places);
    this.facings = twice(this.facings);
    this.depths = twice(this.depths);
    this.paints = twice(this.paints);
  }
}

/** One for all that is made here, one after the other. */
export const mesher = new Mesher();
