import { goIn, wantedId } from '../../../core/check/mend';
import { type Layout, type PlacedPiece, type SceneryItem, nearestOnPiece, nearestTrackPoint } from '../../../core/layout';
import type { Blocked } from '../../../core/laying';
import { DEG } from '../../../core/math';
import { canSlope, getDef } from '../../../core/pieces';
import { type SceneryConflict, settled } from '../../../core/scenery';
import { SIZES, type Size } from '../../../core/terrain/brush';
import { continuationPort, cursor, dropCursor, ghosts, slack } from '../cursor';
import type { InHand, Lean, Slice, Tool, Wish } from '../state';
import { called, remember, trainOver, withLayout } from '../table';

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

const newId = (prefix: string): string => `${prefix}${Math.random().toString(36).slice(2, 10)}`;

/** Where the mouse points if nobody says how its line of sight leans: straight down. */
const UPRIGHT: Lean = { x: 0, y: 0 };

const CONFLICT_TEXT: Record<Blocked | SceneryConflict, string> = {
  outside: '超出桌面了，放不下：桌子可以在“桌面大小”里加大',
  overlap: '这里已经有轨道，放不下',
  headroom: '上下两条线离得太近，车过不去：升到高架的高度再跨过去',
  pier: '桥墩会压到下面的轨道：挪一挪，或者换成桥跨过去',
  hill: '隧道的山体会盖住旁边的轨道，放不下',
  raised: '隧道和路面轨道要铺在地面上，接不到架高的轨道上',
  scenery: '这里有别的场景挡着，放不下',
  track: '压到轨道了，放不下',
  edge: '要整个站在站台上，再往里挪一点',
  water: '这里是水，只有船、石头和芦苇站得住',
};

export const building: Slice<
  | 'pickPart' | 'pickScenery' | 'turn' | 'flip' | 'setSlope' | 'pointerAt' | 'pointerLeft'
  | 'clickTable' | 'letGo' | 'clickPiece' | 'clickScenery' | 'clickTrain' | 'hover' | 'deleteSelected' | 'layAll'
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
          tool = s.ghost?.snapped
            ? { ...s.tool, port: (s.tool.port + 1) % getDef(s.tool.def).ports.length }
            : { ...s.tool, rot: s.tool.rot + sign * ROTATE_STEP };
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
        const tool: Tool = { ...s.tool, port: (s.tool.port + 1) % getDef(s.tool.def).ports.length };
        return { tool, ...ghosts({ ...s, tool }) };
      }),

    setSlope: (slope) => {
      const s = get();
      if (s.mode !== 'build' || s.tool.type !== 'place' || s.tool.slope === slope) return;
      if (slope && !canSlope(getDef(s.tool.def))) {
        s.notify('这种轨道只能平着放：坡道用普通的直线和曲线来铺');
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
        else s.notify('点在轨道上，列车才放得上去');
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
      const { gap, pieces } = ghost.closing ?? { gap: 0, pieces: null };
      // Offer the next piece at the far end of this one, so that clicking
      // again without moving lays track in a row.
      const port = continuationPort(getDef(piece.def), s.tool.port);
      cursor.chain = { at: { x, y }, port: { piece: piece.id, port } };
      cursor.holdAt = null;
      commit({ ...s.layout, pieces: pieces?.map((one) => (one.id === ghost.piece.id ? { ...one, id: piece.id } : one)) ?? [...s.layout.pieces, piece] });
      // less than this is as good as joined
      if (gap >= 1) {
        if (pieces) s.notify(`差的 ${Math.round(gap)} mm 匀进了各个接头，接上了`, true);
        else s.notify(`另一头还差 ${Math.round(gap)} mm，没有接上：换一块长短不同的试试`);
      }
      // That end may have been joined already, as when the piece closes a loop.
      if (!get().ghost?.chained) {
        cursor.holdAt = { x, y };
        set({ ghost: null });
      }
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
      s.toggleSwitch(id);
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
      const over = trainOver(id);
      if (over) {
        s.notify(`${called(over, s)}正停在这段轨道上，先把车开走或收回`);
        return;
      }
      commit({ ...s.layout, pieces: s.layout.pieces.filter((p) => p.id !== id) });
    },

    layAll: (wanted, track) => {
      const { layout, notify } = get();
      if (!track && !goIn(wanted, layout)) {
        notify('这里已经放不下了');
        return false;
      }
      const names = new Map(wanted.map((_, i) => [wantedId(i), newId('p')]));
      const all = track ?? [...layout.pieces, ...wanted.map((one, i) => ({ id: wantedId(i), ...one }))];
      commit({ ...layout, pieces: all.map((one) => (names.has(one.id) ? { ...one, id: names.get(one.id)! } : one)) });
      return true;
    },
  };
};
