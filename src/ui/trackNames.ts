import { ADAPTER, type Bridge, type PieceDef, getDef, spacingOf } from '../core/pieces';
import type { Values } from '../lang/words';

const BRIDGES: Record<Bridge, string> = {
  truss: '桁架桥', bowed: '曲弦大桁架桥', pony: '矮桁架桥', through: '下承板梁桥', girder: '上承板梁桥', trough: '槽形梁桥', decktruss: '上承桁架桥', arch: '混凝土拱桥',
};
export const isBridge = (frame: PieceDef['frame']): frame is Bridge => !!frame && frame in BRIDGES;

/** The radius of a curve and how far round it goes. If two tracks lie in it, there are two radii, and most of them go round by 45 degrees. */
function sizeOf(def: PieceDef): string {
  const { kind, length, radius, angle } = def;
  if (!radius) return `${length}`;
  if (kind === 'double') return `R${radius}/${radius - spacingOf(def)}${angle === 45 ? '' : ` ${angle}°`}`;
  return kind === 'curve' ? `R${radius} ${angle}°` : `R${radius}`;
}

/** What the end of a line is called after what stands there. */
const BUFFERS = { block: '混凝土车挡', heap: '道砟车挡', frame: '钢架车挡' } as const;

/** What a piece of track is, and how large. Every sort has a text of its own, with a place in it for the size, so that it can be said in other languages. */
export function trackName(def: PieceDef): [text: string, size?: Values] {
  const { kind, form, frame, bed, radius, angle = 0, hand, stretch, pit, buffers, made } = def;
  const [side, two] = [hand === 'L' ? '左' : '右', kind === 'double' ? '复线' : ''];
  const size = sizeOf(def);
  // the long one comes for two tracks only, so that its name need not say so
  if (isBridge(frame)) return [`${frame === 'bowed' ? '' : two}${BRIDGES[frame]} {size}`, { size }];
  if (frame === 'tunnel') return [`${two}隧道 {size}`, { size }];
  const where = `${two}${frame === 'viaduct' ? '高架' : ''}`;
  const street = bed === 'paved' ? '路面' : bed === 'setts' ? '石板路面' : bed === 'lawn' ? '草坪' : '';
  switch (kind) {
    case 'straight':
      if (def.id === ADAPTER.id) return ['转接轨 {size}', { size }];
      if (pit) return [`${pit === 'ash' ? '灰坑' : '检修坑'} {size}`, { size }];
      return [`${made ? '自制' : ''}${where}${street}${stretch ? '伸缩' : ''}直线 {size}`, { size }];
    case 'curve':
      return [`${made ? '自制' : ''}${where}${street}曲线 {size}`, { size }];
    case 'double':
      // viaducts on slabs are for two tracks only, which their name need not say either
      return [frame ? `${bed === 'slab' ? '板式高架' : where} {size}` : `${where}${radius ? '曲线' : '直线'} {size}`, { size }];
    case 'turnout':
      if (form === 'wye') return ['Y 形道岔'];
      if (form === 'three-way') return [`三开道岔（先${side}）`];
      if (form === 'curved') return [`${side}弯曲线道岔`];
      if (form === 'slip') return [`${side}交分道岔`];
      if (form === 'scissors') return ['交叉渡线'];
      if (form === 'crossover') return [`${side}单渡线`];
      return [`${side}开道岔 {size}${bed === 'pc' ? ' PC 枕' : ''}`, { size }];
    case 'crossing':
      return angle === 90 ? [`${street}十字交叉`] : [`${angle < 20 ? side : ''}斜交叉 {angle}°`, { angle }];
    case 'stop':
      if (def.shed) return ['扇形机车库 {size}', { size: getDef(def.shed.table).bridge! }];
      return [buffers ? BUFFERS[buffers] : '车挡'];
    case 'turntable':
      return [`${made ? '大' : ''}转车台 {size}`, { size: def.bridge! }];
  }
}
