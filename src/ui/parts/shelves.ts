import { ADAPTER, PIECES, type PieceDef, type System, canSlope, isSteel, isStreet, tightestOf } from '../../core/pieces';
import { t } from '../../lang';
import { SIGNALS, type SignalLabel } from '../labels';

/** Where each part of the track lies in the box, and the signals beside it. The rest of the scenery is in labels.ts. */

/** A heading and what is under it. `note` says what it is for, or what to look out for. */
interface Group {
  title: string;
  note?: string;
  parts: PieceDef[];
  signals?: readonly SignalLabel[];
}

/** Sleepers of wood, sleepers of concrete, the same with wide shoulders, or slabs. */
export type Lying = 'wood' | 'pc' | 'wide' | 'slab';
export const LYING: Record<Lying, string> = { wood: t('木枕'), pc: t('PC 枕'), wide: t('宽边'), slab: t('板式') };

export interface Shelf {
  /** That of the track made to measure is `own`: there is one card on it, for whatever size one asks for. */
  id: string;
  name: string;
  /** What its track may lie on, if that is to be chosen. */
  beds?: readonly Lying[];
  groups(on: Lying): Group[];
}

export const OWN_SHELF = 'own';

/** Every part there is for a system, but of those that differ only in their colour the first. The adapter lies in the box of either. */
const partsFor = (system: System): PieceDef[] => PIECES.filter((def) => !def.like && (def.system === system || def.id === ADAPTER.id));

/** Track that lies on the table by itself, on such a bed. */
const plain = ({ frame, bed, kind, shed }: PieceDef, on: Lying): boolean => !frame && !shed && kind !== 'turnout' && kind !== 'crossing' && (bed ?? 'wood') === on;

/** On anything tighter there is no way through for a car of 20 m. */
const SMALL = 200;
const isSmall = (def: PieceDef): boolean => tightestOf(def) < SMALL;
const ONLY_SHORT = t('只有短车能过');

/** What one takes most: for a first oval, to branch off, and to get over something and through it. */
const USUAL: Readonly<Record<System, readonly (readonly string[])[]>> = {
  t: [['S280', 'S140', 'S70', 'C317-45', 'C280-45'], ['PL541-15', 'PR541-15', 'C541-15', 'E70'], ['HS280', 'HC317-45', 'TB280', 'TN280']],
  k: [['KS248', 'KS124', 'KS62', 'KR315-45', 'KR282-45'], ['KEP718-15L', 'KEP718-15R', 'KR718-15', 'KE62B'], ['KS248V', 'KR315-45V', 'KS248T', 'KTN248']],
};

function shelvesFor(system: System): readonly Shelf[] {
  const parts = partsFor(system);
  const all = (want: (def: PieceDef) => boolean): PieceDef[] => parts.filter(want);
  const named = (ids: readonly string[]): PieceDef[] => ids.map((id) => parts.find((def) => def.id === id)!);
  const ofT = system === 't';
  const [circle, branch, over] = USUAL[system];

  const shelves: Shelf[] = [
    {
      id: 'usual',
      name: t('常用'),
      groups: () => [
        { title: t('铺一圈'), parts: named(circle) },
        { title: t('分岔'), parts: named(branch) },
        { title: t('跨过去，穿过去'), parts: named(over) },
      ],
    },
    {
      id: 'straight',
      name: t('直线'),
      beds: ofT ? ['wood', 'pc', 'wide', 'slab'] : ['wood', 'pc'],
      groups: (on) => {
        const straights = all((def) => def.kind === 'straight' && !def.pit && plain(def, on));
        return [
          { title: t('直线'), parts: straights.filter((def) => !def.stretch && def !== ADAPTER) },
          { title: t('伸缩轨'), note: t('长短可调，差一点的时候用'), parts: straights.filter((def) => def.stretch) },
          { title: t('转接轨'), note: t('一头接 T 轨，一头接 K 轨'), parts: [ADAPTER] },
          { title: t('尽头'), parts: all((def) => def.kind === 'stop' && plain(def, on)) },
        ];
      },
    },
    {
      id: 'curve',
      name: t('曲线'),
      beds: ofT ? ['wood', 'pc', 'wide'] : ['wood', 'pc'],
      groups: (on) => {
        const curves = all((def) => def.kind === 'curve' && plain(def, on));
        const isWide = ({ radius = 0 }: PieceDef): boolean => radius > (ofT ? 500 : 400);
        return [
          { title: t('大弯'), parts: curves.filter(isWide) },
          { title: t('普通弯'), parts: curves.filter((def) => !isSmall(def) && !isWide(def)) },
          { title: t('小弯'), note: ONLY_SHORT, parts: curves.filter(isSmall) },
        ];
      },
    },
    {
      id: 'points',
      name: t('道岔'),
      groups: () => {
        const points = all(({ kind }) => kind === 'turnout');
        return [
          { title: t('普通道岔'), parts: points.filter((def) => !def.form && !isSmall(def)) },
          { title: t('小道岔'), note: ONLY_SHORT, parts: points.filter((def) => !def.form && isSmall(def)) },
          { title: t('特殊道岔'), parts: points.filter(({ form }) => form) },
          { title: t('交叉'), note: t('两条线互不相通'), parts: all(({ kind, bed }) => kind === 'crossing' && !isStreet(bed)) },
        ];
      },
    },
    {
      id: 'double',
      name: t('复线'),
      beds: ['pc', 'slab'],
      groups: (on) => [{ title: t('复线'), note: t('两条线铺在一块路基上'), parts: all((def) => def.kind === 'double' && plain(def, on)) }],
    },
    {
      id: 'street',
      name: t('街道'),
      groups: () => {
        const street = all(({ bed }) => isStreet(bed));
        return [
          { title: t('路面直线和交叉'), parts: street.filter(({ kind }) => kind !== 'curve') },
          { title: t('路面曲线'), note: ONLY_SHORT, parts: street.filter(({ kind }) => kind === 'curve') },
        ];
      },
    },
    {
      id: 'viaduct',
      name: t('高架'),
      beds: ofT ? undefined : ['wood', 'pc'],
      groups: (on) => {
        const raised = all(({ frame }) => frame === 'viaduct');
        return [
          { title: t('单线'), note: t('立在 55 mm 高的桥墩上'), parts: raised.filter(({ kind, bed }) => kind !== 'double' && (ofT || (bed ?? 'wood') === on)) },
          { title: t('复线'), parts: raised.filter(({ kind, bed }) => kind === 'double' && bed === 'pc') },
          { title: t('板式复线'), parts: raised.filter(({ bed }) => bed === 'slab') },
        ];
      },
    },
    {
      id: 'bridge',
      name: t('桥'),
      groups: () => {
        const steel = all(isSteel);
        const under = t('下面能过车');
        const isTruss = ({ frame }: PieceDef): boolean => frame === 'truss' || frame === 'bowed' || frame === 'pony';
        return [
          { title: t('桁架桥'), note: under, parts: steel.filter(isTruss) },
          { title: t('板梁桥'), note: under, parts: steel.filter((def) => !isTruss(def) && !def.depth) },
          { title: t('上承桁架和拱桥'), note: t('桥下矮'), parts: all(({ depth, legs }) => !!(depth || legs)) },
        ];
      },
    },
    {
      id: 'tunnel',
      name: t('隧道'),
      groups: () => {
        const tunnels = all(({ frame }) => frame === 'tunnel');
        return [
          { title: t('单线'), note: t('穿过一座小山'), parts: tunnels.filter(({ kind }) => kind !== 'double') },
          { title: t('复线'), note: t('两线同洞'), parts: tunnels.filter(({ kind }) => kind === 'double') },
        ];
      },
    },
    {
      id: 'yard',
      name: t('机务'),
      groups: () => [
        { title: t('转车台'), note: t('桥转到哪条股道，哪条就通'), parts: all(({ places }) => !!places) },
        { title: t('机车库'), note: t('接在转车台上，三条股道'), parts: all((def) => !!def.shed) },
        { title: t('灰坑和检修坑'), note: t('两条钢轨架在坑上'), parts: all(({ pit }) => !!pit) },
      ],
    },
    {
      id: OWN_SHELF,
      name: t('自制'),
      groups: () => [],
    },
    {
      id: 'signal',
      name: t('信号'),
      groups: () => [{ title: t('信号机|零件的一类'), note: t('立在线路左边'), parts: [], signals: SIGNALS }],
    },
  ];
  // no street of the other system is known here
  return shelves.filter(({ id }) => ofT || id !== 'street');
}

/** The shelves for either system of track. Most of them are there for both, under the same name. */
export const SHELVES: Readonly<Record<System, readonly Shelf[]>> = { t: shelvesFor('t'), k: shelvesFor('k') };

/** What a shelf shows for such a bed, or for the next best one if it has no such track. */
export const bedOn = ({ beds }: Shelf, wanted: Lying): Lying | null => (beds ? (beds.includes(wanted) ? wanted : beds.find((on) => on === 'pc') ?? beds[0]) : null);

/** The groups of a shelf that have anything in them. */
export const contents = (shelf: Shelf, wanted: Lying): Group[] => shelf.groups(bedOn(shelf, wanted) ?? 'wood').filter(({ parts, signals }) => parts.length || signals);

/** Can any of its track be laid on a slope? */
export const slopes = (groups: readonly Group[]): boolean => groups.some(({ parts }) => parts.some(canSlope));

/** The same part in its other colours, with itself at the head of them. */
export const coloursOf = (def: PieceDef): PieceDef[] => PIECES.filter(({ id, like }) => id === def.id || like === def.id);
