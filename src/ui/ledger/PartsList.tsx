import { useMemo } from 'react';
import { homeOf, shownNow, useStore } from '../../app/store';
import type { State } from '../../app/store/state';
import { trackLength } from '../../core/inventory';
import { getDef } from '../../core/pieces';
import { sampleById } from '../../core/samples';
import { boxesOf, orderFor } from '../../data/boxes/order';
import { t, together } from '../../lang';
import { PieceIcon } from '../parts/PieceIcon';
import { SignalIcon } from '../parts/SignalIcon';
import { saveAs } from '../saveAs';
import { type Group, LEFT_OUT, type Row, SOURCE, asTable, asText, boughtIn, groupsOf, headingOf, keyOf, makersOf } from './rows';

/** What the layout on the table goes by, if anybody has given it a name. */
function nameOf(s: State): string {
  const home = homeOf(s);
  if (home) return home.spare ? t('没取名的布局') : home.name;
  return t((s.origin && sampleById(s.origin.id)?.name) || '没取名的布局');
}

/** A pier from the side: its cap, its shaft and its foot. */
const PierIcon = () => (
  <svg className="pier-icon" width="34" height="38" viewBox="-17 0 34 38" aria-hidden>
    <path d="M-12 1.5H12V6L7 10V32H11V36.5H-11V32H-7V10L-12 6Z" />
  </svg>
);

function Icon({ row: { line, items } }: { row: Row }) {
  const [{ def }] = items;
  if (def) return <PieceIcon def={def} />;
  return items[0].model ? <PierIcon /> : <SignalIcon kind={line.no === '5562' ? 'signal-home' : 'signal'} />;
}

/** One number of the catalogue. A click shows on the table where its parts are. */
function Line({ row }: { row: Row }) {
  const { line, items, counted, box, given } = row;
  const key = keyOf(line);
  const shown = useStore((s) => shownNow(s)?.key === key);
  const point = useStore((s) => s.point);
  return (
    <button className="order-line" aria-pressed={shown} title={t('在桌上指出来')} onClick={() => point({ key, pieces: line.pieces, spots: line.spots })}>
      <span className="part-icon">
        <Icon row={row} />
      </span>
      <span>
        {items.map(({ name, model, count }, i) => (
          <span key={i} className="order-part">
            <span className="part-name">
              {name}
              {model && <span className="part-model">{model}</span>}
            </span>
            <span className="order-count">{counted(count)}</span>
          </span>
        ))}
        <span className="part-detail">
          {line.no && `${line.no} · `}
          {box}
        </span>
        {given && <span className="part-detail order-given">{given}</span>}
      </span>
      <span className="order-boxes">{boughtIn(line)}</span>
    </button>
  );
}

function Heading({ title, rows }: { title: string; rows: Group['rows'] }) {
  return (
    <section>
      <h3 className="group-title">{title}</h3>
      {rows.map((row) => (
        <Line key={keyOf(row.line)} row={row} />
      ))}
    </section>
  );
}

/** What to buy to build this table with real parts. */
export function PartsList() {
  const pieces = useStore((s) => s.layout.pieces);
  const scenery = useStore((s) => s.layout.scenery);
  const name = useStore(nameOf);
  const notify = useStore((s) => s.notify);
  const { groups, boxes, makers } = useMemo(() => {
    const order = orderFor({ pieces, scenery });
    const all = groupsOf(order);
    return { groups: all, boxes: boxesOf(order), makers: makersOf(all) };
  }, [pieces, scenery]);
  if (!groups.length) return <p className="nothing-kept">{t('桌面上还没有轨道。铺上几块，这里就会列出照着搭要买哪些 TOMIX、KATO 零件，各要几盒。')}</p>;

  const copy = (): void =>
    void navigator.clipboard.writeText(asText(groups, name, boxes)).then(
      () => notify(t('清单复制好了，粘贴到聊天或备忘录里就行'), true),
      () => notify(t('没能复制，改用“存成表格”试试')),
    );
  const hills = pieces.some(({ def }) => getDef(def).frame === 'tunnel');
  // the number is written larger than the rest
  const [before, after] = t('一共要买 {n} 盒', { n: boxes }).split(`${boxes}`);
  return (
    <>
      <div className="shelf-bar">
        <p>
          {before}
          <strong>{boxes}</strong>
          {after}
          <span className="sub">{t('轨道 {n} 块，铺开 {m} 米', { n: pieces.length, m: (trackLength(pieces) / 1000).toFixed(1) })}</span>
        </p>
        <button className="btn small quiet" onClick={copy}>
          {t('复制')}
        </button>
        {/* with the mark at its beginning by which other programs know what the letters are */}
        <button className="btn small quiet" onClick={() => saveAs(`${t('零件清单')}-${name}.csv`, 'text/csv', `\uFEFF${asTable(groups)}`)} title={t('用 Excel、Numbers 都能打开')}>
          {t('存成表格')}
        </button>
      </div>
      <div className="order-head" aria-hidden>
        <span>{t('点一行，桌上就指给你看')}</span>
        <span>{t('用到')}</span>
        <span>{t('要买')}</span>
      </div>
      {groups.map((group, i) => (
        <Heading key={i} title={headingOf(group, makers)} rows={group.rows} />
      ))}
      <p className="order-note">{together(hills && t('隧道的山要自己动手做，里面的轨道已经算进去了。'), SOURCE, LEFT_OUT)}</p>
    </>
  );
}
