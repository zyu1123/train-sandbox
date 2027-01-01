import type { Blocked } from '../../core/laying';
import type { SceneryConflict } from '../../core/scenery';
import { t } from '../../lang';

/** Why something cannot lie where it is held, in words. */

/** What is said once somebody has tried to put it down there. */
export const CONFLICT_TEXT: Record<Blocked | SceneryConflict, string> = {
  outside: t('超出桌面了，放不下：桌子可以在“桌面大小”里加大'),
  overlap: t('这里已经有轨道，放不下'),
  headroom: t('上下两条线离得太近，车过不去：升到高架的高度再跨过去'),
  pier: t('桥墩会压到下面的轨道：挪一挪，或者换成桥跨过去'),
  hill: t('隧道的山体会盖住旁边的轨道，放不下'),
  joint: t('T 轨和 K 轨的接头不一样，直接接不上：按 T 换成转接轨，先放它'),
  raised: t('隧道、路面轨道、转车台和机车库要铺在地面上，接不到架高的轨道上'),
  table: t('这座机车库配的不是这种转车台，三条股道对不上：换另一种'),
  scenery: t('这里有别的场景挡着，放不下'),
  track: t('压到轨道了，放不下'),
  low: t('上面的轨道太低，下面放不下：换到轨道高一点的地方'),
  pillar: t('有桥墩挡着，放不下：挪一挪'),
  edge: t('要整个站在站台上，再往里挪一点'),
  water: t('这里是水，只有船、石头和芦苇站得住'),
};

/** And in short, while it is held there. */
export const REFUSED: Record<Blocked | SceneryConflict, string> = {
  outside: t('超出桌面了，桌子可以在“桌面大小”里加大'),
  overlap: t('已经有轨道'),
  headroom: t('上下两条线离得太近，要升到高架的高度才跨得过去'),
  pier: t('桥墩会压到下面的轨道，挪一挪或者换成桥'),
  hill: t('隧道的山体会盖住旁边的轨道'),
  joint: t('T 轨和 K 轨的接头不一样'),
  raised: t('隧道、路面轨道、转车台和机车库要铺在地面上'),
  table: t('这座机车库配的不是这种转车台，换另一种'),
  scenery: t('有别的场景挡着'),
  track: t('压到轨道了'),
  low: t('上面的轨道太低，换到轨道高一点的地方'),
  pillar: t('有桥墩挡着，挪一挪'),
  edge: t('要整个站在站台上，再往里挪一点'),
  water: t('这里是水，只有船、石头和芦苇站得住'),
};

/** What is said of a piece that has been put down whose far end missed another one by so many millimetres, and whether that is good news. Nothing if that is as good as joined. */
export function toldOfGap(gap: number, isJoined: boolean, isCut: boolean): [text: string, fine?: boolean] | null {
  if (gap < 1) return null;
  // one this small wants the tenth as well
  const inWords = t('{mm} mm', { mm: +gap.toFixed(1) });
  if (isJoined) return [t('差的 {gap} 匀进了各个接头，接上了', { gap: inWords }), true];
  return [isCut ? t('另一头还差 {gap}，没有接上：撤销，再按 T，就裁一块正好的', { gap: inWords }) : t('另一头还差 {gap}，没有接上：换一块长短不同的试试', { gap: inWords })];
}
