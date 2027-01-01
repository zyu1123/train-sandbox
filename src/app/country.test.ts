import { beforeEach, describe, expect, it } from 'vitest';
import type { SceneryItem } from '../core/layout';
import { type Abroad, type Wish, useStore } from './store';

const s = () => useStore.getState();

/** Take something in hand, put it down, and look at what stands there. */
function put(x: number, what: Wish, abroad?: Abroad<Wish>): SceneryItem {
  s().pickScenery(what, abroad);
  s().pointerAt(x, 0);
  s().clickTable(x, 0);
  s().cancel();
  return s().layout.scenery.at(-1)!;
}
const TOWER = [{ kind: 'tower' }, { china: { kind: 'tower-cn' }, west: { kind: 'tower-west' } }] as const;

beforeEach(() => {
  s().loadSample('town');
  s().clearTable();
  s().setMode('build');
  s().setTrainType('e235');
});

describe('what there is all over the world', () => {
  it('is put down as it is in the one that the buildings around are of', () => {
    put(-600, { kind: 'house' });
    put(600, { kind: 'courtyard-cn' });
    expect(put(-300, ...TOWER).kind).toBe('tower');
    expect(put(300, ...TOWER).kind).toBe('tower-cn');
  });

  it('is seen like that while it is still in hand, and turns into the other on the way', () => {
    put(-600, { kind: 'house' });
    put(600, { kind: 'courtyard-cn' });
    s().pickScenery({ kind: 'tower', looks: [0.1] }, { china: { kind: 'tower-cn', looks: [0.3] } });
    const at = (x: number): Partial<SceneryItem> => {
      s().pointerAt(x, 0);
      const { kind, variant } = s().prop!.item;
      return { kind, variant };
    };
    const both = [{ kind: 'tower', variant: 0.1 }, { kind: 'tower-cn', variant: 0.3 }];
    expect([at(-200), at(200)]).toEqual(both);
    // and so does the next one
    s().clickTable(200, 0);
    expect([at(-200), at(400)]).toEqual(both);
  });

  it('drives on the right in China, and so does what is the same kind there as in Japan', () => {
    put(-600, { kind: 'house' });
    put(600, { kind: 'courtyard-cn' });
    for (const x of [-300, 300]) put(x, { kind: 'road' });
    const wayOf = (x: number, what: Wish, abroad?: Abroad<Wish>): number => {
      s().pickScenery(what, abroad);
      s().pointerAt(x, 8);
      const { snapped, item } = s().prop!;
      expect(snapped).toBe(true);
      s().cancel();
      return Math.round(Math.sin(item.pose.h));
    };
    const [left, right] = [-300, 300].map((x) => [wayOf(x, { kind: 'taxi' }, { china: { kind: 'taxi-cn' } }), wayOf(x, { kind: 'army-truck' })]);
    expect(left[0]).not.toBe(right[0]);
    expect([left[1], right[1]]).toEqual([left[0], right[0]]);
  });

  it('goes by the train if there is nothing yet that tells', () => {
    expect(put(-300, ...TOWER).kind).toBe('tower');
    s().setTrainType('df4b');
    expect(put(300, ...TOWER).kind).toBe('tower-cn');
  });
});
