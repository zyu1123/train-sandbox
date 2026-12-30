import * as THREE from 'three';
import { levelsOf } from './levels';
import { type Plate, SHADE, cut, plate } from './sun';

/**
 * Draws what the light sees, which is where the shadows are. Nearly all of it
 * stands still. That is drawn once and kept, and only what moves is drawn on
 * top of it again and again. While nothing moves there is nothing to do at
 * all, wherever the pictures are taken from.
 */

/**
 * For the light, everything that throws a shadow is in one of these layers. It
 * is in the last one, too, when it has just come, or come to a stop: then it
 * can be added to what is there already.
 */
const [STILL, MOVING, NEW] = [1, 2, 3];
/** What changes twice within so many pictures is moving, and goes on doing so until nothing has changed for as many. */
const RESTLESS = 30;
/** Where no more triangles than these stand still, they are as soon drawn as copied. */
const FEW = 100_000;

/** What something was like when the light saw it last. */
interface Known {
  marks: Float64Array;
  corners: unknown;
  /** Pictures since it has changed. */
  calm: number;
  moves: boolean;
  triangles: number;
}

/** All that makes a difference to the light, in numbers: where a thing is, and how often it or the list of its copies has been written anew. */
const now = new Float64Array(20);

/** What it is made of for the light, which need not be as fine as for the eye. */
const shadeOf = ({ geometry }: THREE.Mesh) => levelsOf(geometry).shade;

function describe(thing: THREE.Mesh): void {
  const { attributes, index } = thing.geometry;
  for (let i = 0; i < 16; i++) now[i] = thing.matrixWorld.elements[i];
  now[16] = (attributes.position as THREE.BufferAttribute).version;
  now[17] = index?.version ?? 0;
  const crowd = thing instanceof THREE.InstancedMesh ? thing : null;
  now[18] = crowd?.count ?? 1;
  now[19] = crowd?.instanceMatrix.version ?? 0;
}

export class Shades {
  /** How many things there were to draw for the last picture, and how many triangles in them. So many of these were in what stands still: the next picture can do without, unless something changes there again. */
  calls = 0;
  triangles = 0;
  passing = 0;
  private readonly known = new Map<THREE.Mesh, Known>();
  /** What the light sees of all that stands still, as long as there is something that moves as well. */
  private kept: Plate | null = null;
  /** Where the light was, and what it took in. */
  private lit = '';
  /** What everything is made of for the eye, while the light looks at it. */
  private readonly fine: THREE.BufferGeometry[] = [];

  /** Have the shadows that this light throws as they are now. All of `things` throw one, and nothing else does. */
  draw(gl: THREE.WebGLRenderer, scene: THREE.Scene, light: THREE.DirectionalLight, things: readonly THREE.Mesh[]): void {
    this.calls = this.triangles = this.passing = 0;
    const { shadow } = light;
    const { camera } = shadow;
    const map = shadow.map as Plate;
    const { left, right, top, bottom, near, far } = camera;
    const lit = [shadow.mapSize.x, shadow.mapSize.y, left, right, top, bottom, near, far, ...light.position, ...light.target.position].join();
    const turned = lit !== this.lit;
    this.lit = lit;
    const { gone, came, moved } = this.watch(things);
    if (!turned && !gone && !came.length && !moved) return;

    let [moving, still] = [false, 0];
    for (const { moves, triangles } of this.known.values()) {
      if (moves) moving = true;
      else still += triangles;
    }
    shadow.updateMatrices(light);
    cut(gl, map, shadow.mapSize);
    if (!moving || still < FEW) {
      this.forget();
      // what has come throws its shadow on top of the others
      if (turned || gone || moved || moving) this.take(gl, scene, camera, things, map, [STILL, MOVING], true);
      else this.take(gl, scene, camera, things, map, [NEW], false);
      if (!moving) this.passing = this.triangles;
    } else {
      const anew = turned || gone || !this.kept;
      const kept = (this.kept ??= plate());
      cut(gl, kept, shadow.mapSize);
      if (anew) this.take(gl, scene, camera, things, kept, [STILL], true);
      else if (came.length) this.take(gl, scene, camera, things, kept, [NEW], false);
      this.passing = this.triangles;
      gl.copyTextureToTexture(kept.depthTexture, map.depthTexture);
      this.take(gl, scene, camera, things, map, [MOVING], false);
    }
    for (const thing of came) thing.layers.disable(NEW);
  }

  /** Find out what has changed among all that stands still: whether something has gone from there, and what has come. And whether anything that moves has. */
  private watch(things: readonly THREE.Mesh[]): { gone: boolean; came: THREE.Mesh[]; moved: boolean } {
    const { known } = this;
    const came: THREE.Mesh[] = [];
    let [gone, moved] = [false, false];
    const settle = (thing: THREE.Mesh): void => {
      thing.layers.disable(MOVING);
      thing.layers.enable(STILL);
      thing.layers.enable(NEW);
      came.push(thing);
    };
    for (const thing of things) {
      describe(thing);
      const { position } = thing.geometry.attributes;
      const one = known.get(thing);
      if (!one) {
        known.set(thing, { marks: now.slice(), corners: position, calm: 0, moves: false, triangles: shadeOf(thing).triangles * now[18] });
        settle(thing);
        continue;
      }
      let same = one.corners === position;
      for (let i = 0; same && i < now.length; i++) same = one.marks[i] === now[i];
      if (same) {
        if (++one.calm < RESTLESS || !one.moves) continue;
        one.moves = false;
        settle(thing);
        continue;
      }
      one.marks.set(now);
      one.corners = position;
      one.triangles = shadeOf(thing).triangles * now[18];
      if (one.moves) moved = true;
      else {
        gone = true;
        if (one.calm < RESTLESS) {
          one.moves = true;
          thing.layers.disable(STILL);
          thing.layers.enable(MOVING);
        }
      }
      one.calm = 0;
    }
    if (known.size > things.length) {
      const here = new Set(things);
      for (const [thing, { moves }] of known) {
        if (here.has(thing)) continue;
        known.delete(thing);
        if (moves) moved = true;
        else gone = true;
      }
    }
    return { gone, came, moved };
  }

  /** Draw what is in these layers as the light sees it, on a clean plate or on top of what is there. */
  private take(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, things: readonly THREE.Mesh[], onto: Plate, layers: readonly number[], clean: boolean): void {
    camera.layers.disableAll();
    for (const layer of layers) camera.layers.enable(layer);
    const { fine } = this;
    for (let i = 0; i < things.length; i++) {
      fine[i] = things[i].geometry;
      things[i].geometry = shadeOf(things[i]).geometry;
    }
    const { autoClear } = gl;
    gl.autoClear = clean;
    scene.overrideMaterial = SHADE;
    gl.setRenderTarget(onto);
    gl.render(scene, camera);
    this.calls += gl.info.render.calls;
    this.triangles += gl.info.render.triangles;
    scene.overrideMaterial = null;
    gl.autoClear = autoClear;
    for (let i = 0; i < things.length; i++) things[i].geometry = fine[i];
    fine.length = 0;
  }

  private forget(): void {
    this.kept?.dispose();
    this.kept?.depthTexture.dispose();
    this.kept = null;
  }

  dispose(): void {
    this.forget();
    this.known.clear();
    this.lit = '';
  }
}
