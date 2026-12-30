import { afterEach, describe, expect, it, vi } from 'vitest';
import { gauges } from '../../app/gauges';
import { Frames } from './frames';
import { readings } from './readings';

const read = (frames = new Frames(), processes: Parameters<typeof readings>[1] = null) => new Map(readings(frames, processes));

describe('the monitor', () => {
  afterEach(() => {
    gauges.drawn = null;
    gauges.stores = {};
    vi.restoreAllMocks();
  });

  it('leaves out what has nothing to say', () => {
    const lines = read();
    expect(lines.get('FPS')).toBe('没有变化，不用重画');
    for (const name of ['帧耗时 ms', '其中显卡 ms', '内部渲染', '进程内存', '车辆模型']) expect(lines.has(name)).toBe(false);
  });

  it('says how the pictures come along, and what is in them', () => {
    const frames = new Frames();
    for (let i = 0; i < 100; i++) frames.add(1000 + 20 * i, i ? 20 : null, 3);
    frames.add(3070, 80, 60);
    vi.spyOn(performance, 'now').mockReturnValue(3075);
    gauges.drawn = () => ({ calls: 304, triangles: 1_071_287, width: 3024, height: 1740, geometries: 812, textures: 143 });
    const lines = read(frames);
    expect(lines.get('FPS')).toMatch(/^4\d，目标 60$/);
    expect(lines.get('帧耗时 ms')).toBe('平均 20.6，P95 20.0，最长 80.0');
    expect(lines.get('超过 50 ms 的帧')).toBe('1 次');
    expect(lines.get('内部渲染')).toBe('3024 × 1740');
    expect(lines.get('三角形')).toBe('1,071,287');
    expect(lines.get('几何体和纹理')).toBe('812 个，143 张');
  });

  it('adds up what is kept, and what nobody needs of it', () => {
    gauges.stores.bodies = () => [
      { bytes: 9e6, idle: false },
      { bytes: 4e6, idle: true },
      { bytes: 0.5e6, idle: true },
    ];
    gauges.stores.sounds = () => [{ bytes: 2e6, idle: false }];
    const lines = read();
    expect(lines.get('车辆模型')).toBe('3 份，14 MB，闲置 4.5');
    expect(lines.get('音效')).toBe('1 份，2.0 MB');
  });

  it('puts the processes together that are there for the same', () => {
    const processes = [
      { type: 'Browser', bytes: 100e6 },
      { type: 'GPU', bytes: 200e6 },
      { type: 'Tab', bytes: 300e6 },
      { type: 'Utility', bytes: 20e6 },
      { type: 'Utility', bytes: 5e6 },
    ];
    expect(read(undefined, processes).get('进程内存')).toBe('主进程 100，显卡 200，页面 300，其他 25，共 625 MB');
  });
});
