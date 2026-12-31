import type { TrainSpec } from '../app/fleet';
import type { Aspect } from '../core/interlocking';
import { type PieceDef, type System, type Tint, getDef } from '../core/pieces';
import { type Goods, type TrainType, makeUpOf, trainType } from '../data/trains';
import { t } from '../lang';
import type { Choice } from '../scene/drawing/quality';
import { isBridge, trackName } from './trackNames';

/** How finely everything is drawn. */
export const QUALITIES: Readonly<Record<Choice, string>> = { auto: t('自动'), smooth: t('流畅'), balanced: t('均衡'), fine: t('精细') };

/** Only its class out of the name of a type. */
export const classOf = ({ name }: TrainType): string => name.split(' ')[0].replace('新干线', '');
/** What a type of train is called where there is little room. */
export const shortName = (type: TrainType): string => t(classOf(type));

/** What a train is called: by its type, or by those of both if it is made up of two. */
export function trainName({ type: id, double, behind }: Pick<TrainSpec, 'type' | 'double' | 'behind'>, short = false): string {
  const type = trainType(id);
  const name = shortName(type);
  if (behind) return behind.type !== id ? t('{name}＋{other}', { name, other: shortName(trainType(behind.type)) }) : short ? `${name}×2` : t('{name} 重联', { name });
  return double ? t('{name} 双机', { name }) : short ? name : t(type.name);
}

/** What a goods train is called after its wagons. */
export const describeLoad = (goods: Goods, load: readonly string[]): string => (load.length ? t(makeUpOf(goods, load)?.name ?? '自编列车') : t('单机'));

export interface PieceLabel {
  name: string;
  /** The number that a part of the same size has in its maker's catalogue, or else something about its size. */
  detail: string;
  /** What the part is called there, or its number if that is shorter, and a sentence with both. */
  model?: string;
  modelNote?: string;
}

/** The two systems of track: what they go by here, whose they are, and what these call them. */
export const SYSTEMS: Readonly<Record<System, { name: string; maker: string; range: string }>> = {
  t: { name: t('T 轨'), maker: 'TOMIX', range: 'TOMIX Fine Track' },
  k: { name: t('K 轨'), maker: 'KATO', range: 'KATO ユニトラック' },
};
/** What is said of a part that nobody sells. */
export const OWN = t('自制');

const nameOf = (def: PieceDef): string => t(...trackName(def));

/** What a piece of track is called in the parts box and in hints. */
export function describePiece(def: PieceDef): PieceLabel {
  const { rise, model, system, made } = def;
  // a piece on a slope is the same piece, and says which way it goes from its first end
  const flat = nameOf(def);
  const mm = Math.abs(+(rise ?? 0).toFixed(1));
  const name = !rise ? flat : rise > 0 ? t('{name}（上坡 {mm} mm）', { name: flat, mm }) : t('{name}（下坡 {mm} mm）', { name: flat, mm });
  if (!model) {
    const size = def.shed
      ? t('配{name}', { name: nameOf(getDef(def.shed.table)) })
      : def.places
        ? t('桥长 {mm} mm', { mm: def.bridge! })
        : t('长 {mm} mm', { mm: +(def.length ?? def.paths[0].len).toFixed(def.length ? 2 : 0) });
    return { name, detail: `${made ? `${OWN} · ` : ''}${size}` };
  }
  const modelNote = t('尺寸对应 {range} 的 {model}，品番 {no}', { range: SYSTEMS[system].range, model: model.name, no: model.no });
  // bridges and turntables go by long names in Japanese, and all the points by one that begins with the same letter
  if (isBridge(def.frame) || def.places) return { name, detail: '', model: model.no, modelNote };
  return { name, detail: model.no, model: model.name.replace(/^N-|\(F\)$/g, ''), modelNote };
}

/** The colours that bridges come in. */
export const TINTS: Record<Tint, string> = { red: t('红色'), blue: t('蓝色'), green: t('绿色'), brown: t('棕色'), grey: t('灰色'), pale: t('浅绿色') };

export interface SignalLabel extends PieceLabel {
  kind: string;
}

/** The signals, which lie in the box with the track. */
export const SIGNALS: readonly SignalLabel[] = [
  { kind: 'signal', name: t('信号机'), detail: t('三灯 · 红黄绿'), model: '5564', modelNote: t('样子照着 TOMIX 的 TCS3灯式信号機，品番 5564') },
  { kind: 'signal-home', name: t('进站信号机'), detail: t('四灯 · 会选股道'), model: '5562', modelNote: t('样子照着 TOMIX 的 TCS4灯式信号機，警戒（黄・黄）表示型，品番 5562') },
];

/** What a signal says, by its lamps and by what they are called on the railways of Japan. One of four lamps can tell three blocks from two. */
export function describeAspect(kind: string, aspect: Aspect): string {
  const home = kind === 'signal-home';
  switch (aspect) {
    case 'stop':
      return t('红灯（停止）：前面的区间有车，或者道岔没有对着这条线');
    case 'slow':
      return t('双黄灯（警戒）：前面只空着一个区间');
    case 'caution':
      return home ? t('黄灯（注意）：前面空着两个区间') : t('黄灯（注意）：前面空着一个区间');
    case 'clear':
      return home ? t('绿灯（进行）：前面空着三个以上的区间') : t('绿灯（进行）：前面空着两个以上的区间');
  }
}
