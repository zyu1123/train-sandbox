import type { Finding, Misfit, Wanted } from '../../core/check';
import type { PlacedPiece } from '../../core/layout';
import { getDef, levelForm } from '../../core/pieces';
import { listed, t } from '../../lang';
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
  return [...counts].map(([name, n]) => (n > 1 ? t('{n} 块“{name}”', { n, name }) : t('“{name}”', { name }))).join(t('加|补“直线 280”加“曲线 R280 45°”'));
}

/** Less than this is not worth telling: millimetres, and degrees. */
const TELLING = 0.95;
const round = (v: number): number => Math.round(v);

/** How two ends lie that should have met. */
function missing({ ahead, aside, askew, step }: Misfit): string {
  const said = [
    ahead > TELLING ? t('隔着 {mm} mm', { mm: round(ahead) }) : ahead < -TELLING ? t('叠了 {mm} mm', { mm: round(-ahead) }) : '',
    aside > TELLING ? t('错开 {mm} mm', { mm: round(aside) }) : '',
    askew > TELLING ? t('歪了 {angle}°', { angle: round(askew) }) : '',
    step > 0.45 ? t('高低差 {mm} mm', { mm: +step.toFixed(1) }) : '',
  ].filter(Boolean);
  return said.join(t('，|隔着 6 mm，错开 4 mm')) || t('差一丝');
}

/** `nameOf` tells what a train is called, by its number. */
export function say(finding: Finding, nameOf: (train: number) => string): Said {
  switch (finding.kind) {
    case 'gap': {
      const { mend, track, instead, misfit } = finding;
      if (!mend) return { title: t('差一点没接上'), text: t('两头{missing}，没有哪块轨道正好补得上。把这一圈里的直线换换长短，让两头碰到一起。', { missing: missing(misfit) }) };
      const parts = named(mend);
      if (instead) {
        return {
          title: t('差一点没接上'),
          text: t('两头{missing}，中间也塞不进别的。把旁边的{old}换成{parts}，就正好接上。', { missing: missing(misfit), old: named([{ def: instead }]), parts }),
          cure: { does: t('换上'), done: t('换上了{parts}，可以撤销', { parts }), wanted: mend, ...(track && { track }) },
        };
      }
      if (track && !mend.length) {
        return {
          title: t('差一点没接上'),
          text: t('两头{missing}。轨道的每个接头都有一点活动的余量，把这点误差匀进去就能合上。', { missing: missing(misfit) }),
          cure: { does: t('合拢'), done: t('匀进各个接头，合拢了，可以撤销'), wanted: mend, track },
        };
      }
      const apart = missing({ ...misfit, ahead: Math.hypot(misfit.ahead, misfit.aside), aside: 0, askew: 0 });
      return {
        title: t('缺一截轨道'),
        text: track ? t('两头{missing}，补{parts}，差的一点匀进各个接头，就能接上。', { missing: apart, parts }) : t('两头{missing}，补{parts}正好接上。', { missing: apart, parts }),
        cure: { does: t('补上'), done: t('补上了{parts}，可以撤销', { parts }), wanted: mend, ...(track && { track }) },
      };
    }
    case 'dead': {
      const { mend, lines } = finding;
      return {
        title: lines > 1 ? t('复线在这里断了头') : t('断头'),
        text: mend ? t('火车开到这里就没有路了。接着往前铺，或者用车挡收个尾。') : t('火车开到这里就没有路了，再往前也放不下车挡。'),
        ...(mend && { cure: { does: t('接上车挡'), done: t('接上了车挡，可以撤销'), wanted: mend } }),
      };
    }
    case 'loose':
      return { title: t('有一块没接上'), text: t('这块轨道单独放着，哪一头都没有接上别的。') };
    case 'tight': {
      const { slowly, least } = finding;
      const [trains, radii] = [listed(finding.trains.map(nameOf)), listed(finding.radii)];
      if (slowly) return { title: t('急弯，要慢行'), text: t('这条线上有半径 {radii} mm 的弯，{trains}开到那里会自己减速，慢慢爬过去。想照常开，就换成 {least} mm 以上的弯。', { radii, trains, least }) };
      return { title: t('弯太急'), text: t('{trains}再慢也要半径 {least} mm 以上的弯，这条线上有 {radii} mm 的：开到弯前就得停。', { trains, least, radii }) };
    }
    case 'jam': {
      const { signals, trains } = finding;
      return { title: t('信号机太少'), text: t('这一圈分成 {blocks} 个区间，却有 {n} 列车：前面总有车，谁都要等红灯。再立一架，就能一列跟着一列走。', { blocks: signals.length, n: trains.length }) };
    }
    case 'dark':
      return { title: t('信号机没有轨道可管'), text: t('它旁边没有轨道，不起作用。删掉它，要用的话在轨道边上重新立一架。') };
    case 'turn':
      return {
        title: t('火车会在这里掉头'),
        text: t('沙盘里照常能跑。实体轨道在这里会把两根钢轨接到一起，造成短路：这一段（{m} 米）两头要各用一块绝缘的轨道（比如品番 1671）隔开，再加一个切换极性的开关，整列车还得停得进这一段。', { m: (finding.length / 1000).toFixed(1) }),
      };
    case 'feeds':
      return { title: t('{n} 条线互不相通', { n: finding.lines }), text: t('实体轨道靠钢轨通电，每一条都要自己接一根电源线（比如品番 5534）。各接各的控制器，正好各开各的车。') };
  }
}
