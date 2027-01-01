import { withAllOnThem, withThese } from '../../../core/moving';
import { settled } from '../../../core/scenery';
import { t } from '../../../lang';
import { putThere, takenUp, trainAcross } from '../aloft';
import { REFUSED, toldOfGap } from '../conflicts';
import { cursor, dropCursor } from '../cursor';
import { ghosts } from '../hand';
import { type Slice, type State, isBuilding, liftedNow, whyNotThere } from '../state';
import { called, remember, toast, withLayout } from '../table';

/** Things that lie on the table picked up again and put down elsewhere on it, one by one, or all that a frame has been drawn round. */
export const lifting: Slice<'takeArea' | 'pickOut' | 'lift' | 'putDown'> = (set, get) => ({
  takeArea: () => {
    const was = get().tool.type;
    // with nothing else in hand, and no drawer open
    get().setMode('build');
    if (was !== 'area') set({ tool: { type: 'area', picked: [] } });
  },

  pickOut: (names) =>
    set(({ tool, layout }) => {
      if (tool.type !== 'area') return {};
      const wanted = new Set(names);
      const { rides } = withAllOnThem(layout, wanted);
      const picked = [...wanted, ...[...rides.keys()].filter((name) => !wanted.has(name))];
      const isSame = picked.length === tool.picked.length && picked.every((name, i) => name === tool.picked[i]);
      return isSame ? {} : { tool: { ...tool, picked } };
    }),

  lift: (id, at, high) => {
    const s = get();
    const { tool, layout } = s;
    if (!isBuilding(s) || (tool.type !== 'select' && tool.type !== 'area')) return false;
    const names = tool.type === 'area' ? tool.picked : [id];
    if (!names.includes(id) || ![...layout.pieces, ...layout.scenery].some((one) => one.id === id)) return false;
    const across = trainAcross(names);
    if (across !== null) {
      const train = called(across, s);
      s.notify(names.length > 1 ? t('{train}只有一部分停在选中的轨道上：先把车开走，或者把那一段也选进来', { train }) : t('{train}正停在这段轨道上，先把车开走或收回', { train }));
      return false;
    }
    cursor.pointer = at;
    dropCursor();
    const now = { tool: takenUp(names, id, at, high, s), hovered: null };
    set({ ...now, ...ghosts({ ...s, ...now }) });
    return true;
  },

  putDown: (onTable) =>
    set((s) => {
      const { tool, aloft } = s;
      if (tool.type !== 'lift') return {};
      // whoever has had hold of a single thing has it picked out now, wherever it is
      const hands: Partial<State> = { tool: tool.back, aloft: null, ...(onTable && tool.back.type === 'select' && { selected: tool.picked[0] }) };
      if (!liftedNow(s) || !aloft) return hands;
      const across = trainAcross(tool.picked);
      if (across !== null) return { ...hands, toast: toast(t('{train}开过来了，先放回原处', { train: called(across, s) })) };
      if (!onTable || aloft.home) return hands;
      const why = whyNotThere(aloft) ?? (aloft.pieces.length + aloft.items.length > 1 && tool.rest.wouldGiveWay(aloft) ? 'scenery' : null);
      if (why) return { ...hands, toast: toast(t('这里放不下，放回原处了：{why}', { why: REFUSED[why] })) };
      const layout = withThese(s.layout, putThere(aloft));
      // whatever stood on a platform that has gone, and did not go with it, stands on the ground
      if (aloft.items.length) layout.scenery = settled(layout.scenery);
      const told = aloft.closing && toldOfGap(aloft.closing.gap, !!aloft.closing.pieces, false);
      return { ...hands, ...remember(s), ...(told && { toast: toast(...told) }), ...withLayout(layout, { ...s, ...hands }) };
    }),
});
