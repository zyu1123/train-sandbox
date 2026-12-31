import { type CSSProperties, useMemo } from 'react';
import { useStore } from '../app/store';
import { type Board, LEAST, MOST, depthOf, widthOf } from '../core/board';
import { type Edge, contentsOf, resized } from '../core/resize';
import { t, together } from '../lang';
import { measures } from '../scene/SizeHandles';
import { CloseButton } from './Drawer';

/** Tables that people have: from one that fits on a shelf to one that fills a room of six mats. */
const TABLES: { name: string; width: number; depth: number }[] = [
  { name: t('迷你'), width: 600, depth: 450 },
  { name: t('小桌'), width: 900, depth: 600 },
  { name: t('一张榻榻米'), width: 1800, depth: 900 },
  { name: t('标准'), width: 2400, depth: 1200 },
  { name: t('大桌'), width: 3600, depth: 1800 },
  { name: t('六叠房间'), width: 3600, depth: 2700 },
];

/** Pixels per millimetre in the pictures of them, all to one scale. */
const SCALE = 0.0165;

/** Two ways across the table, and what they are called. */
const SIDES = [
  { side: 'width', name: t('宽') },
  { side: 'depth', name: t('深') },
] as const;

/** N gauge is 1:150, so that a millimetre stands for 15 centimetres. */
const metres = (mm: number): number => Math.round(mm * 0.15);

const sizeOf = (board: Board): Record<'width' | 'depth', number> => ({ width: Math.round(widthOf(board)), depth: Math.round(depthOf(board)) });

/** The slip for the size of the table: some tables to choose from, and a slider for either way across it. */
export function TableSize() {
  const layout = useStore((s) => s.layout);
  const { setBoard, setView } = useStore.getState();
  const now = sizeOf(layout.board);
  const least = useMemo(() => {
    const held = contentsOf({ pieces: layout.pieces, scenery: layout.scenery });
    return held && sizeOf(held);
  }, [layout.pieces, layout.scenery]);

  /** Give the table this size, or the nearest that holds what is on it. */
  const make = (size: typeof now, done: boolean): void => {
    setBoard(resized(useStore.getState().layout, size.width, size.depth), done);
    if (done) setView(useStore.getState().view.preset);
  };
  /** The slider has been let go. */
  const settle = (): void => make(sizeOf(useStore.getState().layout.board), true);

  return (
    <section className="panel size-slip" aria-label={t('桌面大小')}>
      <header className="drawer-head">
        <h2>{t('桌面大小')}</h2>
        <CloseButton />
      </header>
      <div className="tables" role="group" aria-label={t('现成的大小')}>
        {TABLES.map(({ name, width, depth }) => (
          <button key={`${width}×${depth}`} className="table-card" aria-pressed={now.width === width && now.depth === depth} onClick={() => make({ width, depth }, true)}>
            <span className="table-plan">
              <i style={{ width: width * SCALE, height: depth * SCALE }} />
            </span>
            <span>{name}</span>
            <span className="table-size">
              {width} × {depth}
            </span>
          </button>
        ))}
      </div>
      {SIDES.map(({ side, name }) => (
        <label key={side} className="volume length">
          <span>{name}</span>
          <input
            type="range"
            min={LEAST}
            max={MOST}
            step={10}
            value={now[side]}
            style={{ '--filled': `${((now[side] - LEAST) / (MOST - LEAST)) * 100}%` } as CSSProperties}
            onChange={(e) => make({ ...now, [side]: Number(e.target.value) }, false)}
            onPointerUp={(e) => {
              settle();
              e.currentTarget.blur();
            }}
            onKeyUp={settle}
          />
          <output>{t('{mm} mm', { mm: now[side] })}</output>
        </label>
      ))}
      <p className="sub">
        {together(
          t('相当于实地 {width} × {depth} 米。', { width: metres(now.width), depth: metres(now.depth) }),
          least ? t('桌上的东西占了 {width} × {depth}，再小就放不下了。', { width: least.width, depth: least.depth }) : t('桌上还没放东西，多大都行。'),
          layout.terrain && t('山和河到桌边为止，桌子放大了就接着露出来。'),
        )}
      </p>
    </section>
  );
}

/** How wide and how deep the table is, written beside its edges as on a drawing. */
export function Measures() {
  const board = useStore((s) => s.layout.board);
  const { width, depth } = sizeOf(board);
  const shown: [edge: Edge, text: string][] = [['south', t('宽 {mm} mm', { mm: width })], ['east', t('深 {mm} mm', { mm: depth })]];
  return (
    <div className="measures" aria-hidden>
      {shown.map(([edge, text]) => (
        <span
          key={edge}
          ref={(tag) => {
            if (tag) measures.set(edge, tag);
            return () => void measures.delete(edge);
          }}
        >
          {text}
        </span>
      ))}
    </div>
  );
}
