import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { describe, expect, it } from 'vitest';
import { lens, setCabLamp, setFire, setGearLamps, setLamps } from '../trains/kit/car';
import { Beams, lampsOf } from './beams';
import { rod } from './build';

const pair = (y: number) => mergeGeometries([-5, 5].map((z) => rod(0.8, 0.35, 'x', 60, y, z, 20)));

/** A railcar with a cab at both ends, and a camera that looks at its front or at its rear. */
function seen(leading: boolean | null, from: 1 | -1) {
  const body = new THREE.Group().add(lens('head', pair(20), false), lens('tail', pair(8), false));
  setLamps(body, leading);
  body.updateMatrixWorld(true);
  const camera = new THREE.PerspectiveCamera();
  // the graphics card has them by now, and nobody else
  for (const mesh of body.children) Object.assign((mesh as THREE.Mesh<THREE.BufferGeometry>).geometry.attributes.position, { array: new Float32Array(0) });
  camera.position.set(from * 400, 40, 0);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  const beams = new Beams();
  for (const mesh of body.children) beams.note(mesh as THREE.Mesh);
  beams.through(camera);
  const { uBeams, uBeamAt, uGlows } = beams.uniforms;
  return { beams: uBeams.value, kind: uBeamAt.value[0].w, glows: uGlows.value };
}

describe('the lamps of a train', () => {
  it('are told apart by where they are', () => {
    const lamps = lampsOf(pair(20));
    expect(lamps.map(({ z }) => Math.round(z)).sort()).toEqual([-5, 5]);
  });

  it('throw one beam from each end that is lit, white in front and red behind', () => {
    expect(seen(true, 1)).toEqual({ beams: 1, kind: 1, glows: 2 });
    expect(seen(false, 1)).toEqual({ beams: 1, kind: 0, glows: 2 });
  });

  it('throw no more light in front if they are made of bulbs and of rows of small lights', () => {
    const body = new THREE.Group().add(lens('head', pair(20), false), lens('head', pair(21), true));
    setLamps(body, true);
    body.updateMatrixWorld(true);
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(400, 40, 0);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const beams = new Beams();
    for (const mesh of body.children) beams.note(mesh);
    beams.through(camera);
    expect([beams.uniforms.uBeams.value, beams.heads.length]).toEqual([1, 1]);
  });

  it('do not shine where nobody has lit them, nor through the train', () => {
    expect(seen(null, 1).beams).toBe(0);
    expect(seen(true, -1)).toEqual({ beams: 1, kind: 1, glows: 0 });
  });

  it('go along to every train that is made after the same body', () => {
    const body = new THREE.Group().add(lens('head', pair(20), false));
    expect((body.clone().children[0] as THREE.Mesh).userData.lamps).toHaveLength(2);
  });
});

describe('the lamps of a signal', () => {
  it('shine in their own colour at whoever comes towards them', () => {
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(300, 30, 0);
    camera.lookAt(0, 30, 0);
    camera.updateMatrixWorld();
    const signals = new THREE.Object3D();
    const at = new THREE.Vector3(0, 30, 0);
    signals.userData.lights = [{ at, way: new THREE.Vector3(1, 0, 0), hue: '#00ff00' }, { at, way: new THREE.Vector3(-1, 0, 0), hue: '#ff0000' }];
    const beams = new Beams();
    beams.note(signals);
    beams.through(camera);
    const { uBeams, uGlows, uGlowHue } = beams.uniforms;
    expect([uBeams.value, uGlows.value]).toEqual([2, 1]);
    expect(uGlowHue.value[0].toArray().map(Math.round)).toEqual([0, 1, 0, 1]);
  });
});

describe('the lamps at either end of a train', () => {
  it('are told apart for what falls through their light, and those of signals are neither', () => {
    const ends = new THREE.Group().add(lens('head', rod(0.5, 0.2, 'x', 40, 10, 0), false), lens('rear-tail', rod(0.5, 0.2, 'x', -40, 10, 0), false));
    ends.children.forEach((end, i) => (end.userData.beam = i ? 'tail' : 'head'));
    const signal = new THREE.Object3D();
    signal.userData.lights = [{ at: new THREE.Vector3(0, 30, 10), way: new THREE.Vector3(0, 0, 1), hue: '#ff0000' }];
    ends.updateMatrixWorld(true);
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(0, 20, 200);
    camera.updateMatrixWorld();
    const beams = new Beams();
    for (const thing of [...ends.children, signal]) beams.note(thing);
    beams.through(camera);
    expect([beams.heads.length, beams.tails.length]).toEqual([1, 1]);
    expect(beams.heads[0].at.x).toBeGreaterThan(40);
    expect(beams.tails[0].at.x).toBeLessThan(-40);
  });
});

describe('the fire and the lamp in the cab', () => {
  const body = new THREE.Group().add(lens('fire', rod(1, 0.1, 'x', -33, 13, 0), false), lens('cab', rod(0.7, 0.4, 'y', -39, 22, 0), false));
  const lights = (n: number) => (body.clone().children[n] as THREE.Mesh).userData.lights ?? (body.children[n] as THREE.Mesh).userData.lights;

  it('are red and yellow, end before they have gone far, and stay above the floor', () => {
    setFire(body, { red: 1, yellow: 0.5 });
    const fire = body.children[0].userData.lights as { reach: number; floor: number }[];
    expect(fire).toHaveLength(2);
    for (const { reach, floor } of fire) {
      expect(reach).toBeLessThan(20);
      expect(13 - floor).toBeCloseTo(9.6);
    }
    setCabLamp(body, true);
    body.updateMatrixWorld(true);
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(-300, 60, 0);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const beams = new Beams();
    for (const mesh of body.children) beams.note(mesh);
    beams.through(camera);
    expect(beams.uniforms.uBeamWay.value.slice(0, 3).every(({ w }) => w > 3)).toBe(true);
  });

  it('can be put out one without the other', () => {
    setFire(body, null);
    setCabLamp(body, true);
    expect([lights(0), lights(1)?.length]).toEqual([undefined, 1]);
    setCabLamp(body, false);
    expect(lights(1)).toBeUndefined();
  });
});

describe('the lamps under the running boards', () => {
  const body = new THREE.Group().add(lens('gear', rod(0.3, 0.8, 'y', 0, 13, 8), false));
  const glows = (y: number, z: number): number => {
    body.updateMatrixWorld(true);
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(0, y, z);
    camera.lookAt(0, 13, 8);
    camera.updateMatrixWorld();
    const beams = new Beams();
    for (const mesh of body.children) beams.note(mesh);
    beams.through(camera);
    return beams.uniforms.uGlows.value;
  };

  it('shine at whoever stands beside them, and not through the board', () => {
    setGearLamps(body, true);
    expect([glows(30, 300), glows(80, 300), glows(150, 300), glows(600, 30)]).toEqual([1, 1, 0, 0]);
    setGearLamps(body, false);
    expect(glows(30, 300)).toBe(0);
  });
});

describe('the bulbs in the coaches', () => {
  it('leave the shine of every other lamp as it is, however many of them are nearer', () => {
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(300, 30, 0);
    camera.lookAt(0, 30, 0);
    camera.updateMatrixWorld();
    const things = new THREE.Object3D();
    const way = new THREE.Vector3(1, 0, 0);
    const bulbs = Array.from({ length: 80 }, (_, i) => ({ at: new THREE.Vector3(200, 30, i - 40), way, hue: '#ffffff', bare: true }));
    things.userData.lights = [...bulbs, { at: new THREE.Vector3(0, 30, 0), way, hue: '#ff0000' }];
    const beams = new Beams();
    beams.note(things);
    beams.through(camera);
    const { uGlows, uGlowHue } = beams.uniforms;
    expect(uGlows.value).toBe(64);
    expect(uGlowHue.value.filter(({ x, y }) => x > 0.9 && y < 0.1)).toHaveLength(1);
  });
});
