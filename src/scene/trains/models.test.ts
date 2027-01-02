import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { OPEN, OPEN_CABS, SINGLE_CABS, TRAINS, type TrainType, type Unit, driveOf, hasDriver, hasGearLamps, lengthsOf, litEnd, litModels, plainModel, trainType, unlit, wagonOf } from '../../data/trains';
import { Assembly } from '../drawing/build';
import { type Faces, Solid } from '../drawing/fewer';
import { makeupOf } from '../drawing/makeup';
import { Arms, Wipers } from './kit';
import { cabReach } from './driving';
import { wipersOn } from './wipers';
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
          // the tail lanterns of the Rheingold are to be seen from the engine, and so they stand out farther
          expect(side - width / 2, `${name}: its width`).toBeLessThan(type.saloons ? 0.9 : 0.7);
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

describe('what changes on a vehicle', () => {
  const engineOf = (id: string): THREE.Group => {
    const type = trainType(id);
    return STOCK[id].body(cabOf(type).model, type.liveries[0]);
  };
  /** The vehicle that is driven from. */
  const cabOf = (type: TrainType): Unit => type.units(type.cars.min).find(({ model }) => hasDriver(type, plainModel(model)))!;

  /** How high the head of each pantograph is, by its way, and where along the vehicle. */
  const heads = (body: THREE.Object3D): Record<string, THREE.Vector3> =>
    Object.fromEntries(body.children.filter(({ name }) => /^arm-.*-head$/.test(name)).map(({ name, position }) => [name.split('-')[1], position]));

  it('is the pantograph that is up, which is the one further back whichever way the train goes', () => {
    for (const id of ['hxd3d', 'ss1', 'ss8', 'ss9']) {
      const body = engineOf(id);
      const arms = new Arms([body]);
      const { ahead, back } = heads(body);
      arms.turn(true, true);
      expect(ahead.y, `${id}: as high as the wire`).toBeGreaterThan(36.5);
      expect(back.y, id).toBeLessThan(31);
      expect(ahead.x, id).toBeLessThan(0);
      // the other one comes up while this one goes down
      arms.turn(false, false);
      for (let t = 0; t < 0.6; t += 0.05) expect(arms.step(0.05)).toBe(true);
      expect(ahead.y, id).toBeLessThan(36.5);
      expect(back.y, id).toBeGreaterThan(31);
      for (let t = 0; t < 1.5; t += 0.05) arms.step(0.05);
      expect(arms.step(0.05), id).toBe(false);
      expect(back.y, id).toBeGreaterThan(36.5);
      expect(ahead.y, id).toBeLessThan(31);
      expect(back.x, id).toBeGreaterThan(0);
    }
    // a train with only one of them keeps that up
    const car = STOCK.crh380a.body('pan', trainType('crh380a').liveries[0]);
    const arms = new Arms([car]);
    arms.turn(false, true);
    expect(Object.values(heads(car)).filter(({ y }) => y > 31)).toHaveLength(1);
  });

  it('is the pantograph in front or behind on the engines from elsewhere as well, those whose arms make a diamond among them', () => {
    for (const [id, kind] of [['hxd1d'], ['cr200jc'], ['br103'], ['glacier'], ['gg1'], ['croc', 'engine-cab']]) {
      const type = trainType(id);
      const body = STOCK[id].body(kind ?? type.units(type.cars.min)[0].model, type.liveries[0]);
      const arms = new Arms([body]);
      const { ahead, back } = heads(body);
      for (const way of [true, false]) {
        arms.turn(way, true);
        const [up, down] = way ? [ahead, back] : [back, ahead];
        expect(up.y - down.y, id).toBeGreaterThan(3.5);
        expect(way ? up.x < down.x : up.x > down.x, `${id}: the one further back`).toBe(true);
      }
      // the two halves of a diamond meet at the top all the way down
      const half = (name: string): THREE.Object3D | undefined => body.children.find((child) => child.name === name);
      const [one, two] = [half('arm-back-head'), half('arm-back-head2')];
      expect(!!two, id).toBe(['gg1', 'croc'].includes(id));
      arms.turn(true, false);
      for (let t = 0; two && t < 1.5; t += 0.1) {
        arms.step(0.1);
        expect(one!.position.y).toBeCloseTo(two.position.y, 5);
      }
    }
  });

  it('is a pantograph whose arms stay as long as they are, and joined, on the way', () => {
    const body = engineOf('hxd3d');
    const arms = new Arms([body]);
    const part = (name: string): THREE.Vector3 => body.children.find((child) => child.name === `arm-ahead-${name}`)!.position;
    arms.turn(true, true);
    const long = (): number[] => [part('lower').distanceTo(part('upper')), part('upper').distanceTo(part('head'))];
    const [lower, upper] = long();
    arms.turn(false, false);
    for (let t = 0; t < 8; t += 0.1) {
      arms.step(0.1);
      const [a, b] = long();
      expect(a).toBeCloseTo(lower, 1);
      expect(b).toBeCloseTo(upper, 1);
    }
  });

  it('is the wipers, which go over the glass as long as something falls, and then lie down', () => {
    for (const id of OPEN_CABS) {
      const wipers = engineOf(id).children.filter(({ name }) => name === 'wiper');
      // steam engines have none, and a Japanese one has round panes that turn instead
      const set = wipersOn(id, plainModel(cabOf(trainType(id)).model), trainType(id).liveries[0].id);
      const each = (set?.all.length ?? 0) * (set?.twice ? 2 : 1);
      expect(each > 0, id).toBe(!driveOf(trainType(id)).steam && id !== 'hokutosei');
      expect(wipers.length, id).toBe(each * (SINGLE_CABS.includes(id) ? 1 : 2));
      // two on a fast train go the same way, and as far as each other
      const turns = wipers.slice(0, each).map(({ userData }) => (userData.turn as number[])[3]);
      if (set?.twice) expect(Math.abs(turns[0] - turns[1]), `${id}: abreast`).toBeLessThan(0.1);
      for (const { userData } of wipers) expect(Math.abs((userData.turn as number[])[3]), `${id}: how far`).toBeGreaterThan(0.28);
    }
    expect(STOCK.cr400af.body('cab', trainType('cr400af').liveries[0]).children.filter(({ name }) => name === 'wiper')).toHaveLength(1);
    const body = engineOf('ss9');
    const wipers = new Wipers([body]);
    const [one] = body.children.filter(({ name }) => name === 'wiper');
    expect(wipers.step(null, 0.1)).toBe(false);
    expect(wipers.step('rain', 0.5)).toBe(true);
    expect(one.quaternion.w).toBeLessThan(0.99);
    for (let i = 0; i < 30; i++) wipers.step(null, 0.1);
    expect(one.quaternion.w).toBeCloseTo(1, 5);
    expect(wipers.busy).toBe(false);
  });

  it('is the lamps by which its bogies are looked after, on every engine', () => {
    for (const type of TRAINS) for (const { model } of kindsOf(type)) {
      if (!hasGearLamps(type, model)) continue;
      const lamps = STOCK[type.id].body(model, type.liveries[0]).children.filter(({ name }) => name === 'gear');
      expect(lamps.length, `${type.id} ${model}`).toBeGreaterThan(0);
    }
  });

  it('is who sits in the cab of an engine that one can look into, within its walls', () => {
    for (const id of OPEN_CABS) {
      const type = trainType(id);
      const { length, width } = cabOf(type);
      const rooms = engineOf(id).children.filter(({ name }) => name.startsWith('room:cab-')) as THREE.Mesh[];
      expect(rooms, id).toHaveLength(SINGLE_CABS.includes(id) ? 2 : 4);
      for (const { geometry } of rooms) {
        geometry.computeBoundingBox();
        const { min, max } = geometry.boundingBox!;
        expect(Math.max(max.x, -min.x), id).toBeLessThan(length / 2);
        expect(Math.max(max.z, -min.z), id).toBeLessThan(width / 2);
      }
    }
  });

  it('is what is behind the windows of a coach, which may be drawn for less work', () => {
    const { drawn, alike, body } = STOCK.hxd3d;
    expect(drawn!('green25-seat-last')).toBe('green25-seat-last-drawn');
    expect(alike!['green25-seat-last-drawn']).toBe('green25-seat');
    expect(drawn!('green25-power')).toBeNull();
    const livery = trainType('hxd3d').liveries[0];
    expect(body('green25-seat', livery).children.some(({ name }) => name.startsWith('room:'))).toBe(true);
    expect(body('green25-seat-drawn', livery).children.some(({ name }) => name.startsWith('room:'))).toBe(false);
  });
});

/** How much of what an engine is made of lies in the very same place as something else, where the two would flicker through each other. An engine whose cab one looks into is drawn from both sides, as far as the walls of the cab go up. */
it('engines with open cabs have no two faces in one place', () => {
  const bad: string[] = [];
  for (const id of OPEN_CABS) {
    const type = trainType(id);
    for (const unit of type.goods?.engine ?? type.units(type.cars.min).slice(0, 1)) {
      if (!hasDriver(type, plainModel(unit.model))) continue;
      const body = STOCK[id].body(unit.model, type.liveries[0]);
      // that is where both sides of everything are drawn
      const [from, to] = cabReach(id, unit.length);
      const isInside = (x: number): boolean => [x, ...(SINGLE_CABS.includes(id) ? [] : [-x])].some((one) => one > from && one < to);
      for (const mesh of body.children) {
        if (!(mesh instanceof THREE.Mesh) || mesh.name) continue;
        const g = (mesh.geometry as THREE.BufferGeometry).index ? mesh.geometry.toNonIndexed() : mesh.geometry;
        const p = g.attributes.position;
        const seen = new Map<string, THREE.Vector3>(); let area = 0; const where: string[] = [];
        const [a, b, c] = [0, 1, 2].map(() => new THREE.Vector3());
        for (let i = 0; i < p.count; i += 3) {
          [a, b, c].forEach((v, k) => v.fromBufferAttribute(p, i + k));
          const key = [a, b, c].map((v) => v.toArray().map((n) => Math.round(n * 50)).join()).sort().join(';');
          const facing = b.clone().sub(a).cross(c.clone().sub(a));
          const size = facing.length() / 2;
          const other = seen.get(key);
          // the same face once more is for those who are further away
          if (other && other.dot(facing) < 0 && size > 0.05 && a.y > 8.5 && a.y < 26.5 && isInside(a.x)) { area += size; if (where.length < 6) where.push(a.toArray().map((n) => n.toFixed(1)).join()); }
          else if (!other) seen.set(key, facing);
        }
        // the visor of a CR200J-C is a sheet that is folded along its edges, in one colour
        if (area > (id === 'cr200jc' ? 4 : 0.5)) bad.push(`${id} ${unit.model} ${area.toFixed(1)} at ${where.join(' | ')}`);
      }
    }
  }
  expect(bad).toEqual([]);
});
