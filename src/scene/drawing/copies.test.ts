import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { Assembly, box, rod } from './build';
import { Copies } from './copies';
import { paint } from './ink';
import { levelsOf } from './levels';
import { View } from './view';

/** Seen from a point beside the origin along -z, in a picture 1000 pixels high. */
function seen(speck = 1, x = 0, view = new View()): View {
  const camera = new THREE.PerspectiveCamera(20, 1.5, 10, 100_000);
  camera.position.x = x;
  camera.updateMatrixWorld();
  return view.through(camera, 1000, speck);
}

const at = (x: number, y: number, z: number, size = 1): THREE.Matrix4 => new THREE.Matrix4().makeScale(size, size, size).setPosition(x, y, z);

/** Something with a lot of faces, and most of them small. */
const model = () => new Assembly().add(paint('#804020'), rod(6, 30, 'y', 0, 15, 0, 32), ...Array.from({ length: 150 }, (_, i) => box(0.7, 0.7, 0.7, (i % 10) - 5, 32, i / 10 - 10))).model();

/** What is drawn: at which distance along -z, and with how many triangles. */
function drawn(group: THREE.Group): { z: number; triangles: number }[] {
  const matrix = new THREE.Matrix4();
  return group.children.flatMap((child) => {
    const mesh = child as THREE.InstancedMesh;
    if (!mesh.visible || !mesh.layers.isEnabled(0)) return [];
    return Array.from({ length: mesh.count }, (_, i) => {
      mesh.getMatrixAt(i, matrix);
      return { z: matrix.elements[14], triangles: mesh.geometry.drawRange.count / 3 };
    });
  });
}

function crowd(places: readonly THREE.Matrix4[], flat = false) {
  const group = new THREE.Group();
  const one = model();
  const copies = new Copies(group, one, places.length + 2, flat);
  places.forEach((place, i) => copies.put(i, place));
  copies.settle(places.length);
  return { group, copies, list: levelsOf(one.geometry).list, shade: levelsOf(one.geometry).shade };
}

describe('many copies of a model', () => {
  it('are drawn only where they are in the picture', () => {
    const { group, copies } = crowd([at(0, 0, -500), at(0, 0, 500), at(2000, 0, -500), at(0, 0, -900)]);
    const view = seen();
    copies.look(view);
    expect(drawn(group).map(({ z }) => z).sort()).toEqual([-500, -900]);
    // the others are still there for the light
    const shade = group.children.find((child) => (child as THREE.Mesh).castShadow) as THREE.InstancedMesh;
    expect(shade.count).toBe(4);
    expect(shade.layers.mask).toBe(0);
    copies.look(seen(1, 2000, view));
    expect(drawn(group)).toHaveLength(1);
  });

  it('are drawn the more roughly the further off they are, and the larger copies more finely', () => {
    const near = Array.from({ length: 6 }, (_, i) => at(8 * i - 20, 0, -300));
    const far = Array.from({ length: 6 }, (_, i) => at(100 * i - 250, 0, -9000));
    const { group, copies, list } = crowd([...near, ...far]);
    copies.look(seen());
    const all = drawn(group);
    expect(all.filter(({ z }) => z === -300).every(({ triangles }) => triangles === list[0].triangles)).toBe(true);
    expect(all.filter(({ z }) => z === -9000).every(({ triangles }) => triangles < list[0].triangles / 10)).toBe(true);
    const large = crowd(Array.from({ length: 12 }, (_, i) => at(100 * i - 600, 0, -9000, i < 6 ? 1 : 8)));
    large.copies.look(seen());
    const counts = new Set(drawn(large.group).map(({ triangles }) => triangles));
    expect(counts.size).toBe(2);
  });

  it('share a mesh with those that are a little nearer if there are only a few of them', () => {
    const { group, copies } = crowd([at(0, 0, -300), at(0, 0, -9000)]);
    copies.look(seen());
    expect(new Set(drawn(group).map(({ triangles }) => triangles)).size).toBe(1);
  });

  it('can be told from each other', () => {
    const places = [at(0, 0, 500), at(0, 0, -500), at(0, 0, -900), at(0, 0, 900), at(0, 0, -1200)];
    const { group, copies } = crowd(places, true);
    copies.look(seen());
    const found = group.children.flatMap((mesh) => Array.from({ length: (mesh as THREE.InstancedMesh).count }, (_, i) => copies.copyAt(mesh, i)));
    expect(found.sort()).toEqual([1, 2, 4]);
    expect(copies.copyAt(new THREE.Mesh(), 0)).toBeUndefined();
    // flat ones throw no shadow
    expect(group.children.some((child) => (child as THREE.Mesh).castShadow)).toBe(false);
  });

  it('are not written anew for nothing', () => {
    const { group, copies } = crowd([at(0, 0, -500), at(0, 0, -900)]);
    const versions = () => group.children.map((mesh) => (mesh as THREE.InstancedMesh).instanceMatrix.version);
    const view = seen();
    copies.look(view);
    const before = versions();
    copies.look(view);
    copies.look(seen(1, 1, view));
    expect(versions()).toEqual(before);
    copies.put(0, at(0, 5, -500));
    copies.settle(2);
    copies.look(view);
    expect(versions()).not.toEqual(before);
  });

  it('leave nothing behind', () => {
    const { group, copies } = crowd([at(0, 0, -500)]);
    copies.look(seen());
    copies.dispose();
    expect(group.children).toHaveLength(0);
  });
});

describe('a view', () => {
  it('counts up only when it has changed', () => {
    const camera = new THREE.PerspectiveCamera(20, 1.5, 10, 100_000);
    camera.updateMatrixWorld();
    const view = new View().through(camera, 1000, 1);
    const { stamp } = view;
    expect(view.through(camera, 1000, 1).stamp).toBe(stamp);
    expect(view.through(camera, 500, 1).stamp).toBe(stamp + 1);
    camera.position.x = 1;
    camera.updateMatrixWorld();
    expect(view.through(camera, 500, 1).stamp).toBe(stamp + 2);
  });

  it('knows how much a pixel takes in', () => {
    const view = seen();
    // a picture 1000 pixels high shows so much at a distance of 1000
    const pixel = (2 * Math.tan((10 * Math.PI) / 180) * 1000) / 1000;
    expect(view.speckAt(0, 0, -1000, 0)).toBeCloseTo(pixel, 5);
    expect(view.speckAt(0, 0, -1100, 100)).toBeCloseTo(pixel, 5);
    expect(seen(2).speckAt(0, 0, -1000, 0)).toBeCloseTo(2 * pixel, 5);
    expect(view.speckAt(0, 0, 1000, 10)).toBe(-1);
    // whoever is in the middle of something sees it from as near as can be
    expect(view.speckAt(0, 0, 0, 50)).toBeGreaterThan(0);
  });
});
