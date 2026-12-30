import { version } from '../../../package.json';
import type { ProcessUse } from '../../../desktop/bridge';
import { type Kept, type Store, gauges } from '../../app/gauges';
import { useStore } from '../../app/store';
import { usePace } from '../../scene/drawing/pacing';
import { QUALITIES } from '../labels';
import { type Frames, type Times, timesOf } from './frames';

/** What the monitor has to say, a line at a time: what it is about, and what there is to read off. */
export type Line = readonly [name: string, reading: string];

const STORES: Record<Store, string> = { bodies: '车辆模型', models: '轨道景物模型', sheets: '近看的车身贴图', portraits: '缩略图', sounds: '音效' };
const PROCESSES: Record<string, string> = { Browser: '主进程', Tab: '页面', GPU: '显卡' };

const megabytes = (bytes: number): string => (bytes / 1e6).toFixed(bytes < 1e7 ? 1 : 0);
const describeTimes = (times: Times | null): string => (times ? `平均 ${times.mean.toFixed(1)}，P95 ${times.p95.toFixed(1)}，最长 ${times.most.toFixed(1)}` : '');

/** How many there are, and how much of it nobody needs. */
function describeStore(things: Kept[]): string {
  const bytes = (list: Kept[]): number => list.reduce((sum, one) => sum + one.bytes, 0);
  const spare = things.filter(({ idle }) => idle);
  return things.length ? `${things.length} 份，${megabytes(bytes(things))} MB${spare.length ? `，闲置 ${megabytes(bytes(spare))}` : ''}` : '';
}

/** The processes that the application consists of, those of a kind together. */
function describeProcesses(all: readonly ProcessUse[]): string {
  const sums = new Map<string, number>();
  for (const { type, bytes } of all) {
    const name = PROCESSES[type] ?? '其他';
    sums.set(name, (sums.get(name) ?? 0) + bytes);
  }
  const total = [...sums.values()].reduce((sum, one) => sum + one, 0);
  return `${[...sums].map(([name, bytes]) => `${name} ${megabytes(bytes)}`).join('，')}，共 ${megabytes(total)} MB`;
}

/** What the scripts have in use. A browser says so only roughly, and not every time. */
const heap = (): number | undefined => globalThis.memoryUse?.scripts() ?? (performance as { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize;

/** All that there is to read off now. What has nothing to say is left out. */
export function readings(frames: Frames, processes: readonly ProcessUse[] | null): Line[] {
  const { pace, choice } = usePace.getState();
  const { grade, fineness } = pace.step;
  const { past, future } = useStore.getState();
  const rate = frames.rate(performance.now());
  const drawn = gauges.drawn?.();
  const scripts = heap();
  const lines: Line[] = [
    ['FPS', rate ? `${rate}，目标 ${Math.round(1000 / pace.interval)}` : '没有变化，不用重画'],
    ['帧耗时 ms', describeTimes(timesOf(frames.gaps))],
    ['超过 50 ms 的帧', `${frames.long} 次`],
    ['其中脚本 ms', describeTimes(timesOf(frames.works))],
    ['其中显卡 ms', pace.busy?.toFixed(1) ?? ''],
    ['画质', `${QUALITIES[choice]}${choice === 'auto' ? `，现在是${QUALITIES[grade]}` : ''}，${fineness.toFixed(2)} 倍`],
    ['内部渲染', drawn ? `${drawn.width} × ${drawn.height}` : ''],
    ['Draw Calls', drawn ? `${drawn.calls}` : ''],
    ['三角形', drawn?.triangles.toLocaleString('en-US') ?? ''],
    ['几何体和纹理', drawn ? `${drawn.geometries} 个，${drawn.textures} 张` : ''],
    ['JS 堆', scripts === undefined ? '' : `${megabytes(scripts)} MB`],
    ['进程内存', processes ? describeProcesses(processes) : ''],
    ...(Object.keys(STORES) as Store[]).map((store): Line => [STORES[store], describeStore(gauges.stores[store]?.() ?? [])]),
    ['撤销记录', `${past.length + future.length} 步`],
  ];
  return lines.filter(([, reading]) => reading);
}

/** The same to be sent to somebody, with all that they have to know about this computer. */
export function report(lines: readonly Line[]): string {
  const { layout, trains } = useStore.getState();
  const { pace } = usePace.getState();
  const about: Line[] = [
    ['火车沙盘', `${version}，${new Date().toLocaleString('zh-CN')}`],
    ['显卡', gauges.card?.() ?? ''],
    ['系统', navigator.userAgent],
    ['窗口', `${innerWidth} × ${innerHeight}，屏幕 ${devicePixelRatio} 倍`],
    ['桌上', `${layout.pieces.length} 段轨道，${layout.scenery.length} 件景物，${trains.length} 列车`],
    ['显卡记录', String(pace.card)],
  ];
  return [...about, ...lines].map(([name, reading]) => `${name}：${reading}`).join('\n');
}
