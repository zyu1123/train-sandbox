import * as THREE from 'three';
import { beforeEach, describe, expect, it } from 'vitest';
import { box, crowdShade, solidMesh } from './build';
import { INK } from './ink';
import { Shades } from './shades';
import { sun } from './sun';

/** So many triangles are worth keeping. */
const MANY = 120_000;

/** Stands in for the graphics card, and notes down what it is asked to draw: on which plate, whether that is wiped first, and what the light sees. */
class Card {
  info = { render: { triangles: 0 } };
  properties = { get: () => ({}) };
  autoClear = true;
  onto: THREE.WebGLRenderTarget | null = null;
  taken: { onto: THREE.WebGLRenderTarget | null; clean: boolean; things: string[] }[] = [];
  copied = 0;

  setRenderTarget(onto: THREE.WebGLRenderTarget | null): void {
    this.onto = onto;
  }
  initRenderTarget(): void {}
  copyTextureToTexture(): void {
    this.copied++;
  }
  render(scene: THREE.Scene, camera: THREE.Camera): void {
    const things = scene.children.filter((child) => child instanceof THREE.Mesh && child.layers.test(camera.layers));
    this.taken.push({ onto: this.onto, clean: this.autoClear, things: things.map(({ name }) => name).sort() });
    this.info.render.triangles = things.length;
  }
}

let card: Card;
let shades: Shades;
let scene: THREE.Scene;
let light: THREE.DirectionalLight;

function thing(name: string, triangles = 12): THREE.Mesh {
  const mesh = Object.assign(solidMesh(box(1, 1, 1), INK), { name });
  mesh.geometry.setDrawRange(0, 36);
  // as if it had so many
  if (triangles > 12) mesh.geometry.setIndex(new THREE.BufferAttribute(new Uint32Array(3 * triangles), 1)).setDrawRange(0, Infinity);
  scene.add(mesh);
  return mesh;
}

/** The next picture: what the light has been asked for. */
function picture(move?: () => void) {
  move?.();
  scene.updateMatrixWorld();
  card.taken = [];
  shades.draw(card as unknown as THREE.WebGLRenderer, scene, light, scene.children.filter((child): child is THREE.Mesh => child instanceof THREE.Mesh));
  return card.taken.map(({ clean, things }) => `${clean ? 'anew' : 'on top'}: ${things.join(' ')}`);
}

const pictures = (count: number, move?: () => void) => Array.from({ length: count }, () => picture(move)).at(-1);

beforeEach(() => {
  [card, shades, scene, light] = [new Card(), new Shades(), new THREE.Scene(), sun()];
  light.shadow.mapSize.set(64, 64);
  scene.add(light, light.target);
});

describe('the shadows', () => {
  it('are drawn once, and not again as long as nothing changes', () => {
    thing('house');
    thing('tree');
    expect(picture()).toEqual(['anew: house tree']);
    expect(shades.triangles).toBe(2);
    expect(pictures(50)).toEqual([]);
    expect(shades.triangles).toBe(0);
  });

  it('of what comes are added to those that are there', () => {
    thing('house');
    pictures(3);
    expect(picture(() => thing('tree'))).toEqual(['on top: tree']);
    expect(picture()).toEqual([]);
  });

  it('are all drawn anew when something has gone, or been put elsewhere', () => {
    const [house, tree] = [thing('house'), thing('tree')];
    pictures(40);
    expect(picture(() => house.removeFromParent())).toEqual(['anew: tree']);
    expect(picture()).toEqual([]);
    pictures(40);
    expect(picture(() => tree.position.setX(5))).toEqual(['anew: tree']);
    expect(picture()).toEqual([]);
  });

  it('of what stands still are kept, and only those of what moves are drawn on top of them', () => {
    thing('town', MANY);
    const train = thing('train');
    const go = (): void => void train.position.setX(train.position.x + 1);
    pictures(5, go);
    expect(picture(go)).toEqual(['on top: train']);
    expect(card.copied).toBeGreaterThan(0);
    // a house that is put there while it runs belongs to what stands still
    expect(picture(() => (go(), thing('house')))).toEqual(['on top: house', 'on top: train']);
    expect(picture(go)).toEqual(['on top: train']);
    // it stops: at first it might go on at any moment, and then it is a part of the rest
    expect(picture()).toEqual([]);
    const later = Array.from({ length: 40 }, () => picture()).filter((taken) => taken.length);
    expect(later).toEqual([['on top: train']]);
    expect(pictures(40)).toEqual([]);
  });

  it('of what stands still are not counted with those that every picture needs', () => {
    thing('town', MANY);
    const train = thing('train');
    const go = (): void => void train.position.setX(train.position.x + 1);
    const lasting = (move?: () => void): number => (picture(move), shades.triangles - shades.passing);
    expect(lasting()).toBe(0);
    pictures(40);
    // it starts: at first it is not known yet that it goes on moving
    expect([lasting(go), shades.triangles]).toEqual([0, 2]);
    expect([lasting(go), shades.triangles]).toEqual([1, 2]);
    expect([lasting(go), shades.triangles]).toEqual([1, 1]);
    // the shadows get finer, and are all drawn again for that
    expect([lasting(() => (go(), light.shadow.mapSize.set(128, 128))), shades.triangles]).toEqual([1, 2]);
    expect([lasting(go), shades.triangles]).toEqual([1, 1]);
  });

  it('are not worth keeping apart where there is little', () => {
    thing('hut');
    const train = thing('train');
    expect(pictures(9, () => train.position.setX(train.position.x + 1))).toEqual(['anew: hut train']);
    expect(card.copied).toBe(0);
    // here they are drawn again every time
    expect(shades.passing).toBe(0);
  });

  it('follow the places of many copies', () => {
    const wood = Object.assign(crowdShade(box(1, 1, 1), 4), { name: 'wood', count: 2 });
    scene.add(wood);
    pictures(40);
    expect(picture(() => (wood.instanceMatrix.needsUpdate = true))).toEqual(['anew: wood']);
    pictures(40);
    expect(picture(() => (wood.count = 3))).toEqual(['anew: wood']);
  });

  it('change with the light', () => {
    thing('house');
    pictures(3);
    expect(picture(() => light.position.setX(40))).toEqual(['anew: house']);
    expect(picture(() => light.shadow.mapSize.set(128, 64))).toEqual(['anew: house']);
    expect(picture()).toEqual([]);
  });

  it('are drawn with their own faces, and everything has its usual ones again afterwards', () => {
    const house = thing('house');
    const { geometry } = house;
    pictures(3);
    expect(house.geometry).toBe(geometry);
    expect(scene.overrideMaterial).toBeNull();
    expect(card.autoClear).toBe(true);
  });
});
