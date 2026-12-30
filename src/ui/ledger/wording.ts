import type { Finding, Misfit, Wanted } from '../../core/check';
import type { PlacedPiece } from '../../core/layout';
import { getDef, levelForm } from '../../core/pieces';
import { describePiece } from '../labels';

/** What has been found out about a layout, in words. */

export interface Said {
  title: string;
  text: string;
  /** What the button does about it, and what is said once that has been done. With `track` some of what lies there changes as well. */
  cure?: { does: string; done: string; wanted: Wanted[]; track?: PlacedPiece[] };
}

/** These pieces by name. Two that are alike are said to be two. */
function named(wanted: readonly Pick<Wanted, 'def'>[]): string {
  const counts = new Map<string, number>();
  for (const { def } of wanted) {
    const { name } = describePiece(levelForm(getDef(def)));
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return [...counts].map(([name, count]) => `${count > 1 ? `${count} 块` : ''}“${name}”`).join('加');
}

/** Less than this is not worth telling: millimetres, and degrees. */
const TELLING = 0.95;
const round = (v: number): number => Math.round(v);

/** How two ends lie that should have met. */
function missing({ ahead, aside, askew, step }: Misfit): string {
  const said = [
    ahead > TELLING ? `隔着 ${round(ahead)} mm` : ahead < -TELLING ? `叠了 ${round(-ahead)} mm` : '',
    aside > TELLING ? `错开 ${round(aside)} mm` : '',
    askew > TELLING ? `歪了 ${round(askew)}°` : '',
    step > 0.45 ? `高低差 ${+step.toFixed(1)} mm` : '',
  ].filter(Boolean);
  return said.join('，') || '差一丝';
}

const list = (ids: readonly number[]): string => ids.join('、');

/** `nameOf` tells what a train is called, by its number. */
export function say(finding: Finding, nameOf: (train: number) => string): Said {
  switch (finding.kind) {
    case 'gap': {
      const { mend, track, instead, misfit } = finding;
      if (!mend) return { title: '差一点没接上', text: `两头${missing(misfit)}，没有哪块轨道正好补得上。把这一圈里的直线换换长短，让两头碰到一起。` };
      if (instead) {
        return {
          title: '差一点没接上',
          text: `两头${missing(misfit)}，中间也塞不进别的。把旁边的${named([{ def: instead }])}换成${named(mend)}，就正好接上。`,
          cure: { does: '换上', done: `换上了${named(mend)}，可以撤销`, wanted: mend, ...(track && { track }) },
        };
      }
      if (track && !mend.length) {
        return {
          title: '差一点没接上',
          text: `两头${missing(misfit)}。轨道的每个接头都有一点活动的余量，把这点误差匀进去就能合上。`,
          cure: { does: '合拢', done: '匀进各个接头，合拢了，可以撤销', wanted: mend, track },
        };
      }
      const slope = misfit.step > 0.45 ? `，高低差 ${+misfit.step.toFixed(1)} mm` : '';
      return {
        title: '缺一截轨道',
        text: `两头隔着 ${round(Math.hypot(misfit.ahead, misfit.aside))} mm${slope}，补${named(mend)}${track ? '，差的一点匀进各个接头，就能' : '正好'}接上。`,
        cure: { does: '补上', done: `补上了${named(mend)}，可以撤销`, wanted: mend, ...(track && { track }) },
      };
    }
    case 'dead': {
      const { mend, lines } = finding;
      return {
        title: lines > 1 ? '复线在这里断了头' : '断头',
        text: `火车开到这里就没有路了${mend ? '。接着往前铺，或者用车挡收个尾。' : '，再往前也放不下车挡。'}`,
        ...(mend && { cure: { does: '接上车挡', done: '接上了车挡，可以撤销', wanted: mend } }),
      };
    }
    case 'loose':
      return { title: '有一块没接上', text: '这块轨道单独放着，哪一头都没有接上别的。' };
    case 'tight': {
      const { trains, slowly, least, radii } = finding;
      const [who, curves] = [trains.map(nameOf).join('、'), `${list(radii)} mm`];
      if (slowly) return { title: '急弯，要慢行', text: `这条线上有半径 ${curves} 的弯，${who}开到那里会自己减速，慢慢爬过去。想照常开，就换成 ${least} mm 以上的弯。` };
      return { title: '弯太急', text: `${who}再慢也要半径 ${least} mm 以上的弯，这条线上有 ${curves} 的：开到弯前就得停。` };
    }
    case 'jam': {
      const { signals, trains } = finding;
      return { title: '信号机太少', text: `这一圈分成 ${signals.length} 个区间，却有 ${trains.length} 列车：前面总有车，谁都要等红灯。再立一架，就能一列跟着一列走。` };
    }
    case 'dark':
      return { title: '信号机没有轨道可管', text: '它旁边没有轨道，不起作用。删掉它，要用的话在轨道边上重新立一架。' };
    case 'turn':
      return {
        title: '火车会在这里掉头',
        text: `沙盘里照常能跑。实体轨道在这里会把两根钢轨接到一起，造成短路：这一段（${(finding.length / 1000).toFixed(1)} 米）两头要各用一块绝缘的轨道（比如品番 1671）隔开，再加一个切换极性的开关，整列车还得停得进这一段。`,
      };
    case 'feeds':
      return { title: `${finding.lines} 条线互不相通`, text: '实体轨道靠钢轨通电，每一条都要自己接一根电源线（比如品番 5534）。各接各的控制器，正好各开各的车。' };
  }
}
