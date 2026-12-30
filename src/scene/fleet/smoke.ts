import * as THREE from 'three';
import { Assembly, crowdMesh, once } from '../drawing/build';
import { CROWD_INK, haze, paint } from '../drawing/ink';

/**
 * Smoke and steam as an engraver draws them: billows that swell as they rise,
 * stay behind as the train runs on, and shrink away to nothing. What comes from
 * a diesel is too thin for the pen, and is only a stain of the wash.
 */

/** White steam, the smoke of an engine working hard, and what comes from a diesel. */
const VAPOURS = {
  steam: { colour: '#f4eee2', size: 9, life: 2.6 },
  smoke: { colour: '#c9c0b0', size: 10.5, life: 3 },
  fumes: { colour: '#4f473d', size: 7, life: 1.5 },
} as const;
export type Vapour = keyof typeof VAPOURS;

/** As many of each kind as can be in the air at once. */
const MOST = 420;
/** What smoke does once it has spent its force, in millimetres a second: it still rises a little, and a breeze takes it. */
const BREEZE = new THREE.Vector3(5, 7, -3);
/** Seconds in which most of that force is spent. */
const SPENT = 0.55;
/** A billow is this part of its full size when it comes out. */
const NARROW = 0.2;
/** The part of its life for which it swells. After that it goes. */
const SWELLS = 0.7;

interface Billow {
  vapour: Vapour;
  at: THREE.Vector3;
  speed: THREE.Vector3;
  turn: THREE.Quaternion;
  size: number;
  thick: number;
  age: number;
  life: number;
}

/** A knot of balls of about radius 1, or a single one if the pen has no part in it. */
const billow = (vapour: Vapour): { geometry: THREE.BufferGeometry; material: THREE.ShaderMaterial } =>
  once(`billow:${vapour}`, () => {
    if (vapour === 'fumes') return { geometry: new THREE.IcosahedronGeometry(1, 2), material: haze(VAPOURS.fumes.colour, 0.3) };
    const kit = new Assembly();
    const ball = (r: number, x: number, y: number, z: number): void =>
      void kit.add(paint(VAPOURS[vapour].colour), new THREE.IcosahedronGeometry(r, 2).translate(x, y, z));
    ball(0.74, 0, 0, 0);
    ball(0.52, 0.5, 0.18, 0.1);
    ball(0.5, -0.36, 0.38, 0.16);
    ball(0.48, -0.2, -0.3, 0.44);
    ball(0.5, 0.1, 0.06, -0.52);
    return { geometry: kit.model().geometry, material: CROWD_INK };
  });

const holder = new THREE.Object3D();
const thickness = new THREE.Color();

/** All the smoke over the table. */
export class Smoke {
  readonly group = new THREE.Group();
  private billows: Billow[] = [];
  private readonly meshes = new Map<Vapour, THREE.InstancedMesh>();

  /** Let some out at a point of the scene, with a speed of its own. `size`, `lasting` and `thick` are parts of what is usual; only fumes can be thick or thin. */
  puff(vapour: Vapour, at: THREE.Vector3, speed: THREE.Vector3, size = 1, lasting = 1, thick = 1): void {
    const { size: full, life } = VAPOURS[vapour];
    this.billows.push({
      vapour,
      at: at.clone(),
      speed: speed.clone(),
      turn: new THREE.Quaternion().random(),
      size: full * size * (0.7 + 0.5 * Math.random()),
      thick,
      age: 0,
      life: life * lasting * (0.8 + 0.4 * Math.random()),
    });
  }

  /** Move it all on. Returns whether there is any left. */
  step(dt: number): boolean {
    if (!this.billows.length) return false;
    const kept = Math.exp(-dt / SPENT);
    for (const b of this.billows) {
      b.age += dt;
      b.speed.sub(BREEZE).multiplyScalar(kept).add(BREEZE);
      b.at.addScaledVector(b.speed, dt);
    }
    this.billows = this.billows.filter(({ age, life }) => age < life);
    this.draw();
    return this.billows.length > 0;
  }

  dispose(): void {
    for (const mesh of this.meshes.values()) mesh.dispose();
  }

  private draw(): void {
    for (const mesh of this.meshes.values()) mesh.count = 0;
    for (const { vapour, at, turn, size, thick, age, life } of this.billows) {
      const mesh = this.mesh(vapour);
      if (mesh.count === MOST) continue;
      const part = age / life;
      const swollen = NARROW + (1 - NARROW) * Math.min(part / SWELLS, 1) ** 0.7;
      // a billow shrinks in the end, a stain spreads until nothing is left of it
      const left = vapour === 'fumes' ? 1 : 1 - Math.max((part - SWELLS) / (1 - SWELLS), 0) ** 1.5;
      if (vapour === 'fumes') mesh.setColorAt(mesh.count, thickness.setRGB(thick * (1 - part) ** 1.4, 0, 0));
      holder.position.copy(at);
      holder.quaternion.copy(turn);
      holder.scale.setScalar(Math.max(size * swollen * left, 1e-3));
      holder.updateMatrix();
      mesh.setMatrixAt(mesh.count++, holder.matrix);
    }
    for (const mesh of this.meshes.values()) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  private mesh(vapour: Vapour): THREE.InstancedMesh {
    let mesh = this.meshes.get(vapour);
    if (!mesh) {
      const { geometry, material } = billow(vapour);
      mesh = crowdMesh(geometry, material, MOST);
      mesh.count = 0;
      this.meshes.set(vapour, mesh);
      this.group.add(mesh);
    }
    return mesh;
  }
}
