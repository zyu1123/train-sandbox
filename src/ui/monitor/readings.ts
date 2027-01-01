import { version } from '../../../package.json';
import type { ProcessUse } from '../../../desktop/bridge';
import { canGo } from '../../app/fleet';
import { type Kept, type Store, gauges } from '../../app/gauges';
import { useStore } from '../../app/store';
import { language, t } from '../../lang';
import { usePace } from '../../scene/drawing/pacing';
import { QUALITIES } from '../labels';
import { type Frames, type Times, timesOf } from './frames';

/** What the monitor has to say, a line at a time: what it is about, and what there is to read off. */
export type Line = readonly [name: string, reading: string];

const STORES: Record<Store, string> = { bodies: t('车辆模型'), models: t('轨道景物模型'), sheets: t('近看的车身贴图'), portraits: t('缩略图'), sounds: t('音效') };
const PROCESSES: Record<string, string> = { Browser: t('主进程'), Tab: t('页面'), GPU: t('显卡') };

const megabytes = (bytes: number): string => (bytes / 1e6).toFixed(bytes < 1e7 ? 1 : 0);
const describeTimes = (times: Times | null): string => (times ? t('平均 {mean}，P95 {p95}，最长 {most}', { mean: times.mean.toFixed(1), p95: times.p95.toFixed(1), most: times.most.toFixed(1) }) : '');

/** How many there are, and how much of it nobody needs. */
function describeStore(things: Kept[]): string {
  const bytes = (list: Kept[]): number => list.reduce((sum, one) => sum + one.bytes, 0);
  const spare = things.filter(({ idle }) => idle);
  if (!things.length) return '';
  const [n, mb] = [things.length, megabytes(bytes(things))];
  return spare.length ? t('{n} 份，{mb} MB，闲置 {idle}', { n, mb, idle: megabytes(bytes(spare)) }) : t('{n} 份，{mb} MB', { n, mb });
}

/** The processes that the application consists of, those of a kind together. */
function describeProcesses(all: readonly ProcessUse[]): string {
  const sums = new Map<string, number>();
  for (const { type, bytes } of all) {
    const name = PROCESSES[type] ?? t('其他');
    sums.set(name, (sums.get(name) ?? 0) + bytes);
  }
  const total = [...sums.values()].reduce((sum, one) => sum + one, 0);
  return t('{processes}，共 {mb} MB', { processes: [...sums].map(([name, bytes]) => `${name} ${megabytes(bytes)}`).join(t('，|主进程 100，显卡 200')), mb: megabytes(total) });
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
    ['FPS', rate ? t('{rate}，目标 {wanted}', { rate, wanted: Math.round(1000 / pace.interval) }) : t('没有变化，不用重画')],
    [t('帧耗时 ms'), describeTimes(timesOf(frames.gaps))],
    [t('超过 50 ms 的帧'), t('{n} 次', { n: frames.long })],
    [t('其中脚本 ms'), describeTimes(timesOf(frames.works))],
    [t('其中显卡 ms'), pace.busy?.toFixed(1) ?? ''],
    [t('画质'), choice === 'auto' ? t('自动，现在是{grade}，{fineness} 倍', { grade: QUALITIES[grade], fineness: fineness.toFixed(2) }) : t('{grade}，{fineness} 倍', { grade: QUALITIES[choice], fineness: fineness.toFixed(2) })],
    [t('内部渲染'), drawn ? `${drawn.width} × ${drawn.height}` : ''],
    ['Draw Calls', drawn ? `${drawn.calls}` : ''],
    [t('三角形'), drawn?.triangles.toLocaleString('en-US') ?? ''],
    [t('几何体和纹理'), drawn ? t('{geometries} 个，{textures} 张', { geometries: drawn.geometries, textures: drawn.textures }) : ''],
    [t('JS 堆'), scripts === undefined ? '' : `${megabytes(scripts)} MB`],
    [t('进程内存'), processes ? describeProcesses(processes) : ''],
    ...(Object.keys(STORES) as Store[]).map((store): Line => [STORES[store], describeStore(gauges.stores[store]?.() ?? [])]),
    [t('撤销记录'), t('{n} 步', { n: past.length + future.length })],
  ];
  return lines.filter(([, reading]) => reading);
}

/** The same to be sent to somebody, with all that they have to know about this computer. */
export function report(lines: readonly Line[]): string {
  const { layout, trains } = useStore.getState();
  const { pace } = usePace.getState();
  const about: Line[] = [
    [t('火车沙盘'), t('{version}，{time}', { version, time: new Date().toLocaleString(language) })],
    [t('显卡'), gauges.card?.() ?? ''],
    [t('系统'), navigator.userAgent],
    [t('窗口'), t('{width} × {height}，屏幕 {ratio} 倍', { width: innerWidth, height: innerHeight, ratio: devicePixelRatio })],
    [t('桌上'), t('{pieces} 段轨道，{scenery} 件景物，{trains} 列车', { pieces: layout.pieces.length, scenery: layout.scenery.length, trains: trains.filter(({ spec }) => canGo(spec)).length })],
    [t('显卡记录'), String(pace.card)],
  ];
  return [...about, ...lines].map(([name, about]) => t('{name}：{about}', { name, about })).join('\n');
}
