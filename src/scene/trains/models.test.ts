import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { OPEN, TRAINS, type TrainType, type Unit, driveOf, lengthsOf, litEnd, litModels, plainModel, unlit, wagonOf } from '../../data/trains';
import { Assembly } from '../drawing/build';
import { type Faces, Solid } from '../drawing/fewer';
import { makeupOf } from '../drawing/makeup';
import { STOCK } from '.';

// Nothing is drawn here: this pen only notes down what it is asked to do, and it is there before any model is.
const notes = vi.hoisted(() => {
  const taken = { on: false, lines: [] as string[], sheets: 0 };
  const note = (what: unknown, ...how: unknown[]): void => {
    if (taken.on) taken.lines.push(`${String(what)} ${how.map((v) => (v && typeof v === 'object' && 'sheet' in v ? `sheet ${String(v.sheet)}` : String(v))).join()}`);
  };
  const pen: unknown = new Proxy(() => undefined, {
    get: (_, key) => {
      if (key === Symbol.toPrimitive) return () => 0;
      if (key === 'getTransform') return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
      if (key === 'measureText') return () => ({ width: 10, actualBoundingBoxAscent: 1, actualBoundingBoxDescent: 0 });
      return (...how: unknown[]) => {
        if (key === 'drawImage' && !(how[0] as HTMLCanvasElement).width) throw new Error('this drawing has been torn up');
        note(key, ...how);
        return pen;
      };
    },
    set: (_, key, value) => {
      note(key, value);
      return true;
    },
  });
  const createElement = () => ({
    width: 0,
    height: 0,
    style: {},
    sheet: taken.sheets++,
    getContext() {
      note('sheet', this.sheet, this.width, this.height);
      return pen;
    },
  });
  Object.assign(globalThis, { document: { createElement } });
  return taken;
});

/** Everything that is drawn on a vehicle, stroke by stroke. */
function drawnOn(make: () => unknown): string {
  Object.assign(notes, { on: true, lines: [], sheets: 0 });
  make();
  notes.on = false;
  return notes.lines.join('\n');
}

/** Every point of a body, and of what moves on it. */
function* pointsOf(body: THREE.Object3D): Generator<[x: number, y: number, z: number]> {
  const meshes: THREE.Mesh[] = [];
  body.updateMatrixWorld(true);
  body.traverse((part) => void ('geometry' in part && meshes.push(part as THREE.Mesh)));
  const at = new THREE.Vector3();
  for (const { geometry: { attributes: { position } }, matrixWorld } of meshes) {
    for (let i = 0; i < position.count; i++) yield at.fromBufferAttribute(position, i).applyMatrix4(matrixWorld).toArray();
  }
}

/** One of each of the vehicles that trains of a type are made up of, in any of their lengths, or in any that they have in certain colours. Whatever has its lamps on at one end may have them on at the other. */
function kindsOf(type: TrainType, livery?: string): Unit[] {
  const { min, max, step = 1 } = livery ? lengthsOf(type, livery) : type.cars;
  const kinds = new Map<string, Unit>();
  for (let count = min; count <= max; count += step) {
    for (const unit of type.units(count)) for (const model of litEnd(unit.model) ? litModels(unlit(unit.model)) : [unit.model]) kinds.set(model, { ...unit, model });
  }
  return [...kinds.values()];
}
/** No vehicle is as high as this, with its pantograph up. */
const TALLEST = 38;
/** The area of some faces, and which way they look all in all. */
function measure({ array: at }: THREE.BufferAttribute, faces: Faces): { area: number; sum: THREE.Vector3 } {
  const [a, b, c, sum] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  let area = 0;
  for (let i = 0; i < faces.length; i += 3) {
    a.fromArray(at, 3 * faces[i]);
    b.fromArray(at, 3 * faces[i + 1]).sub(a);
    c.fromArray(at, 3 * faces[i + 2]).sub(a);
    b.cross(c).multiplyScalar(0.5);
    area += b.length();
    sum.add(b);
  }
  return { area, sum };
}

function build(type: TrainType, model: string): THREE.Object3D {
  const { body: make, gear } = STOCK[type.id];
  const body = make(model, type.liveries[0]);
  // it puts the wheels of an engine where they belong
  gear?.(plainModel(model), body)?.(0);
  return body;
}

describe('the models of the trains', () => {
  it('are there for every vehicle, and as long and as wide as it is', () => {
    for (const type of TRAINS) {
      for (const { model, length, width } of kindsOf(type)) {
        const name = `${type.id} ${model}`;
        const least = [Infinity, Infinity, Infinity];
        const most = [-Infinity, -Infinity, -Infinity];
        let sound = true;
        for (const p of pointsOf(build(type, model))) {
          p.forEach((v, k) => {
            if (v < least[k]) least[k] = v;
            if (v > most[k]) most[k] = v;
          });
          sound &&= p.every(Number.isFinite);
        }
        expect(sound, name).toBe(true);
        // couplers and bellows come out at either end, the roof of a cab lies over the tender, and handrails stand out at the sides
        for (const end of [-least[0], most[0]]) {
          expect(end - length / 2, `${name}: its length`).toBeGreaterThan(-2);
          expect(end - length / 2, `${name}: its length`).toBeLessThan(driveOf(type).steam ? 7 : 3.7);
        }
        for (const side of [-least[2], most[2]]) {
          expect(side - width / 2, `${name}: its width`).toBeGreaterThan(-0.3);
          expect(side - width / 2, `${name}: its width`).toBeLessThan(0.7);
        }
        // the flanges of wheels are a little lower than the top of the rails, and pantographs are the highest there is
        expect(least[1], `${name}: over the rails`).toBeGreaterThan(-1);
        expect(most[1], `${name}: its height`).toBeLessThan(TALLEST);
      }
    }
  }, 60000);

  it('have a sheet of drawings in common if they look the same, and only then', () => {
    for (const type of TRAINS) {
      const { alike = {}, body } = STOCK[type.id];
      for (const livery of type.liveries) {
        const sheets = new Map<string, string>();
        for (const { model } of kindsOf(type, livery.id)) {
          const wagon = type.goods && wagonOf(type.goods, plainModel(model));
          if (wagon && !wagon.lamps) continue; // there is little on most goods wagons
          const [name, whose, drawn] = [`${type.id} ${livery.id} ${model}`, alike[model] ?? unlit(model), drawnOn(() => body(model, livery))];
          if (sheets.has(whose)) expect(sheets.get(whose) === drawn, `${name} looks like ${whose}`).toBe(true);
          else expect([...sheets].find(([, other]) => other === drawn)?.[0], `${name} looks like another`).toBeUndefined();
          sheets.set(whose, drawn);
        }
      }
    }
  }, 60000);

  it('can be made again after others, goods wagons with whatever is on them too', () => {
    for (const type of TRAINS) {
      const models = new Set([...kindsOf(type).map(({ model }) => model), ...(type.goods?.wagons ?? []).flatMap(({ models }) => models)]);
      for (const model of [...models, ...models]) expect(() => STOCK[type.id].body(model, type.liveries[0]), `${type.id} ${model}`).not.toThrow();
    }
  }, 60000);

  it('are described solid by solid, so that they can be drawn with fewer faces, and nothing is missing then', () => {
    let name = '';
    const look = (solid: THREE.BufferGeometry): void => {
      const makeup = makeupOf(solid);
      if (!makeup || makeup.sparse) return;
      if (!solid.attributes.normal) solid.computeVertexNormals();
      const { index, attributes: { position, normal } } = solid;
      const faces = index?.array ?? Uint32Array.from({ length: position.count }, (_, i) => i);
      const [all, found] = [faces, new Solid(faces, makeup, 0, { position: position.array, normal: normal.array }).at(1e-7)].map((list) => measure(position as THREE.BufferAttribute, list));
      // of a ribbon that can be seen from both sides one is enough: it lies on something
      const isRibbon = all.sum.length() < 0.02 * all.area && Math.abs(found.area / all.area - 0.5) < 0.05;
      if (isRibbon) return;
      expect(Math.abs(found.area - all.area), `${name}: ${solid.type}, its area`).toBeLessThan(0.05 * all.area + 0.1);
      expect(found.sum.distanceTo(all.sum), `${name}: ${solid.type}, which way it looks`).toBeLessThan(0.05 * all.area + 0.1);
    };
    const [add, paste] = [vi.spyOn(Assembly.prototype, 'add'), vi.spyOn(Assembly.prototype, 'paste')];
    for (const type of TRAINS) {
      for (const { model } of kindsOf(type)) {
        name = `${type.id} ${model}`;
        STOCK[type.id].body(model, type.liveries[0]);
        for (const [, ...solids] of add.mock.calls) solids.forEach(look);
        for (const [, solid] of paste.mock.calls) look(solid);
        add.mockClear();
        paste.mockClear();
      }
    }
    vi.restoreAllMocks();
  }, 60000);

  it('end where another train is coupled to them as far from its nose, and are as wide there, as is said', () => {
    for (const type of TRAINS) {
      const { nose, end } = type.couples ?? {};
      if (!nose) continue;
      const [off, half, back = 0] = nose;
      const units = type.units(type.cars.min);
      const { model, length } = end === 'rear' ? units[units.length - 1] : units[0];
      // the plough under it is left as it is
      const points = [...pointsOf(build(type, model + OPEN))].filter(([, y]) => y > 2.4);
      const front = Math.max(...points.map(([x]) => x));
      expect(Math.abs(front - (length - off) / 2), type.id).toBeLessThan(0.1);
      // an upper lip that juts out is round
      const rim = Math.max(...points.filter(([x]) => x > front - (back ? 0.5 : 0.1)).map(([, , z]) => Math.abs(z)));
      expect(Math.abs(rim - half), `${type.id}: ${rim}`).toBeLessThan(0.15);
    }
  }, 20000);
});
