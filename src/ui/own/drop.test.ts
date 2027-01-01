import { beforeEach, describe, expect, it, vi } from 'vitest';
import { filesOf, keepModel } from '../../app/own';
import { drop, useOwn } from '../../app/own/known';
import { useStore } from '../../app/store';
import { saveOf } from '../../app/store/saved';
import type { KeptSolid, OwnModel } from '../../core/own/model';
import { serializeFile } from '../../core/save';
import { packed } from '../archive';
import { takeFiles } from './drop';

const s = () => useStore.getState();
const said = () => s().toast?.text ?? '';

/** One triangle: what it looks like does not matter here. */
const body: KeptSolid = {
  position: Float32Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0),
  facing: new Int8Array(12),
  paint: new Uint8Array(12),
  spot: null,
  order: Uint16Array.of(0, 1, 2),
  levels: [{ speck: 0, start: 0, count: 3 }],
};
const shed: OwnModel = {
  ...{ id: 'own-shed0001', what: 'thing', name: '小屋', about: '', time: 1000 },
  parts: { thing: { size: [60, 40, 30], colour: '#884433', lamps: { front: [], rear: [] }, ride: 'whole', ends: 0.17, trucks: [], body, sheet: null } },
};

const shelf = new Map<string, string>();

beforeEach(() => {
  shelf.clear();
  vi.stubGlobal('localStorage', {
    get length() {
      return shelf.size;
    },
    key: (i: number) => [...shelf.keys()][i] ?? null,
    getItem: (key: string) => shelf.get(key) ?? null,
    setItem: (key: string, text: string) => void shelf.set(key, text),
    removeItem: (key: string) => void shelf.delete(key),
  });
  s().loadSample('town');
  useStore.setState({ past: [], future: [], toast: null, kept: [], drawer: null });
});

describe('what somebody has been sent', () => {
  it('may be a layout together with the models on it', async () => {
    await keepModel(shed);
    const { layout } = s();
    useStore.setState({ layout: { ...layout, scenery: [{ id: 'a', kind: shed.id, pose: { x: 0, y: 0, z: 0, h: 0 }, variant: 0.5 }] } });
    const text = serializeFile({ name: '小屋边上', time: 1, data: saveOf(s()) });
    const zip = new File([await packed({ '小屋边上.json': new TextEncoder().encode(text), ...(await filesOf([shed.id, 'own-gone'])) })], '火车沙盘-小屋边上.zip');
    expect(Object.keys(await filesOf([shed.id, 'own-gone']))).toEqual(['小屋.tsm']);

    // whoever gets it has neither of them
    drop(shed.id);
    s().loadSample('town');
    useStore.setState({ kept: [], toast: null });
    await takeFiles([zip]);
    expect(useOwn.getState().all.map(({ words }) => words.name)).toEqual(['小屋']);
    expect(s().kept.map(({ name }) => name)).toContain('小屋边上');
    expect(s().layout.scenery.map(({ kind }) => kind)).toEqual([shed.id]);
    expect(said()).toContain('小屋边上');
    expect(said()).not.toContain('没有');
  });

  it('may be of no use, and then that is said', async () => {
    await takeFiles([]);
    expect(said()).toBe('里面没有布局，也没有能读的模型');
    await takeFiles([new File(['x'], '模型.rar')]);
    expect(said()).toBe('压缩包打不开：先解压，再把里面的文件一起放进来');
  });
});
