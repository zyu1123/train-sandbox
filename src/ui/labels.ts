import type { TrainSpec } from '../app/fleet';
import type { Aspect } from '../core/interlocking';
import { ADAPTER, type Bridge, type PieceDef, type System, type Tint, getDef, spacingOf } from '../core/pieces';
import { type Goods, type TrainType, makeUpOf, trainType } from '../data/trains';
import type { Choice } from '../scene/drawing/quality';

/** How finely everything is drawn. */
export const QUALITIES: Readonly<Record<Choice, string>> = { auto: '自动', smooth: '流畅', balanced: '均衡', fine: '精细' };

/** What a type of train is called where there is little room: only its class. */
export const shortName = ({ name }: TrainType): string => name.split(' ')[0].replace('新干线', '');

/** What a train is called: by its type, or by those of both if it is made up of two. */
export function trainName({ type: id, double, behind }: Pick<TrainSpec, 'type' | 'double' | 'behind'>, short = false): string {
  const type = trainType(id);
  const name = shortName(type);
  if (behind) return behind.type !== id ? `${name}＋${shortName(trainType(behind.type))}` : short ? `${name}×2` : `${name} 重联`;
  return double ? `${name} 双机` : short ? name : type.name;
}

/** What a goods train is called after its wagons. */
export const describeLoad = (goods: Goods, load: readonly string[]): string => (load.length ? (makeUpOf(goods, load)?.name ?? '自编列车') : '单机');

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
  t: { name: 'T 轨', maker: 'TOMIX', range: 'TOMIX Fine Track' },
  k: { name: 'K 轨', maker: 'KATO', range: 'KATO ユニトラック' },
};
/** What is said of a part that nobody sells. */
export const OWN = '自制';

/** What a piece of track is called in the parts box and in hints. */
export function describePiece(def: PieceDef): PieceLabel {
  const { rise, model, system, made } = def;
  // a piece on a slope is the same piece, and says which way it goes from its first end
  const name = rise ? `${nameOf(def)}（${rise > 0 ? '上' : '下'}坡 ${Math.abs(+rise.toFixed(1))} mm）` : nameOf(def);
  if (!model) {
    const size = def.shed ? `配${nameOf(getDef(def.shed.table))}` : def.places ? `桥长 ${def.bridge} mm` : `长 ${+(def.length ?? def.paths[0].len).toFixed(def.length ? 2 : 0)} mm`;
    return { name, detail: `${made ? `${OWN} · ` : ''}${size}` };
  }
  const modelNote = `尺寸对应 ${SYSTEMS[system].range} 的 ${model.name}，品番 ${model.no}`;
  // bridges and turntables go by long names in Japanese, and all the points by one that begins with the same letter
  if (isBridge(def.frame) || def.places) return { name, detail: '', model: model.no, modelNote };
  return { name, detail: model.no, model: model.name.replace(/^N-|\(F\)$/g, ''), modelNote };
}

const BRIDGES: Record<Bridge, string> = {
  truss: '桁架桥', bowed: '曲弦大桁架桥', pony: '矮桁架桥', through: '下承板梁桥', girder: '上承板梁桥', trough: '槽形梁桥', decktruss: '上承桁架桥', arch: '混凝土拱桥',
};
export const isBridge = (frame: PieceDef['frame']): frame is Bridge => !!frame && frame in BRIDGES;

/** The colours that bridges come in. */
export const TINTS: Record<Tint, string> = { red: '红色', blue: '蓝色', green: '绿色', brown: '棕色', grey: '灰色', pale: '浅绿色' };

/** The radius of a curve and how far round it goes. If two tracks lie in it, there are two radii, and most of them go round by 45 degrees. */
function sizeOf(def: PieceDef): string {
  const { kind, length, radius, angle } = def;
  if (!radius) return `${length}`;
  if (kind === 'double') return `R${radius}/${radius - spacingOf(def)}${angle === 45 ? '' : ` ${angle}°`}`;
  return kind === 'curve' ? `R${radius} ${angle}°` : `R${radius}`;
}

/** What the end of a line is called after what stands there. */
const BUFFERS = { block: '混凝土车挡', heap: '道砟车挡', frame: '钢架车挡' } as const;

/** What it is, and how large. */
function nameOf(def: PieceDef): string {
  const { kind, form, frame, bed, radius, angle = 0, hand, stretch, pit, buffers, made } = def;
  const [side, two] = [hand === 'L' ? '左' : '右', kind === 'double' ? '复线' : ''];
  const size = sizeOf(def);
  // the long one comes for two tracks only, so that its name need not say so
  if (isBridge(frame)) return `${frame === 'bowed' ? '' : two}${BRIDGES[frame]} ${size}`;
  if (frame === 'tunnel') return `${two}隧道 ${size}`;
  const where = `${two}${frame === 'viaduct' ? '高架' : ''}`;
  const street = bed === 'paved' ? '路面' : bed === 'setts' ? '石板路面' : bed === 'lawn' ? '草坪' : '';
  switch (kind) {
    case 'straight':
      if (def.id === ADAPTER.id) return `转接轨 ${size}`;
      if (pit) return `${pit === 'ash' ? '灰坑' : '检修坑'} ${size}`;
      return `${made ? OWN : ''}${where}${street}${stretch ? '伸缩' : ''}直线 ${size}`;
    case 'curve':
      return `${made ? OWN : ''}${where}${street}曲线 ${size}`;
    case 'double':
      // viaducts on slabs are for two tracks only, which their name need not say either
      return frame ? `${bed === 'slab' ? '板式高架' : where} ${size}` : `${where}${radius ? '曲线' : '直线'} ${size}`;
    case 'turnout':
      if (form === 'wye') return 'Y 形道岔';
      if (form === 'three-way') return `三开道岔（先${side}）`;
      if (form === 'curved') return `${side}弯曲线道岔`;
      if (form === 'slip') return `${side}交分道岔`;
      if (form === 'scissors') return '交叉渡线';
      if (form === 'crossover') return `${side}单渡线`;
      return `${side}开道岔 ${size}${bed === 'pc' ? ' PC 枕' : ''}`;
    case 'crossing':
      return angle === 90 ? `${street}十字交叉` : `${angle < 20 ? side : ''}斜交叉 ${angle}°`;
    case 'stop':
      if (def.shed) return `扇形机车库 ${getDef(def.shed.table).bridge}`;
      return buffers ? BUFFERS[buffers] : '车挡';
    case 'turntable':
      return `${made ? '大' : ''}转车台 ${def.bridge}`;
  }
}

export interface SignalLabel extends PieceLabel {
  kind: string;
}

/** The signals, which lie in the box with the track. */
export const SIGNALS: readonly SignalLabel[] = [
  { kind: 'signal', name: '信号机', detail: '三灯 · 红黄绿', model: '5564', modelNote: '样子照着 TOMIX 的 TCS3灯式信号機，品番 5564' },
  { kind: 'signal-home', name: '进站信号机', detail: '四灯 · 会选股道', model: '5562', modelNote: '样子照着 TOMIX 的 TCS4灯式信号機，警戒（黄・黄）表示型，品番 5562' },
];

/** What a signal says, by its lamps and by what they are called on the railways of Japan. One of four lamps can tell three blocks from two. */
export function describeAspect(kind: string, aspect: Aspect): string {
  const home = kind === 'signal-home';
  switch (aspect) {
    case 'stop':
      return '红灯（停止）：前面的区间有车，或者道岔没有对着这条线';
    case 'slow':
      return '双黄灯（警戒）：前面只空着一个区间';
    case 'caution':
      return `黄灯（注意）：前面空着${home ? '两' : '一'}个区间`;
    case 'clear':
      return `绿灯（进行）：前面空着${home ? '三个' : '两个'}以上的区间`;
  }
}
