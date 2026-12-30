import * as THREE from 'three';
import { frameUp } from '../camera/framing';
import { picturesTaken } from '../scenery/kit/sheet';
import { InkRenderer } from '../drawing/draughtsman';
import { PAINT } from '../drawing/look';
import { sheets } from '../drawing/sheets';
import { sun } from '../drawing/sun';
import { sheetPlane } from '../ground';
import { type Pause, type Shot, album } from './album';

/** Where the pictures in the album are taken: a sheet of paper, a light, and a camera. */

const LENS = 18;
/** Pixels of a picture to each CSS pixel of it, along a side. They are so small on the page that nobody misses what is no larger than one. */
const FINENESS = 2;
const CARE = { fineness: FINENESS, speck: 1 };
/** What a picture leaves free along its left, upper, right and lower edge. */
const EDGE = [6, 5, 4, 7] as const;
/** What it takes to take pictures is as much as a small table needs. It is given back when nobody has wanted one for so many milliseconds. */
const REST = 5000;

export class Studio {
  private readonly scene = new THREE.Scene();
  private readonly light = lamp();
  private readonly ink = new InkRenderer();
  private readonly plate = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false });
  private readonly camera = new THREE.PerspectiveCamera(LENS, 1, 40, 60000);
  private job: Generator<Pause, void> | null = null;
  private resting: ReturnType<typeof setTimeout> | undefined;

  /** `call` is what to do when there is work: see to it that `work` is called. */
  constructor(call: () => void) {
    this.scene.add(sheetPlane(PAINT.sheet), this.light, this.light.target);
    album.onRing(call);
  }

  /** Do a little of what there is to do, and say whether there is more that can be done now. */
  work(gl: THREE.WebGLRenderer): boolean {
    if (!this.job) {
      const next = album.next();
      if (!next) return false;
      clearTimeout(this.resting);
      this.job = this.take(gl, ...next);
    }
    const { done, value } = this.job.next();
    if (done) {
      this.job = null;
      if (!album.waiting) this.resting = setTimeout(() => this.putAway(), REST);
    }
    return value !== 'waiting' && (!done || album.waiting);
  }

  private putAway(): void {
    this.ink.dispose();
    this.plate.dispose();
    this.light.shadow.map!.dispose();
    picturesTaken();
  }

  dispose(): void {
    album.onRing(null);
    clearTimeout(this.resting);
    this.job?.return();
    this.putAway();
  }

  private *take(gl: THREE.WebGLRenderer, name: string, { size, sit }: Shot): Generator<Pause, void> {
    const { model, corners, from, clear } = yield* sit();
    const [width, height] = size;
    const [left, top, right, bottom] = EDGE;
    const { from: stand, at } = frameUp(corners, from, LENS, width, height, [{ left, top, right: width - right, bottom: height - bottom }], 20);
    const distance = stand.distanceTo(at);
    this.camera.aspect = width / height;
    this.camera.near = Math.min(40, distance / 4);
    this.camera.updateProjectionMatrix();
    this.camera.position.copy(stand);
    this.camera.lookAt(at);
    this.light.position.set(at.x - 1400, 2100, at.z + 1500);
    this.light.target.position.set(at.x, 0, at.z);
    this.scene.add(model);

    this.plate.setSize(width * FINENESS, height * FINENESS);
    sheets.asTheyAre(() => this.ink.render(gl, this.scene, this.camera, distance, { width, height }, CARE, this.plate));
    this.scene.remove(model);
    clear();
    develop(gl, this.plate, (picture) => album.add(name, picture));
  }
}

/** Makes a picture out of what has been drawn on a plate. Nobody waits for it: the plate can be used again right away. */
async function develop(gl: THREE.WebGLRenderer, plate: THREE.WebGLRenderTarget, done: (picture: Blob) => void): Promise<void> {
  const { width, height } = plate;
  const pixels = new Uint8Array(width * height * 4);
  await gl.readRenderTargetPixelsAsync(plate, 0, 0, width, height, pixels);
  // the graphics card counts its rows from the bottom
  const image = new ImageData(width, height);
  for (let y = 0; y < height; y++) image.data.set(pixels.subarray(y * width * 4, (y + 1) * width * 4), (height - 1 - y) * width * 4);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d')?.putImageData(image, 0, 0);
  canvas.toBlob((blob) => blob && done(blob));
}

function lamp(): THREE.DirectionalLight {
  const light = sun();
  light.shadow.mapSize.set(2048, 2048);
  light.shadow.normalBias = 0.8;
  Object.assign(light.shadow.camera, { left: -420, right: 420, top: 300, bottom: -300, near: 200, far: 6000 });
  return light;
}
