import * as THREE from 'three';
import { type Model, crowdMesh, crowdShade } from './build';
import { FOR_MANY } from './ink';
import { type Levels, levelFor, levelsOf } from './levels';
import { Sheet } from './sheets';
import { type Lit, litBy } from './town';
import type { View } from './view';

/** One mesh more is as much work as so many triangles, more or less. */
const MESH = 2500;
/** Drawn at no level at all, because it is not in the picture. */
const NOWHERE = 255;

/** What is known of each copy: where its middle is, how far it reaches from there, and how much larger than the model it is. */
const [X, Y, Z, REACH, SIZE, NUMBERS] = [0, 1, 2, 3, 4, 5];

/** The copies that are drawn at one level: what draws them, and which they are. */
interface Alike {
  mesh: THREE.InstancedMesh;
  which: Uint32Array;
}

const middle = new THREE.Vector3();
/** How many copies there are to each level, and at which one they are drawn in the end. */
const needed: number[] = [];
const into: number[] = [];

/**
 * Many copies of one model. Only those in the picture are drawn, and each only
 * as finely as it has to be for where it stands: every level that takes has a
 * mesh of its own. What throws the shadows is another one with all of them,
 * for that does not depend on where they are seen from.
 */
export class Copies {
  /** Where each of them is, and what throws the shadows, unless they are flat. */
  private readonly all: THREE.InstancedMesh;
  private readonly levels: Levels;
  /** What is drawn on them, if that is on a sheet of its own. */
  private readonly sheet: Sheet | null;
  private readonly alike = new Map<number, Alike>();
  /** A ball round them all. */
  private readonly round = new THREE.Sphere();
  private readonly balls: Float32Array;
  /** The level that is just fine enough for each of them, the one that it is drawn at, and the one that it is to be drawn at. */
  private readonly due: Uint8Array;
  private readonly drawn: Uint8Array;
  private readonly next: Uint8Array;
  private count = 0;
  private moved = true;
  /** From where they have been seen the last time, and how many millimetres of the nearest one were as large as a speck. */
  private seen = -1;
  private nearest = Infinity;

  /** Up to so many of them, whose meshes are put into `group`. If they are `flat`, they throw no shadow. */
  constructor(
    private readonly group: THREE.Object3D,
    private readonly model: Model,
    readonly room: number,
    flat = false,
  ) {
    model.hold?.();
    this.levels = levelsOf(model.geometry);
    this.sheet = Sheet.of(model.material);
    this.all = crowdShade(this.levels.shade.geometry, room);
    if (!flat) group.add(this.all);
    this.balls = new Float32Array(room * NUMBERS);
    this.due = new Uint8Array(room);
    this.drawn = new Uint8Array(room);
    this.next = new Uint8Array(room);
  }

  /** Put one of them where this takes it. */
  put(i: number, at: THREE.Matrix4): void {
    const { geometry } = this.model;
    if (!geometry.boundingSphere) geometry.computeBoundingSphere();
    const { center, radius } = geometry.boundingSphere!;
    const size = at.getMaxScaleOnAxis();
    middle.copy(center).applyMatrix4(at);
    this.all.setMatrixAt(i, at);
    // the wheels of all the trains come by here in every picture
    const { balls } = this;
    const from = i * NUMBERS;
    balls[from + X] = middle.x;
    balls[from + Y] = middle.y;
    balls[from + Z] = middle.z;
    balls[from + REACH] = radius * size;
    balls[from + SIZE] = size;
  }

  /** All of them are where they belong now, and there are so many. */
  settle(count: number): void {
    this.count = this.all.count = count;
    renew(this.all);
    this.moved = true;
    const { balls, round } = this;
    middle.set(0, 0, 0);
    for (let at = 0; at < count * NUMBERS; at += NUMBERS) {
      middle.x += balls[at + X] / count;
      middle.y += balls[at + Y] / count;
      middle.z += balls[at + Z] / count;
    }
    let reach = 0;
    for (let at = 0; at < count * NUMBERS; at += NUMBERS) {
      reach = Math.max(reach, Math.sqrt((balls[at + X] - middle.x) ** 2 + (balls[at + Y] - middle.y) ** 2 + (balls[at + Z] - middle.z) ** 2) + balls[at + REACH]);
    }
    round.set(middle, reach);
    this.all.boundingSphere = round;
    // whoever draws the night finds there what shines
    const lit = litBy(this.model.geometry, this.all);
    if (lit) ((this.group.userData.lit ??= new Map()) as Map<Copies, Lit>).set(this, lit);
  }

  /** Draw those that are to be seen from there, and each as finely as it has to be. */
  look(view: View): void {
    if (this.seen !== view.stamp || this.moved) this.sort(view);
    if (this.nearest < Infinity) this.sheet?.seen(this.nearest);
  }

  /** Find out which of them are in the picture, and at which level each of these is to be drawn. */
  private sort(view: View): void {
    this.seen = view.stamp;
    this.nearest = Infinity;
    const { balls, due, drawn, next, count, levels: { list } } = this;
    for (let level = 0; level < list.length; level++) needed[level] = 0;
    for (let i = 0; i < count; i++) {
      const at = i * NUMBERS;
      const speck = view.speckAt(balls[at + X], balls[at + Y], balls[at + Z], balls[at + REACH]);
      if (speck < 0) {
        next[i] = NOWHERE;
        continue;
      }
      const own = speck / balls[at + SIZE];
      this.nearest = Math.min(this.nearest, own);
      due[i] = next[i] = levelFor(list, own, due[i]);
      needed[due[i]]++;
    }
    // where there are only a few of them to a level, they are rather drawn like those that are a little nearer
    let finer = -1;
    for (let level = 0; level < list.length; level++) {
      into[level] = level;
      if (!needed[level]) continue;
      if (finer >= 0 && needed[level] * (list[finer].triangles - list[level].triangles) < MESH) into[level] = finer;
      else finer = level;
    }
    let same = !this.moved;
    for (let i = 0; i < count; i++) {
      const level = next[i] === NOWHERE ? NOWHERE : into[next[i]];
      same &&= level === drawn[i];
      drawn[i] = level;
    }
    if (!same) this.share();
    this.moved = false;
  }

  /** Give each copy to the mesh that is to draw it. */
  private share(): void {
    const { array: from } = this.all.instanceMatrix;
    for (const { mesh } of this.alike.values()) mesh.count = 0;
    for (let i = 0; i < this.count; i++) {
      const level = this.drawn[i];
      if (level === NOWHERE) continue;
      let alike = this.alike.get(level);
      if (!alike) this.alike.set(level, (alike = this.another(level)));
      const { mesh, which } = alike;
      const { array: to } = mesh.instanceMatrix;
      for (let k = 0; k < 16; k++) to[mesh.count * 16 + k] = from[i * 16 + k];
      which[mesh.count++] = i;
    }
    for (const { mesh } of this.alike.values()) {
      mesh.visible = mesh.count > 0;
      if (mesh.visible) renew(mesh);
    }
  }

  private another(level: number): Alike {
    const { material } = this.model;
    const mesh = crowdMesh(this.levels.list[level].geometry, this.sheet?.forMany ?? FOR_MANY.get(material) ?? material, this.room);
    mesh.count = 0;
    mesh.boundingSphere = this.round;
    this.group.add(mesh);
    return { mesh, which: new Uint32Array(this.room) };
  }

  /** Where each of the copies is, as a matrix that begins at this place in the list. */
  each(tell: (places: ArrayLike<number>, from: number) => void): void {
    for (let i = 0; i < this.count; i++) tell(this.all.instanceMatrix.array, i * 16);
  }

  /** Which copy it is that one of these meshes draws in such a place. Nobody knows if there are others since the last picture. */
  copyAt(mesh: THREE.Object3D, place: number): number | undefined {
    if (this.moved) return undefined;
    for (const alike of this.alike.values()) if (alike.mesh === mesh) return alike.which[place];
    return undefined;
  }

  /** The model is shared, and may stay. Only the lists of places go. */
  dispose(): void {
    this.model.letGo?.();
    (this.group.userData.lit as Map<Copies, Lit> | undefined)?.delete(this);
    for (const mesh of [this.all, ...[...this.alike.values()].map((alike) => alike.mesh)]) {
      mesh.removeFromParent();
      mesh.dispose();
    }
  }
}

/** The places of what is drawn by a mesh have changed. */
function renew({ instanceMatrix, count }: THREE.InstancedMesh): void {
  instanceMatrix.clearUpdateRanges();
  instanceMatrix.addUpdateRange(0, count * 16);
  instanceMatrix.needsUpdate = true;
}
