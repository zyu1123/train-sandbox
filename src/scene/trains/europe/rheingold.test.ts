import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { trainType } from '../../../data/trains';
import { Assembly } from '../../drawing/build';
import { LAMPS } from '../../drawing/ink';
import { floating } from '../holding';
import { type Car, lens, setLamps, wheelset } from '../kit';
import { GOERLITZ, SALOONS, TABLE_LAMPS, coachOf } from './rheingold';

const pen: unknown = new Proxy(() => undefined, {
  get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : key === 'measureText' ? () => ({ width: 10 }) : () => pen),
  set: () => true,
});
Object.assign(globalThis, { document: { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => pen }) } });

interface Inner {
  solids: { solid: THREE.BufferGeometry }[];
  drawings: Map<unknown, { solid: THREE.BufferGeometry }[]>;
}
/** Every solid that a model has been put together from. */
const solidsIn = (kit: Assembly): THREE.BufferGeometry[] => {
  const { solids, drawings } = kit as unknown as Inner;
  return [...solids, ...[...drawings.values()].flat()].map(({ solid }) => solid);
};
const lensesIn = (car: Car): THREE.BufferGeometry[] => [...(car as unknown as { lenses: Map<string, { shapes: THREE.BufferGeometry[] }> }).lenses.values()].flatMap(({ shapes }) => shapes);

const [livery] = trainType('ivh').liveries;
const KINDS = ['van', 'a', 'ak', 'b', 'bk'];

describe('the coaches of the Rheingold', () => {
  it.each(KINDS)('have no part that hangs in the air: %s', (kind) => {
    const car = coachOf(kind, livery);
    expect(floating([...car.assemblies.flatMap(solidsIn), ...lensesIn(car)]).map(({ at }) => at)).toEqual([]);
  }, 60000);

  it('run on bogies that hold together as well', () => {
    const kit = new Assembly();
    GOERLITZ.own!(kit);
    expect(floating(solidsIn(kit)).map(({ at }) => at)).toEqual([]);
    expect(wheelset(GOERLITZ)).toBeDefined();
  });

  it('show tail lights on the last of them only', () => {
    const coach = new THREE.Group().add(lens('rear-tail', new THREE.BoxGeometry(), true));
    // one in the middle of a train
    setLamps(coach, null);
    expect(coach.children[0].visible).toBe(false);
    setLamps(coach, false, 'rear-', true);
    expect(coach.children[0].visible).toBe(true);
  });

  it('carry cases in the nets only for as long as somebody is on board', () => {
    const [, room, folk] = coachOf('b', livery).assemblies;
    // the nets hang at this height, and what lies in them reaches above the rail along their edge
    const inNets = (kit: Assembly) => solidsIn(kit).filter((solid) => {
      solid.computeBoundingBox();
      const { min, max } = solid.boundingBox!;
      return Math.abs(min.y - 19.8) < 0.05 && max.y > 20.4 && Math.abs(min.z + max.z) > 12;
    }).length;
    expect(inNets(room)).toBe(0);
    expect(inNets(folk)).toBeGreaterThan(5);
  });

  it('have a bulb under the ceiling for every window of the saloons', () => {
    expect(TABLE_LAMPS.b.filter(([, , , where]) => where === 'ceiling')).toHaveLength(9);
  });

  it('have no more lamps than a room can, and somewhere to sit', () => {
    for (const kind of KINDS) expect(TABLE_LAMPS[kind].length).toBeLessThanOrEqual(LAMPS);
    for (const { seats } of Object.values(SALOONS)) expect(seats.length).toBeGreaterThan(3);
  });
});
