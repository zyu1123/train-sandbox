import { goIn, wantedId } from '../../../core/check/mend';
import { type Layout, type PlacedPiece, type SceneryItem, nearestOnPiece, nearestTrackPoint } from '../../../core/layout';
import type { Blocked } from '../../../core/laying';
import { DEG } from '../../../core/math';
import { ADAPTER, canSlope, getDef } from '../../../core/pieces';
import { type SceneryConflict, settled } from '../../../core/scenery';
import { SIZES, type Size } from '../../../core/terrain/brush';
import { tableAt } from '../../../core/turntable';
import { t } from '../../../lang';
import { continuationPort, cursor, dropCursor, ghosts, slack } from '../cursor';
import type { InHand, Lean, Slice, Tool, Wish } from '../state';
import { called, remember, trainsOver, withLayout } from '../table';

/** What a hand does over the table: take something out of the box, turn it, put it down, pick it up again. */

/** A click this near the track counts as a click on it when putting the train down. */
const TRAIN_REACH = 45;
const ROTATE_STEP = 15 * DEG;
/** Scenery comes out of the box with its front towards the side of the table the camera starts on. */
const FACING_VIEWER = Math.PI;

/** What is wished for, and what it is in China, both with one of the looks that they may have, or any at all. */
function anyOf(what: Wish, china?: Wish): InHand & { china?: InHand } {
  const at = Math.random();
  // those that have the same looks here and there have the same one
  const take = ({ kind, looks }: Wish): InHand => ({ kind, looks, variant: looks ? looks[Math.floor(at * looks.length)] : at });
  return { ...take(what), china: china && take(china) };
}

/** The end to hold a piece by after the one that it is held by now. Those of a turntable are all alike. */
function endAfter({ def, port }: { def: string; port: number }): number {
  const { ports, places } = getDef(def);
  return places ? port : (port + 1) % ports.length;
}

/** So many millimetres in words. A gap this small wants the tenth as well. */
const inWords = (gap: number): string => t('{mm} mm', { mm: +gap.toFixed(1) });

const newId = (prefix: string): string => `${prefix}${Math.random().toString(36).slice(2, 10)}`;

/** Where the mouse points if nobody says how its line of sight leans: straight down. */
const UPRIGHT: Lean = { x: 0, y: 0 };

const CONFLICT_TEXT: Record<Blocked | SceneryConflict, string> = {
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
  edge: t('要整个站在站台上，再往里挪一点'),
  water: t('这里是水，只有船、石头和芦苇站得住'),
};

export const building: Slice<
  | 'pickPart' | 'pickScenery' | 'turn' | 'flip' | 'setSlope' | 'pointerAt' | 'pointerLeft'
  | 'clickTable' | 'makeFit' | 'letGo' | 'clickPiece' | 'clickScenery' | 'clickTrain' | 'hover' | 'deleteSelected' | 'layAll'
> = (set, get) => {
  /** Change the layout, remembering what it was so the change can be undone. */
  const commit = (layout: Layout): void => set((s) => ({ ...remember(s), ...withLayout(layout, s) }));

  return {
    pickPart: (def) => {
      dropCursor();
      set((s) => {
        const held = s.tool.type === 'place' ? s.tool : null;
        // whoever is laying a slope goes on with it, as far as the next piece can lie on one
        const tool: Tool = held?.def === def ? { type: 'select' } : { type: 'place', def, port: 0, rot: held?.rot ?? 0, slope: held?.slope ?? 0 };
        return { tool, selected: null, ...ghosts({ ...s, tool }) };
      });
    },

    pickScenery: (what, china) => {
      dropCursor();
      set((s) => {
        const held = s.tool.type === 'scenery' ? s.tool : null;
        const same = held?.kind === what.kind && held.looks?.join() === what.looks?.join();
        const tool: Tool = same ? { type: 'select' } : { type: 'scenery', rot: held?.rot ?? FACING_VIEWER, turn: 0, ...anyOf(what, china) };
        return { tool, selected: null, ...ghosts({ ...s, tool }) };
      });
    },

    turn: (sign) =>
      set((s) => {
        let tool: Tool;
        if (s.tool.type === 'terrain') return { brushSize: ((s.brushSize + sign + SIZES.length) % SIZES.length) as Size };
        if (s.tool.type === 'place') {
          tool = s.ghost?.snapped ? { ...s.tool, port: endAfter(s.tool) } : { ...s.tool, rot: s.tool.rot + sign * ROTATE_STEP };
        } else if (s.tool.type === 'scenery') {
          // there is no way back but on round, for whatever has only a few ends to join by
          tool = s.prop?.snapped ? { ...s.tool, turn: s.tool.turn + 1 } : { ...s.tool, rot: s.tool.rot + sign * ROTATE_STEP };
        } else {
          return s;
        }
        return { tool, ...ghosts({ ...s, tool }) };
      }),

    flip: () =>
      set((s) => {
        if (s.tool.type !== 'place') return s;
        const tool: Tool = { ...s.tool, port: endAfter(s.tool) };
        return { tool, ...ghosts({ ...s, tool }) };
      }),

    setSlope: (slope) => {
      const s = get();
      if (s.mode !== 'build' || s.tool.type !== 'place' || s.tool.slope === slope) return;
      if (slope && !canSlope(getDef(s.tool.def))) {
        s.notify(t('这种轨道只能平着放：坡道用普通的直线和曲线来铺'));
        return;
      }
      const tool: Tool = { ...s.tool, slope };
      set({ tool, ...ghosts({ ...s, tool }) });
    },

    pointerAt: (x, y, lean = UPRIGHT, grain = 0) => {
      cursor.pointer = { x, y, lean, grain };
      const s = get();
      if (s.tool.type === 'select' || s.tool.type === 'terrain') return;
      if (cursor.holdAt) {
        if (Math.hypot(x - cursor.holdAt.x, y - cursor.holdAt.y) < slack(grain)) return;
        cursor.holdAt = null;
      }
      set(ghosts(s));
    },

    pointerLeft: () => {
      cursor.pointer = null;
      dropCursor();
      if (get().ghost || get().prop) set({ ghost: null, prop: null });
    },

    clickTable: (x, y, lean = UPRIGHT, grain = 0) => {
      cursor.pointer = { x, y, lean, grain };
      const s = get();
      if (s.mode !== 'build') {
        if (!s.placingTrain) return;
        const near = nearestTrackPoint(s.layout.pieces, x, y, TRAIN_REACH);
        if (near) s.putTrain(near);
        else s.notify(t('点在轨道上，列车才放得上去'));
        return;
      }

      if (s.tool.type === 'scenery') {
        const prop = s.prop;
        if (!prop) return;
        if (prop.blocked) {
          s.notify(CONFLICT_TEXT[prop.blocked]);
          return;
        }
        const item: SceneryItem = { ...prop.item, id: newId('c') };
        // nothing is offered on top of what was just put down
        cursor.holdAt = { x, y };
        commit({ ...s.layout, scenery: [...s.layout.scenery, item] });
        // the next one may look different
        set({ prop: null, tool: { ...s.tool, ...anyOf(s.tool, s.tool.china) } });
        return;
      }

      if (s.tool.type !== 'place') {
        if (s.selected) set({ selected: null });
        return;
      }
      const ghost = s.ghost;
      if (!ghost) return;
      if (ghost.blocked) {
        s.notify(CONFLICT_TEXT[ghost.blocked]);
        return;
      }
      const piece: PlacedPiece = { ...ghost.piece, id: newId('p') };
      const { gap, pieces, cut } = ghost.closing ?? { gap: 0, pieces: null, cut: null };
      // Offer the next piece at the far end of this one, so that clicking
      // again without moving lays track in a row.
      const port = continuationPort(getDef(piece.def), ghost.via);
      cursor.chain = { at: { x, y }, port: { piece: piece.id, port } };
      cursor.holdAt = null;
      commit({ ...s.layout, pieces: pieces?.map((one) => (one.id === ghost.piece.id ? { ...one, id: piece.id } : one)) ?? [...s.layout.pieces, piece] });
      // less than this is as good as joined
      if (gap >= 1) {
        if (pieces) s.notify(t('差的 {gap} 匀进了各个接头，接上了', { gap: inWords(gap) }), true);
        else if (cut) s.notify(t('另一头还差 {gap}，没有接上：撤销，再按 T，就裁一块正好的', { gap: inWords(gap) }));
        else s.notify(t('另一头还差 {gap}，没有接上：换一块长短不同的试试', { gap: inWords(gap) }));
      }
      // That end may have been joined already, as when the piece closes a loop.
      if (!get().ghost?.chained) {
        cursor.holdAt = { x, y };
        set({ ghost: null });
      }
    },

    makeFit: () => {
      const { mode, tool, ghost, notify, pickPart, layAll } = get();
      if (mode !== 'build' || tool.type !== 'place') return;
      if (ghost?.blocked === 'joint') {
        pickPart(ADAPTER.id);
        return;
      }
      const cut = ghost?.closing?.cut;
      if (!cut) {
        notify(t('等另一头快要碰上、只差几毫米的时候按 T，就会裁一块正好的'));
        return;
      }
      if (!layAll(cut)) return;
      // both ends are taken now, and there is nothing to carry on from
      dropCursor();
      const { pointer } = cursor;
      cursor.holdAt = pointer && { x: pointer.x, y: pointer.y };
      set({ ghost: null });
      notify(cut.length > 1 ? t('裁了两块正好的，两头都接上了') : t('裁了一块正好的，两头都接上了'), true);
    },

    letGo: (onTable) => {
      const { layout, tool, clickTable } = get();
      if (tool.type === 'select') return;
      const { pointer } = cursor;
      if (onTable && pointer) {
        clickTable(pointer.x, pointer.y, pointer.lean, pointer.grain);
        // what found no room stays in the hand, and can be put down elsewhere
        if (get().layout === layout) return;
      }
      dropCursor();
      set({ tool: { type: 'select' }, ghost: null, prop: null });
    },

    clickPiece: (id, x, y) => {
      const s = get();
      if (s.mode === 'build') {
        if (s.tool.type === 'select') set({ selected: id });
        return;
      }
      if (s.placingTrain) {
        const piece = s.topo.pieces.get(id);
        if (piece) s.putTrain(nearestOnPiece(piece, x, y));
        return;
      }
      const piece = s.topo.pieces.get(id);
      const table = piece && !getDef(piece.def).states && tableAt(s.topo, id, x, y);
      if (table) s.turnTable(table.id, table.x, table.y);
      else s.toggleSwitch(id);
    },

    clickScenery: (id) => {
      const s = get();
      if (s.mode === 'run') {
        if (s.topo.signals.some((signal) => signal.id === id)) s.toggleSignal(id);
      } else if (s.tool.type === 'select') set({ selected: id });
    },

    clickTrain: (id) => {
      const s = get();
      if (s.tool.type === 'select' && !s.placingTrain) s.chooseTrain(id);
    },

    hover: (id) => {
      if (get().hovered !== id) set({ hovered: id });
    },

    deleteSelected: () => {
      const s = get();
      const id = s.selected;
      if (s.mode !== 'build' || !id) return;
      if (s.layout.scenery.some((item) => item.id === id)) {
        commit({ ...s.layout, scenery: settled(s.layout.scenery.filter((item) => item.id !== id)) });
        return;
      }
      const [over] = trainsOver(id);
      if (over) {
        s.notify(t('{train}正停在这段轨道上，先把车开走或收回', { train: called(over, s) }));
        return;
      }
      commit({ ...s.layout, pieces: s.layout.pieces.filter((p) => p.id !== id) });
    },

    layAll: (wanted, track) => {
      const s = get();
      const { layout, notify } = s;
      if (!track && !goIn(wanted, layout)) {
        notify(t('这里已经放不下了'));
        return false;
      }
      const names = new Map(wanted.map((_, i) => [wantedId(i), newId('p')]));
      const all = track ?? [...layout.pieces, ...wanted.map((one, i) => ({ id: wantedId(i), ...one }))];
      // one piece may have to make room for another, and cannot while a train is on it
      const [over] = track ? layout.pieces.filter(({ id }) => !all.some((one) => one.id === id)).flatMap(({ id }) => trainsOver(id)) : [];
      if (over) {
        notify(t('{train}正在要换掉的那段轨道上，先把车开走或收回', { train: called(over, s) }));
        return false;
      }
      commit({ ...layout, pieces: all.map((one) => (names.has(one.id) ? { ...one, id: names.get(one.id)! } : one)) });
      return true;
    },
  };
};
